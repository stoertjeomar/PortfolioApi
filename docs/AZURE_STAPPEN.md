# Azure inrichten (eenmalig)

Deze stappen heb ik één keer uitgevoerd om de website op Azure te zetten. Daarna publiceert de GitHub Actions-workflow (`.github/workflows/ci-cd.yml`) elke nieuwe versie automatisch.

Ik gebruik mijn **Azure for Students**-abonnement en de **Azure Cloud Shell** (Bash) in de Azure-portal. Daar staat de Azure CLI (`az`) al klaar.

| Onderdeel | Azure-dienst | Naam |
|---|---|---|
| Alles bij elkaar | Resource group | `rg-portfolio` |
| Images | Azure Container Registry (Basic) | `acrportfolio23121254` |
| Database | Azure SQL Database (gratis serverless aanbod) | server `sql-portfolio-23121254`, database `PortfolioDb` |
| Omgeving voor de containers | Container Apps environment | `cae-portfolio` |
| API | Container App, **interne** ingress | `ca-portfolio-api` |
| React + Nginx | Container App, **publieke HTTPS**-ingress | `ca-portfolio-web` |
| Inloggen vanuit GitHub | User-assigned managed identity met federated credential (OIDC) | `id-portfolio-github` |

## 0. Cloud Shell openen en namen instellen

Open https://portal.azure.com, klik bovenaan op het Cloud Shell-icoon (`>_`) en kies **Bash**.

Plak dit blok. Cloud Shell vergeet variabelen na ongeveer 20 minuten zonder activiteit. Plak dit blok dan opnieuw.

```bash
REGIO=swedencentral
RG=rg-portfolio
ACR=acrportfolio23121254
SQL_SERVER=sql-portfolio-23121254
SQL_DB=PortfolioDb
SQL_ADMIN=portfolioadmin
CAE=cae-portfolio
API_APP=ca-portfolio-api
WEB_APP=ca-portfolio-web
ID_GITHUB=id-portfolio-github
# Nieuwe GitHub-repositories gebruiken een subject met vaste IDs (owner-ID en repo-ID)
GITHUB_SUBJECT="repo:stoertjeomar@204178982/PortfolioApi@1448661727:environment:azure"
az config set extension.use_dynamic_install=yes_without_prompt
```

Controleer welke regio's het studentenabonnement toestaat en pas `REGIO` zo nodig aan:

```bash
az account show -o table
az policy assignment list --query "[].{naam:displayName, regios:parameters.listOfAllowedLocations.value}" -o json
```

Zet de benodigde resource providers aan (eenmalig):

```bash
for p in Microsoft.App Microsoft.ContainerRegistry Microsoft.Sql Microsoft.ManagedIdentity Microsoft.OperationalInsights; do
  az provider register --namespace $p --wait
done
```

## 1. Resource group en registry

```bash
az group create -n $RG -l $REGIO
az acr create -n $ACR -g $RG -l $REGIO --sku Basic --admin-enabled false
```

De registry gebruikt geen admin-wachtwoord. De Container Apps halen images op met hun eigen managed identity (stap 4).

## 2. Azure SQL Database

Kies een eigen wachtwoord voor de SQL-beheerder (minimaal 8 tekens, hoofdletter, kleine letter, cijfer en teken, geen `;`). Bewaar het in een wachtwoordmanager. `read -s` laat het niet op het scherm zien.

```bash
read -s -p "Wachtwoord voor de SQL-beheerder: " SQL_PASSWORD; echo
az sql server create -n $SQL_SERVER -g $RG -l $REGIO --admin-user $SQL_ADMIN --admin-password "$SQL_PASSWORD"
az sql db create -g $RG -s $SQL_SERVER -n $SQL_DB -e GeneralPurpose --compute-model Serverless -f Gen5 -c 2 \
  --use-free-limit true --free-limit-exhaustion-behavior AutoPause
# Diensten binnen Azure (zoals de Container Apps) mogen de database bereiken
az sql server firewall-rule create -g $RG -s $SQL_SERVER -n AllowAzureServices --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
```

Het gratis aanbod pauzeert de database na een tijdje zonder gebruik. Het eerste verzoek daarna duurt even. Daarom gebruikt de API `EnableRetryOnFailure()` en een `Connection Timeout` van 60 seconden.

## 3. Container Apps environment en twee apps

De apps beginnen met een publieke voorbeeld-image. De workflow vervangt die door mijn eigen images en zet de poort op 8080.

```bash
az containerapp env create -n $CAE -g $RG -l $REGIO --logs-destination none

az containerapp create -n $API_APP -g $RG --environment $CAE \
  --image mcr.microsoft.com/k8se/quickstart:latest --target-port 80 --ingress internal \
  --cpu 0.25 --memory 0.5Gi --min-replicas 0 --max-replicas 1 --system-assigned

az containerapp create -n $WEB_APP -g $RG --environment $CAE \
  --image mcr.microsoft.com/k8se/quickstart:latest --target-port 80 --ingress external \
  --cpu 0.25 --memory 0.5Gi --min-replicas 0 --max-replicas 1 --system-assigned
```

- De **API** heeft een **interne** ingress: die is niet vanaf internet bereikbaar, alleen vanuit de webcontainer.
- De **web**-app heeft een **publieke HTTPS**-ingress. "Allow insecure connections" staat standaard uit, dus alleen HTTPS.
- Minimaal 0 replicas: zonder bezoekers staat de app uit (bespaart tegoed). Het eerste bezoek duurt daardoor iets langer.

## 4. Images ophalen uit de registry (AcrPull)

```bash
ACR_ID=$(az acr show -n $ACR --query id -o tsv)
for APP in $API_APP $WEB_APP; do
  PRINCIPAL=$(az containerapp show -n $APP -g $RG --query identity.principalId -o tsv)
  az role assignment create --assignee-object-id $PRINCIPAL --assignee-principal-type ServicePrincipal \
    --role AcrPull --scope $ACR_ID
  az containerapp registry set -n $APP -g $RG --server $ACR.azurecr.io --identity system
done
```

## 5. Configuratie en secret van de API

De connectionstring met het wachtwoord staat als **secret** in de Container App, niet in de code of in Git.

```bash
CONN="Server=tcp:$SQL_SERVER.database.windows.net,1433;Initial Catalog=$SQL_DB;User ID=$SQL_ADMIN;Password=$SQL_PASSWORD;Encrypt=True;TrustServerCertificate=False;Connection Timeout=60;"
az containerapp secret set -n $API_APP -g $RG --secrets portfolio-db="$CONN"
az containerapp update -n $API_APP -g $RG --set-env-vars \
  ASPNETCORE_ENVIRONMENT=Production \
  ConnectionStrings__Portfolio=secretref:portfolio-db \
  ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
```

- `Production`: de cookies zijn dan altijd **Secure** (zie `Program.cs`) en Swagger staat uit.
- `ASPNETCORE_FORWARDEDHEADERS_ENABLED`: Azure handelt HTTPS af vóór de container. Met deze instelling weet ASP.NET dat het verzoek via HTTPS binnenkwam (nodig voor Secure-cookies en CSRF). Dit kan veilig omdat de API alleen intern bereikbaar is.

## 6. GitHub mag publiceren (OIDC, zonder wachtwoord)

GitHub logt in met een kortlevend token. Azure vertrouwt alleen mijn repository en het environment `azure`.

```bash
az identity create -n $ID_GITHUB -g $RG -l $REGIO
az identity federated-credential create --name github-azure --identity-name $ID_GITHUB -g $RG \
  --issuer https://token.actions.githubusercontent.com \
  --subject "$GITHUB_SUBJECT" \
  --audiences api://AzureADTokenExchange

ID_PRINCIPAL=$(az identity show -n $ID_GITHUB -g $RG --query principalId -o tsv)
RG_ID=$(az group show -n $RG --query id -o tsv)
ACR_ID=$(az acr show -n $ACR --query id -o tsv)
az role assignment create --assignee-object-id $ID_PRINCIPAL --assignee-principal-type ServicePrincipal --role Contributor --scope $RG_ID
az role assignment create --assignee-object-id $ID_PRINCIPAL --assignee-principal-type ServicePrincipal --role AcrPush --scope $ACR_ID

# Deze waarden komen in GitHub (stap 8)
echo "AZURE_CLIENT_ID=$(az identity show -n $ID_GITHUB -g $RG --query clientId -o tsv)"
echo "AZURE_TENANT_ID=$(az account show --query tenantId -o tsv)"
echo "AZURE_SUBSCRIPTION_ID=$(az account show --query id -o tsv)"
echo "ACR_LOGIN_SERVER=$ACR.azurecr.io"
```

## 7. Migraties op de Azure-database (eenmalig, vanaf mijn laptop)

1. Mijn IP-adres opzoeken (PowerShell): `curl.exe -s https://api.ipify.org`
2. Tijdelijk toegang geven (Cloud Shell, vul het IP-adres in):
   ```bash
   az sql server firewall-rule create -g $RG -s $SQL_SERVER -n mijn-laptop --start-ip-address MIJN_IP --end-ip-address MIJN_IP
   ```
3. Migraties uitvoeren (PowerShell, in de map `PortfolioApi`):
   ```
   dotnet ef database update --connection "Server=tcp:sql-portfolio-23121254.database.windows.net,1433;Initial Catalog=PortfolioDb;User ID=portfolioadmin;Password=SQL_WACHTWOORD;Encrypt=True;Connection Timeout=60;"
   ```
   Dit maakt alle tabellen aan, ook die van Identity en `DataProtectionKeys`. Er gaan geen lokale gegevens mee: de Azure-database begint leeg.

## 8. GitHub instellen

1. **Settings → Environments → New environment**: `azure`.
2. Voeg bij dat environment deze **variables** toe:

   | Variable | Waarde |
   |---|---|
   | `AZURE_CLIENT_ID` | uit stap 6 |
   | `AZURE_TENANT_ID` | uit stap 6 |
   | `AZURE_SUBSCRIPTION_ID` | uit stap 6 |
   | `RESOURCE_GROUP` | `rg-portfolio` |
   | `ACR_NAME` | `acrportfolio23121254` |
   | `ACR_LOGIN_SERVER` | `acrportfolio23121254.azurecr.io` |
   | `API_APP` | `ca-portfolio-api` |
   | `WEB_APP` | `ca-portfolio-web` |

3. **Settings → Secrets and variables → Actions → Variables → New repository variable**: `ENABLE_AZURE_DEPLOYMENT` = `true`.
4. **Actions → Portfolio CI en CD → Run workflow** (branch `main`), of push een commit naar `main`.

Na een geslaagde run staat het adres van de website in de samenvatting van de workflow.

## 9. Testrollen online

1. Registreer op de live website een account. Dat wordt automatisch Gast.
2. Open in de portal de database **PortfolioDb → Query editor**, log in met de SQL-beheerder en voer uit:
   ```sql
   INSERT INTO AspNetUserRoles (UserId, RoleId)
   SELECT u.Id, r.Id FROM AspNetUsers u, AspNetRoles r
   WHERE u.Email = 'jouw-editor@voorbeeld.nl' AND r.Name = 'Editor';
   ```
   Doe hetzelfde met `'Admin'` voor een tweede account.
3. Log op de website opnieuw in.

## Kosten

Azure SQL valt binnen het gratis aanbod. Container Apps met 0 replicas valt grotendeels binnen de gratis maandelijkse hoeveelheid. De Container Registry (Basic) kost een paar euro per maand van het studententegoed. Verwijder na de beoordeling de hele resource group:

```bash
az group delete -n rg-portfolio
```

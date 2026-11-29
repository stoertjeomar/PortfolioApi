# PortfolioApi

Backend voor mijn portfoliosite (WPFW opdracht 3 en 4). Met deze API kun je **projecten** en **blogposts** aanmaken, opvragen, wijzigen en verwijderen (CRUD).

In opdracht 4 heb ik de API **beveiligd** met ASP.NET Core Identity (registreren, inloggen met een cookie, rollen) en **getest** met een apart xUnit-testproject.

## Overzicht

| Onderdeel | Keuze |
|---|---|
| .NET-versie | .NET 10 (`net10.0`) |
| API-stijl | Controllers (`[ApiController]`) |
| Codestructuur | Lagen: Controllers, Services en Data |
| Database | SQL Server (LocalDB) met EF Core |
| Database aanmaken | EF Core-migraties (`InitialCreate` en `AddIdentity`) |
| Authenticatie | ASP.NET Core Identity met `MapIdentityApi`, inloggen met een cookie |
| Autorisatie | Rollen `Editor` en `Admin`, policy `KanBewerken` (Editor of Admin) |
| Handmatig testen | Swagger UI (Swashbuckle.AspNetCore) |
| Automatisch testen | xUnit, integratietests via HTTP met `WebApplicationFactory` |

## Mappen

De hoofdmap is de **solutionmap**. Daarin staan twee projecten: de API en het testproject.

```
PortfolioApi/                  Hoofdmap (solutionmap)
  PortfolioApi.slnx            Solution met beide projecten
  README.md
  PortfolioApi/                De Web API
    Controllers/               Laag 3 (Presentation): ontvangt HTTP-requests en kiest het HTTP-resultaat
    Services/                  Laag 2 (Business Logic): de logica en de omzetting tussen entity en DTO
    Data/                      Laag 1 (Data Access): PortfolioDb (DbContext), DbSeeder en de migraties
    Models/                    Entities: Project, Blogpost en User (de Identity-gebruiker)
    DTOs/                      Wat de API ontvangt (Create/Update...Request) en terugstuurt (...Response)
    Program.cs                 Startpunt: services (DI), Identity, policies, Swagger en middleware
  PortfolioApi.Tests/          Het xUnit-testproject
    PortfolioApiFactory.cs     Start de API in de test, met een aparte testdatabase
    TestHulp.cs                Registreert een testgebruiker, geeft eventueel een rol en logt in
    ProjectsTests.cs           Tests voor de 5 project-routes
    BlogpostTests.cs           Tests voor de 5 blogpost-routes
    AuthTests.cs               Tests voor registreren en inloggen
```

## Endpoints

### CRUD-routes

| Methode | Route | Wie mag | Resultaat |
|---|---|---|---|
| GET | `/api/Projects` | Iedereen | 200 met alle projecten |
| GET | `/api/Projects/{id}` | Iedereen | 200, of 404 als het niet bestaat |
| POST | `/api/Projects` | Editor of Admin | 201, 400 bij foute invoer |
| PUT | `/api/Projects/{id}` | Editor of Admin | 204, 400 bij foute invoer, 404 als het niet bestaat |
| DELETE | `/api/Projects/{id}` | Editor of Admin | 204, of 404 als het niet bestaat |
| GET | `/api/Blogposts` | Iedereen | 200 met alle blogposts |
| GET | `/api/Blogposts/{id}` | Iedereen | 200, of 404 als het niet bestaat |
| POST | `/api/Blogposts` | Editor of Admin | 201, 400 bij foute invoer |
| PUT | `/api/Blogposts/{id}` | Editor of Admin | 204, 400 bij foute invoer, 404 als het niet bestaat |
| DELETE | `/api/Blogposts/{id}` | Editor of Admin | 204, of 404 als het niet bestaat |

Bij POST, PUT en DELETE geldt:

- **401 Unauthorized**: je bent niet ingelogd.
- **403 Forbidden**: je bent wel ingelogd, maar je hebt niet de rol Editor of Admin (je bent Gast).

### Registreren en inloggen

Deze routes komen van `MapIdentityApi<User>()` in `Program.cs`.

| Methode | Route | Wie mag | Resultaat |
|---|---|---|---|
| POST | `/register` | Iedereen | 200, of 400 bij een ongeldig e-mailadres of te zwak wachtwoord |
| POST | `/login?useCookies=true` | Iedereen | 200 en een authenticatiecookie, of 401 bij een fout wachtwoord |

`MapIdentityApi` maakt nog meer routes aan (zoals `/manage/info`). Die gebruik ik alleen in de tests, om te controleren dat de cookie werkt.

## SQL Server instellen

Ik gebruik **SQL Server LocalDB**. Die wordt mee geïnstalleerd met Visual Studio. Controleer of je hem hebt:

```
sqllocaldb info
```

Je moet dan `MSSQLLocalDB` zien.

De connection string staat in `PortfolioApi/appsettings.json` onder `ConnectionStrings:Portfolio`:

```
Server=(localdb)\MSSQLLocalDB;Database=PortfolioDb;Trusted_Connection=True;
```

LocalDB logt in met je Windows-account. Er staat dus geen wachtwoord in. Gebruik je een andere SQL Server, pas dan alleen deze connection string aan.

## Database aanmaken (migraties)

De database wordt gemaakt met **EF Core-migraties**. Die staan in `PortfolioApi/Data/Migrations`:

- `InitialCreate`: de tabellen `Projects` en `Blogposts`
- `AddIdentity`: de tabellen van Identity, zoals `AspNetUsers` (gebruikers), `AspNetRoles` (rollen) en `AspNetUserRoles` (welke gebruiker welke rol heeft)

1. Installeer de EF Core-tool (één keer):
   ```
   dotnet tool install --global dotnet-ef --version 10.0.14
   ```
2. Ga naar de map van de API:
   ```
   cd PortfolioApi
   ```
3. Voer de migraties uit. Dit maakt de database `PortfolioDb` met alle tabellen:
   ```
   dotnet ef database update
   ```

## Applicatie starten

Vanuit de hoofdmap:

```
cd PortfolioApi
dotnet run
```

Open daarna Swagger UI: http://localhost:5068/swagger

Bij het starten maakt de `DbSeeder` de rollen **Admin** en **Editor** aan, als ze nog niet bestaan. De seeder maakt geen gebruikers aan.

## Gebruikers en rollen

Er zijn drie soorten gebruikers:

| Soort | Hoe krijg je hem | Wat mag hij |
|---|---|---|
| Gast | Registreren via `/register` | Alles lezen (GET). Ingelogd, maar geen rol |
| Editor | Registreren en daarna de rol Editor toekennen | Lezen en schrijven (POST, PUT, DELETE) |
| Admin | Registreren en daarna de rol Admin toekennen | Lezen en schrijven (POST, PUT, DELETE) |

Via de publieke registratie krijgt een gebruiker **nooit** de rol Editor of Admin. Die rollen ken je lokaal en handmatig toe in de database.

### Een gewone gebruiker (Gast) maken

1. Start de API en open Swagger.
2. Doe `POST /register` met bijvoorbeeld:
   ```json
   { "email": "gast@voorbeeld.nl", "password": "<eigen wachtwoord>" }
   ```
   Het wachtwoord moet minimaal 6 tekens hebben, met een hoofdletter, een kleine letter, een cijfer en een speciaal teken.
3. Log in met `POST /login`. Zet `useCookies` op `true`. Swagger bewaart de cookie in je browser.

### Een Editor of Admin maken

1. Registreer eerst een gebruiker met `POST /register` (zie hierboven), bijvoorbeeld `editor@voorbeeld.nl` of `admin@voorbeeld.nl`.
2. Ken de rol toe met een SQL-query op de database `PortfolioDb`. Dat kan bijvoorbeeld in Visual Studio: **View → SQL Server Object Explorer → (localdb)\MSSQLLocalDB → Databases → PortfolioDb → rechtsklik → New Query**.

   Voor een **Editor**:
   ```sql
   INSERT INTO AspNetUserRoles (UserId, RoleId)
   SELECT u.Id, r.Id FROM AspNetUsers u, AspNetRoles r
   WHERE u.Email = 'editor@voorbeeld.nl' AND r.Name = 'Editor';
   ```

   Voor een **Admin**:
   ```sql
   INSERT INTO AspNetUserRoles (UserId, RoleId)
   SELECT u.Id, r.Id FROM AspNetUsers u, AspNetRoles r
   WHERE u.Email = 'admin@voorbeeld.nl' AND r.Name = 'Admin';
   ```
3. **Log daarna opnieuw in** met `POST /login?useCookies=true`.

**Waarom opnieuw inloggen?** De rollen van een gebruiker worden in de cookie gezet op het moment dat je inlogt. Een cookie van vóór de rolwijziging kent de nieuwe rol nog niet. Pas na opnieuw inloggen krijg je een cookie mét de rol Editor of Admin.

## Tests uitvoeren

Vanuit de **hoofdmap** (waar `PortfolioApi.slnx` staat):

```
dotnet test
```

- Het testproject `PortfolioApi.Tests` start de API in het geheugen met `WebApplicationFactory` en stuurt echte HTTP-requests, net als Swagger.
- De tests gebruiken de echte Identity-configuratie: ze registreren testgebruikers via `/register`, geven ze eventueel een rol en loggen in via `/login?useCookies=true`.
- De tests gebruiken een **aparte testdatabase**: `PortfolioApiTestDb` op LocalDB. Bij elke testrun wordt die database eerst weggegooid en opnieuw aangemaakt. Je gewone database `PortfolioDb` wordt niet aangeraakt.
- De testklassen draaien na elkaar en niet tegelijk (`DisableTestParallelization`), omdat ze dezelfde testdatabase gebruiken.

Wat er getest wordt:

- alle 10 CRUD-routes, met de statuscode én de teruggegeven gegevens
- het effect van POST, PUT en DELETE (daarna opnieuw ophalen met GET)
- 401 zonder login, 403 als Gast, en toegestaan schrijven als Editor én als Admin
- ongeldige invoer (400) en een onbekend id (404)
- registreren (ook: een nieuwe gebruiker krijgt geen rol) en inloggen (juist en fout wachtwoord)

## Geheimen

Er staan **geen wachtwoorden of sleutels** in deze repository:

- LocalDB logt in met je Windows-account (`Trusted_Connection=True`), dus de connection strings bevatten geen wachtwoord.
- Gebruikers en hun wachtwoorden maak je zelf lokaal aan via `/register`.
- De testgebruikers krijgen bij elke testrun een nieuw, willekeurig wachtwoord (`Guid.NewGuid()`).

## Gebruikte NuGet-pakketten

### API (`PortfolioApi`)

- `Microsoft.AspNetCore.Identity.EntityFrameworkCore`: Identity met EF Core (gebruikers, rollen, wachtwoorden)
- `Microsoft.EntityFrameworkCore.SqlServer`: EF Core-provider voor SQL Server
- `Microsoft.EntityFrameworkCore.Design`: nodig voor migraties
- `Microsoft.AspNetCore.OpenApi`: OpenAPI-document
- `Swashbuckle.AspNetCore`: Swagger UI
- `System.Security.Cryptography.Pkcs`: nieuwere versie, om een beveiligingswaarschuwing van een onderliggend pakket op te lossen

### Tests (`PortfolioApi.Tests`)

- `xunit` en `xunit.runner.visualstudio`: het testframework
- `Microsoft.NET.Test.Sdk`: nodig om tests te draaien met `dotnet test`
- `Microsoft.AspNetCore.Mvc.Testing`: `WebApplicationFactory`, om de API in de test op te starten
- `coverlet.collector`: voor code coverage (stond in het xUnit-sjabloon)

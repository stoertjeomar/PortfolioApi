# PortfolioApi

Mijn portfoliowebsite (WPFW opdracht 3, 4 en 5): een ASP.NET Core-API met een React-frontend. Je kunt **projecten** en **blogposts** bekijken, en als Editor of Admin ook aanmaken, wijzigen en verwijderen (CRUD).

- **Opdracht 3:** de API met projecten en blogposts in SQL Server.
- **Opdracht 4:** de API **beveiligd** met ASP.NET Core Identity (registreren, inloggen met een cookie, rollen) en **getest** met een apart xUnit-testproject.
- **Opdracht 5:** een **React-app** (Vite) in de map `frontend` die deze API gebruikt.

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
| Frontend | React 19 met Vite (JavaScript), React Router voor de pagina's |
| Koppeling frontend en API | Vite-proxy: alles wat met `/api` begint, gaat naar de API |

## Mappen

De hoofdmap is de **solutionmap**. Daarin staan de API, het testproject en de React-app.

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
  frontend/                    De React-app (Vite)
    vite.config.js             Instellingen van Vite, met de proxy naar de API
    index.html                 De enige HTML-pagina; React vult <div id="root">
    src/
      main.jsx                 Start React, met BrowserRouter en AuthProvider
      App.jsx                  Header met navigatie en aanmeldstatus, de routes en de footer
      index.css                De opmaak
      auth/AuthContext.jsx     Wie is ingelogd (ook na verversen), inloggen, uitloggen en canEdit
      pages/                   Hele pagina's, één per route
        ProjectsPage.jsx       Lijst met projecten, plus toevoegen, wijzigen en verwijderen
        ProjectPage.jsx        Detail van één project
        BlogpostsPage.jsx      Lijst met blogposts, plus toevoegen, wijzigen en verwijderen
        BlogpostPage.jsx       Detail van één blogpost
        LoginPage.jsx          Inlogformulier
        RegisterPage.jsx       Registratieformulier
      components/              Herbruikbare stukjes
        ProjectCard.jsx        Eén project in de lijst, met beheerknoppen voor Editor/Admin
        ProjectForm.jsx        Formulier voor een nieuw of gewijzigd project
        BlogpostCard.jsx       Eén blogpost in de lijst, met beheerknoppen voor Editor/Admin
        BlogpostForm.jsx       Formulier voor een nieuwe of gewijzigde blogpost
```

**Fetch per pagina.** Elke pagina doet zelf zijn `fetch` en haalt alleen de data op die hij nodig heeft: de lijstpagina alle projecten (`/api/projects`), de detailpagina alleen dat ene project (`/api/projects/5`). Eerst had ik één algemene fetch-functie voor alles. Op advies van mijn docent (feedback 07-12-2026) staat de fetch nu in de pagina's zelf, zodat per pagina duidelijk is welk verzoek er wordt gestuurd.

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

### Registreren, inloggen en uitloggen

Alle routes voor aanmelden staan onder **`/api/auth`**. Zo gaan ze ook via de Vite-proxy, en botsen ze niet met de React-pagina's `/login` en `/register`.

| Methode | Route | Waar in de code | Wie mag | Resultaat |
|---|---|---|---|---|
| POST | `/api/auth/register` | `MapIdentityApi` | Iedereen | 200, of 400 bij een ongeldig e-mailadres of te zwak wachtwoord |
| POST | `/api/auth/login?useCookies=true` | `MapIdentityApi` | Iedereen | 200 en een authenticatiecookie, of 401 bij een fout wachtwoord |
| GET | `/api/auth/me` | `AuthController` | Ingelogd (policy `Gast`) | 200 met `{ email, rollen }`, of 401 als je niet bent ingelogd |
| POST | `/api/auth/logout` | `AuthController` | Iedereen | 204, de cookie wordt verwijderd |

In `Program.cs` staat daarvoor `app.MapGroup("/api/auth").MapIdentityApi<User>();`. `MapIdentityApi` heeft geen route die de rollen teruggeeft en geen route om uit te loggen. Die twee heb ik zelf toegevoegd in `Controllers/AuthController.cs`. `MapIdentityApi` maakt nog meer routes aan (zoals `/api/auth/manage/info`). Die gebruik ik alleen in de tests.

### Pagina's in React

| Route in de browser | Pagina | Wat zie je |
|---|---|---|
| `/` en `/projects` | `ProjectsPage` | Alle projecten (en beheerknoppen voor Editor/Admin) |
| `/projects/:projectId` | `ProjectPage` | Eén project, of "bestaat niet" bij een onbekend id |
| `/blogposts` | `BlogpostsPage` | Alle blogposts (en beheerknoppen voor Editor/Admin) |
| `/blogposts/:blogpostId` | `BlogpostPage` | Eén blogpost, of "bestaat niet" bij een onbekend id |
| `/login` | `LoginPage` | Inloggen |
| `/register` | `RegisterPage` | Registreren (nieuw account = Gast) |
| alle andere adressen | – | "Pagina niet gevonden" |

Dit zijn **frontendroutes** (welke pagina je ziet). Ze zijn iets anders dan de API-routes onder `/api` (welke data je krijgt).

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

Je hebt **twee terminals** nodig: één voor de API en één voor React. Zorg eerst dat SQL Server LocalDB werkt en dat de migraties zijn uitgevoerd (zie hierboven).

**Terminal 1: de API.** Vanuit de hoofdmap:

```
cd PortfolioApi
dotnet run
```

De API draait op http://localhost:5068. Swagger UI: http://localhost:5068/swagger

Bij het starten maakt de `DbSeeder` de rollen **Admin** en **Editor** aan, als ze nog niet bestaan. De seeder maakt geen gebruikers aan.

**Terminal 2: React.** Je hebt Node.js nodig (versie 20.19 of nieuwer, of 22.12 of nieuwer). Vanuit de hoofdmap:

```
cd frontend
npm install
npm run dev
```

`npm install` hoeft alleen de eerste keer (of na een wijziging in `package.json`). Open daarna de website: **http://localhost:5173**

**Productiebuild.** Met `npm run build` (in de map `frontend`) bouwt Vite de website naar de map `dist`. Dat zijn gewone HTML-, CSS- en JavaScript-bestanden. `dist` staat in `frontend/.gitignore`, dus die map gaat niet mee in Git.

## Hoe frontend, API en database samenwerken

```
Browser (http://localhost:5173)
   │  React-pagina doet fetch("/api/projects")
   ▼
Vite-ontwikkelserver (poort 5173)
   │  proxy: alles wat met /api begint gaat door
   ▼
ASP.NET Core-API (poort 5068)
   │  UseAuthentication  → leest de Identity-cookie: WIE ben je?
   │  UseAuthorization   → [Authorize(Policy = "KanBewerken")]: MAG je dit?
   │  Controller → Service → PortfolioDb (EF Core)
   ▼
SQL Server LocalDB (database PortfolioDb)
```

- De proxy staat in `frontend/vite.config.js`: `'/api': 'http://localhost:5068'`. Voor de browser komen de website en de API daardoor van **hetzelfde adres** (localhost:5173). Er is dus geen CORS nodig, en de browser stuurt de login-cookie automatisch mee.
- **Een GET (projecten bekijken):** `ProjectsPage` doet in `useEffect` een `fetch("/api/projects")`. Vite stuurt het door naar de API. `ProjectsController.GetAll` vraagt via `ProjectService` de projecten op uit `PortfolioDb` (EF Core maakt er `SELECT ... FROM Projects` van). De API stuurt JSON terug, React bewaart die met `setProjects` en toont een `ProjectCard` per project.
- **Een schrijfactie (project toevoegen):** `ProjectForm` controleert de invoer en roept `saveProject` in `ProjectsPage` aan. Die doet `fetch("/api/projects", { method: "POST", ... })` met de gegevens als JSON. In de API leest **`UseAuthentication`** de cookie en herkent de gebruiker. **`UseAuthorization`** controleert met `[Authorize(Policy = "KanBewerken")]` of die Editor of Admin is (anders 401 of 403). `[ApiController]` controleert de invoer (anders 400). Daarna slaat `ProjectService` het project op met `SaveChangesAsync` (`INSERT INTO Projects`). React ververst de lijst.
- **Aanmeldstatus:** `AuthContext` vraagt bij het openen van de site, en dus ook na F5, `GET /api/auth/me` op. Bij 200 weet React het e-mailadres en de rollen. Bij 401 is niemand ingelogd. Geen rol betekent Gast. Alleen bij de rol Editor of Admin (`canEdit`) toont React de beheerknoppen. De **API controleert de rol daarnaast zelf** bij elke schrijfactie.

## Gebruikers en rollen

Er zijn drie soorten gebruikers:

| Soort | Hoe krijg je hem | Wat mag hij |
|---|---|---|
| Gast | Registreren op de website (`/register`) | Alles lezen (GET). Ingelogd, maar geen rol |
| Editor | Registreren en daarna de rol Editor toekennen | Lezen en schrijven (POST, PUT, DELETE) |
| Admin | Registreren en daarna de rol Admin toekennen | Lezen en schrijven (POST, PUT, DELETE) |

Via de publieke registratie krijgt een gebruiker **nooit** de rol Editor of Admin. Die rollen ken je lokaal en handmatig toe in de database.

### Een gewone gebruiker (Gast) maken

1. Start de API en React, en open http://localhost:5173.
2. Klik op **Registreren** en vul een e-mailadres en wachtwoord in. Het wachtwoord moet minimaal 6 tekens hebben, met een hoofdletter, een kleine letter, een cijfer en een speciaal teken.
3. Log in via **Inloggen**. In de header staat dan "Ingelogd als ... (Gast)".

Het kan ook in Swagger met `POST /api/auth/register` en daarna `POST /api/auth/login` met `useCookies` op `true`.

### Een Editor of Admin maken

1. Registreer eerst een gebruiker op de website (zie hierboven), bijvoorbeeld `editor@voorbeeld.nl` of `admin@voorbeeld.nl`.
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
3. **Log daarna opnieuw in** op de website. In de header staat dan "(Editor)" of "(Admin)", en je ziet de beheerknoppen.

**Waarom opnieuw inloggen?** De rollen van een gebruiker worden in de cookie gezet op het moment dat je inlogt. Een cookie van vóór de rolwijziging kent de nieuwe rol nog niet. Pas na opnieuw inloggen krijg je een cookie mét de rol Editor of Admin.

## Tests uitvoeren

Vanuit de **hoofdmap** (waar `PortfolioApi.slnx` staat):

```
dotnet test
```

Stop eerst de API (Ctrl + C) als die nog draait. Anders kan `dotnet test` het project niet opnieuw bouwen ("file is locked").

- Het testproject `PortfolioApi.Tests` start de API in het geheugen met `WebApplicationFactory` en stuurt echte HTTP-requests, net als Swagger.
- De tests gebruiken de echte Identity-configuratie: ze registreren testgebruikers via `/api/auth/register`, geven ze eventueel een rol en loggen in via `/api/auth/login?useCookies=true`.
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
- Gebruikers en hun wachtwoorden maak je zelf lokaal aan via de registratie.
- De testgebruikers krijgen bij elke testrun een nieuw, willekeurig wachtwoord (`Guid.NewGuid()`).
- **React bewaart geen wachtwoorden, tokens of sleutels**, ook niet in `localStorage`. De login zit in een **HttpOnly-cookie** die de browser zelf beheert. JavaScript kan die cookie niet lezen. React vraagt alleen met `/api/auth/me` op wie er is ingelogd.

## Cookies en CSRF: aandachtspunten vóór deployment

Lokaal werkt alles via de Vite-proxy op `http://localhost`. Voordat de website online gaat (opdracht 6), vragen deze instellingen aandacht:

- **HTTPS en Secure.** Online moet alles via HTTPS lopen. De authenticatiecookie moet dan **Secure** zijn, zodat de browser hem alleen via HTTPS meestuurt. Lokaal is dat niet nodig, omdat de ontwikkelserver HTTP gebruikt.
- **HttpOnly.** De Identity-cookie is standaard HttpOnly. Dat moet zo blijven, zodat JavaScript (ook kwaadaardige code) de cookie niet kan uitlezen.
- **SameSite en hetzelfde adres.** Lokaal komen de website en de API via de proxy van hetzelfde adres. Online moet dat ook zo blijven, bijvoorbeeld met een webserver (zoals Nginx) die `/api` doorstuurt naar de API. Dan kan de cookie **SameSite=Lax** blijven. Staan frontend en API op verschillende domeinen, dan heb je `SameSite=None`, CORS met credentials en meer risico nodig.
- **De Vite-proxy werkt alleen tijdens het ontwikkelen** (`npm run dev`). In productie moet de webserver die de `dist`-bestanden aanbiedt, `/api` zelf doorsturen naar de API.
- **CSRF.** De browser stuurt de cookie automatisch mee bij elk verzoek naar de site. Een andere website zou daardoor een schrijfactie kunnen uitlokken met de cookie van een ingelogde gebruiker (cross-site request forgery). SameSite beperkt dat al. Vóór deployment voeg ik een **antiforgery-token** toe: React vraagt een token op bij de API en stuurt het mee in een header (bijvoorbeeld `X-CSRF-TOKEN`) bij POST, PUT en DELETE, en de API controleert dat token. Dit zit nog niet in deze versie. De login- en rolcontrole blijven daarnaast nodig.
- **Geheimen in configuratie.** Online heeft de database wel een wachtwoord. Die connection string zet ik in omgevingsvariabelen of secrets, niet in `appsettings.json` of in Git.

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

### Frontend (`frontend`, npm)

- `react` en `react-dom`: React zelf
- `react-router`: navigeren tussen pagina's (`Routes`, `Route`, `Link`, `useParams`, `useNavigate`)
- `vite` en `@vitejs/plugin-react`: de ontwikkelserver, de proxy en de productiebuild
- `oxlint`: controleert de code op fouten (gekozen bij het aanmaken van het Vite-project)

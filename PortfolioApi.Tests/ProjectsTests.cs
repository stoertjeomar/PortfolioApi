using System.Net;
using System.Net.Http.Json;

public class ProjectsTests : IClassFixture<PortfolioApiFactory>
{
    private readonly PortfolioApiFactory _factory;

    public ProjectsTests(PortfolioApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetById_OnbekendId_Geeft404()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/projects/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }


    // Een geldig project om mee te testen
    private static CreateProjectRequest GeldigProject(string titel)
    {
        return new CreateProjectRequest
        {
            Titel = titel,
            Beschrijving = "Testbeschrijving",
            Categorie = "Test",
            GitHubUrl = "https://github.com/test/test",
            Datum = new DateTime(2026, 1, 1)
        };
    }

    [Fact]
    public async Task Create_ZonderLogin_Geeft401()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", GeldigProject("Mag niet"));

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_AlsGast_Geeft403()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, null);

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", GeldigProject("Mag ook niet"));

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("Editor")]
    [InlineData("Admin")]
    public async Task Create_AlsEditorOfAdmin_Geeft201EnIsOpgeslagen(string rol)
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, rol);
        var nieuwProject = GeldigProject("Project van " + rol);

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", nieuwProject);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var aangemaakt = await response.Content.ReadFromJsonAsync<ProjectResponse>();
        Assert.Equal(nieuwProject.Titel, aangemaakt!.Titel);

        // Effect: het project is echt opgeslagen (opnieuw ophalen met GET)
        var getResponse = await client.GetAsync($"/api/projects/{aangemaakt.Id}");
        var opgehaald = await getResponse.Content.ReadFromJsonAsync<ProjectResponse>();
        Assert.Equal(nieuwProject.Titel, opgehaald!.Titel);
    }

    [Fact]
    public async Task Create_OngeldigeInvoer_Geeft400()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var ongeldig = GeldigProject("");     // lege titel mag niet ([Required])
        ongeldig.GitHubUrl = "geen-url";       // geen geldige URL ([Url])

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", ongeldig);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }





    // Maakt een project aan via de API (voor in Arrange)
    private static async Task<ProjectResponse> MaakProjectAan(HttpClient client, string titel)
    {
        var response = await client.PostAsJsonAsync("/api/projects", GeldigProject(titel));
        response.EnsureSuccessStatusCode();
        var project = await response.Content.ReadFromJsonAsync<ProjectResponse>();
        return project!;
    }

    [Fact]
    public async Task GetAll_ZonderLogin_Geeft200EnBevatProject()
    {
        // Arrange
        var editor = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        await MaakProjectAan(editor, "Zichtbaar voor iedereen");
        var bezoeker = _factory.CreateClient();   // niet ingelogd

        // Act
        var response = await bezoeker.GetAsync("/api/projects");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var lijst = await response.Content.ReadFromJsonAsync<List<ProjectResponse>>();
        Assert.Contains(lijst!, p => p.Titel == "Zichtbaar voor iedereen");
    }

    [Fact]
    public async Task GetById_BestaandId_Geeft200EnJuisteData()
    {
        // Arrange
        var editor = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var project = await MaakProjectAan(editor, "Mijn testproject");
        var bezoeker = _factory.CreateClient();

        // Act
        var response = await bezoeker.GetAsync($"/api/projects/{project.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var opgehaald = await response.Content.ReadFromJsonAsync<ProjectResponse>();
        Assert.Equal("Mijn testproject", opgehaald!.Titel);
    }




    // Een geldige wijziging om mee te testen
    private static UpdateProjectRequest GeldigeWijziging(string titel)
    {
        return new UpdateProjectRequest
        {
            Titel = titel,
            Beschrijving = "Aangepaste beschrijving",
            Categorie = "Test",
            GitHubUrl = "https://github.com/test/test",
            Datum = new DateTime(2026, 2, 1)
        };
    }

    [Fact]
    public async Task Update_AlsEditor_Geeft204EnIsGewijzigd()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var project = await MaakProjectAan(client, "Oude titel");

        // Act
        var response = await client.PutAsJsonAsync($"/api/projects/{project.Id}", GeldigeWijziging("Nieuwe titel"));

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Effect: GET geeft nu de nieuwe titel
        var opgehaald = await client.GetFromJsonAsync<ProjectResponse>($"/api/projects/{project.Id}");
        Assert.Equal("Nieuwe titel", opgehaald!.Titel);
    }

    [Fact]
    public async Task Update_OnbekendId_Geeft404()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Editor");

        // Act
        var response = await client.PutAsJsonAsync("/api/projects/999999", GeldigeWijziging("Bestaat niet"));

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_AlsAdmin_Geeft204EnIsVerwijderd()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Admin");
        var project = await MaakProjectAan(client, "Wordt verwijderd");

        // Act
        var response = await client.DeleteAsync($"/api/projects/{project.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Effect: het project bestaat niet meer
        var getResponse = await client.GetAsync($"/api/projects/{project.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task Delete_OnbekendId_Geeft404()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Admin");

        // Act
        var response = await client.DeleteAsync("/api/projects/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

}
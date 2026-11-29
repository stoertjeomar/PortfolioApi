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



}
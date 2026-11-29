using System.Net;
using System.Net.Http.Json;

public class BlogpostTests : IClassFixture<PortfolioApiFactory>
{
    private readonly PortfolioApiFactory _factory;

    public BlogpostTests(PortfolioApiFactory factory)
    {
        _factory = factory;
    }


    private static CreateBlogpostRequest GeldigeBlogPost(string titel)
    {
        return new CreateBlogpostRequest
        {
            Titel = titel,
            Inhoud = "Testinhoud",
            Publicatiedatum = new DateTime(2026, 1, 1)
        };
    }

    private static UpdateBlogpostRequest GeldigeWijzigingBlogPost(string titel)
    {
        return new UpdateBlogpostRequest
        {
            Titel = titel,
            Inhoud = "Testinhoud",
            Publicatiedatum = new DateTime(2026, 1, 1)
        };
    }

    private static async Task<BlogpostResponse> MaakBlogpostAan(HttpClient client, string titel)
    {
        var response = await client.PostAsJsonAsync("/api/blogposts", GeldigeBlogPost(titel));
        response.EnsureSuccessStatusCode();
        var blogpost = await response.Content.ReadFromJsonAsync<BlogpostResponse>();
        return blogpost!;
    }


    [Fact]
    public async Task GetAll_ZonderLogin_Geeft200enBevatBlogpost()
    {
        // Arrange
        var editor = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        await MaakBlogpostAan(editor, "Zichtbaar voor iedereen");
        var bezoeker = _factory.CreateClient();   // niet ingelogd

        // Act
        var response = await bezoeker.GetAsync("/api/blogposts");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var lijst = await response.Content.ReadFromJsonAsync<List<BlogpostResponse>>();
        Assert.Contains(lijst!, p => p.Titel == "Zichtbaar voor iedereen");
    }

    [Fact]
    public async Task GetById_BestaandId_Geeft200EnJuisteData()
    {
        // Arrange
        var editor = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var blogpost = await MaakBlogpostAan(editor, "Mijn testblogpost");
        var bezoeker = _factory.CreateClient();

        // Act
        var response = await bezoeker.GetAsync($"/api/blogposts/{blogpost.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var blogpostResponse = await response.Content.ReadFromJsonAsync<BlogpostResponse>();
        Assert.Equal(blogpost.Id, blogpostResponse!.Id);
        Assert.Equal("Mijn testblogpost", blogpostResponse.Titel);
    }

    [Fact]
    public async Task GetById_OnbekendId_Geeft404()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/blogposts/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Create_ZonderLogin_Geeft401()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", GeldigeBlogPost("Mag niet"));

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_AlsGast_Geeft403()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, null);
        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", GeldigeBlogPost("Mag niet"));
        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("Editor")]
    [InlineData("Admin")]
    public async Task CreateAlsEditor_OfAdmin_Geeft201EnIsOpgeslagen(string rol)
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, rol);
        var nieuwBlogpost = GeldigeBlogPost("Blogpost van " + rol);

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", nieuwBlogpost);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var aangemaakt = await response.Content.ReadFromJsonAsync<BlogpostResponse>();
        Assert.Equal(nieuwBlogpost.Titel, aangemaakt!.Titel);

        // Effect: het blogpost is ook echt opgeslagen
        var getResponse = await client.GetAsync($"/api/blogposts/{aangemaakt.Id}");
        var opgehaald = await getResponse.Content.ReadFromJsonAsync<BlogpostResponse>();
        Assert.Equal(nieuwBlogpost.Titel, opgehaald!.Titel);
    }

    [Fact]
    public async Task Create_OngeldigeInvoer_Geeft400()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var ongeldig = GeldigeBlogPost("");     // lege titel mag niet 


        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", ongeldig);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_AlsAdmin_geeft204EnIsGewijzigd()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Admin");
        var blogpost = await MaakBlogpostAan(client, "Oude titel");

        // Act
        var response = await client.PutAsJsonAsync($"/api/blogposts/{blogpost.Id}", GeldigeWijzigingBlogPost("Nieuwe titel"));

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var opgehaald = await client.GetFromJsonAsync<BlogpostResponse>($"/api/blogposts/{blogpost.Id}");
        Assert.Equal("Nieuwe titel", opgehaald!.Titel);
    }

    [Fact]
    public async Task Update_OnbekendId_geeft404()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Admin");

        // Act
        var response = await client.PutAsJsonAsync($"/api/blogposts/999999", GeldigeWijzigingBlogPost("bestaat niet"));

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_AlsEditor_Geeft204EnIsVerwijderd()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Editor");
        var blogpost = await MaakBlogpostAan(client, "Wordt verwijderd");

        // Act
        var response = await client.DeleteAsync($"/api/blogposts/{blogpost.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Effect: het blogpost bestaat niet meer
        var getResponse = await client.GetAsync($"/api/blogposts/{blogpost.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task Delete_OnbekendId_Geeft404()
    {
        // Arrange
        var client = await TestHulp.MaakIngelogdeClient(_factory, "Admin");

        // Act
        var response = await client.DeleteAsync($"/api/blogposts/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
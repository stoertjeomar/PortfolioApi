using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

public class AuthTests : IClassFixture<PortfolioApiFactory>
{
    private readonly PortfolioApiFactory _factory;

    public AuthTests(PortfolioApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Register_GeldigeGegevens_Geeft200EnGeenRol()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.nl";
        var wachtwoord = "Aa1!" + Guid.NewGuid();

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", new { email, password = wachtwoord });

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Effect: de gebruiker staat in de database, en heeft GEEN Editor- of Admin-rol
        using var scope = _factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var user = await userManager.FindByEmailAsync(email);
        Assert.NotNull(user);
        var rollen = await userManager.GetRolesAsync(user!);
        Assert.Empty(rollen);
    }

    [Fact]
    public async Task Register_ZwakWachtwoord_Geeft400()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.nl";

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", new { email, password = "123" });

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_JuisteGegevens_Geeft200EnCookie()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.nl";
        var wachtwoord = "Aa1!" + Guid.NewGuid();
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = wachtwoord });

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login?useCookies=true", new { email, password = wachtwoord });

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.Contains("Set-Cookie"));

        // Effect: met de cookie ben je echt ingelogd
        var info = await client.GetAsync("/api/auth/manage/info");
        Assert.Equal(HttpStatusCode.OK, info.StatusCode);
    }

    [Fact]
    public async Task Login_FoutWachtwoord_Geeft401()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.nl";
        var wachtwoord = "Aa1!" + Guid.NewGuid();
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = wachtwoord });

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login?useCookies=true", new { email, password = "FoutWachtwoord1!" });

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
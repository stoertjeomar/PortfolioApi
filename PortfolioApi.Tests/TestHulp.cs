using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

public static class TestHulp
{
    // Maakt een nieuwe gebruiker, geeft hem (als dat moet) een rol, en logt in.
    // rol = null betekent: gewone gebruiker (Gast)
    public static async Task<HttpClient> MaakIngelogdeClient(PortfolioApiFactory factory, string? rol)
    {
        var client = factory.CreateClient();

        // Elke keer een nieuw e-mailadres en wachtwoord
        var email = $"{Guid.NewGuid()}@test.nl";
        var wachtwoord = "Aa1!" + Guid.NewGuid();

        // 1. Registreren
        var registerResponse = await client.PostAsJsonAsync("/register", new { email, password = wachtwoord });
        registerResponse.EnsureSuccessStatusCode();

        // 2. Rol geven (hetzelfde als jouw SQL INSERT, maar dan in code)
        if (rol != null)
        {
            using var scope = factory.Services.CreateScope();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var user = await userManager.FindByEmailAsync(email);
            await userManager.AddToRoleAsync(user!, rol);
        }

        // 3. Inloggen met een cookie (NA het geven van de rol)
        var loginResponse = await client.PostAsJsonAsync("/login?useCookies=true", new { email, password = wachtwoord });
        loginResponse.EnsureSuccessStatusCode();

        return client;
    }
}
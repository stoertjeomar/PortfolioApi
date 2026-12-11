using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

public static class TestHulp
{
    // rol = null betekent: gewone gebruiker (Gast)
    public static async Task<HttpClient> MaakIngelogdeClient(PortfolioApiFactory factory, string? rol)
    {
        var client = factory.CreateClient();

        // Elke keer een nieuw e-mailadres en wachtwoord
        var email = $"{Guid.NewGuid()}@test.nl";
        var wachtwoord = "Aa1!" + Guid.NewGuid();

        //  Registreren
        var registerResponse = await client.PostAsJsonAsync("/api/auth/register", new { email, password = wachtwoord });
        registerResponse.EnsureSuccessStatusCode();

        //  Rol geven 
        if (rol != null)
        {
            using var scope = factory.Services.CreateScope();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var user = await userManager.FindByEmailAsync(email);
            await userManager.AddToRoleAsync(user!, rol);
        }

        //  Inloggen met een cookie 
        var loginResponse = await client.PostAsJsonAsync("/api/auth/login?useCookies=true", new { email, password = wachtwoord });
        loginResponse.EnsureSuccessStatusCode();

                //  CSRF-token ophalen en bij elk verzoek meesturen
        var csrf = await client.GetFromJsonAsync<CsrfResponse>("/api/security/csrf");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", csrf!.token);

        return client;
    }
} 

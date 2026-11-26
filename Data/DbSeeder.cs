using Microsoft.AspNetCore.Identity;
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<User>>();

        var roleManager = scope.ServiceProvider
            .GetRequiredService<RoleManager<IdentityRole>>();

        // const string adminRoleName = "Admin";
        // const string editorRoleName = "Editor"; // array maken hiervan
        // const string gastRoleName = "Gast";
        // if (!await roleManager.RoleExistsAsync(adminRoleName))// loop van maken door array
        // {
        //     await roleManager.CreateAsync(new IdentityRole(adminRoleName));
        // }
        // if (!await roleManager.RoleExistsAsync(editorRoleName))
        // {
        //     await roleManager.CreateAsync(new IdentityRole(editorRoleName));
        // }
        // if (!await roleManager.RoleExistsAsync(gastRoleName))
        // {
        //     await roleManager.CreateAsync(new IdentityRole(gastRoleName));
        // }

        string[] roleNames = ["Admin", "Editor", "Guest"];

        foreach (var role in roleNames)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
            //Melding dat role al bestaat
        }


        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var adminpassword = config["Seed:AdminPassword"];
        var editorpassword = config["Seed:EditorPassword"];
        // var adminUser = await userManager.FindByEmailAsync("admin@mail.com");
        // if (adminUser == null)
        // {
        //     adminUser = new User
        //     {
        //         UserName = "admin@mail.com",
        //         Email = "admin@mail.com",
        //         EmailConfirmed = true
        //     };
        //     await userManager.CreateAsync(adminUser, adminpassword);
        // }
        // if (!await userManager.IsInRoleAsync(adminUser, adminRoleName))
        // {
        //     await userManager.AddToRoleAsync(adminUser, adminRoleName);//
        // }
        // var editorUser = await userManager.FindByEmailAsync("editor@mail.com");
        // if (editorUser == null)
        // {
        //     editorUser = new User
        //     {
        //         UserName = "editor@mail.com",
        //         Email = "editor@mail.com",
        //         EmailConfirmed = true
        //     };
        //     await userManager.CreateAsync(editorUser, editorpassword);
        // }
        // if (!await userManager.IsInRoleAsync(editorUser, editorRoleName))
        // {
        //     await userManager.AddToRoleAsync(editorUser, editorRoleName);
        // }

    }
}

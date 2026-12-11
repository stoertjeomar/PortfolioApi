using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
[assembly: CollectionBehavior(DisableTestParallelization = true)]
public class PortfolioApiFactory : WebApplicationFactory<Program>
{
    
    private static readonly string TestDb =
        Environment.GetEnvironmentVariable("TEST_DB")
        ?? "Server=(localdb)\\mssqllocaldb;Database=PortfolioApiTestDb;Trusted_Connection=True;";    public PortfolioApiFactory()
    {
        var options = new DbContextOptionsBuilder<PortfolioDb>().UseSqlServer(TestDb).Options;
        using var db = new PortfolioDb(options);

        db.Database.EnsureDeleted();
        db.Database.EnsureCreated();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Portfolio", TestDb);
    }
}


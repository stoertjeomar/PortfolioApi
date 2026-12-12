using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
public class PortfolioDb : IdentityDbContext<User>, IDataProtectionKeyContext{
    public PortfolioDb(DbContextOptions<PortfolioDb> options) : base(options)
    {
    }

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Blogpost> Blogposts => Set<Blogpost>();
        
        // Hier bewaart ASP.NET de sleutels voor cookies en CSRF-tokens
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
}

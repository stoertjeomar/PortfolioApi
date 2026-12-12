using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.DataProtection;

var builder = WebApplication.CreateBuilder(args);

// Controleert bij elke POST, PUT en DELETE of er een geldig CSRF-token is
builder.Services.AddControllersWithViews(options =>
    options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
builder.Services.AddOpenApi();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddDbContext<PortfolioDb>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("Portfolio"),
        sql => sql.EnableRetryOnFailure()));

builder.Services.AddScoped<ProjectService>();
builder.Services.AddScoped<BlogpostService>();

builder.Services.AddIdentityApiEndpoints<User>().AddRoles<IdentityRole>().AddEntityFrameworkStores<PortfolioDb>();
builder.Services.AddAuthentication();
builder.Services.AddAuthorizationBuilder()
.AddPolicy("KanBewerken", policy => policy.RequireRole("Editor", "Admin"))
.AddPolicy("Gast", policy => policy.RequireAuthenticatedUser());

// Lokaal (Development) mag http, online alleen https
var cookieSecure = builder.Environment.IsDevelopment()
    ? CookieSecurePolicy.SameAsRequest
    : CookieSecurePolicy.Always;

// Login-cookie: niet leesbaar voor JavaScript en online alleen via https
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = cookieSecure;
    options.Cookie.SameSite = SameSiteMode.Lax;
});

// CSRF-bescherming: React stuurt het token mee in een header
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = cookieSecure;
    options.Cookie.SameSite = SameSiteMode.Lax;
});

// Sleutels in de database, zodat inloggen blijft werken na een nieuwe versie
builder.Services.AddDataProtection()
    .SetApplicationName("PortfolioApi")
    .PersistKeysToDbContext<PortfolioDb>();
    
var app = builder.Build();
await DbSeeder.SeedAsync(app.Services);
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwagger();
    app.UseSwaggerUI();

}
app.MapGroup("/api/auth").MapIdentityApi<User>();
app.UseHttpsRedirection();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

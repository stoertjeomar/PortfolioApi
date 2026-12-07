// Wat GET /api/auth/me terugstuurt: wie is ingelogd en welke rollen
public record MeResponse(string Email, List<string> Rollen);
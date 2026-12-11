using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;

[Route("api/security")]
[ApiController]
public class SecurityController : ControllerBase
{
    private readonly IAntiforgery _antiforgery;

    public SecurityController(IAntiforgery antiforgery)
    {
        _antiforgery = antiforgery;
    }

    // GET: api/security/csrf, geeft een nieuw CSRF-token
    [HttpGet("csrf")]
    public ActionResult<CsrfResponse> Csrf()
    {
        var tokens = _antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new CsrfResponse(tokens.RequestToken!));
    }
}
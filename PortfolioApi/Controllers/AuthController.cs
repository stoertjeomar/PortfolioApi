using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

[Route("api/auth")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly SignInManager<User> _signInManager;

    public AuthController(SignInManager<User> signInManager)
    {
        _signInManager = signInManager;
    }

    // GET: api/auth/me
    [Authorize(Policy = "Gast")]
    [HttpGet("me")]
    public ActionResult<MeResponse> Me()
    {
        var email = User.Identity!.Name!;
        var rollen = User.FindAll(ClaimTypes.Role).Select(claim => claim.Value).ToList();
        return Ok(new MeResponse(email, rollen));
    }

    // POST: api/auth/logout
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return NoContent();
    }
}
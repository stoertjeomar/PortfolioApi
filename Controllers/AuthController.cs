// using Microsoft.AspNetCore.Identity;
// using Microsoft.AspNetCore.Mvc;

// [Route("api/[controller]")]
// [ApiController]
// public class AuthController : ControllerBase
// {
//     private readonly UserManager<User> _userManager;
//     private readonly SignInManager<User> _singInManager;

//     public AuthController(UserManager<User> userManager, SignInManager<User> signInManager)
//     {
//         _userManager = userManager;
//         _singInManager = signInManager;
//     }

//     [HttpPost("register")]
//     public async Task<IActionResult> Register(RegisterRequest request)
//     {
//         var user = new User { UserName = request.Email, Email = request.Email };
//         var result = await _userManager.CreateAsync(user, request.Wachtwoord);
//         if (!result.Succeeded)
//         {
//             return BadRequest(result.Errors);
//         }
//         await _userManager.AddToRoleAsync(user, "Gast");
//         return Ok();
//     }

//     [HttpPost("login")]
//     public async Task<IActionResult> Login(LoginRequest request)
//     {
//         var result = await _singInManager.PasswordSignInAsync(request.Email, request.Wachtwoord, false, false);
//         if (!result.Succeeded)
//         {
//             return Unauthorized();
//         }
//         return Ok();
//     }
// }// in program.cs toevoegen map identity api 
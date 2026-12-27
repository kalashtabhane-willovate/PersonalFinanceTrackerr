using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FinanceTracker.Api.Data;
using FinanceTracker.Api.DTOs;
using FinanceTracker.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace FinanceTracker.Api.Controllers;
[Route("api/[controller]")]
public class AuthController(AppDbContext db, IConfiguration config) : BaseApiController
{
    private readonly PasswordHasher<User> hasher = new();
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(x => x.Email == email)) return Conflict(new { message = "An account with this email already exists." });
        var user = new User { FullName = request.FullName.Trim(), Email = email };
        user.PasswordHash = hasher.HashPassword(user, request.Password);
        db.Users.Add(user);
        foreach (var (name,type) in new[] {("Food","Expense"),("Shopping","Expense"),("Transport","Expense"),("Rent","Expense"),("Entertainment","Expense"),("Salary","Income"),("Freelance","Income"),("Other","Expense"),("Other income","Income")})
            user.Categories.Add(new Category { Name = name, Type = type });
        await db.SaveChangesAsync();
        return Ok(CreateToken(user));
    }
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(x => x.Email == request.Email.Trim().ToLowerInvariant());
        if (user is null || hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Invalid email or password." });
        return Ok(CreateToken(user));
    }
    private object CreateToken(User user)
    {
        var section = config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(section["Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddMinutes(double.Parse(section["ExpiryMinutes"] ?? "120"));
        var claims = new[] { new Claim(ClaimTypes.NameIdentifier,user.UserId.ToString()), new Claim(ClaimTypes.Name,user.FullName), new Claim(ClaimTypes.Email,user.Email) };
        var token = new JwtSecurityToken(section["Issuer"],section["Audience"],claims,expires:expires,signingCredentials:creds);
        return new { token = new JwtSecurityTokenHandler().WriteToken(token), expiresAt = expires, user = new { user.UserId, user.FullName, user.Email } };
    }
}

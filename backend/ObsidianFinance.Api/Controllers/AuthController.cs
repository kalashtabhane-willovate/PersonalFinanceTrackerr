using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;
using ObsidianFinance.Api.Services;

namespace ObsidianFinance.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : BaseApiController
{
    private readonly FinanceDbContext _db;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenService _tokenService;

    public AuthController(FinanceDbContext db, IPasswordHasher hasher, ITokenService tokenService)
    {
        _db = db;
        _hasher = hasher;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == normalizedEmail))
            return Conflict(new { message = "An account with this email already exists." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = _hasher.Hash(request.Password),
            Currency = string.IsNullOrWhiteSpace(request.Currency) ? "USD" : request.Currency.Trim().ToUpperInvariant(),
            LastLoginAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        if (request.SeedDemoData)
            await SeedService.SeedRichDemoDataAsync(_db, user.Id);
        else
            await SeedService.SeedDefaultCategoriesAsync(_db, user.Id);

        var token = _tokenService.GenerateToken(user);
        return StatusCode(201, new AuthResponse { Token = token, User = MapUser(user) });
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
        if (user == null || !_hasher.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        user.LastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var token = _tokenService.GenerateToken(user);
        return Ok(new AuthResponse { Token = token, User = MapUser(user) });
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound(new { message = "User not found." });
        return Ok(MapUser(user));
    }

    [HttpPut("profile")]
    public async Task<ActionResult<UserDto>> UpdateProfile(UpdateProfileRequest request)
    {
        var user = await _db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound(new { message = "User not found." });

        user.FullName = request.FullName.Trim();
        user.Currency = request.Currency.Trim().ToUpperInvariant();
        user.MonthlyIncomeTarget = request.MonthlyIncomeTarget;
        user.AccentPreference = string.IsNullOrWhiteSpace(request.AccentPreference) ? "violet" : request.AccentPreference.Trim().ToLowerInvariant();
        user.HideBalancesDefault = request.HideBalancesDefault;

        await _db.SaveChangesAsync();
        return Ok(MapUser(user));
    }

    [HttpPut("password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await _db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound(new { message = "User not found." });

        if (!_hasher.Verify(request.CurrentPassword, user.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = _hasher.Hash(request.NewPassword);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Password updated successfully." });
    }

    private static UserDto MapUser(User u) => new()
    {
        Id = u.Id,
        FullName = u.FullName,
        Email = u.Email,
        Currency = u.Currency,
        MonthlyIncomeTarget = u.MonthlyIncomeTarget,
        AccentPreference = u.AccentPreference,
        HideBalancesDefault = u.HideBalancesDefault,
        CreatedAt = u.CreatedAt,
        LastLoginAt = u.LastLoginAt
    };
}

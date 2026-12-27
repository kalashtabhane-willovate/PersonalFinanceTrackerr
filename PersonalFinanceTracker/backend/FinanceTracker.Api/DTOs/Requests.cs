using System.ComponentModel.DataAnnotations;

namespace FinanceTracker.Api.DTOs;
public record RegisterRequest([Required, MinLength(2), MaxLength(80)] string FullName, [Required, EmailAddress, MaxLength(254)] string Email, [Required, MinLength(8), MaxLength(100)] string Password);
public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record TransactionRequest([Required, MinLength(1), MaxLength(100)] string Title, [Range(0.01, 999999999)] decimal Amount, [Required] string Type, [Range(1, int.MaxValue)] int CategoryId, DateTime Date, [MaxLength(30)] string? PaymentMethod, [MaxLength(500)] string? Description);
public record CategoryRequest([Required, MinLength(1), MaxLength(50)] string Name, [Required] string Type);
public record BudgetRequest([Range(1, int.MaxValue)] int CategoryId, [Range(0.01, 999999999)] decimal MonthlyLimit, [Range(1,12)] int Month, [Range(2000,2100)] int Year);

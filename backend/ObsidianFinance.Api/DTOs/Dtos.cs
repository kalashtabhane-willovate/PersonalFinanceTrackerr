using System.ComponentModel.DataAnnotations;

namespace ObsidianFinance.Api.DTOs;

// Auth
public class RegisterRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6), MaxLength(128)]
    public string Password { get; set; } = string.Empty;

    [MaxLength(10)]
    public string Currency { get; set; } = "USD";

    public bool SeedDemoData { get; set; } = false;
}

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class UpdateProfileRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(10)]
    public string Currency { get; set; } = "USD";

    [Range(0, 100000000)]
    public decimal MonthlyIncomeTarget { get; set; }

    [MaxLength(32)]
    public string AccentPreference { get; set; } = "violet";

    public bool HideBalancesDefault { get; set; }
}

public class ChangePasswordRequest
{
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required, MinLength(6), MaxLength(128)]
    public string NewPassword { get; set; } = string.Empty;
}

public class UserDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Currency { get; set; } = "USD";
    public decimal MonthlyIncomeTarget { get; set; }
    public string AccentPreference { get; set; } = "violet";
    public bool HideBalancesDefault { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
}

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public UserDto User { get; set; } = new();
}

// Categories
public class CategoryRequest
{
    [Required, MaxLength(80)]
    public string Name { get; set; } = string.Empty;

    [Required, RegularExpression("^(income|expense)$")]
    public string Type { get; set; } = "expense";

    [MaxLength(20)]
    public string Color { get; set; } = "#8b5cf6";

    [MaxLength(40)]
    public string Icon { get; set; } = "tag";
}

// Transactions
public class TransactionRequest
{
    [Required]
    public int CategoryId { get; set; }

    [Required, MaxLength(160)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Merchant { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Notes { get; set; }

    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }

    [Required, RegularExpression("^(income|expense)$")]
    public string Type { get; set; } = "expense";

    [Required]
    public DateOnly Date { get; set; }

    [MaxLength(40)]
    public string PaymentMethod { get; set; } = "Card";

    [RegularExpression("^(completed|pending)$")]
    public string Status { get; set; } = "completed";

    public bool IsRecurring { get; set; }

    [MaxLength(200)]
    public string? Tags { get; set; }
}

// Budgets
public class BudgetRequest
{
    [Required]
    public int CategoryId { get; set; }

    [Range(0.01, 100000000)]
    public decimal MonthlyLimit { get; set; }

    [Range(1, 12)]
    public int Month { get; set; }

    [Range(2000, 2100)]
    public int Year { get; set; }

    [Range(10, 100)]
    public int AlertThreshold { get; set; } = 80;
}

public class CopyBudgetRequest
{
    [Range(1, 12)]
    public int TargetMonth { get; set; }

    [Range(2000, 2100)]
    public int TargetYear { get; set; }
}

// Savings Goals
public class SavingsGoalRequest
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Range(1, 100000000)]
    public decimal TargetAmount { get; set; }

    [Range(0, 100000000)]
    public decimal CurrentAmount { get; set; }

    public DateOnly? TargetDate { get; set; }

    [MaxLength(60)]
    public string Category { get; set; } = "General";

    [MaxLength(20)]
    public string Color { get; set; } = "#8b5cf6";

    [MaxLength(40)]
    public string Icon { get; set; } = "target";

    [Range(0, 100000000)]
    public decimal MonthlyContribution { get; set; }

    [MaxLength(400)]
    public string? Notes { get; set; }
}

public class ContributeGoalRequest
{
    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }

    public bool RecordTransaction { get; set; } = false;
}

// Recurring Payments
public class RecurringPaymentRequest
{
    public int? CategoryId { get; set; }

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }

    [Required, RegularExpression("^(income|expense)$")]
    public string Type { get; set; } = "expense";

    [Required, RegularExpression("^(weekly|biweekly|monthly|quarterly|yearly)$")]
    public string Frequency { get; set; } = "monthly";

    [Required]
    public DateOnly NextDueDate { get; set; }

    public bool AutoPay { get; set; }

    [RegularExpression("^(active|paused)$")]
    public string Status { get; set; } = "active";

    [MaxLength(40)]
    public string PaymentMethod { get; set; } = "Card";

    [MaxLength(400)]
    public string? Notes { get; set; }
}

// Debts
public class DebtRequest
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Lender { get; set; } = string.Empty;

    [Range(0.01, 100000000)]
    public decimal OriginalBalance { get; set; }

    [Range(0, 100000000)]
    public decimal CurrentBalance { get; set; }

    [Range(0, 100)]
    public decimal InterestRate { get; set; }

    [Range(0, 10000000)]
    public decimal MinimumPayment { get; set; }

    [Range(1, 31)]
    public int DueDay { get; set; } = 15;

    [MaxLength(40)]
    public string DebtType { get; set; } = "Credit Card";

    [MaxLength(400)]
    public string? Notes { get; set; }
}

public class DebtPaymentRequest
{
    [Range(0.01, 100000000)]
    public decimal Amount { get; set; }

    public bool RecordTransaction { get; set; } = true;
}

// Net Worth
public class NetWorthAccountRequest
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, RegularExpression("^(asset|liability)$")]
    public string AccountType { get; set; } = "asset";

    [Required, MaxLength(40)]
    public string Category { get; set; } = "Checking";

    [Range(0, 1000000000)]
    public decimal Balance { get; set; }

    [MaxLength(120)]
    public string Institution { get; set; } = string.Empty;

    [MaxLength(400)]
    public string? Notes { get; set; }
}

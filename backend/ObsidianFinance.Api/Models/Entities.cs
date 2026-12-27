namespace ObsidianFinance.Api.Models;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Currency { get; set; } = "USD";
    public decimal MonthlyIncomeTarget { get; set; } = 0;
    public string AccentPreference { get; set; } = "violet";
    public bool HideBalancesDefault { get; set; } = false;
    public string Role { get; set; } = "User";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastLoginAt { get; set; }

    public ICollection<Category> Categories { get; set; } = new List<Category>();
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
    public ICollection<Budget> Budgets { get; set; } = new List<Budget>();
    public ICollection<SavingsGoal> SavingsGoals { get; set; } = new List<SavingsGoal>();
    public ICollection<RecurringPayment> RecurringPayments { get; set; } = new List<RecurringPayment>();
    public ICollection<Debt> Debts { get; set; } = new List<Debt>();
    public ICollection<NetWorthAccount> NetWorthAccounts { get; set; } = new List<NetWorthAccount>();
    public ICollection<NetWorthSnapshot> NetWorthSnapshots { get; set; } = new List<NetWorthSnapshot>();
}

public class Category
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "expense"; // "income" | "expense"
    public string Color { get; set; } = "#8b5cf6";
    public string Icon { get; set; } = "tag";
    public bool IsDefault { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
    public ICollection<Budget> Budgets { get; set; } = new List<Budget>();
    public ICollection<RecurringPayment> RecurringPayments { get; set; } = new List<RecurringPayment>();
}

public class Transaction
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Merchant { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public decimal Amount { get; set; }
    public string Type { get; set; } = "expense"; // "income" | "expense"
    public DateOnly Date { get; set; }
    public string PaymentMethod { get; set; } = "Card"; // Card, Bank Transfer, Cash, UPI, Wallet
    public string Status { get; set; } = "completed"; // completed, pending
    public bool IsRecurring { get; set; } = false;
    public string? Tags { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Budget
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public decimal MonthlyLimit { get; set; }
    public int Month { get; set; }
    public int Year { get; set; }
    public int AlertThreshold { get; set; } = 80;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SavingsGoal
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Name { get; set; } = string.Empty;
    public decimal TargetAmount { get; set; }
    public decimal CurrentAmount { get; set; }
    public DateOnly? TargetDate { get; set; }
    public string Category { get; set; } = "General";
    public string Color { get; set; } = "#8b5cf6";
    public string Icon { get; set; } = "target";
    public decimal MonthlyContribution { get; set; } = 0;
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class RecurringPayment
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public int? CategoryId { get; set; }
    public Category? Category { get; set; }

    public string Name { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Type { get; set; } = "expense"; // "income" | "expense"
    public string Frequency { get; set; } = "monthly"; // weekly, biweekly, monthly, quarterly, yearly
    public DateOnly NextDueDate { get; set; }
    public DateOnly? LastPaidDate { get; set; }
    public bool AutoPay { get; set; } = false;
    public string Status { get; set; } = "active"; // active, paused
    public string PaymentMethod { get; set; } = "Card";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Debt
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Name { get; set; } = string.Empty;
    public string Lender { get; set; } = string.Empty;
    public decimal OriginalBalance { get; set; }
    public decimal CurrentBalance { get; set; }
    public decimal InterestRate { get; set; } // Annual percentage rate (APR)
    public decimal MinimumPayment { get; set; }
    public int DueDay { get; set; } = 15;
    public string DebtType { get; set; } = "Credit Card"; // Credit Card, Student Loan, Mortgage, Auto Loan, Personal Loan, Other
    public string Status { get; set; } = "active"; // active, paid_off
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class NetWorthAccount
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public string Name { get; set; } = string.Empty;
    public string AccountType { get; set; } = "asset"; // "asset" | "liability"
    public string Category { get; set; } = "Checking"; // Checking, Savings, Investment, Retirement, Real Estate, Crypto, Vehicle, Credit Card, Loan, Other
    public decimal Balance { get; set; }
    public string Institution { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
}

public class NetWorthSnapshot
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public int Month { get; set; }
    public int Year { get; set; }
    public decimal TotalAssets { get; set; }
    public decimal TotalLiabilities { get; set; }
    public decimal NetWorth { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
}

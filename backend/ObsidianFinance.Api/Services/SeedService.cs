using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Services;

public static class SeedService
{
    public static readonly (string Name, string Type, string Color, string Icon)[] DefaultCategories =
    {
        // Income
        ("Salary", "income", "#10b981", "briefcase"),
        ("Freelance", "income", "#06b6d4", "laptop"),
        ("Investments", "income", "#8b5cf6", "trending-up"),
        ("Bonus", "income", "#f59e0b", "award"),
        ("Refunds", "income", "#14b8a6", "rotate-ccw"),
        // Expense
        ("Housing & Rent", "expense", "#7c3aed", "home"),
        ("Groceries", "expense", "#10b981", "shopping-cart"),
        ("Dining & Coffee", "expense", "#f97316", "utensils"),
        ("Transportation", "expense", "#3b82f6", "car"),
        ("Utilities", "expense", "#eab308", "zap"),
        ("Subscriptions", "expense", "#ec4899", "repeat"),
        ("Healthcare", "expense", "#ef4444", "heart-pulse"),
        ("Shopping", "expense", "#a855f7", "shopping-bag"),
        ("Entertainment", "expense", "#06b6d4", "film"),
        ("Travel", "expense", "#6366f1", "plane"),
        ("Debt Payment", "expense", "#f43f5e", "credit-card"),
    };

    public static async Task SeedDefaultCategoriesAsync(FinanceDbContext db, int userId)
    {
        var existing = await db.Categories.Where(c => c.UserId == userId).Select(c => new { c.Name, c.Type }).ToListAsync();
        var set = existing.Select(x => $"{x.Type}:{x.Name.ToLowerInvariant()}").ToHashSet();

        foreach (var (name, type, color, icon) in DefaultCategories)
        {
            if (set.Contains($"{type}:{name.ToLowerInvariant()}")) continue;
            db.Categories.Add(new Category
            {
                UserId = userId,
                Name = name,
                Type = type,
                Color = color,
                Icon = icon,
                IsDefault = true
            });
        }
        await db.SaveChangesAsync();
    }

    public static async Task SeedRichDemoDataAsync(FinanceDbContext db, int userId)
    {
        await SeedDefaultCategoriesAsync(db, userId);

        // Avoid double-seeding if user already has transactions
        if (await db.Transactions.AnyAsync(t => t.UserId == userId))
            return;

        var cats = await db.Categories.Where(c => c.UserId == userId).ToListAsync();
        int CatId(string name, string type) =>
            cats.FirstOrDefault(c => c.Name == name && c.Type == type)?.Id
            ?? cats.First(c => c.Type == type).Id;

        var user = await db.Users.FirstAsync(u => u.Id == userId);
        if (user.MonthlyIncomeTarget <= 0) user.MonthlyIncomeTarget = 8500m;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var rng = new Random(42 + userId);

        var transactions = new List<Transaction>();

        // Generate 6 months of realistic cashflow history
        for (int mOffset = 5; mOffset >= 0; mOffset--)
        {
            var refMonth = today.AddMonths(-mOffset);
            var year = refMonth.Year;
            var month = refMonth.Month;
            var maxDay = mOffset == 0 ? Math.Min(today.Day, DateTime.DaysInMonth(year, month)) : DateTime.DaysInMonth(year, month);

            DateOnly SafeDate(int day) => new(year, month, Math.Clamp(day, 1, maxDay));

            // Income
            transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Salary", "income"), Title = "Monthly Salary", Merchant = "Acme Technologies", Amount = 6800m, Type = "income", Date = SafeDate(1), PaymentMethod = "Bank Transfer", IsRecurring = true });
            if (maxDay >= 15)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Freelance", "income"), Title = "UI Design Retainer", Merchant = "Northstar Studio", Amount = 1200m + rng.Next(0, 600), Type = "income", Date = SafeDate(15), PaymentMethod = "Bank Transfer" });
            if (mOffset % 2 == 0 && maxDay >= 20)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Investments", "income"), Title = "Dividend Payout", Merchant = "Vanguard ETF", Amount = 240m + rng.Next(0, 120), Type = "income", Date = SafeDate(20), PaymentMethod = "Bank Transfer" });
            if (mOffset == 2)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Bonus", "income"), Title = "Quarterly Performance Bonus", Merchant = "Acme Technologies", Amount = 1850m, Type = "income", Date = SafeDate(24), PaymentMethod = "Bank Transfer" });

            // Fixed Expenses
            transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Housing & Rent", "expense"), Title = "Apartment Rent", Merchant = "Skyline Residences", Amount = 1950m, Type = "expense", Date = SafeDate(2), PaymentMethod = "Bank Transfer", IsRecurring = true });
            if (maxDay >= 5)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Utilities", "expense"), Title = "Electricity & Water", Merchant = "Metro Power Co.", Amount = 135m + rng.Next(-15, 35), Type = "expense", Date = SafeDate(5), PaymentMethod = "Card", IsRecurring = true });
            if (maxDay >= 7)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Subscriptions", "expense"), Title = "Cloud & Streaming Bundle", Merchant = "Spotify / iCloud / Fiber", Amount = 112m, Type = "expense", Date = SafeDate(7), PaymentMethod = "Card", IsRecurring = true });

            // Variable Expenses
            var groceryDays = new[] { 3, 10, 17, 24 };
            foreach (var d in groceryDays.Where(x => x <= maxDay))
            {
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Groceries", "expense"), Title = "Weekly Groceries", Merchant = d % 2 == 0 ? "Whole Foods Market" : "Trader Joe's", Amount = Math.Round((decimal)(85 + rng.NextDouble() * 75), 2), Type = "expense", Date = SafeDate(d), PaymentMethod = "Card" });
            }

            var diningDays = new[] { 4, 9, 13, 19, 25 };
            foreach (var d in diningDays.Where(x => x <= maxDay))
            {
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Dining & Coffee", "expense"), Title = d % 2 == 0 ? "Dinner Out" : "Coffee & Pastries", Merchant = d % 2 == 0 ? "Kuro Ramen Bar" : "Blue Bottle Coffee", Amount = Math.Round((decimal)(18 + rng.NextDouble() * 68), 2), Type = "expense", Date = SafeDate(d), PaymentMethod = d % 3 == 0 ? "UPI" : "Card" });
            }

            if (maxDay >= 11)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Transportation", "expense"), Title = "Fuel & Transit Pass", Merchant = "Metro Transit / Shell", Amount = Math.Round((decimal)(95 + rng.NextDouble() * 60), 2), Type = "expense", Date = SafeDate(11), PaymentMethod = "Card" });
            if (maxDay >= 14)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Shopping", "expense"), Title = "Home & Tech Gear", Merchant = mOffset % 2 == 0 ? "Apple Store" : "Amazon", Amount = Math.Round((decimal)(75 + rng.NextDouble() * 240), 2), Type = "expense", Date = SafeDate(14), PaymentMethod = "Card" });
            if (maxDay >= 18)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Entertainment", "expense"), Title = "Cinema & Weekend Event", Merchant = "Alamo Drafthouse", Amount = Math.Round((decimal)(38 + rng.NextDouble() * 55), 2), Type = "expense", Date = SafeDate(18), PaymentMethod = "Wallet" });
            if (maxDay >= 21 && mOffset % 2 == 1)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Healthcare", "expense"), Title = "Dental & Pharmacy", Merchant = "CVS Health", Amount = Math.Round((decimal)(42 + rng.NextDouble() * 90), 2), Type = "expense", Date = SafeDate(21), PaymentMethod = "Card" });
            if (maxDay >= 22)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Debt Payment", "expense"), Title = "Student Loan Payment", Merchant = "SoFi Servicing", Amount = 420m, Type = "expense", Date = SafeDate(22), PaymentMethod = "Bank Transfer", IsRecurring = true });
            if (mOffset == 3 || mOffset == 1)
                transactions.Add(new Transaction { UserId = userId, CategoryId = CatId("Travel", "expense"), Title = "Weekend Flight & Hotel", Merchant = "Delta Air Lines", Amount = 460m + rng.Next(0, 220), Type = "expense", Date = SafeDate(16), PaymentMethod = "Card" });
        }

        db.Transactions.AddRange(transactions);

        // Budgets for current month
        var budgetDefs = new[]
        {
            ("Housing & Rent", 2000m),
            ("Groceries", 600m),
            ("Dining & Coffee", 350m),
            ("Transportation", 220m),
            ("Utilities", 180m),
            ("Subscriptions", 130m),
            ("Shopping", 400m),
            ("Entertainment", 180m),
        };
        foreach (var (name, limit) in budgetDefs)
        {
            db.Budgets.Add(new Budget
            {
                UserId = userId,
                CategoryId = CatId(name, "expense"),
                MonthlyLimit = limit,
                Month = today.Month,
                Year = today.Year,
                AlertThreshold = 80
            });
        }

        // Savings Goals
        db.SavingsGoals.AddRange(
            new SavingsGoal { UserId = userId, Name = "Emergency Reserve", TargetAmount = 25000m, CurrentAmount = 16400m, TargetDate = today.AddMonths(10), Category = "Safety", Color = "#10b981", Icon = "shield", MonthlyContribution = 850m, Notes = "6 months of essential living expenses" },
            new SavingsGoal { UserId = userId, Name = "Kyoto Autumn Trip", TargetAmount = 6500m, CurrentAmount = 4150m, TargetDate = today.AddMonths(7), Category = "Travel", Color = "#a855f7", Icon = "plane", MonthlyContribution = 400m, Notes = "Flights, ryokan stays & rail pass" },
            new SavingsGoal { UserId = userId, Name = "Home Down Payment", TargetAmount = 80000m, CurrentAmount = 28900m, TargetDate = today.AddMonths(36), Category = "Property", Color = "#6366f1", Icon = "home", MonthlyContribution = 1200m, Notes = "Target 20% down payment" },
            new SavingsGoal { UserId = userId, Name = "Studio Workstation", TargetAmount = 4200m, CurrentAmount = 3450m, TargetDate = today.AddMonths(2), Category = "Tech", Color = "#ec4899", Icon = "laptop", MonthlyContribution = 375m, Notes = "Upgrade display and audio setup" }
        );

        // Recurring Payments
        db.RecurringPayments.AddRange(
            new RecurringPayment { UserId = userId, CategoryId = CatId("Housing & Rent", "expense"), Name = "Apartment Rent", Amount = 1950m, Type = "expense", Frequency = "monthly", NextDueDate = today.AddDays(5), AutoPay = true, PaymentMethod = "Bank Transfer" },
            new RecurringPayment { UserId = userId, CategoryId = CatId("Utilities", "expense"), Name = "Fiber Gigabit Internet", Amount = 79m, Type = "expense", Frequency = "monthly", NextDueDate = today.AddDays(9), AutoPay = true, PaymentMethod = "Card" },
            new RecurringPayment { UserId = userId, CategoryId = CatId("Subscriptions", "expense"), Name = "Spotify Duo", Amount = 16.99m, Type = "expense", Frequency = "monthly", NextDueDate = today.AddDays(12), AutoPay = true, PaymentMethod = "Card" },
            new RecurringPayment { UserId = userId, CategoryId = CatId("Subscriptions", "expense"), Name = "Cloud Storage Pro", Amount = 9.99m, Type = "expense", Frequency = "monthly", NextDueDate = today.AddDays(14), AutoPay = true, PaymentMethod = "Card" },
            new RecurringPayment { UserId = userId, CategoryId = CatId("Debt Payment", "expense"), Name = "Auto Loan Installment", Amount = 385m, Type = "expense", Frequency = "monthly", NextDueDate = today.AddDays(18), AutoPay = false, PaymentMethod = "Bank Transfer" },
            new RecurringPayment { UserId = userId, CategoryId = CatId("Salary", "income"), Name = "Acme Payroll", Amount = 6800m, Type = "income", Frequency = "monthly", NextDueDate = today.AddDays(21), AutoPay = true, PaymentMethod = "Bank Transfer" }
        );

        // Debts
        db.Debts.AddRange(
            new Debt { UserId = userId, Name = "Sapphire Rewards Card", Lender = "Chase", OriginalBalance = 4800m, CurrentBalance = 1650m, InterestRate = 21.99m, MinimumPayment = 75m, DueDay = 14, DebtType = "Credit Card" },
            new Debt { UserId = userId, Name = "Federal Student Loan", Lender = "SoFi Servicing", OriginalBalance = 28000m, CurrentBalance = 14200m, InterestRate = 5.45m, MinimumPayment = 420m, DueDay = 22, DebtType = "Student Loan" },
            new Debt { UserId = userId, Name = "Hybrid SUV Financing", Lender = "Ally Financial", OriginalBalance = 22500m, CurrentBalance = 9800m, InterestRate = 6.20m, MinimumPayment = 385m, DueDay = 18, DebtType = "Auto Loan" }
        );

        // Net Worth Accounts
        db.NetWorthAccounts.AddRange(
            new NetWorthAccount { UserId = userId, Name = "Primary Checking", AccountType = "asset", Category = "Checking", Balance = 12450m, Institution = "Mercury Bank" },
            new NetWorthAccount { UserId = userId, Name = "High-Yield Savings", AccountType = "asset", Category = "Savings", Balance = 28600m, Institution = "Marcus by GS" },
            new NetWorthAccount { UserId = userId, Name = "Index Portfolio", AccountType = "asset", Category = "Investment", Balance = 64200m, Institution = "Vanguard" },
            new NetWorthAccount { UserId = userId, Name = "401(k) Retirement", AccountType = "asset", Category = "Retirement", Balance = 91500m, Institution = "Fidelity" },
            new NetWorthAccount { UserId = userId, Name = "Digital Assets", AccountType = "asset", Category = "Crypto", Balance = 8400m, Institution = "Hardware Vault" },
            new NetWorthAccount { UserId = userId, Name = "Credit Card Balance", AccountType = "liability", Category = "Credit Card", Balance = 1650m, Institution = "Chase" },
            new NetWorthAccount { UserId = userId, Name = "Student Loan Balance", AccountType = "liability", Category = "Loan", Balance = 14200m, Institution = "SoFi Servicing" },
            new NetWorthAccount { UserId = userId, Name = "Auto Loan Balance", AccountType = "liability", Category = "Loan", Balance = 9800m, Institution = "Ally Financial" }
        );

        // Historical Net Worth Snapshots (6 months)
        var snapshotBaseAssets = 184000m;
        var snapshotBaseLiab = 29400m;
        for (int i = 5; i >= 0; i--)
        {
            var d = today.AddMonths(-i);
            var assets = snapshotBaseAssets + (5 - i) * 4230m;
            var liab = snapshotBaseLiab - (5 - i) * 750m;
            db.NetWorthSnapshots.Add(new NetWorthSnapshot
            {
                UserId = userId,
                Month = d.Month,
                Year = d.Year,
                TotalAssets = assets,
                TotalLiabilities = liab,
                NetWorth = assets - liab,
                RecordedAt = DateTime.UtcNow.AddMonths(-i)
            });
        }

        await db.SaveChangesAsync();
    }
}

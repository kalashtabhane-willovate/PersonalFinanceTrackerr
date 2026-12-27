using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class ReportsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public ReportsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] DateOnly? from = null, [FromQuery] DateOnly? to = null)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var start = from ?? new DateOnly(today.Year, today.Month, 1);
        var end = to ?? today;

        var txs = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == CurrentUserId && t.Date >= start && t.Date <= end)
            .ToListAsync();

        var income = txs.Where(t => t.Type == "income").Sum(t => t.Amount);
        var expenses = txs.Where(t => t.Type == "expense").Sum(t => t.Amount);

        var incomeByCategory = txs.Where(t => t.Type == "income")
            .GroupBy(t => new { Name = t.Category?.Name ?? "Other", Color = t.Category?.Color ?? "#10b981" })
            .Select(g => new { name = g.Key.Name, color = g.Key.Color, amount = g.Sum(x => x.Amount), count = g.Count() })
            .OrderByDescending(x => x.amount).ToList();

        var expenseByCategory = txs.Where(t => t.Type == "expense")
            .GroupBy(t => new { Name = t.Category?.Name ?? "Other", Color = t.Category?.Color ?? "#8b5cf6" })
            .Select(g => new { name = g.Key.Name, color = g.Key.Color, amount = g.Sum(x => x.Amount), count = g.Count() })
            .OrderByDescending(x => x.amount).ToList();

        return Ok(new
        {
            from = start,
            to = end,
            totalIncome = income,
            totalExpense = expenses,
            net = income - expenses,
            savingsRate = income > 0 ? Math.Round((double)((income - expenses) / income) * 100, 1) : 0,
            transactionCount = txs.Count,
            incomeByCategory,
            expenseByCategory
        });
    }

    [HttpGet("calendar")]
    public async Task<IActionResult> GetCalendar([FromQuery] int? month = null, [FromQuery] int? year = null)
    {
        var now = DateTime.UtcNow;
        var m = month ?? now.Month;
        var y = year ?? now.Year;
        var daysInMonth = DateTime.DaysInMonth(y, m);
        var start = new DateOnly(y, m, 1);
        var end = new DateOnly(y, m, daysInMonth);

        var txs = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == CurrentUserId && t.Date >= start && t.Date <= end)
            .OrderBy(t => t.Date)
            .Select(t => new
            {
                id = t.Id,
                kind = "transaction",
                title = t.Title,
                amount = t.Amount,
                type = t.Type,
                date = t.Date,
                color = t.Category != null ? t.Category.Color : "#8b5cf6",
                categoryName = t.Category != null ? t.Category.Name : "General"
            })
            .ToListAsync();

        var recurring = await _db.RecurringPayments
            .Where(r => r.UserId == CurrentUserId && r.Status == "active" && r.NextDueDate >= start && r.NextDueDate <= end)
            .Select(r => new
            {
                id = r.Id,
                kind = "recurring",
                title = r.Name,
                amount = r.Amount,
                type = r.Type,
                date = r.NextDueDate,
                color = r.Type == "income" ? "#10b981" : "#ec4899",
                categoryName = r.Frequency
            })
            .ToListAsync();

        var debts = await _db.Debts
            .Where(d => d.UserId == CurrentUserId && d.Status == "active")
            .ToListAsync();

        var debtEvents = debts.Select(d => new
        {
            id = d.Id,
            kind = "debt_due",
            title = $"{d.Name} Due",
            amount = d.MinimumPayment,
            type = "expense",
            date = new DateOnly(y, m, Math.Clamp(d.DueDay, 1, daysInMonth)),
            color = "#f59e0b",
            categoryName = d.DebtType
        }).ToList();

        return Ok(new
        {
            month = m,
            year = y,
            daysInMonth,
            events = txs.Concat<object>(recurring).Concat(debtEvents).ToList()
        });
    }

    [HttpGet("insights")]
    public async Task<IActionResult> GetInsights()
    {
        var uid = CurrentUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var threeMonthsAgo = today.AddMonths(-3);

        var recentTxs = await _db.Transactions.Include(t => t.Category).Where(t => t.UserId == uid && t.Date >= threeMonthsAgo).ToListAsync();
        var income = recentTxs.Where(t => t.Type == "income").Sum(t => t.Amount);
        var expenses = recentTxs.Where(t => t.Type == "expense").Sum(t => t.Amount);
        var avgMonthlyExp = expenses / 3m;
        var savingsRate = income > 0 ? Math.Round((double)((income - expenses) / income) * 100, 1) : 0;

        var accounts = await _db.NetWorthAccounts.Where(a => a.UserId == uid).ToListAsync();
        var liquidCash = accounts.Where(a => a.AccountType == "asset" && (a.Category == "Checking" || a.Category == "Savings")).Sum(a => a.Balance);
        var emergencyRunway = avgMonthlyExp > 0 ? Math.Round((double)(liquidCash / avgMonthlyExp), 1) : 0;

        var debts = await _db.Debts.Where(d => d.UserId == uid && d.Status == "active").ToListAsync();
        var totalDebt = debts.Sum(d => d.CurrentBalance);
        var totalAssets = accounts.Where(a => a.AccountType == "asset").Sum(a => a.Balance);

        // Compute Financial Health Score (0-100)
        int score = 50;
        if (savingsRate >= 25) score += 20;
        else if (savingsRate >= 15) score += 12;
        else if (savingsRate >= 5) score += 5;
        else if (savingsRate < 0) score -= 15;

        if (emergencyRunway >= 6) score += 18;
        else if (emergencyRunway >= 3) score += 10;
        else if (emergencyRunway < 1 && avgMonthlyExp > 0) score -= 8;

        var debtRatio = totalAssets > 0 ? (double)(totalDebt / totalAssets) : (totalDebt > 0 ? 1 : 0);
        if (debtRatio < 0.15) score += 12;
        else if (debtRatio < 0.35) score += 6;
        else if (debtRatio > 0.6) score -= 10;

        score = Math.Clamp(score, 0, 100);

        var insights = new List<object>
        {
            new
            {
                category = "Savings Rate",
                severity = savingsRate >= 20 ? "positive" : savingsRate >= 10 ? "info" : "warning",
                title = $"{savingsRate}% 90-Day Savings Rate",
                description = savingsRate >= 20
                    ? "Your savings discipline exceeds the classic 20% target. Consider routing surplus cash into long-term index investments."
                    : "Aim to redirect an extra 5% of monthly income toward savings or high-APR debt payoff."
            },
            new
            {
                category = "Emergency Runway",
                severity = emergencyRunway >= 6 ? "positive" : emergencyRunway >= 3 ? "info" : "warning",
                title = $"{emergencyRunway} Months of Liquid Cash",
                description = emergencyRunway >= 6
                    ? "Your checking & savings cover 6+ months of average spending — strong resilience."
                    : "Target 3–6 months of essential expenses in liquid high-yield savings."
            }
        };

        var recurringMonthly = await _db.RecurringPayments
            .Where(r => r.UserId == uid && r.Status == "active" && r.Type == "expense" && r.Frequency == "monthly")
            .SumAsync(r => (decimal?)r.Amount) ?? 0m;

        var userCurrency = await _db.Users.Where(u => u.Id == uid).Select(u => u.Currency).FirstOrDefaultAsync() ?? "USD";
        string FmtMoney(decimal amt)
        {
            var sym = userCurrency switch { "EUR" => "€", "GBP" => "£", "INR" => "₹", "CAD" => "C$", "AUD" => "A$", _ => "$" };
            return $"{sym}{Math.Abs(amt):N0}";
        }

        if (recurringMonthly > 0 && avgMonthlyExp > 0)
        {
            var share = Math.Round((double)(recurringMonthly / avgMonthlyExp) * 100, 1);
            insights.Add(new
            {
                category = "Fixed Costs",
                severity = share <= 55 ? "info" : "warning",
                title = $"{share}% Committed to Monthly Bills",
                description = $"Recurring bills total {FmtMoney(recurringMonthly)}/month. Audit unused subscriptions annually to keep fixed overhead flexible."
            });
        }

        if (debts.Any())
        {
            var highestApr = debts.OrderByDescending(d => d.InterestRate).First();
            insights.Add(new
            {
                category = "Debt Optimization",
                severity = highestApr.InterestRate > 15 ? "alert" : "info",
                title = $"Target {highestApr.Name} First ({highestApr.InterestRate}% APR)",
                description = "Using the Avalanche method (highest APR first) saves the most interest compared to paying minimums alone."
            });
        }

        var topCat = recentTxs.Where(t => t.Type == "expense")
            .GroupBy(t => t.Category?.Name ?? "Other")
            .Select(g => new { Name = g.Key, Total = g.Sum(x => x.Amount) })
            .OrderByDescending(x => x.Total)
            .FirstOrDefault();

        if (topCat != null)
        {
            insights.Add(new
            {
                category = "Spending Driver",
                severity = "info",
                title = $"{topCat.Name} is Your Largest Expense",
                description = $"Over the past 90 days you spent {FmtMoney(topCat.Total)} in {topCat.Name}."
            });
        }

        return Ok(new
        {
            healthScore = score,
            healthLabel = score >= 80 ? "Excellent" : score >= 65 ? "Strong" : score >= 45 ? "Developing" : "Needs Attention",
            metrics = new
            {
                savingsRate90d = savingsRate,
                emergencyRunwayMonths = emergencyRunway,
                avgMonthlySpend = Math.Round(avgMonthlyExp, 2),
                liquidCash,
                totalDebt,
                debtToAssetRatio = Math.Round(debtRatio * 100, 1)
            },
            insights
        });
    }

    [HttpGet("export/csv")]
    public async Task<IActionResult> ExportFullReport([FromQuery] DateOnly? from = null, [FromQuery] DateOnly? to = null)
    {
        var query = _db.Transactions.Include(t => t.Category).Where(t => t.UserId == CurrentUserId);
        if (from.HasValue) query = query.Where(t => t.Date >= from.Value);
        if (to.HasValue) query = query.Where(t => t.Date <= to.Value);

        var rows = await query.OrderByDescending(t => t.Date).ToListAsync();
        var sb = new StringBuilder();
        sb.AppendLine("Date,Title,Merchant,Category,Type,Amount,PaymentMethod,Status,Recurring,Tags,Notes");
        foreach (var r in rows)
        {
            sb.AppendLine(string.Join(",",
                Csv(r.Date.ToString("yyyy-MM-dd")),
                Csv(r.Title),
                Csv(r.Merchant),
                Csv(r.Category?.Name ?? ""),
                Csv(r.Type),
                r.Amount.ToString("F2"),
                Csv(r.PaymentMethod),
                Csv(r.Status),
                r.IsRecurring ? "Yes" : "No",
                Csv(r.Tags ?? ""),
                Csv(r.Notes ?? "")
            ));
        }

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"obsidian-report-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    private static string Csv(string value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        if (value.StartsWith('=') || value.StartsWith('+') || value.StartsWith('-') || value.StartsWith('@'))
            value = "'" + value;
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n') || value.Contains('\r'))
            return $"\"{value.Replace("\"", "\"\"")}\"";
        return value;
    }
}

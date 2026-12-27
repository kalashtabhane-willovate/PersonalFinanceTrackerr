using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class DashboardController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public DashboardController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] int? month = null, [FromQuery] int? year = null)
    {
        var uid = CurrentUserId;
        var now = DateTime.UtcNow;
        var m = month ?? now.Month;
        var y = year ?? now.Year;
        var start = new DateOnly(y, m, 1);
        var end = new DateOnly(y, m, DateTime.DaysInMonth(y, m));
        var prevStart = start.AddMonths(-1);
        var prevEnd = start.AddDays(-1);

        var monthTxs = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == uid && t.Date >= start && t.Date <= end)
            .ToListAsync();

        var prevTxs = await _db.Transactions
            .Where(t => t.UserId == uid && t.Date >= prevStart && t.Date <= prevEnd)
            .ToListAsync();

        var income = monthTxs.Where(t => t.Type == "income").Sum(t => t.Amount);
        var expenses = monthTxs.Where(t => t.Type == "expense").Sum(t => t.Amount);
        var netCashflow = income - expenses;
        var savingsRate = income > 0 ? Math.Round((double)(netCashflow / income) * 100, 1) : 0;

        var prevIncome = prevTxs.Where(t => t.Type == "income").Sum(t => t.Amount);
        var prevExpenses = prevTxs.Where(t => t.Type == "expense").Sum(t => t.Amount);

        decimal PctChange(decimal curr, decimal prev) =>
            prev == 0 ? (curr > 0 ? 100 : 0) : Math.Round(((curr - prev) / prev) * 100, 1);

        // 6-month trend
        var trendStart = start.AddMonths(-5);
        var trendTxs = await _db.Transactions
            .Where(t => t.UserId == uid && t.Date >= trendStart && t.Date <= end)
            .ToListAsync();

        var cashflowTrend = new List<object>();
        for (int i = 5; i >= 0; i--)
        {
            var d = start.AddMonths(-i);
            var inc = trendTxs.Where(t => t.Date.Year == d.Year && t.Date.Month == d.Month && t.Type == "income").Sum(t => t.Amount);
            var exp = trendTxs.Where(t => t.Date.Year == d.Year && t.Date.Month == d.Month && t.Type == "expense").Sum(t => t.Amount);
            cashflowTrend.Add(new
            {
                label = d.ToString("MMM yy"),
                month = d.Month,
                year = d.Year,
                income = inc,
                expense = exp,
                net = inc - exp
            });
        }

        // Category breakdown
        var categoryBreakdown = monthTxs
            .Where(t => t.Type == "expense")
            .GroupBy(t => new { t.CategoryId, Name = t.Category?.Name ?? "Other", Color = t.Category?.Color ?? "#8b5cf6", Icon = t.Category?.Icon ?? "tag" })
            .Select(g => new
            {
                categoryId = g.Key.CategoryId,
                name = g.Key.Name,
                color = g.Key.Color,
                icon = g.Key.Icon,
                amount = g.Sum(x => x.Amount),
                count = g.Count(),
                percent = expenses > 0 ? Math.Round((double)(g.Sum(x => x.Amount) / expenses) * 100, 1) : 0
            })
            .OrderByDescending(x => x.amount)
            .ToList();

        // Budgets
        var budgets = await _db.Budgets
            .Include(b => b.Category)
            .Where(b => b.UserId == uid && b.Month == m && b.Year == y)
            .ToListAsync();

        var spentByCat = monthTxs
            .Where(t => t.Type == "expense")
            .GroupBy(t => t.CategoryId)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));

        var budgetItems = budgets.Select(b =>
        {
            var spent = spentByCat.TryGetValue(b.CategoryId, out var s) ? s : 0m;
            var pct = b.MonthlyLimit > 0 ? Math.Round((double)(spent / b.MonthlyLimit) * 100, 1) : 0;
            return new
            {
                b.Id,
                name = b.Category?.Name ?? "Category",
                color = b.Category?.Color ?? "#8b5cf6",
                limit = b.MonthlyLimit,
                spent,
                percentUsed = pct,
                status = pct >= 100 ? "exceeded" : pct >= b.AlertThreshold ? "warning" : "healthy"
            };
        }).OrderByDescending(b => b.percentUsed).Take(6).ToList();

        // Savings Goals
        var goals = await _db.SavingsGoals.Where(g => g.UserId == uid).OrderByDescending(g => g.CurrentAmount).Take(4).ToListAsync();
        var goalSummary = new
        {
            totalSaved = await _db.SavingsGoals.Where(g => g.UserId == uid).SumAsync(g => (decimal?)g.CurrentAmount) ?? 0m,
            totalTarget = await _db.SavingsGoals.Where(g => g.UserId == uid).SumAsync(g => (decimal?)g.TargetAmount) ?? 0m,
            items = goals.Select(g => new
            {
                g.Id,
                g.Name,
                g.CurrentAmount,
                g.TargetAmount,
                g.Color,
                percentComplete = g.TargetAmount > 0 ? Math.Min(100, Math.Round((double)(g.CurrentAmount / g.TargetAmount) * 100, 1)) : 0
            })
        };

        // Upcoming Recurring (next 30 days)
        var today = DateOnly.FromDateTime(now);
        var upcomingBills = await _db.RecurringPayments
            .Where(r => r.UserId == uid && r.Status == "active" && r.Type == "expense")
            .OrderBy(r => r.NextDueDate)
            .Take(5)
            .Select(r => new
            {
                r.Id,
                r.Name,
                r.Amount,
                r.NextDueDate,
                r.Frequency,
                r.AutoPay,
                daysUntilDue = r.NextDueDate.DayNumber - today.DayNumber
            })
            .ToListAsync();

        // Net Worth
        var accounts = await _db.NetWorthAccounts.Where(a => a.UserId == uid).ToListAsync();
        var totalAssets = accounts.Where(a => a.AccountType == "asset").Sum(a => a.Balance);
        var totalLiabilities = accounts.Where(a => a.AccountType == "liability").Sum(a => a.Balance);
        var netWorth = totalAssets - totalLiabilities;

        // Debts
        var activeDebts = await _db.Debts.Where(d => d.UserId == uid && d.Status == "active").ToListAsync();
        var totalDebt = activeDebts.Sum(d => d.CurrentBalance);

        // Recent Transactions
        var recentTransactions = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == uid)
            .OrderByDescending(t => t.Date)
            .ThenByDescending(t => t.Id)
            .Take(8)
            .Select(t => new
            {
                t.Id,
                t.Title,
                t.Merchant,
                t.Amount,
                t.Type,
                t.Date,
                t.PaymentMethod,
                categoryName = t.Category != null ? t.Category.Name : "General",
                categoryColor = t.Category != null ? t.Category.Color : "#8b5cf6"
            })
            .ToListAsync();

        var userCurrency = await _db.Users.Where(u => u.Id == uid).Select(u => u.Currency).FirstOrDefaultAsync() ?? "USD";
        string FmtMoney(decimal amt)
        {
            var sym = userCurrency switch { "EUR" => "€", "GBP" => "£", "INR" => "₹", "CAD" => "C$", "AUD" => "A$", _ => "$" };
            return $"{sym}{Math.Abs(amt):N0}";
        }

        // Local Rule-Based Financial Insights
        var insights = new List<object>();
        if (income > 0 && savingsRate >= 25)
            insights.Add(new { type = "positive", title = "Strong Savings Momentum", message = $"You saved {savingsRate}% of your income this month — well above the 20% benchmark." });
        else if (income > 0 && savingsRate < 10 && netCashflow >= 0)
            insights.Add(new { type = "warning", title = "Tight Cashflow Margin", message = $"Your savings rate is {savingsRate}% this month. Trimming top discretionary categories can boost your runway." });
        else if (netCashflow < 0)
            insights.Add(new { type = "alert", title = "Deficit Detected", message = $"Expenses exceed income by {FmtMoney(netCashflow)} this month. Review high-impact spending categories." });

        var topCat = categoryBreakdown.FirstOrDefault();
        if (topCat != null)
            insights.Add(new { type = "info", title = $"Top Spend: {topCat.name}", message = $"{topCat.name} accounts for {topCat.percent}% of total spending ({FmtMoney(topCat.amount)}) this period." });

        var overBudgets = budgetItems.Where(b => b.status == "exceeded").ToList();
        if (overBudgets.Any())
            insights.Add(new { type = "alert", title = $"{overBudgets.Count} Budget Limit(s) Exceeded", message = $"{string.Join(", ", overBudgets.Select(b => b.name))} crossed their monthly target." });

        if (activeDebts.Any())
        {
            var highestApr = activeDebts.OrderByDescending(d => d.InterestRate).First();
            insights.Add(new { type = "info", title = "Avalanche Focus", message = $"Prioritize {highestApr.Name} ({highestApr.InterestRate}% APR) to minimize lifetime interest costs." });
        }

        var hasAnyData = await _db.Transactions.AnyAsync(t => t.UserId == uid)
                         || await _db.NetWorthAccounts.AnyAsync(a => a.UserId == uid);

        return Ok(new
        {
            month = m,
            year = y,
            hasAnyData,
            kpis = new
            {
                income,
                expenses,
                netCashflow,
                savingsRate,
                incomeChange = PctChange(income, prevIncome),
                expenseChange = PctChange(expenses, prevExpenses),
                netWorth,
                totalAssets,
                totalLiabilities,
                totalDebt,
                transactionCount = monthTxs.Count
            },
            cashflowTrend,
            categoryBreakdown,
            budgets = budgetItems,
            savingsGoals = goalSummary,
            upcomingBills,
            recentTransactions,
            insights
        });
    }
}

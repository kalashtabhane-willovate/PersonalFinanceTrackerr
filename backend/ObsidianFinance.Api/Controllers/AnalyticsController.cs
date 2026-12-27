using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class AnalyticsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public AnalyticsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview([FromQuery] int months = 6)
    {
        months = Math.Clamp(months, 3, 24);
        var uid = CurrentUserId;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var start = new DateOnly(today.Year, today.Month, 1).AddMonths(-(months - 1));

        var txs = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == uid && t.Date >= start)
            .ToListAsync();

        // Monthly trend + savings rate
        var monthlyTrend = new List<object>();
        for (int i = months - 1; i >= 0; i--)
        {
            var d = new DateOnly(today.Year, today.Month, 1).AddMonths(-i);
            var inc = txs.Where(t => t.Date.Year == d.Year && t.Date.Month == d.Month && t.Type == "income").Sum(t => t.Amount);
            var exp = txs.Where(t => t.Date.Year == d.Year && t.Date.Month == d.Month && t.Type == "expense").Sum(t => t.Amount);
            var net = inc - exp;
            monthlyTrend.Add(new
            {
                label = d.ToString("MMM yy"),
                income = inc,
                expense = exp,
                net,
                savingsRate = inc > 0 ? Math.Round((double)(net / inc) * 100, 1) : 0
            });
        }

        var expenseTxs = txs.Where(t => t.Type == "expense").ToList();
        var totalIncome = txs.Where(t => t.Type == "income").Sum(t => t.Amount);
        var totalExpense = expenseTxs.Sum(t => t.Amount);

        var byCategory = expenseTxs
            .GroupBy(t => new { Name = t.Category?.Name ?? "Other", Color = t.Category?.Color ?? "#8b5cf6" })
            .Select(g => new
            {
                name = g.Key.Name,
                color = g.Key.Color,
                amount = g.Sum(x => x.Amount),
                count = g.Count(),
                percent = totalExpense > 0 ? Math.Round((double)(g.Sum(x => x.Amount) / totalExpense) * 100, 1) : 0
            })
            .OrderByDescending(x => x.amount)
            .ToList();

        var byPaymentMethod = expenseTxs
            .GroupBy(t => string.IsNullOrWhiteSpace(t.PaymentMethod) ? "Other" : t.PaymentMethod)
            .Select(g => new
            {
                name = g.Key,
                amount = g.Sum(x => x.Amount),
                count = g.Count()
            })
            .OrderByDescending(x => x.amount)
            .ToList();

        var dayNames = new[] { "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat" };
        var byDayOfWeek = Enumerable.Range(0, 7).Select(dow =>
        {
            var matching = expenseTxs.Where(t => (int)t.Date.DayOfWeek == dow).ToList();
            return new
            {
                day = dayNames[dow],
                total = matching.Sum(x => x.Amount),
                avg = matching.Count > 0 ? Math.Round(matching.Average(x => x.Amount), 2) : 0m,
                count = matching.Count
            };
        }).ToList();

        var topMerchants = expenseTxs
            .Where(t => !string.IsNullOrWhiteSpace(t.Merchant))
            .GroupBy(t => t.Merchant)
            .Select(g => new
            {
                merchant = g.Key,
                total = g.Sum(x => x.Amount),
                count = g.Count(),
                avgTicket = Math.Round(g.Average(x => x.Amount), 2)
            })
            .OrderByDescending(x => x.total)
            .Take(8)
            .ToList();

        return Ok(new
        {
            months,
            totals = new
            {
                totalIncome,
                totalExpense,
                netSavings = totalIncome - totalExpense,
                avgMonthlyIncome = Math.Round(totalIncome / months, 2),
                avgMonthlyExpense = Math.Round(totalExpense / months, 2),
                savingsRate = totalIncome > 0 ? Math.Round((double)((totalIncome - totalExpense) / totalIncome) * 100, 1) : 0
            },
            monthlyTrend,
            byCategory,
            byPaymentMethod,
            byDayOfWeek,
            topMerchants
        });
    }
}

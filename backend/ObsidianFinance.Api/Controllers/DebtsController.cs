using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class DebtsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public DebtsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var debts = await _db.Debts
            .Where(d => d.UserId == CurrentUserId)
            .OrderByDescending(d => d.Status == "active")
            .ThenByDescending(d => d.InterestRate)
            .ToListAsync();

        var items = debts.Select(d =>
        {
            var paidOff = Math.Max(0, d.OriginalBalance - d.CurrentBalance);
            var pctPaid = d.OriginalBalance > 0 ? Math.Min(100, Math.Round((double)(paidOff / d.OriginalBalance) * 100, 1)) : 100;
            var monthlyInterest = Math.Round(d.CurrentBalance * (d.InterestRate / 100m / 12m), 2);
            var monthsToPayoff = EstimateMonthsToPayoff(d.CurrentBalance, d.InterestRate, d.MinimumPayment);

            return new
            {
                d.Id,
                d.Name,
                d.Lender,
                d.OriginalBalance,
                d.CurrentBalance,
                paidOff,
                percentPaid = pctPaid,
                d.InterestRate,
                monthlyInterest,
                d.MinimumPayment,
                d.DueDay,
                d.DebtType,
                d.Status,
                monthsToPayoff,
                d.Notes
            };
        }).ToList();

        var active = items.Where(i => i.Status == "active").ToList();
        return Ok(new
        {
            items,
            summary = new
            {
                totalDebt = active.Sum(i => i.CurrentBalance),
                totalOriginal = items.Sum(i => i.OriginalBalance),
                totalPaid = items.Sum(i => i.paidOff),
                totalMinimumPayments = active.Sum(i => i.MinimumPayment),
                weightedApr = active.Sum(i => i.CurrentBalance) > 0
                    ? Math.Round(active.Sum(i => i.CurrentBalance * i.InterestRate) / active.Sum(i => i.CurrentBalance), 2)
                    : 0m,
                monthlyInterestBurn = active.Sum(i => i.monthlyInterest),
                activeCount = active.Count
            }
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(DebtRequest req)
    {
        var debt = new Debt
        {
            UserId = CurrentUserId,
            Name = req.Name.Trim(),
            Lender = req.Lender?.Trim() ?? string.Empty,
            OriginalBalance = Math.Round(req.OriginalBalance, 2),
            CurrentBalance = Math.Round(req.CurrentBalance, 2),
            InterestRate = Math.Round(req.InterestRate, 3),
            MinimumPayment = Math.Round(req.MinimumPayment, 2),
            DueDay = Math.Clamp(req.DueDay, 1, 31),
            DebtType = string.IsNullOrWhiteSpace(req.DebtType) ? "Credit Card" : req.DebtType.Trim(),
            Status = req.CurrentBalance <= 0 ? "paid_off" : "active",
            Notes = req.Notes?.Trim()
        };

        _db.Debts.Add(debt);
        await _db.SaveChangesAsync();
        return StatusCode(201, debt);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, DebtRequest req)
    {
        var debt = await _db.Debts.FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        if (debt == null) return NotFound(new { message = "Debt not found." });

        debt.Name = req.Name.Trim();
        debt.Lender = req.Lender?.Trim() ?? string.Empty;
        debt.OriginalBalance = Math.Round(req.OriginalBalance, 2);
        debt.CurrentBalance = Math.Round(req.CurrentBalance, 2);
        debt.InterestRate = Math.Round(req.InterestRate, 3);
        debt.MinimumPayment = Math.Round(req.MinimumPayment, 2);
        debt.DueDay = Math.Clamp(req.DueDay, 1, 31);
        debt.DebtType = string.IsNullOrWhiteSpace(req.DebtType) ? debt.DebtType : req.DebtType.Trim();
        debt.Status = debt.CurrentBalance <= 0 ? "paid_off" : "active";
        debt.Notes = req.Notes?.Trim();

        await _db.SaveChangesAsync();
        return Ok(debt);
    }

    [HttpPost("{id:int}/payment")]
    public async Task<IActionResult> RecordPayment(int id, DebtPaymentRequest req)
    {
        var debt = await _db.Debts.FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        if (debt == null) return NotFound(new { message = "Debt not found." });

        var payment = Math.Min(debt.CurrentBalance, Math.Round(req.Amount, 2));
        debt.CurrentBalance = Math.Max(0, Math.Round(debt.CurrentBalance - payment, 2));
        if (debt.CurrentBalance == 0)
            debt.Status = "paid_off";

        if (req.RecordTransaction && payment > 0)
        {
            var cat = await _db.Categories.FirstOrDefaultAsync(c => c.UserId == CurrentUserId && c.Type == "expense" && c.Name == "Debt Payment")
                      ?? await _db.Categories.FirstOrDefaultAsync(c => c.UserId == CurrentUserId && c.Type == "expense");
            if (cat != null)
            {
                _db.Transactions.Add(new Transaction
                {
                    UserId = CurrentUserId,
                    CategoryId = cat.Id,
                    Title = $"Debt Payment: {debt.Name}",
                    Merchant = string.IsNullOrWhiteSpace(debt.Lender) ? debt.Name : debt.Lender,
                    Amount = payment,
                    Type = "expense",
                    Date = DateOnly.FromDateTime(DateTime.UtcNow),
                    PaymentMethod = "Bank Transfer",
                    Notes = $"Applied to {debt.Name}"
                });
            }
        }

        await _db.SaveChangesAsync();
        return Ok(debt);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var debt = await _db.Debts.FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        if (debt == null) return NotFound(new { message = "Debt not found." });

        _db.Debts.Remove(debt);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static int? EstimateMonthsToPayoff(decimal balance, decimal apr, decimal monthlyPayment)
    {
        if (balance <= 0) return 0;
        if (monthlyPayment <= 0) return null;
        var r = (double)(apr / 100m / 12m);
        var b = (double)balance;
        var p = (double)monthlyPayment;
        if (r == 0) return (int)Math.Ceiling(b / p);
        if (p <= b * r) return null;
        var months = -Math.Log(1 - (b * r / p)) / Math.Log(1 + r);
        return (int)Math.Ceiling(months);
    }
}

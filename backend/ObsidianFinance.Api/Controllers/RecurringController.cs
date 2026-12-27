using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class RecurringController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public RecurringController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.RecurringPayments
            .Include(r => r.Category)
            .Where(r => r.UserId == CurrentUserId)
            .OrderBy(r => r.Status == "paused")
            .ThenBy(r => r.NextDueDate)
            .Select(r => new
            {
                r.Id,
                r.CategoryId,
                categoryName = r.Category != null ? r.Category.Name : "General",
                categoryColor = r.Category != null ? r.Category.Color : "#8b5cf6",
                r.Name,
                r.Amount,
                r.Type,
                r.Frequency,
                r.NextDueDate,
                r.LastPaidDate,
                r.AutoPay,
                r.Status,
                r.PaymentMethod,
                r.Notes,
                monthlyEquivalent = r.Frequency == "weekly" ? r.Amount * 4.33m
                    : r.Frequency == "biweekly" ? r.Amount * 2.17m
                    : r.Frequency == "quarterly" ? r.Amount / 3m
                    : r.Frequency == "yearly" ? r.Amount / 12m
                    : r.Amount
            })
            .ToListAsync();

        var activeExpenses = items.Where(i => i.Status == "active" && i.Type == "expense").Sum(i => i.monthlyEquivalent);
        var activeIncome = items.Where(i => i.Status == "active" && i.Type == "income").Sum(i => i.monthlyEquivalent);

        return Ok(new
        {
            items,
            summary = new
            {
                monthlyExpenseLoad = Math.Round(activeExpenses, 2),
                annualExpenseLoad = Math.Round(activeExpenses * 12, 2),
                monthlyRecurringIncome = Math.Round(activeIncome, 2),
                activeCount = items.Count(i => i.Status == "active"),
                pausedCount = items.Count(i => i.Status == "paused")
            }
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(RecurringPaymentRequest req)
    {
        if (req.CategoryId.HasValue)
        {
            var valid = await _db.Categories.AnyAsync(c => c.Id == req.CategoryId.Value && c.UserId == CurrentUserId);
            if (!valid) return BadRequest(new { message = "Category not found." });
        }

        var item = new RecurringPayment
        {
            UserId = CurrentUserId,
            CategoryId = req.CategoryId,
            Name = req.Name.Trim(),
            Amount = Math.Round(req.Amount, 2),
            Type = req.Type.Trim().ToLowerInvariant(),
            Frequency = req.Frequency.Trim().ToLowerInvariant(),
            NextDueDate = req.NextDueDate,
            AutoPay = req.AutoPay,
            Status = string.IsNullOrWhiteSpace(req.Status) ? "active" : req.Status.Trim().ToLowerInvariant(),
            PaymentMethod = string.IsNullOrWhiteSpace(req.PaymentMethod) ? "Card" : req.PaymentMethod.Trim(),
            Notes = req.Notes?.Trim()
        };

        _db.RecurringPayments.Add(item);
        await _db.SaveChangesAsync();
        return StatusCode(201, item);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, RecurringPaymentRequest req)
    {
        var item = await _db.RecurringPayments.FirstOrDefaultAsync(r => r.Id == id && r.UserId == CurrentUserId);
        if (item == null) return NotFound(new { message = "Recurring payment not found." });

        if (req.CategoryId.HasValue)
        {
            var valid = await _db.Categories.AnyAsync(c => c.Id == req.CategoryId.Value && c.UserId == CurrentUserId);
            if (!valid) return BadRequest(new { message = "Category not found." });
        }

        item.CategoryId = req.CategoryId;
        item.Name = req.Name.Trim();
        item.Amount = Math.Round(req.Amount, 2);
        item.Type = req.Type.Trim().ToLowerInvariant();
        item.Frequency = req.Frequency.Trim().ToLowerInvariant();
        item.NextDueDate = req.NextDueDate;
        item.AutoPay = req.AutoPay;
        item.Status = string.IsNullOrWhiteSpace(req.Status) ? item.Status : req.Status.Trim().ToLowerInvariant();
        item.PaymentMethod = string.IsNullOrWhiteSpace(req.PaymentMethod) ? item.PaymentMethod : req.PaymentMethod.Trim();
        item.Notes = req.Notes?.Trim();

        await _db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpPost("{id:int}/mark-paid")]
    public async Task<IActionResult> MarkPaid(int id)
    {
        var item = await _db.RecurringPayments.FirstOrDefaultAsync(r => r.Id == id && r.UserId == CurrentUserId);
        if (item == null) return NotFound(new { message = "Recurring payment not found." });

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        item.LastPaidDate = today;
        item.NextDueDate = item.Frequency switch
        {
            "weekly" => item.NextDueDate.AddDays(7),
            "biweekly" => item.NextDueDate.AddDays(14),
            "quarterly" => item.NextDueDate.AddMonths(3),
            "yearly" => item.NextDueDate.AddYears(1),
            _ => item.NextDueDate.AddMonths(1)
        };

        var catId = item.CategoryId ?? (await _db.Categories
            .Where(c => c.UserId == CurrentUserId && c.Type == item.Type)
            .Select(c => c.Id)
            .FirstOrDefaultAsync());

        if (catId > 0)
        {
            _db.Transactions.Add(new Transaction
            {
                UserId = CurrentUserId,
                CategoryId = catId,
                Title = item.Name,
                Merchant = item.Name,
                Amount = item.Amount,
                Type = item.Type,
                Date = today,
                PaymentMethod = item.PaymentMethod,
                IsRecurring = true,
                Notes = "Logged from Recurring Bills"
            });
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = $"{item.Name} marked as paid and recorded.", nextDueDate = item.NextDueDate });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.RecurringPayments.FirstOrDefaultAsync(r => r.Id == id && r.UserId == CurrentUserId);
        if (item == null) return NotFound(new { message = "Recurring payment not found." });

        _db.RecurringPayments.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

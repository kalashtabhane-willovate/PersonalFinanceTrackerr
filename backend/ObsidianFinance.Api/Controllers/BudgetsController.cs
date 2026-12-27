using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class BudgetsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public BudgetsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? month = null, [FromQuery] int? year = null)
    {
        var now = DateTime.UtcNow;
        var m = month ?? now.Month;
        var y = year ?? now.Year;
        var start = new DateOnly(y, m, 1);
        var end = new DateOnly(y, m, DateTime.DaysInMonth(y, m));

        var budgets = await _db.Budgets
            .Include(b => b.Category)
            .Where(b => b.UserId == CurrentUserId && b.Month == m && b.Year == y)
            .OrderByDescending(b => b.MonthlyLimit)
            .ToListAsync();

        var spending = await _db.Transactions
            .Where(t => t.UserId == CurrentUserId && t.Type == "expense" && t.Date >= start && t.Date <= end)
            .GroupBy(t => t.CategoryId)
            .Select(g => new { CategoryId = g.Key, Total = g.Sum(x => x.Amount) })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Total);

        var items = budgets.Select(b =>
        {
            var spent = spending.TryGetValue(b.CategoryId, out var s) ? s : 0m;
            var pct = b.MonthlyLimit > 0 ? Math.Round((double)(spent / b.MonthlyLimit) * 100, 1) : 0;
            var status = pct >= 100 ? "exceeded" : pct >= b.AlertThreshold ? "warning" : "healthy";
            return new
            {
                b.Id,
                b.CategoryId,
                categoryName = b.Category?.Name ?? "Category",
                categoryColor = b.Category?.Color ?? "#8b5cf6",
                categoryIcon = b.Category?.Icon ?? "tag",
                b.MonthlyLimit,
                b.Month,
                b.Year,
                b.AlertThreshold,
                spent,
                remaining = Math.Max(0, b.MonthlyLimit - spent),
                overage = Math.Max(0, spent - b.MonthlyLimit),
                percentUsed = pct,
                status
            };
        }).ToList();

        var totalLimit = items.Sum(i => i.MonthlyLimit);
        var totalSpent = items.Sum(i => i.spent);

        return Ok(new
        {
            month = m,
            year = y,
            items,
            summary = new
            {
                totalLimit,
                totalSpent,
                totalRemaining = Math.Max(0, totalLimit - totalSpent),
                percentUsed = totalLimit > 0 ? Math.Round((double)(totalSpent / totalLimit) * 100, 1) : 0,
                exceededCount = items.Count(i => i.status == "exceeded"),
                warningCount = items.Count(i => i.status == "warning")
            }
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(BudgetRequest req)
    {
        var cat = await _db.Categories.FirstOrDefaultAsync(c => c.Id == req.CategoryId && c.UserId == CurrentUserId);
        if (cat == null) return BadRequest(new { message = "Category not found." });

        var existing = await _db.Budgets.AnyAsync(b =>
            b.UserId == CurrentUserId && b.CategoryId == req.CategoryId && b.Month == req.Month && b.Year == req.Year);
        if (existing)
            return Conflict(new { message = "A budget already exists for this category and month." });

        var budget = new Budget
        {
            UserId = CurrentUserId,
            CategoryId = req.CategoryId,
            MonthlyLimit = Math.Round(req.MonthlyLimit, 2),
            Month = req.Month,
            Year = req.Year,
            AlertThreshold = req.AlertThreshold
        };

        _db.Budgets.Add(budget);
        await _db.SaveChangesAsync();
        return StatusCode(201, new { budget.Id, budget.CategoryId, budget.MonthlyLimit, budget.Month, budget.Year, budget.AlertThreshold });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, BudgetRequest req)
    {
        var budget = await _db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == CurrentUserId);
        if (budget == null) return NotFound(new { message = "Budget not found." });

        budget.MonthlyLimit = Math.Round(req.MonthlyLimit, 2);
        budget.AlertThreshold = req.AlertThreshold;
        await _db.SaveChangesAsync();
        return Ok(new { budget.Id, budget.CategoryId, budget.MonthlyLimit, budget.Month, budget.Year, budget.AlertThreshold });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var budget = await _db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == CurrentUserId);
        if (budget == null) return NotFound(new { message = "Budget not found." });

        _db.Budgets.Remove(budget);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("copy-previous")]
    public async Task<IActionResult> CopyPrevious(CopyBudgetRequest req)
    {
        var targetDate = new DateOnly(req.TargetYear, req.TargetMonth, 1);
        var prevDate = targetDate.AddMonths(-1);

        var prevBudgets = await _db.Budgets
            .Where(b => b.UserId == CurrentUserId && b.Month == prevDate.Month && b.Year == prevDate.Year)
            .ToListAsync();

        if (!prevBudgets.Any())
            return BadRequest(new { message = "No budgets found in the previous month to copy." });

        var existingCatIdsList = await _db.Budgets
            .Where(b => b.UserId == CurrentUserId && b.Month == req.TargetMonth && b.Year == req.TargetYear)
            .Select(b => b.CategoryId)
            .ToListAsync();
        var existingCatIds = existingCatIdsList.ToHashSet();

        var added = 0;
        foreach (var prev in prevBudgets)
        {
            if (existingCatIds.Contains(prev.CategoryId)) continue;
            _db.Budgets.Add(new Budget
            {
                UserId = CurrentUserId,
                CategoryId = prev.CategoryId,
                MonthlyLimit = prev.MonthlyLimit,
                Month = req.TargetMonth,
                Year = req.TargetYear,
                AlertThreshold = prev.AlertThreshold
            });
            added++;
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = $"Copied {added} budget(s) from {prevDate:MMM yyyy}.", copiedCount = added });
    }
}

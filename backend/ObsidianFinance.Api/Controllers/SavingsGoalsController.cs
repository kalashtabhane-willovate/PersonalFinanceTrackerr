using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class SavingsGoalsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public SavingsGoalsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var goals = await _db.SavingsGoals
            .Where(g => g.UserId == CurrentUserId)
            .OrderByDescending(g => g.CreatedAt)
            .ToListAsync();

        var items = goals.Select(g =>
        {
            var pct = g.TargetAmount > 0 ? Math.Min(100, Math.Round((double)(g.CurrentAmount / g.TargetAmount) * 100, 1)) : 0;
            var remaining = Math.Max(0, g.TargetAmount - g.CurrentAmount);
            int? monthsLeft = null;
            if (remaining > 0 && g.MonthlyContribution > 0)
                monthsLeft = (int)Math.Ceiling(remaining / g.MonthlyContribution);

            return new
            {
                g.Id,
                g.Name,
                g.TargetAmount,
                g.CurrentAmount,
                remaining,
                percentComplete = pct,
                g.TargetDate,
                g.Category,
                g.Color,
                g.Icon,
                g.MonthlyContribution,
                estimatedMonthsToGoal = monthsLeft,
                g.Notes,
                isCompleted = g.CurrentAmount >= g.TargetAmount
            };
        }).ToList();

        return Ok(new
        {
            items,
            summary = new
            {
                totalSaved = items.Sum(i => i.CurrentAmount),
                totalTarget = items.Sum(i => i.TargetAmount),
                totalMonthlyPlan = items.Sum(i => i.MonthlyContribution),
                completedCount = items.Count(i => i.isCompleted)
            }
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(SavingsGoalRequest req)
    {
        var goal = new SavingsGoal
        {
            UserId = CurrentUserId,
            Name = req.Name.Trim(),
            TargetAmount = Math.Round(req.TargetAmount, 2),
            CurrentAmount = Math.Round(req.CurrentAmount, 2),
            TargetDate = req.TargetDate,
            Category = string.IsNullOrWhiteSpace(req.Category) ? "General" : req.Category.Trim(),
            Color = string.IsNullOrWhiteSpace(req.Color) ? "#8b5cf6" : req.Color.Trim(),
            Icon = string.IsNullOrWhiteSpace(req.Icon) ? "target" : req.Icon.Trim(),
            MonthlyContribution = Math.Round(req.MonthlyContribution, 2),
            Notes = req.Notes?.Trim()
        };

        _db.SavingsGoals.Add(goal);
        await _db.SaveChangesAsync();
        return StatusCode(201, goal);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, SavingsGoalRequest req)
    {
        var goal = await _db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == CurrentUserId);
        if (goal == null) return NotFound(new { message = "Savings goal not found." });

        goal.Name = req.Name.Trim();
        goal.TargetAmount = Math.Round(req.TargetAmount, 2);
        goal.CurrentAmount = Math.Round(req.CurrentAmount, 2);
        goal.TargetDate = req.TargetDate;
        goal.Category = string.IsNullOrWhiteSpace(req.Category) ? "General" : req.Category.Trim();
        goal.Color = string.IsNullOrWhiteSpace(req.Color) ? goal.Color : req.Color.Trim();
        goal.Icon = string.IsNullOrWhiteSpace(req.Icon) ? goal.Icon : req.Icon.Trim();
        goal.MonthlyContribution = Math.Round(req.MonthlyContribution, 2);
        goal.Notes = req.Notes?.Trim();

        await _db.SaveChangesAsync();
        return Ok(goal);
    }

    [HttpPost("{id:int}/contribute")]
    public async Task<IActionResult> Contribute(int id, ContributeGoalRequest req)
    {
        var goal = await _db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == CurrentUserId);
        if (goal == null) return NotFound(new { message = "Savings goal not found." });

        goal.CurrentAmount = Math.Round(goal.CurrentAmount + req.Amount, 2);

        if (req.RecordTransaction)
        {
            var cat = await _db.Categories.FirstOrDefaultAsync(c => c.UserId == CurrentUserId && c.Type == "expense" && c.Name == "Shopping")
                      ?? await _db.Categories.FirstOrDefaultAsync(c => c.UserId == CurrentUserId && c.Type == "expense");
            if (cat != null)
            {
                _db.Transactions.Add(new Transaction
                {
                    UserId = CurrentUserId,
                    CategoryId = cat.Id,
                    Title = $"Contribution: {goal.Name}",
                    Merchant = "Savings Vault",
                    Amount = Math.Round(req.Amount, 2),
                    Type = "expense",
                    Date = DateOnly.FromDateTime(DateTime.UtcNow),
                    PaymentMethod = "Bank Transfer",
                    Notes = $"Goal transfer to {goal.Name}"
                });
            }
        }

        await _db.SaveChangesAsync();
        return Ok(goal);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var goal = await _db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == CurrentUserId);
        if (goal == null) return NotFound(new { message = "Savings goal not found." });

        _db.SavingsGoals.Remove(goal);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

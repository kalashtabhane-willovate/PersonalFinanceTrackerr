using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.Services;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class DemoController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public DemoController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpPost("seed")]
    public async Task<IActionResult> Seed()
    {
        await SeedService.SeedRichDemoDataAsync(_db, CurrentUserId);
        return Ok(new { message = "Sample financial data populated successfully." });
    }

    [HttpDelete("clear")]
    public async Task<IActionResult> Clear()
    {
        var uid = CurrentUserId;
        await _db.Transactions.Where(t => t.UserId == uid).ExecuteDeleteAsync();
        await _db.Budgets.Where(b => b.UserId == uid).ExecuteDeleteAsync();
        await _db.SavingsGoals.Where(g => g.UserId == uid).ExecuteDeleteAsync();
        await _db.RecurringPayments.Where(r => r.UserId == uid).ExecuteDeleteAsync();
        await _db.Debts.Where(d => d.UserId == uid).ExecuteDeleteAsync();
        await _db.NetWorthAccounts.Where(a => a.UserId == uid).ExecuteDeleteAsync();
        await _db.NetWorthSnapshots.Where(s => s.UserId == uid).ExecuteDeleteAsync();
        return Ok(new { message = "All financial records cleared. Your account and categories remain intact." });
    }
}

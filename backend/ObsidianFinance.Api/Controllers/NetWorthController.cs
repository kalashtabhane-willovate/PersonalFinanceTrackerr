using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class NetWorthController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public NetWorthController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetOverview()
    {
        var accounts = await _db.NetWorthAccounts
            .Where(a => a.UserId == CurrentUserId)
            .OrderBy(a => a.AccountType)
            .ThenByDescending(a => a.Balance)
            .ToListAsync();

        var totalAssets = accounts.Where(a => a.AccountType == "asset").Sum(a => a.Balance);
        var totalLiabilities = accounts.Where(a => a.AccountType == "liability").Sum(a => a.Balance);
        var netWorth = totalAssets - totalLiabilities;

        var snapshots = await _db.NetWorthSnapshots
            .Where(s => s.UserId == CurrentUserId)
            .OrderBy(s => s.Year)
            .ThenBy(s => s.Month)
            .Select(s => new
            {
                s.Id,
                s.Month,
                s.Year,
                label = new DateTime(s.Year, s.Month, 1).ToString("MMM yy"),
                s.TotalAssets,
                s.TotalLiabilities,
                s.NetWorth,
                s.RecordedAt
            })
            .ToListAsync();

        var allocation = accounts
            .Where(a => a.AccountType == "asset")
            .GroupBy(a => a.Category)
            .Select(g => new { name = g.Key, value = g.Sum(x => x.Balance) })
            .OrderByDescending(x => x.value)
            .ToList();

        return Ok(new
        {
            summary = new
            {
                totalAssets,
                totalLiabilities,
                netWorth,
                debtToAssetRatio = totalAssets > 0 ? Math.Round((double)(totalLiabilities / totalAssets) * 100, 1) : 0
            },
            accounts,
            allocation,
            snapshots
        });
    }

    [HttpPost("accounts")]
    public async Task<IActionResult> CreateAccount(NetWorthAccountRequest req)
    {
        var account = new NetWorthAccount
        {
            UserId = CurrentUserId,
            Name = req.Name.Trim(),
            AccountType = req.AccountType.Trim().ToLowerInvariant(),
            Category = req.Category.Trim(),
            Balance = Math.Round(req.Balance, 2),
            Institution = req.Institution?.Trim() ?? string.Empty,
            Notes = req.Notes?.Trim(),
            LastUpdated = DateTime.UtcNow
        };

        _db.NetWorthAccounts.Add(account);
        await _db.SaveChangesAsync();
        return StatusCode(201, account);
    }

    [HttpPut("accounts/{id:int}")]
    public async Task<IActionResult> UpdateAccount(int id, NetWorthAccountRequest req)
    {
        var account = await _db.NetWorthAccounts.FirstOrDefaultAsync(a => a.Id == id && a.UserId == CurrentUserId);
        if (account == null) return NotFound(new { message = "Account not found." });

        account.Name = req.Name.Trim();
        account.AccountType = req.AccountType.Trim().ToLowerInvariant();
        account.Category = req.Category.Trim();
        account.Balance = Math.Round(req.Balance, 2);
        account.Institution = req.Institution?.Trim() ?? string.Empty;
        account.Notes = req.Notes?.Trim();
        account.LastUpdated = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(account);
    }

    [HttpDelete("accounts/{id:int}")]
    public async Task<IActionResult> DeleteAccount(int id)
    {
        var account = await _db.NetWorthAccounts.FirstOrDefaultAsync(a => a.Id == id && a.UserId == CurrentUserId);
        if (account == null) return NotFound(new { message = "Account not found." });

        _db.NetWorthAccounts.Remove(account);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("snapshot")]
    public async Task<IActionResult> CaptureSnapshot()
    {
        var now = DateTime.UtcNow;
        var accounts = await _db.NetWorthAccounts.Where(a => a.UserId == CurrentUserId).ToListAsync();
        var assets = accounts.Where(a => a.AccountType == "asset").Sum(a => a.Balance);
        var liabilities = accounts.Where(a => a.AccountType == "liability").Sum(a => a.Balance);

        var existing = await _db.NetWorthSnapshots.FirstOrDefaultAsync(s =>
            s.UserId == CurrentUserId && s.Month == now.Month && s.Year == now.Year);

        if (existing != null)
        {
            existing.TotalAssets = assets;
            existing.TotalLiabilities = liabilities;
            existing.NetWorth = assets - liabilities;
            existing.RecordedAt = now;
        }
        else
        {
            existing = new NetWorthSnapshot
            {
                UserId = CurrentUserId,
                Month = now.Month,
                Year = now.Year,
                TotalAssets = assets,
                TotalLiabilities = liabilities,
                NetWorth = assets - liabilities,
                RecordedAt = now
            };
            _db.NetWorthSnapshots.Add(existing);
        }

        await _db.SaveChangesAsync();
        return Ok(existing);
    }
}

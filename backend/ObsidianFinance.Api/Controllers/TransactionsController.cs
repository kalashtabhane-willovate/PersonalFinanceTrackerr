using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class TransactionsController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public TransactionsController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search = null,
        [FromQuery] string? type = null,
        [FromQuery] int? categoryId = null,
        [FromQuery] string? paymentMethod = null,
        [FromQuery] string? status = null,
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] string? sort = "date_desc",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var query = BuildFilteredQuery(search, type, categoryId, paymentMethod, status, from, to);

        var totalCount = await query.CountAsync();
        var totalIncome = await query.Where(t => t.Type == "income").SumAsync(t => (decimal?)t.Amount) ?? 0m;
        var totalExpense = await query.Where(t => t.Type == "expense").SumAsync(t => (decimal?)t.Amount) ?? 0m;

        query = sort switch
        {
            "date_asc" => query.OrderBy(t => t.Date).ThenBy(t => t.Id),
            "amount_desc" => query.OrderByDescending(t => t.Amount).ThenByDescending(t => t.Date),
            "amount_asc" => query.OrderBy(t => t.Amount).ThenByDescending(t => t.Date),
            "title_asc" => query.OrderBy(t => t.Title),
            _ => query.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
        };

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new
            {
                t.Id,
                t.CategoryId,
                categoryName = t.Category != null ? t.Category.Name : "Uncategorized",
                categoryColor = t.Category != null ? t.Category.Color : "#8b5cf6",
                categoryIcon = t.Category != null ? t.Category.Icon : "tag",
                t.Title,
                t.Merchant,
                t.Notes,
                t.Amount,
                t.Type,
                t.Date,
                t.PaymentMethod,
                t.Status,
                t.IsRecurring,
                t.Tags,
                t.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            page,
            pageSize,
            totalCount,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize),
            summary = new
            {
                totalIncome,
                totalExpense,
                net = totalIncome - totalExpense
            }
        });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var t = await _db.Transactions
            .Include(x => x.Category)
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == CurrentUserId);
        if (t == null) return NotFound(new { message = "Transaction not found." });

        return Ok(new
        {
            t.Id,
            t.CategoryId,
            categoryName = t.Category?.Name ?? "Uncategorized",
            categoryColor = t.Category?.Color ?? "#8b5cf6",
            t.Title,
            t.Merchant,
            t.Notes,
            t.Amount,
            t.Type,
            t.Date,
            t.PaymentMethod,
            t.Status,
            t.IsRecurring,
            t.Tags,
            t.CreatedAt
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(TransactionRequest req)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == req.CategoryId && c.UserId == CurrentUserId);
        if (category == null)
            return BadRequest(new { message = "Selected category does not exist." });
        if (!string.Equals(category.Type, req.Type.Trim(), StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = $"Category '{category.Name}' is for {category.Type} transactions." });

        var tx = new Transaction
        {
            UserId = CurrentUserId,
            CategoryId = req.CategoryId,
            Title = req.Title.Trim(),
            Merchant = req.Merchant?.Trim() ?? string.Empty,
            Notes = req.Notes?.Trim(),
            Amount = Math.Round(req.Amount, 2),
            Type = req.Type.Trim().ToLowerInvariant(),
            Date = req.Date,
            PaymentMethod = string.IsNullOrWhiteSpace(req.PaymentMethod) ? "Card" : req.PaymentMethod.Trim(),
            Status = string.IsNullOrWhiteSpace(req.Status) ? "completed" : req.Status.Trim().ToLowerInvariant(),
            IsRecurring = req.IsRecurring,
            Tags = req.Tags?.Trim()
        };

        _db.Transactions.Add(tx);
        await _db.SaveChangesAsync();

        return StatusCode(201, new
        {
            tx.Id,
            tx.CategoryId,
            categoryName = category.Name,
            categoryColor = category.Color,
            categoryIcon = category.Icon,
            tx.Title,
            tx.Merchant,
            tx.Notes,
            tx.Amount,
            tx.Type,
            tx.Date,
            tx.PaymentMethod,
            tx.Status,
            tx.IsRecurring,
            tx.Tags,
            tx.CreatedAt
        });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, TransactionRequest req)
    {
        var tx = await _db.Transactions.FirstOrDefaultAsync(t => t.Id == id && t.UserId == CurrentUserId);
        if (tx == null) return NotFound(new { message = "Transaction not found." });

        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == req.CategoryId && c.UserId == CurrentUserId);
        if (category == null)
            return BadRequest(new { message = "Selected category does not exist." });
        if (!string.Equals(category.Type, req.Type.Trim(), StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = $"Category '{category.Name}' is for {category.Type} transactions." });

        tx.CategoryId = req.CategoryId;
        tx.Title = req.Title.Trim();
        tx.Merchant = req.Merchant?.Trim() ?? string.Empty;
        tx.Notes = req.Notes?.Trim();
        tx.Amount = Math.Round(req.Amount, 2);
        tx.Type = req.Type.Trim().ToLowerInvariant();
        tx.Date = req.Date;
        tx.PaymentMethod = string.IsNullOrWhiteSpace(req.PaymentMethod) ? "Card" : req.PaymentMethod.Trim();
        tx.Status = string.IsNullOrWhiteSpace(req.Status) ? "completed" : req.Status.Trim().ToLowerInvariant();
        tx.IsRecurring = req.IsRecurring;
        tx.Tags = req.Tags?.Trim();

        await _db.SaveChangesAsync();

        return Ok(new
        {
            tx.Id,
            tx.CategoryId,
            categoryName = category.Name,
            categoryColor = category.Color,
            categoryIcon = category.Icon,
            tx.Title,
            tx.Merchant,
            tx.Notes,
            tx.Amount,
            tx.Type,
            tx.Date,
            tx.PaymentMethod,
            tx.Status,
            tx.IsRecurring,
            tx.Tags,
            tx.CreatedAt
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var tx = await _db.Transactions.FirstOrDefaultAsync(t => t.Id == id && t.UserId == CurrentUserId);
        if (tx == null) return NotFound(new { message = "Transaction not found." });

        _db.Transactions.Remove(tx);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("export/csv")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] string? search = null,
        [FromQuery] string? type = null,
        [FromQuery] int? categoryId = null,
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null)
    {
        var query = BuildFilteredQuery(search, type, categoryId, null, null, from, to)
            .OrderByDescending(t => t.Date)
            .ThenByDescending(t => t.Id);

        var rows = await query.Include(t => t.Category).ToListAsync();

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

        var fileName = $"obsidian-transactions-{DateTime.UtcNow:yyyyMMdd}.csv";
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", fileName);
    }

    private IQueryable<Transaction> BuildFilteredQuery(
        string? search, string? type, int? categoryId, string? paymentMethod, string? status, DateOnly? from, DateOnly? to)
    {
        var query = _db.Transactions.Include(t => t.Category).Where(t => t.UserId == CurrentUserId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(t =>
                t.Title.ToLower().Contains(term) ||
                t.Merchant.ToLower().Contains(term) ||
                (t.Notes != null && t.Notes.ToLower().Contains(term)) ||
                (t.Tags != null && t.Tags.ToLower().Contains(term)));
        }
        if (!string.IsNullOrWhiteSpace(type))
            query = query.Where(t => t.Type == type.ToLowerInvariant());
        if (categoryId.HasValue)
            query = query.Where(t => t.CategoryId == categoryId.Value);
        if (!string.IsNullOrWhiteSpace(paymentMethod))
            query = query.Where(t => t.PaymentMethod == paymentMethod);
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(t => t.Status == status.ToLowerInvariant());
        if (from.HasValue)
            query = query.Where(t => t.Date >= from.Value);
        if (to.HasValue)
            query = query.Where(t => t.Date <= to.Value);

        return query;
    }

    private static string Csv(string value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        // Neutralize CSV formula injection in spreadsheet apps
        if (value.StartsWith('=') || value.StartsWith('+') || value.StartsWith('-') || value.StartsWith('@'))
            value = "'" + value;
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n') || value.Contains('\r'))
            return $"\"{value.Replace("\"", "\"\"")}\"";
        return value;
    }
}

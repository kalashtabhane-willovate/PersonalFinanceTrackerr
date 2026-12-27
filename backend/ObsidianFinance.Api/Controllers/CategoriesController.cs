using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Data;
using ObsidianFinance.Api.DTOs;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Controllers;

[Route("api/[controller]")]
public class CategoriesController : BaseApiController
{
    private readonly FinanceDbContext _db;

    public CategoriesController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? type = null)
    {
        var query = _db.Categories.Where(c => c.UserId == CurrentUserId);
        if (!string.IsNullOrWhiteSpace(type))
            query = query.Where(c => c.Type == type.ToLowerInvariant());

        var cats = await query
            .OrderBy(c => c.Type)
            .ThenBy(c => c.Name)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Type,
                c.Color,
                c.Icon,
                c.IsDefault,
                transactionCount = c.Transactions.Count,
                totalAmount = c.Transactions.Sum(t => (decimal?)t.Amount) ?? 0m
            })
            .ToListAsync();

        return Ok(cats);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CategoryRequest req)
    {
        var name = req.Name.Trim();
        var type = req.Type.Trim().ToLowerInvariant();

        var exists = await _db.Categories.AnyAsync(c => c.UserId == CurrentUserId && c.Type == type && c.Name.ToLower() == name.ToLower());
        if (exists)
            return Conflict(new { message = $"A {type} category named '{name}' already exists." });

        var cat = new Category
        {
            UserId = CurrentUserId,
            Name = name,
            Type = type,
            Color = string.IsNullOrWhiteSpace(req.Color) ? "#8b5cf6" : req.Color.Trim(),
            Icon = string.IsNullOrWhiteSpace(req.Icon) ? "tag" : req.Icon.Trim()
        };

        _db.Categories.Add(cat);
        await _db.SaveChangesAsync();

        return StatusCode(201, new { cat.Id, cat.Name, cat.Type, cat.Color, cat.Icon, cat.IsDefault, transactionCount = 0, totalAmount = 0m });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, CategoryRequest req)
    {
        var cat = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id && c.UserId == CurrentUserId);
        if (cat == null) return NotFound(new { message = "Category not found." });

        var name = req.Name.Trim();
        var type = req.Type.Trim().ToLowerInvariant();

        var duplicate = await _db.Categories.AnyAsync(c =>
            c.UserId == CurrentUserId && c.Id != id && c.Type == type && c.Name.ToLower() == name.ToLower());
        if (duplicate)
            return Conflict(new { message = $"Another {type} category named '{name}' already exists." });

        cat.Name = name;
        cat.Type = type;
        cat.Color = string.IsNullOrWhiteSpace(req.Color) ? cat.Color : req.Color.Trim();
        cat.Icon = string.IsNullOrWhiteSpace(req.Icon) ? cat.Icon : req.Icon.Trim();

        await _db.SaveChangesAsync();
        return Ok(new { cat.Id, cat.Name, cat.Type, cat.Color, cat.Icon, cat.IsDefault });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var cat = await _db.Categories
            .Include(c => c.Transactions)
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == CurrentUserId);

        if (cat == null) return NotFound(new { message = "Category not found." });
        if (cat.Transactions.Any())
            return Conflict(new { message = "Cannot delete a category that has transactions. Reassign or remove those transactions first." });

        _db.Categories.Remove(cat);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

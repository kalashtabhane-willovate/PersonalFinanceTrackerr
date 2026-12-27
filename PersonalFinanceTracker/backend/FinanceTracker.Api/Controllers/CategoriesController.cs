using FinanceTracker.Api.Data;
using FinanceTracker.Api.DTOs;
using FinanceTracker.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Controllers;
[Authorize,Route("api/[controller]")]
public class CategoriesController(AppDbContext db):BaseApiController
{
    [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await db.Categories.Where(x=>x.UserId==CurrentUserId).OrderBy(x=>x.Name).Select(x=>new{x.CategoryId,x.Name,x.Type}).ToListAsync());
    [HttpPost] public async Task<IActionResult> Create(CategoryRequest r){if(r.Type is not ("Income" or "Expense"))return BadRequest(new{message="Type must be Income or Expense."});var c=new Category{UserId=CurrentUserId,Name=r.Name.Trim(),Type=r.Type};db.Categories.Add(c);await db.SaveChangesAsync();return Ok(new{c.CategoryId,c.Name,c.Type});}
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id,CategoryRequest r){var c=await db.Categories.FirstOrDefaultAsync(x=>x.CategoryId==id&&x.UserId==CurrentUserId);if(c is null)return NotFound();if(r.Type is not ("Income" or "Expense"))return BadRequest();if(await db.Transactions.AnyAsync(t=>t.CategoryId==id&&t.Type!=r.Type))return BadRequest(new{message="Cannot change category type while linked transactions exist."});c.Name=r.Name.Trim();c.Type=r.Type;await db.SaveChangesAsync();return NoContent();}
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id){var c=await db.Categories.FirstOrDefaultAsync(x=>x.CategoryId==id&&x.UserId==CurrentUserId);if(c is null)return NotFound();if(await db.Transactions.AnyAsync(t=>t.CategoryId==id)||await db.Budgets.AnyAsync(b=>b.CategoryId==id))return Conflict(new{message="Category is linked to a transaction or budget."});db.Remove(c);await db.SaveChangesAsync();return NoContent();}
}

using FinanceTracker.Api.Data;
using FinanceTracker.Api.DTOs;
using FinanceTracker.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Controllers;
[Authorize, Route("api/[controller]")]
public class TransactionsController(AppDbContext db) : BaseApiController
{
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await db.Transactions.Where(x=>x.UserId==CurrentUserId).OrderByDescending(x=>x.Date).Select(x=>new {x.TransactionId,x.Title,x.Amount,x.Type,x.CategoryId,CategoryName=x.Category!.Name,x.Date,x.PaymentMethod,x.Description}).ToListAsync());
    [HttpPost]
    public async Task<IActionResult> Create(TransactionRequest r)
    {
        if (r.Type is not ("Income" or "Expense")) return BadRequest(new {message="Type must be Income or Expense."});
        if (!await db.Categories.AnyAsync(c=>c.CategoryId==r.CategoryId && c.UserId==CurrentUserId && c.Type==r.Type)) return BadRequest(new {message="Select a valid category belonging to your account and transaction type."});
        var item=new Transaction {UserId=CurrentUserId,Title=r.Title.Trim(),Amount=r.Amount,Type=r.Type,CategoryId=r.CategoryId,Date=DateTime.SpecifyKind(r.Date,DateTimeKind.Utc),PaymentMethod=r.PaymentMethod??"UPI",Description=r.Description};
        db.Transactions.Add(item); await db.SaveChangesAsync(); return CreatedAtAction(nameof(GetAll),new {id=item.TransactionId},new {item.TransactionId});
    }
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, TransactionRequest r)
    {
        var item=await db.Transactions.FirstOrDefaultAsync(x=>x.TransactionId==id && x.UserId==CurrentUserId);
        if(item is null)return NotFound();
        if(r.Type is not ("Income" or "Expense") || !await db.Categories.AnyAsync(c=>c.CategoryId==r.CategoryId && c.UserId==CurrentUserId && c.Type==r.Type))return BadRequest(new {message="Invalid transaction type or category."});
        item.Title=r.Title.Trim();item.Amount=r.Amount;item.Type=r.Type;item.CategoryId=r.CategoryId;item.Date=DateTime.SpecifyKind(r.Date,DateTimeKind.Utc);item.PaymentMethod=r.PaymentMethod??"UPI";item.Description=r.Description;
        await db.SaveChangesAsync();return NoContent();
    }
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id){var item=await db.Transactions.FirstOrDefaultAsync(x=>x.TransactionId==id&&x.UserId==CurrentUserId);if(item is null)return NotFound();db.Remove(item);await db.SaveChangesAsync();return NoContent();}
}

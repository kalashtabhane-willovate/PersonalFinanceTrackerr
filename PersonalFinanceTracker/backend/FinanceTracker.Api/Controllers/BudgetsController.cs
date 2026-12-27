using FinanceTracker.Api.Data;
using FinanceTracker.Api.DTOs;
using FinanceTracker.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Controllers;
[Authorize,Route("api/[controller]")]
public class BudgetsController(AppDbContext db):BaseApiController
{
    private async Task<object> Shape(Budget b){var spent=await db.Transactions.Where(t=>t.UserId==CurrentUserId&&t.CategoryId==b.CategoryId&&t.Type=="Expense"&&t.Date.Month==b.Month&&t.Date.Year==b.Year).SumAsync(t=>(decimal?)t.Amount)??0m;return new{b.BudgetId,b.UserId,b.CategoryId,CategoryName=b.Category!.Name,b.MonthlyLimit,b.Month,b.Year,spent,percentUsed=b.MonthlyLimit==0?0:Math.Round(spent/b.MonthlyLimit*100,1)};}
    [HttpGet] public async Task<IActionResult> GetAll(){var list=await db.Budgets.Include(b=>b.Category).Where(b=>b.UserId==CurrentUserId).OrderByDescending(b=>b.Year).ThenByDescending(b=>b.Month).ToListAsync();var result=new List<object>();foreach(var b in list)result.Add(await Shape(b));return Ok(result);}
    [HttpPost] public async Task<IActionResult> Create(BudgetRequest r){if(!await db.Categories.AnyAsync(c=>c.CategoryId==r.CategoryId&&c.UserId==CurrentUserId&&c.Type=="Expense"))return BadRequest(new{message="Choose an expense category from your account."});if(await db.Budgets.AnyAsync(b=>b.UserId==CurrentUserId&&b.CategoryId==r.CategoryId&&b.Month==r.Month&&b.Year==r.Year))return Conflict(new{message="A budget already exists for this category and month."});var b=new Budget{UserId=CurrentUserId,CategoryId=r.CategoryId,MonthlyLimit=r.MonthlyLimit,Month=r.Month,Year=r.Year};db.Budgets.Add(b);await db.SaveChangesAsync();await db.Entry(b).Reference(x=>x.Category).LoadAsync();return Ok(await Shape(b));}
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id,BudgetRequest r){var b=await db.Budgets.FirstOrDefaultAsync(x=>x.BudgetId==id&&x.UserId==CurrentUserId);if(b is null)return NotFound();if(!await db.Categories.AnyAsync(c=>c.CategoryId==r.CategoryId&&c.UserId==CurrentUserId&&c.Type=="Expense"))return BadRequest(new{message="Invalid expense category."});if(await db.Budgets.AnyAsync(x=>x.BudgetId!=id&&x.UserId==CurrentUserId&&x.CategoryId==r.CategoryId&&x.Month==r.Month&&x.Year==r.Year))return Conflict(new{message="A budget already exists for this category and month."});b.CategoryId=r.CategoryId;b.MonthlyLimit=r.MonthlyLimit;b.Month=r.Month;b.Year=r.Year;await db.SaveChangesAsync();await db.Entry(b).Reference(x=>x.Category).LoadAsync();return Ok(await Shape(b));}
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id){var b=await db.Budgets.FirstOrDefaultAsync(x=>x.BudgetId==id&&x.UserId==CurrentUserId);if(b is null)return NotFound();db.Remove(b);await db.SaveChangesAsync();return NoContent();}
}

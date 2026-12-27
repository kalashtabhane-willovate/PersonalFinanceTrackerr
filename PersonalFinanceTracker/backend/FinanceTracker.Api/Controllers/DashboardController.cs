using FinanceTracker.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Controllers;
[Authorize,Route("api/[controller]")]
public class DashboardController(AppDbContext db):BaseApiController
{
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery]int? month,[FromQuery]int? year)
    {
        var m=month??DateTime.UtcNow.Month;var y=year??DateTime.UtcNow.Year;
        if(m<1||m>12||y<2000||y>2100)return BadRequest(new{message="Invalid month or year."});
        var q=db.Transactions.Where(t=>t.UserId==CurrentUserId&&t.Date.Month==m&&t.Date.Year==y);
        var income=await q.Where(t=>t.Type=="Income").SumAsync(t=>(decimal?)t.Amount)??0m;
        var expenses=await q.Where(t=>t.Type=="Expense").SumAsync(t=>(decimal?)t.Amount)??0m;
        var breakdown=await q.Where(t=>t.Type=="Expense").GroupBy(t=>t.Category!.Name).Select(g=>new{category=g.Key,amount=g.Sum(t=>t.Amount)}).ToListAsync();
        var recent=await db.Transactions.Where(t=>t.UserId==CurrentUserId).OrderByDescending(t=>t.Date).Take(8).Select(t=>new{t.TransactionId,t.Title,t.Amount,t.Type,CategoryName=t.Category!.Name,t.Date}).ToListAsync();
        var allIncome=await db.Transactions.Where(t=>t.UserId==CurrentUserId&&t.Type=="Income").SumAsync(t=>(decimal?)t.Amount)??0m;
        var allExpense=await db.Transactions.Where(t=>t.UserId==CurrentUserId&&t.Type=="Expense").SumAsync(t=>(decimal?)t.Amount)??0m;
        return Ok(new{income,expenses,savings=income-expenses,balance=allIncome-allExpense,categoryBreakdown=breakdown,recentTransactions=recent});
    }
}

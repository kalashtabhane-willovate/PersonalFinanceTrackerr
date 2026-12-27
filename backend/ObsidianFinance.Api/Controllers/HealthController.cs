using Microsoft.AspNetCore.Mvc;
using ObsidianFinance.Api.Data;

namespace ObsidianFinance.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly FinanceDbContext _db;

    public HealthController(FinanceDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var canConnect = await _db.Database.CanConnectAsync();
        return Ok(new
        {
            status = canConnect ? "healthy" : "degraded",
            database = canConnect ? "connected" : "unreachable",
            timestamp = DateTime.UtcNow,
            service = "ObsidianFinance.Api"
        });
    }
}

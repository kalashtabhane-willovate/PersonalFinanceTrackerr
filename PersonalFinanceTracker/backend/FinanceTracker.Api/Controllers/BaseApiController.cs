using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
namespace FinanceTracker.Api.Controllers;
[ApiController]
public abstract class BaseApiController : ControllerBase
{
    protected int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new UnauthorizedAccessException());
}

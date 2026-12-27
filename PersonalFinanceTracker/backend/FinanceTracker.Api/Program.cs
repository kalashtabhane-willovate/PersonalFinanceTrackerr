using System.Text;
using FinanceTracker.Api.Data;
using FinanceTracker.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Railway PostgreSQL connection
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

if (string.IsNullOrEmpty(connectionString))
{
    var pg = new NpgsqlConnectionStringBuilder
    {
        Host = builder.Configuration["PGHOST"],
        Port = int.TryParse(builder.Configuration["PGPORT"], out var port) ? port : 5432,
        Database = builder.Configuration["PGDATABASE"],
        Username = builder.Configuration["PGUSER"],
        Password = builder.Configuration["PGPASSWORD"],
        SslMode = SslMode.Require
    };

    connectionString = pg.ConnectionString;
}

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// JWT configuration
var jwt = builder.Configuration.GetSection("Jwt");
var key = jwt["Key"] ?? throw new InvalidOperationException("JWT Key is missing.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();

// CORS
var frontendUrl = builder.Configuration["FRONTEND_URL"];

builder.Services.AddCors(options =>
    options.AddPolicy("Frontend", policy =>
    {
        var origins = new List<string> { "http://localhost:5173" };

        if (!string.IsNullOrWhiteSpace(frontendUrl))
            origins.Add(frontendUrl);

        policy.WithOrigins(origins.ToArray())
              .AllowAnyHeader()
              .AllowAnyMethod();
    }));

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/", () => Results.Ok(new
{
    app = "Personal Finance Tracker API",
    status = "running"
}));

app.Run();
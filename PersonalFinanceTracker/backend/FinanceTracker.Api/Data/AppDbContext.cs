using FinanceTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Data;
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Budget> Budgets => Set<Budget>();
    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<User>().HasIndex(x => x.Email).IsUnique();
        model.Entity<User>().Property(x => x.FullName).HasMaxLength(80).IsRequired();
        model.Entity<User>().Property(x => x.Email).HasMaxLength(254).IsRequired();
        model.Entity<User>().Property(x => x.PasswordHash).IsRequired();
        model.Entity<Category>().Property(x => x.Name).HasMaxLength(50).IsRequired();
        model.Entity<Category>().Property(x => x.Type).HasMaxLength(10).IsRequired();
        model.Entity<Category>().HasOne(x => x.User).WithMany(x => x.Categories).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<Transaction>().Property(x => x.Amount).HasPrecision(18,2);
        model.Entity<Transaction>().Property(x => x.Title).HasMaxLength(100).IsRequired();
        model.Entity<Transaction>().Property(x => x.Type).HasMaxLength(10).IsRequired();
        model.Entity<Transaction>().Property(x => x.PaymentMethod).HasMaxLength(30);
        model.Entity<Transaction>().Property(x => x.Description).HasMaxLength(500);
        model.Entity<Transaction>().HasOne(x => x.User).WithMany(x => x.Transactions).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<Transaction>().HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<Budget>().Property(x => x.MonthlyLimit).HasPrecision(18,2);
        model.Entity<Budget>().HasIndex(x => new { x.UserId, x.CategoryId, x.Month, x.Year }).IsUnique();
        model.Entity<Budget>().HasOne(x => x.User).WithMany(x => x.Budgets).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<Budget>().HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<Budget>().ToTable(t => t.HasCheckConstraint("CK_Budgets_Month", "\"Month\" BETWEEN 1 AND 12"));
        model.Entity<Budget>().ToTable(t => t.HasCheckConstraint("CK_Budgets_Year", "\"Year\" BETWEEN 2000 AND 2100"));
        model.Entity<Budget>().ToTable(t => t.HasCheckConstraint("CK_Budgets_Limit", "\"MonthlyLimit\" > 0"));
    }
}

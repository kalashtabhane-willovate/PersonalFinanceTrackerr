using Microsoft.EntityFrameworkCore;
using ObsidianFinance.Api.Models;

namespace ObsidianFinance.Api.Data;

public class FinanceDbContext : DbContext
{
    public FinanceDbContext(DbContextOptions<FinanceDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Budget> Budgets => Set<Budget>();
    public DbSet<SavingsGoal> SavingsGoals => Set<SavingsGoal>();
    public DbSet<RecurringPayment> RecurringPayments => Set<RecurringPayment>();
    public DbSet<Debt> Debts => Set<Debt>();
    public DbSet<NetWorthAccount> NetWorthAccounts => Set<NetWorthAccount>();
    public DbSet<NetWorthSnapshot> NetWorthSnapshots => Set<NetWorthSnapshot>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.FullName).HasMaxLength(120).IsRequired();
            e.Property(u => u.Email).HasMaxLength(180).IsRequired();
            e.Property(u => u.Currency).HasMaxLength(10).HasDefaultValue("USD");
            e.Property(u => u.MonthlyIncomeTarget).HasPrecision(18, 2);
            e.Property(u => u.AccentPreference).HasMaxLength(32).HasDefaultValue("violet");
            e.Property(u => u.Role).HasMaxLength(32).HasDefaultValue("User");
        });

        modelBuilder.Entity<Category>(e =>
        {
            e.HasIndex(c => new { c.UserId, c.Name, c.Type }).IsUnique();
            e.Property(c => c.Name).HasMaxLength(80).IsRequired();
            e.Property(c => c.Type).HasMaxLength(16).IsRequired();
            e.Property(c => c.Color).HasMaxLength(20).HasDefaultValue("#8b5cf6");
            e.Property(c => c.Icon).HasMaxLength(40).HasDefaultValue("tag");
            e.HasOne(c => c.User).WithMany(u => u.Categories).HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Transaction>(e =>
        {
            e.HasIndex(t => new { t.UserId, t.Date });
            e.Property(t => t.Title).HasMaxLength(160).IsRequired();
            e.Property(t => t.Merchant).HasMaxLength(120);
            e.Property(t => t.Notes).HasMaxLength(500);
            e.Property(t => t.Amount).HasPrecision(18, 2);
            e.Property(t => t.Type).HasMaxLength(16).IsRequired();
            e.Property(t => t.PaymentMethod).HasMaxLength(40).HasDefaultValue("Card");
            e.Property(t => t.Status).HasMaxLength(20).HasDefaultValue("completed");
            e.Property(t => t.Tags).HasMaxLength(200);
            e.HasOne(t => t.User).WithMany(u => u.Transactions).HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(t => t.Category).WithMany(c => c.Transactions).HasForeignKey(t => t.CategoryId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Budget>(e =>
        {
            e.HasIndex(b => new { b.UserId, b.CategoryId, b.Month, b.Year }).IsUnique();
            e.Property(b => b.MonthlyLimit).HasPrecision(18, 2);
            e.HasOne(b => b.User).WithMany(u => u.Budgets).HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(b => b.Category).WithMany(c => c.Budgets).HasForeignKey(b => b.CategoryId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SavingsGoal>(e =>
        {
            e.Property(g => g.Name).HasMaxLength(120).IsRequired();
            e.Property(g => g.TargetAmount).HasPrecision(18, 2);
            e.Property(g => g.CurrentAmount).HasPrecision(18, 2);
            e.Property(g => g.MonthlyContribution).HasPrecision(18, 2);
            e.Property(g => g.Category).HasMaxLength(60).HasDefaultValue("General");
            e.Property(g => g.Color).HasMaxLength(20).HasDefaultValue("#8b5cf6");
            e.Property(g => g.Icon).HasMaxLength(40).HasDefaultValue("target");
            e.Property(g => g.Notes).HasMaxLength(400);
            e.HasOne(g => g.User).WithMany(u => u.SavingsGoals).HasForeignKey(g => g.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RecurringPayment>(e =>
        {
            e.Property(r => r.Name).HasMaxLength(120).IsRequired();
            e.Property(r => r.Amount).HasPrecision(18, 2);
            e.Property(r => r.Type).HasMaxLength(16).HasDefaultValue("expense");
            e.Property(r => r.Frequency).HasMaxLength(20).HasDefaultValue("monthly");
            e.Property(r => r.Status).HasMaxLength(20).HasDefaultValue("active");
            e.Property(r => r.PaymentMethod).HasMaxLength(40).HasDefaultValue("Card");
            e.Property(r => r.Notes).HasMaxLength(400);
            e.HasOne(r => r.User).WithMany(u => u.RecurringPayments).HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.Category).WithMany(c => c.RecurringPayments).HasForeignKey(r => r.CategoryId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Debt>(e =>
        {
            e.Property(d => d.Name).HasMaxLength(120).IsRequired();
            e.Property(d => d.Lender).HasMaxLength(120);
            e.Property(d => d.OriginalBalance).HasPrecision(18, 2);
            e.Property(d => d.CurrentBalance).HasPrecision(18, 2);
            e.Property(d => d.InterestRate).HasPrecision(6, 3);
            e.Property(d => d.MinimumPayment).HasPrecision(18, 2);
            e.Property(d => d.DebtType).HasMaxLength(40).HasDefaultValue("Credit Card");
            e.Property(d => d.Status).HasMaxLength(20).HasDefaultValue("active");
            e.Property(d => d.Notes).HasMaxLength(400);
            e.HasOne(d => d.User).WithMany(u => u.Debts).HasForeignKey(d => d.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<NetWorthAccount>(e =>
        {
            e.Property(a => a.Name).HasMaxLength(120).IsRequired();
            e.Property(a => a.AccountType).HasMaxLength(20).IsRequired();
            e.Property(a => a.Category).HasMaxLength(40).IsRequired();
            e.Property(a => a.Balance).HasPrecision(18, 2);
            e.Property(a => a.Institution).HasMaxLength(120);
            e.Property(a => a.Notes).HasMaxLength(400);
            e.HasOne(a => a.User).WithMany(u => u.NetWorthAccounts).HasForeignKey(a => a.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<NetWorthSnapshot>(e =>
        {
            e.HasIndex(s => new { s.UserId, s.Month, s.Year }).IsUnique();
            e.Property(s => s.TotalAssets).HasPrecision(18, 2);
            e.Property(s => s.TotalLiabilities).HasPrecision(18, 2);
            e.Property(s => s.NetWorth).HasPrecision(18, 2);
            e.HasOne(s => s.User).WithMany(u => u.NetWorthSnapshots).HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}

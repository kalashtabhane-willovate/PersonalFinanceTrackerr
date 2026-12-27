# Obsidian — Personal Finance Tracker

A complete, local-first, full-stack Personal Finance Tracker built from scratch with **React + Vite**, **ASP.NET Core 8**, **C#**, **PostgreSQL**, **Entity Framework Core**, and **JWT Authentication**.

Zero external APIs, zero API keys, and zero paid third-party services — everything runs 100% locally.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router 6, Framer Motion, Recharts, Lucide Icons, Axios
- **Backend:** ASP.NET Core 8 Web API, Entity Framework Core 8, Npgsql PostgreSQL Provider, Swagger/OpenAPI
- **Database:** PostgreSQL 15+ (tested on PostgreSQL 17)
- **Security:** PBKDF2-SHA256 password hashing (100,000 iterations + random salt + constant-time verify), JWT Bearer tokens, strict user-scoped data isolation on every endpoint

---

## Features

- **Authentication & Security:** Login-first flow, Registration (with optional 6-month realistic sample data seed), JWT protected routes, Profile Settings, Change Password, Logout
- **Dashboard:** Asymmetric hero cashflow banner, 6-month area trajectory chart, spending breakdown donut, budget pulse, savings momentum, upcoming bills timeline, local intelligence insights, recent activity feed
- **Transactions CRUD:** Full create/read/update/delete, multi-filter search, type tabs, category filter, date range, sorting, pagination, RFC 4180 CSV export
- **Categories Studio:** Income & expense taxonomy with custom colors, icons, entry counts, and totals
- **Monthly Budgets:** Category limits with alert thresholds, runway ring, status indicators (`healthy` / `warning` / `exceeded`), and one-click **Copy Last Month**
- **Savings Goals:** Radial progress rings, estimated payoff timeline, and **Contribute Funds** modal (with optional transaction logging)
- **Bills & Recurring:** Track weekly/biweekly/monthly/quarterly/yearly bills and income with annualized burn rate and one-click **Mark Paid**
- **Financial Calendar:** Interactive monthly calendar combining transactions, recurring bills, and debt due dates with a Day Inspector panel
- **Analytics Deep Dive:** 3/6/12-month horizon switcher, Income vs Expenses composed chart, Savings Rate trend, Day-of-Week spending chart, Category Pareto, Payment Method split, and Top Merchants leaderboard
- **Debt Tracker:** Avalanche (highest APR) vs Snowball (lowest balance) priority switcher, payoff progress tracks, and **Log Payment** flow
- **Net Worth:** Unified balance sheet for assets and liabilities, historical net worth area chart, asset allocation donut, and **Capture Snapshot**
- **Reports & Insights:** Local rule-based Financial Health Score (0–100), actionable insights, executive P&L summary, and full CSV report export
- **Command Palette:** Press `Ctrl+K` (or `Cmd+K`) anywhere to jump instantly between pages
- **Privacy Mode:** One-click eye toggle in the top bar (and default preference in Settings) to mask all monetary values

---

## Project Structure

```text
PersonalFinanceTracker/
├── backend/
│   └── ObsidianFinance.Api/
│       ├── Controllers/          # Auth, Health, Dashboard, Transactions, Categories, Budgets, SavingsGoals, Recurring, Debts, NetWorth, Analytics, Reports, Demo
│       ├── Data/                 # FinanceDbContext & PostgreSQL schema configuration
│       ├── DTOs/                 # Validated request/response DTOs
│       ├── Middleware/           # Global exception handling middleware
│       ├── Models/               # User, Category, Transaction, Budget, SavingsGoal, RecurringPayment, Debt, NetWorthAccount, NetWorthSnapshot
│       ├── Services/             # PBKDF2 PasswordHasher, JWT TokenService, SeedService
│       ├── appsettings.json      # PostgreSQL connection string & JWT config
│       └── Program.cs
├── frontend/
│   ├── src/
│   │   ├── components/           # Layout, TransactionModal, UI primitives, Icon map
│   │   ├── context/              # AuthContext (auth, currency, month period, privacy, toasts)
│   │   ├── pages/                # 12 unique pages + AuthPage
│   │   ├── services/             # Axios API client & endpoint wrappers
│   │   ├── utils/                # Formatting & CSV download helpers
│   │   ├── App.jsx
│   │   ├── index.css             # Obsidian dark glassmorphism design system
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Local Setup & Run Commands

### Prerequisites
- .NET 8 SDK
- Node.js 20+ and npm
- PostgreSQL 15+ running locally on port `5432`

### 1. Configure PostgreSQL
Update the connection string in `backend/ObsidianFinance.Api/appsettings.json` if your local PostgreSQL username/password differs:

```json
"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=ObsidianFinanceDb;Username=postgres;Password=YOUR_PASSWORD"
}
```

### 2. Run the Backend API (Terminal 1)
```powershell
cd backend\ObsidianFinance.Api
dotnet restore
dotnet ef database update
dotnet run
```
- API runs at: `http://localhost:5180`
- Swagger UI: `http://localhost:5180/swagger`
- Health Check: `http://localhost:5180/api/health`

*(Note: `dotnet ef` creates the `ObsidianFinanceDb` database automatically. The API also calls `db.Database.Migrate()` on startup.)*

### 3. Run the Frontend (Terminal 2)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
- App runs at: `http://localhost:5173`

### 4. First Login
Open `http://localhost:5173`, switch to **Create Account**, and optionally keep **"Pre-populate 6 months of realistic sample data"** checked to explore all 12 modules immediately — or uncheck it to start with a clean vault and default categories.

---

## Security Notes
- Replace `Jwt:Key` and database credentials with environment variables or `dotnet user-secrets` before any production deployment.
- All endpoints except `/api/auth/register`, `/api/auth/login`, and `/api/health` require a valid `Authorization: Bearer <token>` header.
- Every database query is scoped to the authenticated user's `UserId` extracted from the JWT claims.

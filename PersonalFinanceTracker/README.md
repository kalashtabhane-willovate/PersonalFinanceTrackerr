# Personal Finance Tracker

A full-stack finance tracker built with React + Vite, ASP.NET Core Web API, Entity Framework Core and PostgreSQL.

## Features
- Register/login with JWT authentication and hashed passwords
- User-scoped transactions, categories and budgets
- Income/expense CRUD
- Monthly category budgets (`UserId`, `CategoryId`, `MonthlyLimit`, `Month`, `Year`)
- Dashboard totals and category/month analytics
- Dark/light theme
- React Router, Axios, controlled forms, loading/error states
- Swagger, CORS, DTO validation and EF Core migrations

## Requirements
- Node.js 20+ and npm
- .NET 8 SDK
- PostgreSQL 15+
- Git

## 1. Database
Create a PostgreSQL database:
```sql
CREATE DATABASE personal_finance_tracker;
```
The backend uses the connection string in `backend/FinanceTracker.Api/appsettings.json`.
Change username/password for your local PostgreSQL installation.

## 2. Run backend
```bash
cd backend/FinanceTracker.Api
dotnet restore
dotnet tool install --global dotnet-ef --version 8.0.11
dotnet ef migrations add InitialCreate
dotnet ef database update
dotnet run
```
Swagger is available at the URL printed by `dotnet run`, usually `/swagger`.

If `dotnet-ef` is already installed, update it instead:
```bash
dotnet tool update --global dotnet-ef --version 8.0.11
```

## 3. Run frontend
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
On Windows PowerShell, use `Copy-Item .env.example .env`.
Open the Vite URL, usually http://localhost:5173.

Set `VITE_API_URL` in `.env` to the backend URL printed by `dotnet run`, including `/api` only if you change the Axios base URL. Default:
`VITE_API_URL=http://localhost:5080/api`

The backend is configured for `http://localhost:5173`. If Vite uses another port, update CORS in `Program.cs`.

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET/POST /api/transactions`
- `PUT/DELETE /api/transactions/{id}`
- `GET/POST /api/categories`
- `PUT/DELETE /api/categories/{id}`
- `GET/POST /api/budgets`
- `PUT/DELETE /api/budgets/{id}`
- `GET /api/dashboard?month=12&year=2026`

All non-auth endpoints require `Authorization: Bearer <token>`. User IDs are taken from JWT claims, not trusted from request bodies.

## Notes
- This is a learning/demo application, not a financial institution product.
- Do not deploy with the development JWT key or default database password. Use user secrets/environment variables and HTTPS.
- Amounts use `decimal` in C# and `numeric(18,2)` in PostgreSQL.
- Budget records are unique per user/category/month/year.
- Seed categories are created for each new user at registration.
- PDF Day 5 is not specified; use it for revision and UI practice.

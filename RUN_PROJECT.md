# NESTIVA — Windows 11 Local Run Guide

Complete step-by-step guide to start, verify, stop, restart, and troubleshoot **NESTIVA** on Windows 11 using local **PostgreSQL 19**.

---

## Project Architecture (Important)

This project has **one root `package.json`** — there are **no separate `frontend/` or `backend/` folders**.

- **Backend + Frontend run together in ONE terminal** via `tsx server.ts`:
  - Express API (`/api/*`) + Vite React dev middleware
  - URL: **`http://localhost:3000`**
  - Internal Vite HMR WebSocket port: `24678`
- **Database:** Local PostgreSQL 19
  - Host: `localhost`
  - Port: `5432`
  - Database: `nestiva`
  - Username: `postgres`
  - Windows service name: `postgresql-x64-19`
- **Project folder:** `C:\Users\Devraj\Desktop\Real_estate-main`
- **PowerShell tip:** If Windows blocks `npm.ps1`, use `npm.cmd` and `npx.cmd` in PowerShell (or use Command Prompt `cmd` with plain `npm` / `npx`).

> **Storage note:** Listings, locations, property types, inquiries, saved items, consultations, audit logs, and user profile/role mirrors are stored in local PostgreSQL (`nestiva`). Google Sign-In / Email authentication and Firestore fallback still require internet access. Property photos use the 6 bundled local presets in `src/assets/images/`.

---

## Quick Daily Startup (Normal Day)

Once PostgreSQL and `node_modules` are already set up, starting NESTIVA takes **2 steps**:

1. Open **PowerShell** (or **CMD**) and go to the project folder:
   ```powershell
   cd C:\Users\Devraj\Desktop\Real_estate-main
   ```
2. Start both backend and frontend:
   - **PowerShell:**
     ```powershell
     npm.cmd run dev
     ```
   - **CMD:**
     ```cmd
     npm run dev
     ```
3. Wait for:
   ```text
   NESTIVA server listening on http://0.0.0.0:3000
   ```
4. Open **http://localhost:3000** in your browser.

---

## 1. Open the Project in the Correct Folder

Always check your prompt shows `Real_estate-main` before running Node or Drizzle commands.

### PowerShell
```powershell
cd C:\Users\Devraj\Desktop\Real_estate-main
```

### Command Prompt (CMD)
```cmd
cd /d C:\Users\Devraj\Desktop\Real_estate-main
```

---

## 2. Check & Start PostgreSQL 19 Service

### Check if PostgreSQL 19 is running

**PowerShell:**
```powershell
Get-Service postgresql-x64-19
```

**CMD:**
```cmd
sc query postgresql-x64-19
```

Look for `Running`. If you are unsure of the exact service name:
```powershell
Get-Service *postgres*
```

### Start PostgreSQL 19 if it is stopped
*(Run PowerShell or CMD as **Administrator**.)*

**PowerShell (Admin):**
```powershell
Start-Service postgresql-x64-19
```

**CMD (Admin):**
```cmd
net start postgresql-x64-19
```

*(GUI alternative: press `Win + R` → type `services.msc` → find **postgresql-x64-19** → right-click → **Start**.)*

### Verify port 5432 is listening

**PowerShell:**
```powershell
Test-NetConnection -ComputerName localhost -Port 5432
```

**CMD:**
```cmd
netstat -ano | findstr :5432
```

---

## 3. Verify the `nestiva` Database Exists & Password Works

*(When `psql` prompts `Password for user postgres:`, nothing appears as you type — type your password and press **Enter**.)*

### List all databases (confirm `nestiva` exists)

**PowerShell:**
```powershell
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -h localhost -p 5432 -l
```

**CMD:**
```cmd
"C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -h localhost -p 5432 -l
```

### Test connection directly to `nestiva`

**PowerShell:**
```powershell
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -d nestiva -h localhost -p 5432 -c "SELECT current_database(), current_user, version();"
```

**CMD:**
```cmd
"C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -d nestiva -h localhost -p 5432 -c "SELECT current_database(), current_user, version();"
```

### Check existing tables in `nestiva` (read-only)

**PowerShell:**
```powershell
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -d nestiva -h localhost -p 5432 -c "\dt"
```

**CMD:**
```cmd
"C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -d nestiva -h localhost -p 5432 -c "\dt"
```

Expected 10 tables:
`agents`, `audit_logs`, `cities`, `consultations`, `inquiries`, `properties`, `property_types`, `saved_properties`, `states`, `users`

---

## 4. Check `.env` Configuration

Make sure `.env` exists in the project root (not `.env.txt`!).

**PowerShell:**
```powershell
Get-ChildItem -Force .env*
```

**CMD:**
```cmd
dir /a .env*
```

If Notepad saved it as `.env.txt`, rename it:
- **PowerShell:** `Rename-Item .env.txt .env`
- **CMD:** `ren .env.txt .env`

Open `.env` with `notepad .env` and confirm:
```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
PORT=3000

SQL_HOST=localhost
SQL_PORT=5432
SQL_DB_NAME=nestiva
SQL_USER=postgres
SQL_PASSWORD="YOUR_ACTUAL_POSTGRES_PASSWORD"

# Include these if using an older copy of src/db/drizzle.config.ts
SQL_ADMIN_USER=postgres
SQL_ADMIN_PASSWORD="YOUR_ACTUAL_POSTGRES_PASSWORD"
```

> Always wrap `SQL_PASSWORD` in double quotes `"..."` if it contains `#`, spaces, or special characters.

---

## 5. Install Dependencies (ONLY if `node_modules` is missing)

Because backend and frontend share one root `package.json`, there is only **one** install command (do **not** reinstall if `node_modules` already exists and works).

Check if `node_modules` exists:
- **PowerShell:** `Test-Path node_modules`
- **CMD:** `if exist node_modules (echo OK) else (echo MISSING)`

If missing (`False` / `MISSING`), install with `--legacy-peer-deps` (needed because `drizzle-kit` uses `esbuild@0.25` while `vite@8` lists `esbuild@0.27/0.28` as an optional peer):

**PowerShell:**
```powershell
npm.cmd install --legacy-peer-deps
```

**CMD:**
```cmd
npm install --legacy-peer-deps
```

---

## 6. Database Migrations (ONLY when schema changes or on a brand-new empty DB)

This does **not** delete your existing data. Run from `C:\Users\Devraj\Desktop\Real_estate-main`.

### Using the direct Drizzle command (works on all copies of the project)

**PowerShell:**
```powershell
npx.cmd drizzle-kit push --force --config=src/db/drizzle.config.ts
```

**CMD:**
```cmd
npx drizzle-kit push --force --config=src/db/drizzle.config.ts
```

### Using `package.json` scripts (latest synced copy)

| Purpose | PowerShell | CMD |
| --- | --- | --- |
| Apply generated SQL migration (`drizzle/0000_brainy_hercules.sql`) | `npm.cmd run db:migrate` | `npm run db:migrate` |
| Push schema directly | `npm.cmd run db:push` | `npm run db:push` |
| Verify connection & table row counts | `npm.cmd run db:verify` | `npm run db:verify` |
| Verify + idempotent seed (safe on existing DB) | `npm.cmd run db:seed` | `npm run db:seed` |
| Generate new migration after editing `src/db/schema.ts` | `npm.cmd run db:generate` | `npm run db:generate` |

---

## 7. Start Backend + Frontend Together

One command starts both the Express backend API and the Vite React frontend on **`http://localhost:3000`**. No second terminal is required.

**PowerShell:**
```powershell
npm.cmd run dev
```

**CMD:**
```cmd
npm run dev
```

Wait until you see:
```text
NESTIVA server listening on http://0.0.0.0:3000
```

Open **`http://localhost:3000`** in your browser.
*(On the first API request against an empty database, `server.ts` automatically seeds the 23 property types, 36 Indian States/UTs, 113 cities, and sample listings.)*

### Optional: verify API & database are responding
Open a **second** terminal while the server is running:

**PowerShell:**
```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:3000/api/meta | Select-Object @{n='propertyTypes';e={$_.propertyTypes.Count}}, @{n='states';e={$_.states.Count}}, @{n='cities';e={$_.cities.Count}}
```

**CMD:**
```cmd
curl http://localhost:3000/api/health
```

Expected: `ok: true` and `propertyTypes: 23`, `states: 36`, `cities: 113`.

### Optional: Production build & run (local)
If you want to serve the compiled frontend instead of Vite dev middleware:

**PowerShell:**
```powershell
npm.cmd run build
$env:NODE_ENV="production"
npm.cmd start
```

**CMD:**
```cmd
npm run build
set NODE_ENV=production
npm start
```

---

## 8. Stop the App Safely

### Normal stop (recommended)
In the terminal running `npm.cmd run dev` (or `npm run dev`), press:
```text
Ctrl + C
```
If prompted `Terminate batch job (Y/N)?`, type `Y` and press **Enter**.

### Force stop if port 3000 or 24678 is still stuck

**PowerShell:**
```powershell
Get-NetTCPConnection -LocalPort 3000,24678 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

**CMD:**
```cmd
for /f "tokens=5" %a in ('netstat -aon ^| findstr ":3000 :24678" ^| findstr LISTENING') do taskkill /F /PID %a
```

### Restart the app
1. Stop with `Ctrl + C` (or the port-cleanup command above).
2. Run `npm.cmd run dev` (PowerShell) or `npm run dev` (CMD).

### Stop PostgreSQL 19 (optional — usually leave it running)
**PowerShell (Admin):** `Stop-Service postgresql-x64-19`
**CMD (Admin):** `net stop postgresql-x64-19`

---

## 9. Troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell execution policy | Use `npm.cmd` / `npx.cmd`, use CMD, or run once: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| `ERESOLVE` peer conflict (`esbuild`) | `drizzle-kit` vs `vite@8` optional peer | Run `npm.cmd install --legacy-peer-deps` |
| `'tsx' is not recognized` | Dependencies not installed | Run `npm.cmd install --legacy-peer-deps` inside `Real_estate-main` |
| `C:\Users\Devraj\src\db\drizzle.config.ts file does not exist` | Wrong folder | Run `cd C:\Users\Devraj\Desktop\Real_estate-main` first |
| `Missing script: "db:migrate"` / `"db:seed"` | Older local copy | Run `npx.cmd drizzle-kit push --force --config=src/db/drizzle.config.ts` directly, or sync latest files from AI Studio |
| `EADDRINUSE: address already in use 0.0.0.0:3000` | Old server still running | Run the force-stop command in **Section 8**, then start `npm.cmd run dev` |
| `password authentication failed for user "postgres"` (`28P01`) | Wrong/unquoted password in `.env` | Verify password with `psql`, update `SQL_PASSWORD` and `SQL_ADMIN_PASSWORD` in double quotes in `.env`, then restart server |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL 19 service stopped | Run `Start-Service postgresql-x64-19` (Admin PowerShell) or `net start postgresql-x64-19` (Admin CMD) |
| Vite warning about `__dirname` or `npm warn install-scripts` | Non-fatal deprecation/security notice | Safe to ignore |
| Google Sign-In or protected dashboard actions fail | No internet / Firebase Auth unreachable | Check internet connection (public browsing works offline) |

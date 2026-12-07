# IT Asset Lifecycle Management

This app tracks IT equipment from registration through assignment, repair, and retirement. It also keeps an employee directory and a timeline of each asset's activity.

## What you can do

- **Dashboard** shows totals for available, assigned, in-repair, and retired assets.
- **Asset Inventory** lets you search by serial number, name, category, or assignee. Filter by status or category and use a row's three-dot menu to edit asset details or manage its lifecycle. The list shows up to 10 assets per page.
- **Create Asset** registers equipment using a unique serial number and a category from the catalog. New assets start as Available.
- **Employee List** lets you search by employee ID, name, or email and edit details from the three-dot menu. The list shows up to 10 employees per page.
- **Create Employee** registers a name and email. Enter a number such as `15` or a formatted ID such as `EMP-0015`, or leave the ID blank for automatic numbering.
- **Asset History** shows status changes, employees, notes, and timestamps in chronological order.

Use the sidebar theme toggle to switch between the cream-and-brown light theme and the monochrome dark theme.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, shadcn/ui, Radix UI, and Sonner |
| Backend | Node.js, Express, Zod, dotenv, and mysql2 |
| Database | MySQL with InnoDB |

## Run locally

You need Node.js 20.19+ on the 20.x line or Node.js 22.12+, npm, and MySQL 8.0.22 or later. The examples below use Windows PowerShell. Use `npm` in shells where `npm.cmd` is unavailable.

### 1. Set up MySQL

For a fresh installation, open the MySQL CLI as an administrator from the repository root and run the following. Replace the example password with one you choose. If you opened the CLI from another folder, use the absolute path to the schema file in the `SOURCE` command. [Database schema](backend/schema.sql)

```sql
CREATE DATABASE IF NOT EXISTS asset_management;
USE asset_management;
SOURCE backend/schema.sql
CREATE USER 'asset_app'@'localhost' IDENTIFIED BY 'replace_with_your_password';
GRANT SELECT ON asset_management.* TO 'asset_app'@'localhost';
GRANT INSERT, UPDATE ON asset_management.employees TO 'asset_app'@'localhost';
GRANT INSERT, UPDATE, DELETE ON asset_management.assets TO 'asset_app'@'localhost';
GRANT INSERT, DELETE ON asset_management.asset_history TO 'asset_app'@'localhost';
```

If the application account already exists, use its current password and apply the grants. To upgrade a database created before employee removal was added, run the employee removal migration as an administrator against that database. This allows removing an employee from the directory while keeping their past audit history. [Employee removal migration](backend/migrations/003_employee_removal.sql)

```sql
USE asset_management;
SOURCE backend/migrations/003_employee_removal.sql
GRANT UPDATE ON asset_management.employees TO 'asset_app'@'localhost';
```

### 2. Configure and start the backend

Create `backend/.env` with your local database credentials. Git ignores local environment files.

```dotenv
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=asset_app
DB_PASSWORD="replace_with_your_password"
DB_NAME=asset_management
DB_LOCAL_ALLOW_PUBLIC_KEY_RETRIEVAL=false
```

In the first terminal, start from the repository root.

```powershell
cd backend
npm.cmd ci
npm.cmd start
```

Open [http://localhost:3000/api/health](http://localhost:3000/api/health). A connected backend responds with HTTP `200` and `{"status":"ok","database":"connected"}`.

### 3. Start the frontend

Open a second terminal from the repository root.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open [http://localhost:5173](http://localhost:5173), or the URL Vite prints. Keep both terminals running. Vite forwards `/api` requests to `http://127.0.0.1:3000` by default. If you change the backend port, set `API_PROXY_TARGET` in a local frontend environment file. A frontend hosted on a separate origin can set `VITE_API_BASE_URL` to its backend's API base, including `/api`. [Frontend environment example](frontend/.env.example)

### 4. Build or preview the frontend

Run these commands from `frontend/`. The build writes to `frontend/dist/` relative to the repository root. Keep the backend running while previewing the build.

```powershell
npm.cmd run build
npm.cmd run preview
```

## Asset and employee rules

| Action | Allowed starting status | Outcome |
| --- | --- | --- |
| Assign | Available | Assigned to the selected employee |
| Return | Assigned | Available for `GOOD` condition or In Repair for `DAMAGED` |
| Send to repair | Available or Assigned | In Repair, with any current assignment cleared |
| Complete repair | In Repair | Available |
| Retire | Available, Assigned, or In Repair | Retired, with any current assignment cleared |
| Delete asset | Available with creation-only history | Permanently removes the asset and its history after confirmation |

The server saves each lifecycle change and its history entry in one database transaction. Categories come from a controlled list. For example, Laptop, Laptops, and Notebook are treated as the same category. When an employee already has an asset in that category, the app asks for confirmation before assigning another.

Employee names and email addresses are validated. Emails must be unique among active employees. An employee can be removed from the directory once all their assets have been returned or otherwise unassigned. Past asset history retains the employee reference, and the email becomes available for reuse. Employee IDs stay fixed after creation.

## API reference

Paths are relative to the backend, which runs on port `3000` by default.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Check the API's connection to MySQL |
| GET | `/api/employees` | List active employees |
| POST | `/api/employees` | Create an employee with `full_name`, `email`, and optional `id` |
| PUT | `/api/employees/:id` | Update an employee's name and email |
| DELETE | `/api/employees/:id` | Remove an employee with no assigned assets |
| GET | `/api/assets` | List assets, with optional `status` and `category` query parameters |
| GET | `/api/assets/categories` | List supported asset categories |
| GET | `/api/assets/:id` | Read one asset |
| POST | `/api/assets` | Create an asset with `name`, `serial_number`, and `category` |
| PUT | `/api/assets/:id` | Update an asset's name, serial number, and category |
| DELETE | `/api/assets/:id` | Permanently delete an available asset with creation-only history |
| GET | `/api/assets/:id/history` | Read the asset's audit timeline |
| POST | `/api/assets/:id/assign` | Assign an asset using `employee_id` and optional `notes` |
| POST | `/api/assets/:id/return` | Return an asset using `condition` and optional `notes` |
| POST | `/api/assets/:id/repair` | Send an asset to repair, with optional `notes` |
| POST | `/api/assets/:id/complete-repair` | Complete a repair, with optional `notes` |
| POST | `/api/assets/:id/retire` | Retire an asset, with optional `notes` |

A duplicate category assignment returns HTTP `409` with the code `SAME_CATEGORY_ASSIGNMENT`. To confirm the assignment, retry with `confirm_same_category: true`. Other common responses are `400` for invalid input, `404` for a missing record, and `409` for conflicts such as duplicate serial numbers or disallowed status changes.

## Project structure

```text
backend/
  app.js           Express routes and middleware
  server.js        Backend entry point
  config/          Environment validation and MySQL connection pool
  routes/          API endpoints
  controllers/     Request and response handling
  validators/      Zod request schemas
  services/        Business rules, SQL queries, and transactions
  domain/          Asset categories and statuses
  middleware/      Shared API error handling
  migrations/      Updates for existing databases
  schema.sql       Full schema for a fresh database

frontend/
  src/pages/       Dashboard, inventory, employee, creation, and history screens
  src/components/  Tables, forms, dialogs, and shared UI
  src/hooks/       List pagination
  src/services/    HTTP client
  src/utils/       Formatting, filters, and navigation
  vite.config.js   Build and development proxy settings
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Vite reports `ECONNREFUSED` for `/api` | Start the backend and check that its port matches `API_PROXY_TARGET`. |
| The health endpoint returns `503` | Start MySQL and check the host, database name, credentials, and grants in the setup steps. |
| The backend logs `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` | For a trusted local MySQL server, set `DB_LOCAL_ALLOW_PUBLIC_KEY_RETRIEVAL=true` in `backend/.env` and restart the backend. |
| The category selector is empty | Check that `GET /api/assets/categories` returns the category list. Restart the backend if it is running an older version of the code. |
| Employee editing or removal fails on an existing database | Apply the employee removal migration and verify the application's `UPDATE` grant on `employees`. |

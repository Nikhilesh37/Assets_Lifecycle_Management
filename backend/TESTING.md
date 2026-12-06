# Backend tests

From the backend directory, run `npm install` to install Jest and Supertest.
Use `npm run test:unit` for the lifecycle transition tests. The unit tests
run without MySQL.

## Set up the integration database

In MySQL as an administrator, create a separate database and test account.
Choose a password and use it in both the SQL and the test environment file.

```sql
CREATE DATABASE IF NOT EXISTS asset_management_test;
USE asset_management_test;
SOURCE C:/Project/Asset-Lifecycle-Managment-System/backend/schema.sql;
CREATE USER 'asset_test'@'localhost' IDENTIFIED BY 'replace_with_your_test_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON asset_management_test.* TO 'asset_test'@'localhost';
```

If the test account already exists, use its current password and run the grant
without repeating CREATE USER. If the test database has the Phase 1 schema,
apply `migrations/002_asset_lifecycle.sql` to it before running the suite.

Copy `.env.test.example` to `.env.test` and set `TEST_DB_PASSWORD` and any
connection details that differ. The database name must end in `_test`.
The suite uses only the `TEST_DB_*` settings and removes its own uniquely
identified fixtures after each API test.

Run both suites from the backend directory.

```powershell
npm.cmd test
```

Supertest starts the Express app on an ephemeral port. You can run the suite
with your development server stopped or running.

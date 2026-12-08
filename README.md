# SocietySync

SocietySync is an apartment management application with a React/Vite frontend, a Java 17 Spring Boot REST API, and MySQL persistence. The dashboard and its modules are open without application accounts, passwords, JWTs, or role-based restrictions.

## Requirements

- JDK 17
- MySQL on `localhost:3306`
- Node.js and npm

Create the application database once in MySQL:

```sql
CREATE DATABASE societysync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The backend uses the MySQL `root` account by default. Supply its password through `DB_PASSWORD`; it is not stored in the repository. In PowerShell, set it for the current terminal session:

```powershell
$securePassword = Read-Host "MySQL root password" -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
```

Database settings can be overridden with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, and `DB_PASSWORD`. The default database name is `societysync`; a database password has no default.

## Run

In the backend terminal:

```powershell
cd D:\Apartment-Society-Management\backend
.\mvnw.cmd spring-boot:run
```

In another terminal:

```powershell
cd D:\Apartment-Society-Management\frontend
npm run dev
```

The API defaults to `http://localhost:8080`; Vite defaults to `http://localhost:5173`. Configure `VITE_API_BASE_URL` when the API is hosted elsewhere. Configure `APP_FRONTEND_ORIGIN` (Spring property `app.frontend-origin`) for a different frontend origin.

## API

The API has no login or role checks. All routes below are available without credentials:

- `GET /api/health` — health status.
- `GET|POST /api/residents` and `GET|DELETE /api/residents/{id}` — resident records.
- `GET|POST /api/records/{module}` — list or create module records.
- `GET|PUT|DELETE /api/records/{module}/{id}` — retrieve or manage a record.
- `GET /api/reports/summary` — record totals.

Supported modules are `residents`, `buildings-flats`, `maintenance-bills`, `payments`, `complaints`, `visitors`, `notices`, and `staff`. Payments matching an outstanding bill update its status to Paid; visitors marked Exited receive an exit timestamp.

**Security note:** because there is no application authentication or authorization, anyone who can reach the API can read, create, update, and delete society records. Keep it on a trusted network and do not expose it directly to the public internet.

Hibernate creates and updates the `society_records` table (`spring.jpa.hibernate.ddl-auto=update`). Existing databases from earlier authenticated versions may still contain unused user tables or columns; the application no longer reads them, and they are not automatically deleted.

## Verify

```powershell
cd D:\Apartment-Society-Management\backend
.\mvnw.cmd clean test

cd D:\Apartment-Society-Management\frontend
npm run build
npm run lint
```

Backend integration tests use an isolated H2 database. To validate a real MySQL connection and schema creation, provide `DB_PASSWORD`, start the backend, and check the application logs and `societysync` schema.

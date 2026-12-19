# Gestion de courrier (Mail Management)

Internal tool for tracking incoming mail: correspondence (with a visa / rejection workflow and an
archive), consultations, DEF requests, natures (categories), users, and a statistics dashboard.
The interface is in French; code and identifiers are in English.

## Stack

| Layer    | Technology                                                                            |
| -------- | ------------------------------------------------------------------------------------- |
| Language | TypeScript (strict) everywhere, Node 22+                                              |
| Monorepo | pnpm workspaces: `apps/api`, `apps/web`, `packages/shared`                            |
| API      | Fastify 5, Zod validation, session cookies, argon2id password hashing                 |
| Database | PostgreSQL + Drizzle ORM (migrations in `apps/api/drizzle`)                           |
| Web      | Vite, React 19, MUI + MUI X DataGrid/Charts, TanStack Router + Query, react-hook-form |
| Quality  | Biome, `tsc --strict`, Vitest, Playwright                                             |

`packages/shared` holds the Zod schemas that define every request and response. The API validates
with them and the web app builds its forms and parses responses from the same definitions, so the
two sides cannot drift apart.

## Layout

```
apps/api/src/
  config/        validated environment (fails fast on a bad .env)
  db/            Drizzle schema, connection, migration + admin-seed commands
  plugins/       error handler (one {code,message} format), auth guards
  modules/<x>/   routes (HTTP only) -> service (rules, transactions) -> repository (queries only)
  legacy/        one-time importer for the old SQLite database
apps/web/src/
  features/<x>/  one folder per page: api, columns, form, page
  shared/ui/     CrudDataGrid, EntityFormDialog, ConfirmDialog, YearSelect, ... (written once)
  shared/lib/    API client, query client, resource hooks, notifications
  i18n/fr.ts     every user-facing string
packages/shared/ Zod schemas, enums and inferred types
scripts/         Windows service installer, database backup
```

## Development

```powershell
pnpm install
copy .env.example .env        # then edit: DATABASE_URL and SESSION_SECRET (32+ characters)
pnpm --filter @mail/api db:migrate
$env:ADMIN_EMPLOYEE_NUMBER='100001'; $env:ADMIN_USERNAME='admin'; $env:ADMIN_PASSWORD='choose-a-password'
pnpm --filter @mail/api db:seed-admin
pnpm dev:api                  # http://localhost:5000
pnpm dev:web                  # http://localhost:5173 (proxies /api to the API)
```

| Command         | What it does                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm check`    | typecheck + lint + all unit/integration tests                                                       |
| `pnpm test:e2e` | builds the web app, then runs the browser tests (needs Microsoft Edge, or set `E2E_CHANNEL=chrome`) |
| `pnpm format`   | fixes formatting and import order                                                                   |

Tests do not need a database server: API tests run the real migrations on PGlite (an embedded
PostgreSQL), and the browser tests start the complete app on it.

## Production on a Windows intranet PC

1. Install **PostgreSQL**, create a database and a login role for the app.
2. Install **Node 22+** and **pnpm**. In the repository: `pnpm install`.
3. `copy .env.example .env` and set `DATABASE_URL`, a random `SESSION_SECRET` (32+ characters)
   and `PORT`. Leave `COOKIE_SECURE=false` unless you put HTTPS in front of the app.
4. `pnpm build` then `pnpm --filter @mail/api db:migrate`.
5. Create the first administrator (see Development, `db:seed-admin`) or import the old data (below).
6. Install as a service (elevated PowerShell, with [NSSM](https://nssm.cc) downloaded):
   `.\scripts\install-service.ps1 -NssmPath C:\path\to\nssm.exe -OpenFirewall`.
   The API serves the web app too, so colleagues just open `http://<this-pc>:5000`.
7. Schedule `scripts\backup-db.ps1` daily (instructions are at the top of that file).

Logs go to `logs\service.log` (rotated). Health check: `GET /api/health`.

## Importing the old SQLite database

```powershell
pnpm --filter @mail/api db:import-legacy -- D:\path\to\legacy\server\mail_management.db
```

It refuses to run if the target tables already contain data, runs in a single transaction
(all or nothing), keeps the original ids (so "No. d'ordre" numbers do not change), hashes the
old plain-text passwords, and checks the row counts before committing. It prints a report with
anything it had to interpret. To rehearse on your real file without a server:
`LEGACY_DB=<path> pnpm --filter @mail/api test legacy-import`.

How old data maps to the new model:

- `Visé` -> status `approved`, `Rejeté` -> `rejected`, no observation -> `pending`.
- The old `archive` table was a full copy of `correspondance`; it is not imported. The archive
  is now simply the set of approved/rejected items, and "restore" puts one back to `pending`.
- Decision dates stored as `m/d/yyyy` (spreadsheet paste) are converted to ISO dates.
- Rows with no recorded user stay without one; fields that were never captured stay empty.
  New records must be complete.

## Security model

- Every API route except `POST /api/auth/login` and `GET /api/health` requires a session.
- User management is admin-only, enforced on the server (the menu entry is only a convenience).
- Passwords are hashed with argon2id and never returned by the API. Sessions are random tokens
  in an httpOnly cookie, stored hashed in the database, valid for 24 h, and revoked on logout.
- Login is rate-limited and answers identically for unknown users and wrong passwords.
- The last administrator cannot be deleted or demoted, and users cannot delete themselves.

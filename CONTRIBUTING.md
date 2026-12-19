# Contributing Guide — Member-Management-System-Backend

Welcome to **Team Code Warrior**'s backend repository for **P6. Member Management System** (SWEG5107 Software Component Design & SCM).

Each backend component is packaged **independently** inside `src/<service-name>/` with its own `package.json`, `Dockerfile`, unit tests, and OpenAPI/AsyncAPI contract.

---

## 1. Component Ownership (6 Members)

| Member | Backend Folder | Port | Role / Scope |
|---|---|---|---|
| **M1** | `src/auth-service/` | `3001` | Authentication, JWT, RBAC *(implemented)* |
| **M2** | `src/registration-service/` | `3002` | Member registration & QR Digital ID |
| **M3** | `src/approval-service/` | `3003` | Approval, renewal, suspension & exit workflow |
| **M4** | `src/plan-fee-service/` | `3004` | Membership plans, invoices & renewal scheduler |
| **M5** | `src/payment-adapter/` | `3005` | Sandbox payment adapter (Chapa/Stripe test/mock) |
| **M6** | `src/notification-service/` & `src/report-service/` | `3006` / `3007` | Async notifications & PDF/Excel reports |

> **Rule:** Only edit files inside **your own** `src/<service-name>/` folder unless coordinating a shared change (`docker-compose.yml`, `src/database/init.sql`, `docs/scm/CI_Register.md`).

---

## 2. Branching & Commit Rules

1. **Never push directly to `main`.**
2. Create a feature or Change Request branch from `main`:
   - Feature work: `feat/<service-name>` (e.g., `feat/registration-service`)
   - SCM Change Request: `cr/CR-00X-<short-slug>` (e.g., `cr/CR-001-qr-expiry-badge`)
   - Docs / SCM updates: `docs/<topic>`
   - Bug fixes: `fix/<service-name>-<issue>`
3. Use **Conventional Commits**:
   - `feat(registration): add member intake endpoint and QR generator`
   - `test(approval): add unit tests for suspension transition`
   - `docs(contracts): add openapi-approval.yaml`
   - `fix(payment): handle duplicate webhook callback`

---

## 3. Adding Your NestJS Component

1. Pull the latest `main`:
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/<your-service>
   ```
2. Copy the structure pattern from `src/auth-service/`:
   - `package.json` (independent dependencies)
   - `tsconfig.json` (with `"rootDir": "./src"` and no deprecated `"baseUrl"`)
   - `nest-cli.json`
   - `Dockerfile` (multi-stage Node 20 Alpine)
   - `src/` (module, controller, service, DTOs, `*.spec.ts` unit tests)
3. Add your OpenAPI/AsyncAPI contract under `docs/contracts/`.
4. Register your service in `docker-compose.yml` with a unique port.
5. Add your database schema/tables to `src/database/init.sql` (use your own schema name, e.g., `CREATE SCHEMA IF NOT EXISTS members;`).

---

## 4. Before Opening a Pull Request

- [ ] `npm run build` succeeds inside `src/<your-service>/`
- [ ] `npm test` passes inside `src/<your-service>/`
- [ ] `node_modules/`, `dist/`, and `.env` are **not** committed (covered by root `.gitignore`)
- [ ] No real personal data or real payment keys (synthetic data & sandbox mode only)
- [ ] Fill out `.github/PULL_REQUEST_TEMPLATE.md` and request **1 teammate review** before merging

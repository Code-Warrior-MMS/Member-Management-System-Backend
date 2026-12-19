# Member-Management-System-Backend

**Team:** Code Warrior (6 Members)  
**Project:** P6. Member Management System  
**Courses:** Software Component Design (SWEG5107) & Software Configuration Management (SCM)  
**Stack:** Node.js · **NestJS (TypeScript)** · PostgreSQL 16 · Docker & Docker Compose  
**Tools:** GitHub & Figma

Digitize the complete membership lifecycle—from online registration and approval through membership plans, sandbox fee payment, and renewal to suspension or exit—for an association, club, cooperative, or professional body.

> **New teammate?** Read the **[Collaboration Guide (CONTRIBUTING.md)](./CONTRIBUTING.md)** before creating your branch.

---

## Repository Structure

```text
Member-Management-System-Backend/
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml           # CI: build & unit tests on push/PR
├── docs/
│   ├── contracts/                 # OpenAPI 3.0 & AsyncAPI specs (openapi-auth.yaml, ...)
│   ├── design/                    # UML component diagram & Figma exports
│   ├── requirements/              # SRS & synthetic data policy
│   ├── scd/                       # SCD report sources
│   └── scm/                       # SCMP, CI Register, CRs, Change Log, Audit report
├── src/
│   ├── auth-service/              # C1 (M1) — NestJS Auth & RBAC (implemented, port 3001)
│   └── database/init.sql          # PostgreSQL 16 schemas & synthetic seed data
├── tests/
│   ├── unit/
│   └── integration/
├── releases/                      # Baseline records (BL1, BL2) & release notes (v1.0, v1.1)
├── docker-compose.yml
├── CONTRIBUTING.md
└── README.md
```

---

## Quick Start

### Option A — Docker Compose (recommended)
```bash
docker compose up -d --build
```
Verify:
```bash
curl http://localhost:3001/health
# {"status":"ok","service":"auth-service"}
```

### Option B — Local Dev Mode (`auth-service`)
```bash
# 1. Start PostgreSQL 16
docker compose up -d postgres

# 2. Run NestJS auth-service with hot reload
cd src/auth-service
npm install
npm run start:dev
```

### Run Tests (`auth-service`)
```bash
cd src/auth-service
npm run build
npm test
```

---

## Seeded Synthetic Accounts (Password: `Warrior@2026`)

| Role | Email |
|---|---|
| `ADMIN_APPROVER` | `admin@codewarrior.org` |
| `FINANCE_OFFICER` | `finance@codewarrior.org` |
| `MEMBER` | `member@codewarrior.org` |

*(If you initialized the PostgreSQL volume before updating `init.sql`, reset it with `docker compose down -v`.)*

---

## Related Repository
- **Frontend:** `Member-Management-System-Frontend` (React + Vite + TypeScript + Tailwind CSS via Nginx)

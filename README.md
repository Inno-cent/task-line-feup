# TaskLineup

A developer productivity tracker with AI-powered standup generation.
Built as a monorepo with a VS Code extension, web dashboard, Chrome extension, and backend API.

## Project Structure

```
tasklineup/
├── packages/
│   ├── shared/             ← TypeScript types shared across all packages
│   ├── backend/            ← Express + Prisma + PostgreSQL API
│   ├── web-dashboard/      ← React + Vite dashboard (Step 3)
│   ├── vscode-extension/   ← VS Code extension (Step 4)
│   └── chrome-extension/   ← Chrome extension (Step 5)
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── package.json
```

## Prerequisites

- Node.js v18+
- pnpm (`npm install -g pnpm`)
- PostgreSQL 16 installed locally via postgresql.org
- pgAdmin 4 (installed alongside PostgreSQL)

## Setup — follow in order

### 1. Install dependencies

```bash
pnpm install
```

### 2. Build shared types

```bash
pnpm --filter @tasklineup/shared build
```

### 3. Set up the database

- Open pgAdmin 4
- Connect to your local PostgreSQL server
- Right click Databases → Create → Database → name it `tasklineup`

### 4. Configure environment variables

```bash
cp packages/backend/.env.example packages/backend/.env
```

Open `packages/backend/.env` and fill in:

```
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/tasklineup"
JWT_SECRET="any-long-random-string"
ANTHROPIC_API_KEY="sk-ant-..."
PORT=3001
```

Replace YOUR_PASSWORD with the password you set when installing PostgreSQL.

### 5. Run database migrations

```bash
cd packages/backend
pnpm db-generate
pnpm db-migrate
```

Type `init` when asked for the migration name.

### 6. Start the backend

```bash
pnpm dev
```

### 7. Verify it works

```bash
curl http://localhost:3001/health
```

Should return: `{"status":"ok","timestamp":"...","service":"tasklineup-backend"}`

## Available scripts

From the root:
- `pnpm dev-backend` — start the backend server
- `pnpm build-all` — build all packages
- `pnpm typecheck-all` — type check all packages

From `packages/backend`:
- `pnpm dev` — start backend with hot reload
- `pnpm db-generate` — regenerate Prisma client after schema changes
- `pnpm db-migrate` — run pending migrations
- `pnpm db-studio` — open Prisma Studio (database GUI)

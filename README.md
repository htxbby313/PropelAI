# Prop Pulse

Portable local development build of the Prop Pulse property-management operations prototype.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Setup

```bash
cp .env.example .env
npm run install:all
npm run dev
```

PowerShell:

```powershell
Copy-Item .env.example .env
npm run install:all
npm run dev
```

Open http://localhost:3000. The API runs at http://localhost:3001.
The frontend uses a strict port so it stops with a clear error if port 3000 is
already occupied instead of silently moving onto the API port.

## Build verification

```bash
npm run build
npm run lint
npm test
```

## Accounts and safety defaults

Create the first company account at http://localhost:3000/signup, then sign in
at `/login`. Passwords are hashed with scrypt and sessions use opaque,
HTTP-only, SameSite cookies stored server-side.

Company-scoped API routes derive the company from the authenticated session.
Browser-supplied `company_id` values are ignored for non-admin users. Platform
admin access is assigned only to emails explicitly listed in `ADMIN_EMAILS`.

Public tenant portals, outbound email, and external CRM/AppFolio writes fail
closed by default. Do not enable their `.env` safety gates until access tokens,
provider approval, webhook verification, rate limits, suppression handling,
secret encryption, and production monitoring are implemented and tested.

## Database

By default, the API creates `apps/api/data/propulse.db`. Set `DATABASE_PATH` in `.env` to use another SQLite database.

To preserve the exported cto.new data, copy the existing database to that location before starting:

```bash
mkdir -p apps/api/data
cp ../propel.db apps/api/data/propulse.db
```

Do not run the seed command against data you need to keep. Seeding drops existing tables.

`.env`, SQLite files, API data, dependencies, build output, and logs are ignored
by Git. Never commit customer records or production credentials.

# CommonGround

**Small Ideas, Meaningful Impact.**

CommonGround is a lightweight web application built for **Cosmo Hacks 2026** that helps students report everyday problems in their schools or communities, suggest practical solutions, and track progress from **New** to **In Progress** to **Resolved**.

It runs as a **Cloudflare Pages** application with **Pages Functions** and **Cloudflare D1** for serverless SQL persistence — no traditional Node.js server or persistent local filesystem required.

---

## Core Features

- **Report Problems** — Submit issues with a title, description, category, location, and optional reporter name (defaults to `Anonymous student`).
- **Browse, Search & Filter** — Search across title, description, location, and category; filter by status or category; sort by newest, recently updated, or most solutions.
- **Suggest Solutions** — Add practical solution proposals directly to any problem report with client- and server-side validation.
- **Track Statuses** — Move problems across `New`, `In Progress`, and `Resolved`, with timestamped progress notes and full activity history.
- **Real-Data Impact Statistics** — View counts, resolution rate, status breakdown, and category breakdown computed strictly from actual Cloudflare D1 records.
- **Strict Sample Demo Separation** — The database starts **strictly empty**. An optional **Load Sample Data (Demo)** button inserts clearly labeled demonstration records (`is_sample = 1`) in a separate **Demo Mode** view so sample entries never mix with live submissions or real impact statistics. You can clear sample data at any time without affecting real records.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`
- **API:** Cloudflare Pages Functions (`functions/api/*`) using Web Standard `Request`/`Response`
- **Database:** Cloudflare D1 (`env.DB`) with parameterized SQL, foreign keys (`ON DELETE CASCADE`), and atomic `DB.batch()` writes
- **Tooling:** Wrangler v4 (`wrangler.jsonc`), TypeScript (`wrangler types`), and Node test runner (`node:test`) for handler unit tests

---

## Project Structure

```text
CommonGround/
├── functions/
│   ├── api/
│   │   ├── _middleware.ts            # CORS, security headers & error handling
│   │   ├── health.ts                 # GET /api/health
│   │   ├── stats.ts                  # GET /api/stats
│   │   ├── [[catchall]].ts           # JSON 404 for unknown /api/* routes
│   │   ├── problems/
│   │   │   ├── index.ts              # GET, POST /api/problems
│   │   │   └── [id]/
│   │   │       ├── index.ts          # GET /api/problems/:id
│   │   │       ├── solutions.ts      # POST /api/problems/:id/solutions
│   │   │       └── status.ts         # PATCH /api/problems/:id/status
│   │   └── sample-data/
│   │       ├── index.ts              # DELETE /api/sample-data
│   │       ├── load.ts               # POST /api/sample-data/load
│   │       └── status.ts             # GET /api/sample-data/status
│   └── lib/
│       ├── constants.ts              # Allowlists & length limits
│       ├── db.ts                     # D1-compatible parameterized queries & batch writes
│       ├── http.ts                   # JSON responses, body limits, CORS & error helpers
│       ├── sampleData.ts             # Optional labeled demo entries
│       ├── types.ts                  # Env & domain record types
│       └── validation.ts             # Server-side input validation
├── migrations/
│   └── 0001_initial_schema.sql       # Authoritative D1 schema & indexes
├── public/
│   └── _headers                      # Security headers for static assets
├── src/                              # React frontend (relative /api/* client)
├── tests/
│   └── api.test.mjs                  # Automated tests for Pages Functions handlers
├── wrangler.jsonc                    # Cloudflare Pages + D1 binding config
└── worker-configuration.d.ts         # Generated via `npm run cf-typegen`
```

---

## Local Development (Cloudflare D1)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Apply the D1 migration locally** (creates a local simulated D1 database inside `.wrangler/state/v3/d1`)
   ```bash
   npm run db:migrate:local
   ```

3. **Build the frontend**
   ```bash
   npm run build
   ```

4. **Start the local Cloudflare Pages + D1 runtime**
   ```bash
   npm run dev:pages
   ```
   Open `http://127.0.0.1:8788` in your browser. Both the built React frontend and `/api/*` Pages Functions run locally against your local D1 database.

*(Optional UI hot-reload workflow: run `npm run dev:pages` in one terminal and `npm run dev` in another. Vite automatically proxies `/api/*` to `http://127.0.0.1:8788`, overridable via `VITE_API_PROXY_TARGET`.)*

*(Optional local environment variables: copy `.dev.vars.example` to `.dev.vars` if you need `CORS_ORIGIN` for split origins. `.dev.vars` is git-ignored.)*

---

## D1 Binding & Migration Setup

The D1 binding is declared in [`wrangler.jsonc`](wrangler.jsonc):

- **Binding name:** `DB` (accessible in Pages Functions as `context.env.DB`)
- **Database name:** `commonground-db`
- **Migrations directory:** `migrations`

For **local development**, the placeholder `database_id` (`00000000-0000-0000-0000-000000000000`) works automatically with `--local`.

### Creating & Migrating a Remote D1 Database

1. Authenticate with Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Create the production D1 database:
   ```bash
   npx wrangler d1 create commonground-db
   ```
3. Copy the returned `database_id` UUID into `wrangler.jsonc` under `d1_databases[0].database_id`.
4. Regenerate Workers/D1 types if you modify bindings:
   ```bash
   npm run cf-typegen
   ```
5. Apply migrations to the remote D1 database:
   ```bash
   npm run db:migrate:remote
   ```

> **Note:** To create future schema changes, run `npx wrangler d1 migrations create commonground-db <name>`, edit the generated SQL file under `migrations/`, apply with `npm run db:migrate:local` first, and then apply remotely before deploying updated code.

---

## Deployment (Cloudflare Pages)

After creating your remote D1 database, updating `database_id` in `wrangler.jsonc`, and running `npm run db:migrate:remote`:

```bash
npm run deploy
```

This runs `npm run build` (`tsc -b && vite build`) and then `wrangler pages deploy dist`, uploading both your static assets and `functions/` API with the `DB` binding configured in `wrangler.jsonc`.

If you deploy via Cloudflare Pages Git integration instead of CLI:
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- Make sure `wrangler.jsonc` contains your real `database_id` (Pages reads bindings from `wrangler.jsonc` once present).

---

## API Overview

All inputs are trimmed and validated server-side. Invalid payloads return HTTP `400` with structured `fieldErrors`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Runs `SELECT 1` against D1 and returns `{ status: "ok", database: "d1" }` |
| `GET` | `/api/problems` | List problems (`scope=real\|sample`, `search`, `category`, `status`, `sort`) |
| `GET` | `/api/problems/:id` | Get problem details, solutions, and status history |
| `POST` | `/api/problems` | Create a new **real** problem submission (`is_sample = 0`) |
| `POST` | `/api/problems/:id/solutions` | Suggest a solution (inherits parent problem's `is_sample` flag) |
| `PATCH` | `/api/problems/:id/status` | Update status and/or log a progress note (validated server-side) |
| `GET` | `/api/stats` | Impact statistics strictly scoped to `scope=real\|sample` |
| `GET` | `/api/sample-data/status` | Counts of loaded sample vs. live records |
| `POST` | `/api/sample-data/load` | Idempotently load clearly labeled sample demo data |
| `DELETE` | `/api/sample-data` | Delete all sample data (`is_sample = 1`, cascades solutions & history) |

---

## Scripts & Verification

```bash
npm run test:api           # Run Pages Functions handler tests (in-memory D1 adapter)
npm run typecheck          # Type-check frontend, Vite config & Pages Functions
npm run build              # Type-check and build production bundle into dist/
npm run cf-typegen         # Regenerate worker-configuration.d.ts from wrangler.jsonc
npm run db:migrate:local   # Apply D1 migrations locally
npm run db:migrate:remote  # Apply D1 migrations to remote D1 database
npm run dev:pages          # Run built app + Functions + local D1 via Wrangler
npm run deploy             # Build and deploy to Cloudflare Pages
```

---

## Known Limitations

- **No authentication or roles:** submissions, solution suggestions, and status updates are currently available without user accounts. Anyone who can access the app may submit content or change a report's status.
- **No built-in moderation workflow:** the MVP does not yet provide moderator roles, abuse reporting, or automated spam prevention. Treat public submissions as untrusted user-generated content.
- **Demo scope:** this project is a hackathon MVP, not yet a production-ready school issue-management system. A real deployment should add access control, moderation, rate limiting, and operational monitoring before being used by a school or community.

---

## Ownership & AI Disclosure

This is a solo project developed for **Cosmo Hacks 2026**.

**AI Disclosure (Cosmo Hacks 2026):** AI tools were used as development assistance, including ChatGPT and Google's Gemini through Antigravity. They helped with implementation and code generation, Cloudflare Pages/D1 migration guidance, debugging, code review, and documentation refinement. The project concept, product direction, feature decisions, integration choices, testing, and deployment were directed and reviewed by the human project author. AI tools are not project contributors or co-authors. This disclosure describes the assistance used; update it if the hackathon requires a different format or additional detail.

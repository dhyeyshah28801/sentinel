# Sentinel — AI-Powered Log Watchdog

Sentinel is a full-stack AI log monitoring and batch job watchdog. It periodically pulls logs from your infrastructure, sends them to an LLM for anomaly analysis, persists structured results, and fires email/Slack alerts to your team — all without manual log trawling.

---

## Table of Contents

- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Monorepo Structure](#monorepo-structure)
- [Tech Stack](#tech-stack)
- [Key Design Patterns](#key-design-patterns)
- [Data Model](#data-model)
- [API Reference](#api-reference)
- [Log Sources](#log-sources)
- [Alert System](#alert-system)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Docker Setup](#docker-setup)
- [Development Guide](#development-guide)

---

## How It Works

```
Batch Jobs (cron)
      │
      ▼
MCP Server ──► Log Adapter (mock / file / Elasticsearch / Scalyr)
      │
      ▼
Orchestrator ──► Groq/Llama-3.3 ──► Structured JSON Analysis
      │                                        │
      ▼                                        ▼
 PostgreSQL ◄──────────────────── Anomalies + Analysis Results
      │
      ▼
Alert Engine ──► Resend (email) + Slack Webhook
      │
      ▼
React Dashboard (real-time view)
```

1. **Scheduler** — `node-cron` fires every minute, iterates all active jobs, and triggers analysis when each job's interval has elapsed.
2. **MCP Server** — A Model Context Protocol server that sits in front of your log infrastructure. The orchestrator requests logs via REST; adapters translate the request into the native log-source API.
3. **Groq/Llama Analysis** — The orchestrator builds a structured prompt with the last N log lines and calls `llama-3.3-70b-versatile` (Groq free tier). The model returns a JSON object with severity, anomaly list, and a recommended action.
4. **Persistence** — Analysis results and per-anomaly records are written to PostgreSQL via Drizzle ORM.
5. **Alerting** — If severity is `warning`, `error`, or `critical`, the alert engine checks configured alert rules for the job and dispatches email (Resend) and/or Slack notifications.
6. **Dashboard** — A Vite/React SPA polls the orchestrator REST API and shows live job status, analysis history, and anomaly details.

---

## Architecture

### Services

| Service | Port | Responsibility |
|---|---|---|
| **Orchestrator** | 3001 | REST API · cron scheduler · AI analysis · alert routing |
| **MCP Server** | 3002 | Log ingestion · log-source adapters · MCP tool endpoints |
| **Dashboard** | 5173 | React SPA · real-time monitoring UI |
| **PostgreSQL** | 5433 | Persistent store (jobs, analyses, anomalies, alert rules) |
| **Elasticsearch** | 9200 | Open-source log source (optional) |
| **Kibana** | 5601 | Log exploration UI for Elasticsearch (optional) |
| **Logstash** | — | Synthetic log generator for Elasticsearch demo |

### Request Flow (Analysis Cycle)

```
Scheduler (every 1 min)
  └─► analyzeJob(jobId)
        ├─► GET /api/fetch-logs?source=<id>&limit=500   (MCP Server)
        │     └─► LogAdapter.fetchLogs()
        │           ├─► MockLogAdapter  (random realistic logs)
        │           ├─► FileLogAdapter  (tail a file)
        │           ├─► ElasticsearchAdapter  (query ES index)
        │           └─► ScalyrAdapter  (DataSet/Scalyr API)
        ├─► buildPrompt(logs)  → system prompt + log lines
        ├─► Groq.chat.completions.create()  → JSON response
        ├─► db.insert(analysisResults)
        ├─► db.insert(anomalies)  (one row per anomaly)
        └─► dispatchAlerts(jobId, analysisId)
              ├─► fetch alert rules for job
              ├─► check severity threshold per rule
              ├─► sendEmailAlert()  via Resend
              └─► sendSlackAlert()  via webhook
```

---

## Monorepo Structure

```
sentinel/
├── apps/
│   ├── orchestrator/         # Node.js backend — scheduler, AI, alerts, REST API
│   │   └── src/
│   │       ├── index.ts      # dotenv load, Express setup, cron start
│   │       ├── scheduler.ts  # node-cron, per-job interval tracking, global cooldown
│   │       ├── analyzer/
│   │       │   ├── index.ts          # analyzeJob() orchestration
│   │       │   ├── claude-client.ts  # Groq SDK, retry backoff, JSON parsing
│   │       │   └── prompt.ts         # LLM system prompt template
│   │       ├── alerting/
│   │       │   ├── index.ts   # dispatchAlerts() — rule matching, severity gating
│   │       │   ├── email.ts   # Resend HTML email template
│   │       │   └── slack.ts   # Slack block-kit message builder
│   │       └── api/
│   │           ├── jobs.ts         # CRUD + manual trigger endpoints
│   │           ├── log-sources.ts  # Log source CRUD
│   │           ├── analyses.ts     # Analysis history endpoints
│   │           └── alert-rules.ts  # Alert rule + stakeholder CRUD
│   │
│   ├── mcp-server/           # MCP + REST server — log adapters
│   │   └── src/
│   │       ├── index.ts      # MCP SSE server + Express REST (/api/fetch-logs etc.)
│   │       ├── adapters/
│   │       │   ├── mock.ts          # Generates realistic fake log lines
│   │       │   ├── file.ts          # Tail a local file
│   │       │   ├── elasticsearch.ts # ES query adapter
│   │       │   └── scalyr.ts        # DataSet/Scalyr REST API adapter
│   │       └── tools/
│   │           ├── fetch-logs.ts    # MCP tool: fetchLogs
│   │           └── search-logs.ts   # MCP tool: searchLogs
│   │
│   └── dashboard/            # React + Vite SPA
│       └── src/
│           ├── pages/
│           │   ├── Dashboard.tsx   # Job cards with latest severity badge
│           │   ├── Jobs.tsx        # Job CRUD + manual analysis trigger
│           │   ├── Analyses.tsx    # Analysis history with anomaly details
│           │   └── Settings.tsx    # Log sources + alert rules + stakeholders
│           └── components/
│               └── AlertConfig.tsx  # Alert rule management component
│
├── packages/
│   ├── db/                   # Drizzle ORM schema + client
│   │   ├── src/
│   │   │   ├── client.ts     # Lazy Proxy db client (defers DATABASE_URL check)
│   │   │   └── schema/       # One file per table
│   │   └── drizzle.config.ts # drizzle-kit config (glob schema, CJS-safe)
│   │
│   └── shared/               # Types, constants, utilities shared across packages
│       └── src/
│           ├── types/        # Severity, Anomaly, BatchJob, AlertRule, LogSource...
│           ├── constants/    # SEVERITY_ORDER, SEVERITY_COLORS
│           └── utils/        # formatDate, timeAgo, getSeverityOrder
│
├── infra/
│   └── logstash/pipeline/    # generate.conf — synthetic log stream into ES
│
├── docker-compose.yml
├── turbo.json
├── pnpm-workspace.yaml
└── .env
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Monorepo | Turborepo + pnpm workspaces | Shared packages, parallel builds, single install |
| Language | TypeScript 5 (strict) | End-to-end type safety across all packages |
| Module system | ESM (`"type": "module"`) | Native Node.js modules, future-proof |
| Backend framework | Express 4 | Lightweight, well-understood, no magic |
| Scheduler | node-cron | Simple cron syntax, no external queue needed |
| Database | PostgreSQL 16 | Reliable relational store with JSONB for configs |
| ORM | Drizzle ORM | TypeScript-native, no codegen, SQL-close API |
| AI provider | Groq (`llama-3.3-70b-versatile`) | Free tier with generous limits, fast inference |
| MCP protocol | `@modelcontextprotocol/sdk` | Standardised tool interface for AI ↔ data |
| Email | Resend | 3,000 emails/month free, great DX |
| Frontend | React 18 + Vite 4 + Tailwind CSS | Fast refresh, utility-first styling |
| Router | React Router v6 | File-based page routing |
| Containers | Docker Compose | One-command local infrastructure |

---

## Key Design Patterns

### 1. Lazy Initialisation — fixing ESM module load order

All SDK clients (`Groq`, `Resend`, `pg.Pool`) are initialised on first use, not at module load time. This ensures `dotenv` has already populated `process.env` before any key is read.

```typescript
// packages/db/src/client.ts
let _db: DrizzleClient | undefined;
function getDb(): DrizzleClient {
  if (_db) return _db;
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  _db = drizzle(pool, { schema });
  return _db;
}

// Proxy forwards every property access to the lazily-created instance
export const db = new Proxy({} as DrizzleClient, {
  get(_, prop, receiver) {
    const instance = getDb();
    const val = Reflect.get(instance, prop, receiver);
    return typeof val === 'function' ? val.bind(instance) : val;
  },
});
```

**Why a Proxy?** Simply calling `getDb()` at the call-site of every query would work, but the proxy lets the rest of the codebase use `db.select()...` naturally without any ceremony.

### 2. dotenv Before Everything

Each app loads `.env` as the very first ESM statement, using `import.meta.url` to compute an absolute path — no relative path assumptions:

```typescript
// apps/orchestrator/src/index.ts  (first lines)
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env') });
// ↑ Only now safe to import anything that reads process.env
```

### 3. AI Rate-Limit Protection

Two layers prevent hitting Groq free-tier limits:

- **Global cooldown** (`MIN_ANALYSIS_GAP_MINUTES`): no matter how many jobs are configured, the scheduler will not fire two AI calls within this window.
- **Per-call retry with exponential backoff**: on HTTP 429, the client waits `2^(attempt+1) × 5 s` before retrying (up to 3 attempts).

```typescript
// scheduler.ts
const MIN_GAP_MS = Number(process.env.MIN_ANALYSIS_GAP_MINUTES ?? 2) * 60_000;
let lastGlobalCallAt = 0;

if (Date.now() - lastGlobalCallAt < MIN_GAP_MS) return; // skip this tick
lastGlobalCallAt = Date.now();
```

### 4. In-Flight Job Deduplication

A `Set<string>` of job IDs prevents the scheduler from queuing the same job twice if an analysis takes longer than one cron tick:

```typescript
const inFlight = new Set<string>();
if (inFlight.has(jobId)) return;
inFlight.add(jobId);
try { await analyzeJob(jobId); } finally { inFlight.delete(jobId); }
```

### 5. ESM + drizzle-kit Dual-Mode

drizzle-kit runs as CommonJS but the project is ESM. Two changes make them coexist:

- Runtime imports use `.js` extensions (TypeScript resolves them to `.ts` at dev time, Node resolves compiled `.js` at runtime).
- `drizzle.config.ts` uses a glob `./src/schema/*.ts` instead of the barrel `index.ts` — this lets drizzle-kit's CJS runtime read raw `.ts` files directly without hitting the `.js` extension resolution problem.

### 6. Severity Gating

Alerts are not sent for `info`-severity analyses. Each alert rule also carries a `minSeverity` threshold — a stakeholder configured for `error` will not be emailed about `warning` events:

```typescript
const SEVERITY_ORDER = { info: 0, warning: 1, error: 2, critical: 3 };

function severityMeetsThreshold(actual: Severity, minimum: Severity): boolean {
  return SEVERITY_ORDER[actual] >= SEVERITY_ORDER[minimum];
}
```

---

## Data Model

```
batch_jobs
  id, name, description, logSourceId, analysisIntervalMinutes, enabled, createdAt

log_sources
  id, name, type (mock|file|elasticsearch|scalyr), config (JSONB), createdAt

analysis_results
  id, jobId, severity, summary, recommendedAction, confidence,
  inputTokens, outputTokens, durationMs, createdAt

anomalies
  id, analysisId, type, severity, title, description, logSnippet, createdAt

stakeholders
  id, name, email, createdAt

alert_rules
  id, jobId, stakeholderId, channel (email|slack|both), minSeverity, enabled, createdAt
```

---

## API Reference

### Orchestrator (`:3001`)

#### Jobs
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/jobs` | List all jobs with latest analysis status |
| `POST` | `/api/jobs` | Create a new batch job |
| `PUT` | `/api/jobs/:id` | Update job settings |
| `DELETE` | `/api/jobs/:id` | Delete a job |
| `POST` | `/api/jobs/:id/analyze` | Trigger immediate analysis |

#### Log Sources
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/log-sources` | List all log sources |
| `POST` | `/api/log-sources` | Create a log source |
| `PUT` | `/api/log-sources/:id` | Update a log source |
| `DELETE` | `/api/log-sources/:id` | Delete a log source |

#### Analyses
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/analyses?jobId=<id>` | List analyses (optionally filtered by job) |
| `GET` | `/api/analyses/:id` | Get single analysis with anomalies |

#### Alert Rules & Stakeholders
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/stakeholders` | List stakeholders |
| `POST` | `/api/stakeholders` | Create stakeholder |
| `GET` | `/api/alert-rules?jobId=<id>` | List rules for a job |
| `POST` | `/api/alert-rules` | Create alert rule |
| `PUT` | `/api/alert-rules/:id` | Update rule |
| `DELETE` | `/api/alert-rules/:id` | Delete rule |

### MCP Server (`:3002`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/fetch-logs` | Fetch recent logs for a source |
| `GET` | `/api/search-logs` | Search logs by query string |
| `GET` | `/sse` | MCP SSE transport endpoint |

---

## Log Sources

### Mock (type: `mock`)
Generates realistic synthetic log lines mixing INFO, WARN, ERROR, and CRITICAL entries. Perfect for development and demos with no external dependencies.

Config: `{}`

### File (type: `file`)
Reads from a local file path. When running in Docker, mount the log file into the MCP server container.

Config: `{ "path": "/var/log/myapp.log" }`

### Elasticsearch (type: `elasticsearch`)
Queries an Elasticsearch or OpenSearch index. Works out of the box with the bundled Elasticsearch container and Logstash synthetic log generator.

Config:
```json
{
  "url": "http://localhost:9200",
  "index": "logs-*",
  "usernameField": "message",
  "timestampField": "@timestamp"
}
```

### Scalyr / DataSet (type: `scalyr`)
Connects to the DataSet (formerly Scalyr) REST API. Supports nanosecond timestamps and maps DataSet severity levels to Sentinel's `info/warning/error/critical` scale.

Config:
```json
{
  "apiKey": "your-read-api-key",
  "serverHost": "app.scalyr.com",
  "logfile": "/var/log/myapp.log"
}
```

---

## Alert System

Alerts fire when:
1. Analysis severity is `warning`, `error`, or `critical` (never for `info`)
2. At least one alert rule exists for the job
3. The alert rule's `minSeverity` threshold is met

### Email (via Resend)
HTML email with job name, severity badge, anomaly list, recommended action, and a deep-link to the dashboard.

### Slack (via Incoming Webhook)
Block-kit message with severity colour, summary, anomaly count, and dashboard link.

To configure alerts:
1. Go to **Settings → Stakeholders** — add recipient name + email
2. Go to **Settings → Alert Rules** — create a rule linking a job, stakeholder, channel, and minimum severity

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+ (`npm install -g pnpm`)
- Docker Desktop

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` — the only required value is `DATABASE_URL`. Everything else is optional for a local demo.

### 3. Start PostgreSQL

```bash
docker-compose up -d postgres
```

### 4. Push database schema

```bash
cd packages/db
pnpm db:push
cd ../..
```

### 5. Start all services

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173)

### 6. Create your first job

1. Go to **Settings → Log Sources** → Add a `mock` source (no config needed)
2. Go to **Jobs** → Create a job, set interval to `2` minutes, select the mock source
3. Go to **Settings → Stakeholders** → Add your email
4. Go to **Settings → Alert Rules** → Link the job to your stakeholder, channel = `email`, min severity = `warning`
5. Watch the dashboard — within 2 minutes an analysis will fire and an email will arrive

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | — | PostgreSQL connection string (required) |
| `GROQ_API_KEY` | — | Groq API key for Llama inference |
| `RESEND_API_KEY` | — | Resend API key for email alerts |
| `ALERT_FROM_EMAIL` | `onboarding@resend.dev` | From address on alert emails |
| `SLACK_WEBHOOK_URL` | — | Slack incoming webhook URL |
| `MCP_SERVER_URL` | `http://localhost:3002` | Internal URL of the MCP server |
| `DASHBOARD_URL` | `http://localhost:5173` | Dashboard URL embedded in alert links |
| `PORT` | `3001` | Orchestrator HTTP port |
| `DEFAULT_ANALYSIS_INTERVAL_MINUTES` | `30` | Fallback interval for new jobs |
| `MAX_LOG_LINES_PER_ANALYSIS` | `500` | Log lines sent to LLM per cycle |
| `MIN_ANALYSIS_GAP_MINUTES` | `2` | Global minimum gap between AI calls |
| `NODE_ENV` | `development` | `development` or `production` |

---

## Docker Setup

Start everything (including Elasticsearch + Kibana for open-source log demo):

```bash
docker-compose up --build
```

Services:
- Dashboard: http://localhost:5173
- Orchestrator API: http://localhost:3001
- MCP Server: http://localhost:3002
- Kibana: http://localhost:5601
- Elasticsearch: http://localhost:9200

Logstash generates synthetic log events into Elasticsearch every 5 seconds automatically.

---

## Development Guide

### Run a single service

```bash
pnpm --filter @sentinel/orchestrator dev
pnpm --filter @sentinel/mcp-server dev
pnpm --filter @sentinel/dashboard dev
```

### Rebuild shared packages

```bash
pnpm build --filter @sentinel/shared --filter @sentinel/db
```

### Database schema changes

Edit a file in `packages/db/src/schema/`, then:

```bash
cd packages/db && pnpm db:push
```

### Adding a new log adapter

1. Create `apps/mcp-server/src/adapters/<name>.ts` implementing `fetchLogs(query)` and `searchLogs(query)`
2. Add the new type to `packages/shared/src/types/log.ts`
3. Add a `case` in `apps/mcp-server/src/tools/fetch-logs.ts` and `search-logs.ts`
4. Add the type option to the Settings UI in `apps/dashboard/src/pages/Settings.tsx`

### Triggering a manual analysis

```bash
curl -X POST http://localhost:3001/api/jobs/<job-id>/analyze
```

Or click **Analyze Now** on the Jobs page in the dashboard.

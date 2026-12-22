# Expert Analyzer — AI Resume & Job Description Match Engine

A full-stack web application that analyzes a **PDF resume** against a **job description** using grounded, schema-validated AI outputs. It calculates a calibrated match score, highlights strengths and skill gaps, generates a **custom-day (or default 30-60-90 day) action roadmap**, exports downloadable reports, and creates **public read-only share links**.

---

## Features

- **Dual-Engine AI Failover** — Primary analysis powered by **Google Gemini** (`gemini-3.6-flash`) with automatic failover to **Groq** (`openai/gpt-oss-120b`) via Vercel AI SDK v6.
- **Structured & Validated Output** — Uses `Output.object` with **Zod v4** schemas instead of regex parsing, guaranteeing consistent JSON for scores, strengths, gaps, summaries, and roadmap phases.
- **Anti-Hallucination Prompting** — Separates `system` instructions from XML-delimited `<resume>`, `<job_description>`, and `<roadmap_plan>` blocks, escapes closing tags to reduce prompt injection, enforces evidence-only grounding with a calibrated `0–100` scoring rubric, and uses low temperature (`0.2`).
- **Custom-Day Action Roadmap** — Leave the duration blank for the default **30-60-90 day** roadmap (90 days), or specify any whole number from **1 to 365 days** (`1` day → rapid triage, `2` days → sprint plan, `3+` days → 3 proportional phases with concrete deliverables).
- **Detailed Gap Analysis** — Displays **Matched Strengths** grounded in the resume alongside prioritized **Skill Gaps** (`Critical`, `Important`, `Nice to Have`) explaining *why it matters* and *what to do*.
- **Download & Print** — Export any report as formatted Markdown (`.md`) or save as PDF using built-in print styles.
- **Link-Only Sharing** — Clicking **Share Link** generates a unique public URL (`/share/<shareId>`) and shares **only the link**, letting recipients view the complete report without signing in.
- **Scan History** — Searchable, expandable dashboard showing your latest 20 scans with inline share and download actions.
- **Clerk Authentication** — Modal sign-in/sign-up, embedded `<UserProfile />`, and server-side JWT verification on all private API routes.

---

## Architecture

```mermaid
flowchart LR
    U["User Browser"] --> FE["Next.js 16 Client (client/)"]
    FE -->|"Bearer JWT (Clerk)"| API["Express 5 API (server.js)"]
    U -->|"Public /share/:shareId"| FE
    API --> AUTH["Clerk JWT Verification & Rate Limits"]
    AUTH --> PDF["Multer + %PDF- Check + pdf-parse"]
    PDF --> AI["AI SDK v6 + Zod Schema"]
    AI --> G["Google Gemini (Primary)"]
    AI -.->|"Failover"| Q["Groq (Backup)"]
    API --> DB["PostgreSQL (Prisma 7 Migrations)"]
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend (`client/`)** | Next.js 16 (App Router, Turbopack), React 19, Clerk (`@clerk/nextjs`), Tailwind CSS v4, custom dark glassmorphism CSS |
| **Backend (root)** | Node.js (ESM), Express 5, Multer, `pdf-parse`, `@clerk/backend`, Vercel AI SDK v6 (`ai`, `@ai-sdk/google`, `@ai-sdk/groq`), Zod v4 |
| **Database** | PostgreSQL, Prisma 7 (`@prisma/adapter-pg`, `pg`), versioned SQL migrations (`prisma/migrations/`) |

---

## Project Structure

```text
ai-resume-analyzer/
├── server.js                      # Express API, auth, upload checks, AI failover, sharing
├── package.json                   # Backend dependencies & scripts (build = generate + migrate deploy)
├── prisma.config.ts               # Prisma 7 CLI configuration
├── prisma/
│   ├── schema.prisma              # PostgreSQL schema (analysis model)
│   └── migrations/                # Versioned SQL migrations (migration_lock.toml + folders)
├── client/                        # Next.js 16 frontend
│   ├── next.config.mjs            # React Compiler & security headers
│   └── src/
│       ├── proxy.js               # Clerk middleware (Next.js 16 proxy convention)
│       └── app/
│           ├── layout.js          # Root layout, Inter font, themed ClerkProvider
│           ├── globals.css        # Design system, Clerk overrides, @media print styles
│           ├── page.js            # Main tabbed app (Home, Scan, Results, History, Profile)
│           ├── history/page.js    # Standalone authenticated history route
│           ├── share/[shareId]/page.js  # Public read-only shared report route
│           ├── lib/reportUtils.js # Report normalization, Markdown export, share helpers
│           └── components/        # BottomNav, HomeTab, ScanTab, ResultsView, HistoryTab, ProfileTab
└── index.html / script.js / style.css  # Legacy vanilla prototype (not used by the Next.js app)
```

---

## Getting Started

### Prerequisites

- **Node.js 18+**
- **PostgreSQL** database (local, Neon, Render, Supabase, etc.)
- **Google Gemini API key** (and optional **Groq API key** for automatic failover)
- **Clerk** application (publishable key + secret key)

### 1. Clone the Repository

```bash
git clone https://github.com/Krishna10016668/Resume-analyzer.git
cd Resume-analyzer
```

### 2. Backend Setup (Root Directory)

```bash
npm install
```

Create a `.env` file in the repository root:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (`postgresql://...`) |
| `CLERK_SECRET_KEY` | Yes* | Clerk secret key for server-side JWT verification |
| `CLERK_JWT_KEY` | No* | Alternative Clerk public JWT key (either this or `CLERK_SECRET_KEY` is required) |
| `GEMINI_API_KEY` | Yes | Google Gemini API key (also falls back to `GOOGLE_GENERATIVE_AI_API_KEY`) |
| `GROQ_API_KEY` | Recommended | Groq API key for automatic backup failover |
| `PORT` | No | Server port (defaults to `3000`; Render injects this automatically) |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated frontend origins allowed by CORS in production |
| `CLERK_AUTHORIZED_PARTIES` | Recommended | Comma-separated allowed origins for Clerk JWT `azp` verification |

Example `.env`:

```env
PORT=3000
DATABASE_URL="postgresql://user:password@localhost:5432/resume_db"
GEMINI_API_KEY="your_gemini_api_key"
GROQ_API_KEY="your_groq_api_key"
CLERK_SECRET_KEY="your_clerk_secret_key"
ALLOWED_ORIGINS="http://localhost:3001"
CLERK_AUTHORIZED_PARTIES="http://localhost:3001"
```

Generate Prisma Client and apply migrations using the **local Prisma 7 CLI** (avoids version mismatches if a global Prisma CLI is installed):

```bash
node node_modules/prisma/build/index.js generate
node node_modules/prisma/build/index.js migrate deploy
```

Start the API server:

```bash
npm start
```

### 3. Frontend Setup (`client/`)

Open a second terminal:

```bash
cd client
npm install
```

Create `client/.env.local`:

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key for Next.js middleware (`proxy.js`) |
| `NEXT_PUBLIC_API_URL` | Yes | Backend API base URL (e.g., `http://localhost:3000`) |

Start the development server:

```bash
npm run dev
```

Available frontend scripts inside `client/`:

- `npm run dev` — Start local dev server
- `npm run lint` — Run ESLint
- `npm run build` — Production build
- `npm start` — Run production server

---

## API Reference

| Method & Path | Auth | Rate Limit | Description |
|---|---|---|---|
| `GET /` | Public | — | Health check (`{ status: "ok", service: "AI Resume Analyzer API" }`) |
| `POST /analyze` | Bearer JWT | 10 / 15 min per user | `multipart/form-data`: `resume` (PDF, max 10MB), `jobDescription` (max 50KB), optional `roadmapDays` (`1–365`, default `90`). Validates, analyzes, persists, and returns structured JSON. |
| `GET /history` | Bearer JWT | — | Returns the authenticated user's latest 20 analyses (omits `userId`). |
| `POST /analyses/:id/share` | Bearer JWT (owner) | 30 / 15 min per user | Enables public read-only sharing for a saved analysis and returns `{ shareId, isShared }`. |
| `GET /share/:shareId` | Public | 60 / 1 min per IP | Returns a shared report (read-only, omits `userId`) if `isShared` is `true`. |

---

## Security Controls

- **Authentication & Authorization**: Every private endpoint verifies Clerk session JWTs server-side via `@clerk/backend` (`verifyToken`) and derives `userId` strictly from the verified token. Sharing enforces record ownership (`403` otherwise), and public share routes never expose `userId`.
- **Upload Validation**: PDF-only MIME/extension filter, `%PDF-` magic-byte content verification, `10MB` max file size, `1` file max, `50KB` text field cap, and extracted text length cap (`50,000` chars).
- **Input & Error Hygiene**: Strict UUID validation on `:id` and `:shareId` params, `100kb` JSON body limit, sanitized XML prompt delimiters, and generic `500` error messages (no raw upstream stack/error leaks).
- **HTTP Hardening**: `X-Powered-By` disabled on both backend and frontend, security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), optional strict CORS origin allowlisting via `ALLOWED_ORIGINS`, and in-memory rate limiting.
- **Database Safety**: Uses versioned `prisma migrate deploy` (never `db push --accept-data-loss`), PostgreSQL pool error listener, and graceful `SIGTERM`/`SIGINT` shutdown.

> **Scaling Note:** Rate limiting is currently in-memory, which works well on a single server instance. If you scale horizontally across multiple instances, back it with Redis/Upstash.

---

## Deployment

### Backend (Render)

- **Build Command:** `npm install && npm run build` (runs `prisma generate && prisma migrate deploy`)
- **Start Command:** `npm start`
- **Environment Variables:** Set `DATABASE_URL` (Internal DB URL), `CLERK_SECRET_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `ALLOWED_ORIGINS`, and `CLERK_AUTHORIZED_PARTIES`.

### Frontend (Vercel / Next.js host)

- **Root Directory:** `client`
- **Environment Variables:** Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `NEXT_PUBLIC_API_URL` (your deployed backend URL).

---

## Database Migrations & Troubleshooting

- **Creating a new schema migration locally:**
  ```bash
  node node_modules/prisma/build/index.js migrate dev --name describe_your_change
  ```
  Commit the generated folder inside `prisma/migrations/` and push — Render applies it automatically via `prisma migrate deploy`.

- **Existing database created previously with `prisma db push` (`P3005`):**  
  Baseline the initial migration once against that database (does not delete data), then deploy:
  ```bash
  node node_modules/prisma/build/index.js migrate resolve --applied 0_init
  node node_modules/prisma/build/index.js migrate deploy
  ```

- **`npx prisma` shows a Prisma 8 CLI error:**  
  Always invoke the project's local Prisma 7 CLI using `node node_modules/prisma/build/index.js ...` instead of a global `npx prisma`.

- **Share link unavailable after scanning:**  
  Share links require the scan to be saved in PostgreSQL. Verify `DATABASE_URL` points to a valid PostgreSQL database (not an old SQLite `file:` URL) and that migrations have been applied.

---

## Contributing

Contributions, issues, and feature requests are welcome. Please open an issue or submit a pull request.

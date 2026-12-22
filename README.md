# AI Resume Analyzer (Expert Analyzer)

A full-stack web application that evaluates a PDF resume against a job description using structured AI analysis, highlights matched strengths and skill gaps, generates a custom-day (or default 30-60-90 day) action roadmap, supports downloadable reports, and creates public read-only share links.

## Key Features

- **Structured Dual-Engine AI Analysis**: Uses Vercel AI SDK v6 (`Output.object` + Zod validation) with **Google Gemini** primary and **Groq** automatic failover.
- **Anti-Hallucination Prompting**: System/user prompt separation, XML-delimited inputs, prompt-injection tag sanitization, evidence-only grounding, calibrated scoring rubric, and low temperature (`0.2`).
- **Custom-Day Roadmap**: Leave duration blank for the default **30-60-90 day** roadmap (90 days), or specify any whole number from **1 to 365 days**.
- **Detailed Gap Analysis**: Shows matched strengths alongside missing skills with importance (`Critical` / `Important` / `Nice to Have`), reason, and concrete next steps.
- **Download & Print**: Export reports as formatted Markdown (`.md`) or save as PDF using clean print styles.
- **Public Share Links**: Click **Share Link** to generate a read-only URL (`/share/<shareId>`) that shares **only the link** so recipients can view the full report without logging in.
- **Scan History**: Searchable, expandable dashboard of your past 20 scans with inline share and download actions.
- **Security Controls**: Clerk JWT verification on all private endpoints, PDF-only Multer limits + `%PDF-` magic-byte validation, rate limiting, security headers, strict UUID checks, and optional CORS origin allowlisting.

## Tech Stack

- **Frontend (`client/`)**: Next.js 16, React 19, Clerk (`@clerk/nextjs`), Tailwind CSS v4 + custom CSS
- **Backend (root)**: Node.js (ESM), Express 5, Multer, `pdf-parse`, `@clerk/backend`, Vercel AI SDK v6, Zod
- **Database**: PostgreSQL with Prisma 7 (`@prisma/adapter-pg` + `pg`)

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (local, Neon, Render, Supabase, etc.)
- Google Gemini API key (and optional Groq API key for failover)
- Clerk application keys

### 1. Clone the Repository
```bash
git clone https://github.com/Krishna10016668/Resume-analyzer.git
cd Resume-analyzer
```

### 2. Backend Setup
Install dependencies in the project root:
```bash
npm install
```

Create a `.env` file in the root directory:
```env
PORT=3000
DATABASE_URL="postgresql://your_db_user:your_password@localhost:5432/resume_db"
GEMINI_API_KEY="your_gemini_api_key_here"
GROQ_API_KEY="your_groq_api_key_here"
CLERK_SECRET_KEY="your_clerk_secret_key"
# Recommended in production:
ALLOWED_ORIGINS="https://your-frontend-domain.com"
CLERK_AUTHORIZED_PARTIES="https://your-frontend-domain.com"
# Optional:
# CLERK_JWT_KEY="your_clerk_jwt_public_key"
```

Generate Prisma Client and apply migrations:
```bash
npx prisma generate
npx prisma migrate deploy
```

> **Note for existing databases created with `prisma db push`:**  
> Run this **once** before switching to `prisma migrate deploy` so Prisma knows the initial table already exists (without losing data):
> ```bash
> npx prisma migrate resolve --applied 0_init
> npx prisma migrate deploy
> ```
> After that, future schema changes only need `npx prisma migrate dev --name <change>` locally, and Render automatically runs `prisma migrate deploy` safely with no flags needed.

Start the backend server:
```bash
npm run start
```

### 3. Frontend Setup
```bash
cd client
npm install
```

Create `client/.env.local`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
CLERK_SECRET_KEY="your_clerk_secret_key"
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

Start the dev server:
```bash
npm run dev
```

## Contributing
Contributions, issues, and pull requests are welcome.

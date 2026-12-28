# AI Career Coach Agent

A full-stack SaaS web application built with **Next.js App Router, TypeScript, Tailwind CSS v4, Supabase (Auth, Postgres, RLS, Private Storage), and Gemini API**.

## Features

1. **Workspace Dashboard** — Quick access to all AI tools and real recent history.
2. **AI Career Q&A Chat** — Streaming career coaching with conversation history, copy, stop, and retry.
3. **PDF Resume Analyzer** — Private PDF upload (`unpdf` server extraction, magic-byte & size checks), 4-part rubric scoring, strengths, improvements, and suggested edits.
4. **Career Roadmap Generator** — Visual milestone graph tailored to target role, skills, region, and weekly hours, with persistent completion tracking.
5. **Cover Letter Generator** — Editable cover letter drafts grounded strictly in user-supplied facts and profile data.
6. **User Profile & Settings** — Personalize coaching context and permanently delete all stored data/resumes anytime.
7. **Unified History** — Filter, open, and delete prior sessions.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GEMINI_API_KEY` (server-only)
   - `GEMINI_MODEL` (default: `gemini-helium`)
   - `NEXT_PUBLIC_APP_URL` (`http://localhost:3000`)
3. Apply `supabase/migrations/0001_initial_schema.sql` to your Supabase project (enables RLS on all tables and creates the private `resumes` storage bucket).
4. Start the local dev server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint
- `npm run test` — Vitest unit & validation tests
- `npm run build` — Production build

## Deployment (GitHub + Vercel)

1. Push the repository to GitHub (`.env.local` is gitignored).
2. Import the repo in Vercel and add the environment variables from `.env.example`.
3. Update `NEXT_PUBLIC_APP_URL` in Vercel and add your production callback URL (`https://your-domain/auth/callback`) in Supabase Auth URL Configuration.

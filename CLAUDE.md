# Clinic Booking App

## Stack
- Next.js (App Router)
- Supabase (Postgres + Auth)
- Deployed on Vercel

## What the app does
- Patients book appointment slots from their phone.
- Staff see today's queue.

## Hard rules

### 1. No double booking, enforced in the database
- Two people must never get the same slot.
- Enforce this with a database constraint (e.g. a UNIQUE constraint on the slot), not with checks in the UI or app code.
- UI checks are allowed only as a convenience. The database is the source of truth.
- When a booking fails because the slot is taken, show the patient a clear message and let them pick another slot.

### 2. Mobile first
- Design for phone screens first, then scale up to tablet and desktop.
- Buttons and tap targets must be big (at least 44x44 px).
- Text must be easy to read (body text at least 16px, good contrast).

### 3. No secrets in code
- Never put passwords, API keys, tokens or connection strings in source code, commits, logs or chat.
- Every secret lives in `.env.local` (local) and in Vercel environment variables (deployed).
- `.env*` files are in `.gitignore`. Keep a `.env.example` with variable names only, no values.
- Only variables prefixed `NEXT_PUBLIC_` reach the browser. Only the Supabase URL and anon key may use that prefix. The Supabase service role key is server-only.

## How we work

### 4. Plan first, then wait
- Before building any feature, show a short plan.
- Do not write code until the user says yes.

### 5. Trade-offs before technical choices
- Before committing to a technical choice (library, schema design, auth method, hosting setting, etc.), state the trade-off in one line.
- Format: `Choice: X. Trade-off: gain A, cost B.`

## Next.js docs
@AGENTS.md

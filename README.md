# Dhanlaxmi Admin (Super Admin Platform)

Separate Next.js 16 + Supabase Super Admin control plane for the Dhanlaxmi multi-tenant lending SaaS platform.

## Architecture
- **Separate Repo & Deployment**: Isolated from the lender app (`~/Desktop/Dhanlaxmi`, live at `https://dhalaxmi.vercel.app`) so admin failures never impact lender operations.
- **Shared Supabase Project**: Connects to the same Supabase project (`ffgmjewghilxfebnhrol`).
- **Single Migration Source of Truth**: All SQL migrations live exclusively in `../Dhanlaxmi/supabase/migrations`. This repository generates TypeScript database types via `npm run sync-types` and never edits migration files.
- **Privacy by Design**: Aggregates, counts, billing/MRR, and metadata only. Super Admin never reads tenant borrower names, phones, addresses, IDs, loan details, or documents outside explicit time-boxed support access.

## Tech Stack
- Node 24 LTS (`.nvmrc`)
- Next.js 16 + React 19 (App Router, `(admin)` route group, `noindex`)
- Tailwind CSS v4 + shadcn/ui conventions (Emerald `#0F6B4B` / `#10B981` tokens, light + dark)
- Supabase SSR (`@supabase/ssr`, `@supabase/supabase-js`) with TOTP MFA (`aal2`)

## Commands
```bash
npm run dev         # Start local dev server
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm run build       # Production build
npm run sync-types  # Sync TypeScript DB types from Dhanlaxmi schema/migrations
npm test            # Unit/integration test runner
```

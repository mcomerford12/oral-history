# Oral History Platform

A platform for capturing, preserving, and sharing Native Hawaiian oral histories (moʻolelo)
with culturally appropriate access controls and community data sovereignty.

## Key Documents

- **[DESIGN.md](DESIGN.md)** — Full system architecture: domain model, tech stack, data model, access control, media pipeline, analysis capabilities, phased roadmap
- **[RESEARCH.md](RESEARCH.md)** — Research findings on Hawaiian ASR, existing digital archives, legal/organizational models, and reference platforms (Mukurtu, FirstVoices, Te Hiku Media)

## Tech Stack

- **Frontend:** Next.js 14+ (App Router) on Vercel
- **Backend:** Supabase (PostgreSQL 16 + PostGIS, Auth, Storage, REST API, Realtime)
- **Workers:** Fly.io (FFmpeg transcode, Whisper ASR, analysis pipelines)
- **Search:** PostgreSQL full-text search (initial), Meilisearch if needed for Hawaiian tokenization
- **Maps:** MapLibre GL JS

## Project Structure

```
oral-history/
├── DESIGN.md                        # System architecture
├── RESEARCH.md                      # Research findings
├── supabase/
│   ├── migrations/
│   │   ├── 00001_initial_schema.sql # 20 tables, PostGIS, enums
│   │   ├── 00002_rls_policies.sql   # 4-tier access control (akea/kaiāulu/ʻohana/kapu)
│   │   └── 00003_indexes_and_functions.sql
│   └── seed.sql                     # Themes, wahi pana, test user
└── src/
    ├── middleware.ts                 # Edge auth gating for /dashboard/*
    ├── app/
    │   ├── page.tsx                  # Public bilingual landing page
    │   ├── (auth)/                   # Login, signup
    │   ├── (dashboard)/              # Protected routes (recordings, moolelo, wahi-pana, people)
    │   └── api/auth/signout/         # Sign-out route handler
    ├── components/                   # Map (MapLibre), recordings, UI primitives
    └── lib/
        ├── supabase/                 # Browser client, server client, middleware helper
        └── types/database.ts         # TypeScript types matching the full schema
```

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase account (Pro plan recommended for media storage)
- Supabase CLI (`npx supabase`)

### Setup

```bash
# Install dependencies
npm install

# Copy environment template and fill in Supabase credentials
cp .env.local.example .env.local
# Edit .env.local with your Supabase project URL and anon key

# Run database migrations against your Supabase project
npx supabase db push

# Seed development data (themes, places, test user)
npx supabase db seed

# Start development server
npm run dev
```

### Supabase Project Configuration

1. Create a new Supabase project in **us-west-2 (Oregon)** region
2. Enable extensions: `postgis`, `pg_trgm`, `unaccent` (migrations handle this)
3. Configure Auth: enable email/password sign-up
4. Create storage buckets: `archival` (private), `streaming` (public with RLS)
5. Set up custom JWT claims for user roles and ʻohana affiliations

### Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL     — Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY — Supabase anonymous/public key
SUPABASE_SERVICE_ROLE_KEY     — Service role key (server-side only, never expose to client)
```

## Development Commands

```bash
npm run dev         # Start Next.js dev server
npm run build       # Production build
npm run lint        # ESLint
npm run type-check  # TypeScript type checking
```

## Architecture Decisions

- **Supabase as core platform** — PostgreSQL + PostGIS, Auth with RLS, Storage, auto-generated REST API. See DESIGN.md Section 4.1.
- **4-tier Hawaiian access control** — akea (public), kaiāulu (community), ʻohana (family), kapu (sacred). Enforced via PostgreSQL Row-Level Security on every table. See DESIGN.md Section 8.
- **Vercel for frontend** — Edge Middleware gates access before rendering. Media served directly from Supabase Storage (never through Vercel) to control bandwidth costs.
- **ʻŌlelo Hawaiʻi language support** — Full Unicode support for ʻokina and kahakō. `normalize_hawaiian()` SQL function for diacritical-insensitive search. `'simple'` text search dictionary (not English stemmer).
- **No Hawaiian ASR model exists yet** — Base Whisper used as draft assist only. Platform builds its own training corpus over time from human-reviewed transcriptions. Kapu/restricted recordings must never be sent to external APIs. See RESEARCH.md Section 1.
- **Consent-driven visibility** — Every recording requires consent records per participant. Revoked consent makes recordings invisible. The more restrictive of consent scope and access level wins.

## Cultural Context

This platform is built for and with the Native Hawaiian community. Key Hawaiian concepts in the codebase:

| Term | Meaning | Where used |
|------|---------|------------|
| Moʻolelo | Story, history, narrative | Stories/narratives entity |
| Moʻokūʻauhau | Genealogy | Family tree feature |
| Wahi Pana | Storied/legendary place | Geographic places with cultural significance |
| Oli / Mele | Chant / Song | Ceremonial recordings |
| Kapu | Sacred, restricted | Highest access restriction level |
| Kahu | Guardian | Cultural authority role |
| Kupuna | Elder | Knowledge holder role |
| ʻOhana | Family | Family-level access tier |
| Kaiāulu | Community | Community-level access tier |
| Akea | Open, public | Public access tier |
| Ahupuaʻa | Traditional land division | Geographic organization |
| ʻŌlelo Hawaiʻi | Hawaiian language | Bilingual content throughout |

## Phased Roadmap

See DESIGN.md Section 13 for full details.

1. **Phase 1 (MVP)** — Auth, recording upload, consent tracking, map view, public browsing ← current
2. **Phase 2** — Whisper transcription, review interface, moʻolelo curation, enhanced search
3. **Phase 3** — Genealogy tree builder, entity linking, collections, oli/mele support
4. **Phase 4** — NLP analysis, geographic visualization, timeline, AI-assisted translation
5. **Phase 5** — Offline mobile field recorder, community portal, researcher API

---

## Next Session: Local Development Setup

**Goal:** Enable running the Next.js frontend locally against a local Supabase instance.
Nothing has been set up locally yet — the repo has been scaffolded and pushed to GitHub
but `npm install` has not been run and no Supabase instance (local or cloud) exists yet.

### Scope

Set up local development so a developer can:
1. Run `npm install` and start the Next.js dev server successfully
2. Spin up a local Supabase stack via `supabase start` (Docker-based)
3. Apply migrations and seed data to the local instance
4. Sign up/log in and exercise the full app locally without touching Supabase Cloud
5. Easily switch between local and cloud Supabase via environment variables

### Tasks

1. **Install and verify Node dependencies**
   - Run `npm install` in the repo root
   - Verify `npm run type-check` passes (fix any type errors the agent-generated code introduced)
   - Verify `npm run lint` passes
   - Verify `npm run build` succeeds

2. **Set up Supabase CLI + local stack**
   - Install Supabase CLI if not present (`brew install supabase/tap/supabase` or equivalent)
   - Run `supabase init` in the repo to create `supabase/config.toml`
   - Confirm Docker is available (required for `supabase start`)
   - Run `supabase start` to spin up local PostgreSQL, Auth, Storage, Studio
   - Apply migrations: `supabase db reset` (runs migrations + seed)
   - Document the local Supabase URLs/keys that `supabase start` outputs

3. **Wire up local environment**
   - Create `.env.local` from `.env.local.example` with the local Supabase values
   - Add a `.env.local.cloud.example` (or similar) template for the cloud variant later
   - Document the switching pattern in README/CLAUDE.md

4. **Seed a test user for local dev**
   - The current seed.sql references a test admin user at UUID `99999999-9999-9999-9999-999999999999`
     but expects the matching `auth.users` row to be created first
   - Add a script or documented command to create the local auth user so seed works end-to-end
   - Consider a separate `supabase/seed_dev.sql` with dev-only data that shouldn't ship to prod

5. **Verify the happy path end-to-end**
   - `npm run dev` starts successfully
   - Landing page loads
   - Can sign up / log in against local Supabase Auth
   - Dashboard routes are accessible after login
   - Can create a recording record (uploading to local Supabase Storage)
   - Wahi pana map view renders with seeded places

6. **Update CLAUDE.md and README**
   - Document the local dev workflow (start local Supabase, run migrations, start dev server)
   - Document how to reset local DB (`supabase db reset`)
   - Document how to switch between local and cloud Supabase
   - Update the "Getting Started" section which currently assumes a cloud Supabase project

### Known Issues / Gotchas to Watch For

- The Next.js scaffold was generated by an agent — there may be type errors, missing globals.css styles, or small bugs. Expect to fix a few things during `npm run build`.
- Supabase local Storage uses a different bucket creation flow than cloud — buckets must be created via SQL or the local Studio UI, not just referenced.
- The `users` table has a FK to `auth.users(id)` — local sign-up must succeed before any user-owned row inserts will work.
- Storage policies from migration 00002 may need dashboard-side bucket policies too (see the SQL comment in that file).
- MapLibre CSS needs to be imported somewhere — if the map view renders without controls/tiles, that's likely the cause.

### Files Likely to Need Changes

- `supabase/config.toml` — will be created by `supabase init`
- `.env.local` — new, not committed
- `package.json` — may need scripts like `db:reset`, `db:start`, `db:stop`
- `CLAUDE.md` — update Getting Started section
- Possibly `src/app/layout.tsx` or `src/app/globals.css` for MapLibre CSS import

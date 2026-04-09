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

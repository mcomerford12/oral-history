# Oral History Platform — System Design
## Preserving the Moʻolelo of Native Hawaiian Communities

### 1. Vision

A platform that empowers Native Hawaiian communities to capture, preserve, and share
their oral histories — on their own terms. The system treats Hawaiian cultural structures
as first-class concepts: moʻolelo (stories/histories), moʻokūʻauhau (genealogy),
wahi pana (storied places), and oli/mele (chants/songs) are not metadata tags but
core domain objects with their own relationships and access protocols.

**Guiding Principles:**
- **Community sovereignty** — The Hawaiian community owns and controls all data
- **OCAP compliance** — Ownership, Control, Access, Possession by the community
- **CARE Principles** — Collective Benefit, Authority to Control, Responsibility, Ethics
- **Kapu-aware access** — Culturally appropriate access controls beyond simple public/private
- **ʻŌlelo Hawaiʻi first** — Full support for Hawaiian language including ʻokina and kahakō
- **Offline-capable** — Field recording in remote areas (valleys, rural communities)
- **Archival-grade** — Long-term preservation in open, non-proprietary formats

---

### 2. Users & Roles

| Role | Description | Capabilities |
|------|-------------|--------------|
| **Kahu (Guardian)** | Community-appointed cultural authority | Sets access policies, approves sensitive content, manages kapu designations |
| **Mea Hoʻopaʻa (Recorder)** | Archivists, field workers, trained volunteers | Captures recordings, adds metadata, performs initial categorization |
| **Kupuna (Elder)** | Knowledge holders, storytellers | Contributes oral histories, reviews transcriptions for accuracy |
| **Mea Noiʻi (Researcher)** | Academic/community researchers | Searches, analyzes, exports (within access permissions) |
| **Lehulehu (General Public)** | Anyone | Browses publicly available content |
| **Admin** | System administrator | Platform operations, user management, system configuration |

**Access Hierarchy (culturally aligned):**
```
Kapu (Sacred/Restricted) ──── Kahu only, by specific cultural protocol
    │
ʻOhana (Family)  ──────────── Specific family lineages
    │
Kaiāulu (Community) ────────── Authenticated Hawaiian community members
    │
Akea (Public) ──────────────── Anyone
```

---

### 3. Core Domain Model

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DOMAIN OBJECTS                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐          │
│  │  Moʻolelo    │    │   Wahi Pana  │    │Moʻokūʻauhau │          │
│  │  (Story)     │◄──►│   (Place)    │    │ (Genealogy)  │          │
│  └──────┬───────┘    └──────────────┘    └──────┬───────┘          │
│         │                                        │                  │
│         │         ┌──────────────┐               │                  │
│         ├────────►│  Recording   │◄──────────────┤                  │
│         │         │ (Audio/Video)│               │                  │
│         │         └──────┬───────┘               │                  │
│         │                │                       │                  │
│         │         ┌──────┴───────┐               │                  │
│         │         │ Transcription│               │                  │
│         │         │ & Translation│               │                  │
│         │         └──────────────┘               │                  │
│         │                                        │                  │
│  ┌──────┴───────┐    ┌──────────────┐    ┌──────┴───────┐          │
│  │  Oli / Mele  │    │    Theme     │    │    Person    │          │
│  │(Chant / Song)│    │  (Concept)   │    │ (Contributor)│          │
│  └──────────────┘    └──────────────┘    └──────────────┘          │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### 3.1 Key Entities

**Recording**
- Primary artifact — audio or video file
- Archival format: WAV (audio), MKV/MOV (video) — lossless originals
- Streaming format: AAC (audio), H.264/MP4 (video) — for playback
- Metadata: date, location (GPS), recorder, equipment, duration
- Consent record: who consented, to what level of sharing, when

**Moʻolelo (Story/Narrative)**
- A curated narrative unit — may span multiple recordings or segments
- Can be linked to places, people, genealogies, themes
- Has its own access level independent of underlying recordings
- Supports versioning (stories evolve as more context is gathered)

**Wahi Pana (Storied Place)**
- Geographic location with cultural significance
- GIS coordinates + traditional place names (often different from modern names)
- Linked to moʻolelo that reference or take place there
- Supports polygon regions, not just points (ahupuaʻa boundaries, etc.)

**Moʻokūʻauhau (Genealogy)**
- Family lineage trees
- Links people across generations
- Connects families to places, stories, and chants
- Highly sensitive — often ʻOhana or Kapu access level

**Oli / Mele (Chant / Song)**
- Special recording type with musical/ceremonial significance
- May include notation, lyrics in ʻŌlelo Hawaiʻi, translation
- Lineage tracking (which hālau or kumu taught this)

**Transcription**
- Time-aligned text of a recording
- Supports ʻŌlelo Hawaiʻi with proper diacriticals
- May have parallel translation (Hawaiian → English)
- Speaker diarization (who is speaking when)

**Person**
- Contributor, subject, or referenced individual
- Can be linked to genealogy, stories, places
- Living persons have privacy protections

**Theme / Concept**
- Cultural categories: fishing, navigation, hula, agriculture, healing, etc.
- Hawaiian-language taxonomy with English equivalents
- Hierarchical (e.g., Lawaiʻa → fishing → net fishing → throw net)

---

### 4. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                    │
│                                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                   │
│  │  Mobile App  │  │  Field       │  │  Browsers    │                   │
│  │  (React      │  │  Recorder    │  │              │                   │
│  │   Native)    │  │  (PWA/Native)│  │              │                   │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                   │
│         │                 │                 │                           │
└─────────┼─────────────────┼─────────────────┼───────────────────────────┘
          │                 │                 │
          │                 │                 ▼
          │                 │   ┌──────────────────────────────────────┐
          │                 │   │          VERCEL (Frontend Host)      │
          │                 │   │                                      │
          │                 │   │  ┌────────────────────────────────┐  │
          │                 │   │  │  Next.js App (App Router)     │  │
          │                 │   │  │  - SSR/ISR for public content │  │
          │                 │   │  │  - Edge Middleware (auth gate)│  │
          │                 │   │  │  - Server Components          │  │
          │                 │   │  └────────────┬─────────────────┘  │
          │                 │   └───────────────┼─────────────────────┘
          │                 │                   │
          ▼                 ▼                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    SUPABASE (Core Platform)                              │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  Auto-gen    │  │  Supabase    │  │  Supabase    │       │
│  │  REST API    │  │  Storage     │  │  Auth + RLS  │       │
│  │  (PostgREST) │  │  (Media)     │  │  (JWT+Roles) │       │
│  └──────┬───────┘  └──────┬───────┘  └──────────────┘       │
│         │                 │                                 │
│  ┌──────┴─────────────────┴──────┐  ┌───────────────┐       │
│  │  PostgreSQL 16 + PostGIS      │  │  Realtime     │       │
│  │  (All data + RLS policies)    │  │  (Collab edit)│       │
│  └───────────────────────────────┘  └───────────────┘       │
│         │                                                   │
│  ┌──────┴──────────┐  ┌──────────────┐                      │
│  │  Edge Functions │  │  pg_cron     │                      │
│  │  (Webhooks,     │  │  (Scheduled  │                      │
│  │   validation)   │  │   jobs)      │                      │
│  └─────────────────┘  └──────────────┘                      │
└────────────────────────────┬────────────────────────────────┘
                             │
             ┌───────────────┼───────────────┐
             ▼               ▼               ▼
   ┌────────────────┐ ┌────────────┐ ┌──────────────────┐
   │  MEDIA WORKER  │ │ WHISPER    │ │  MEILISEARCH     │
   │  (Fly.io)      │ │ ASR API    │ │  (if needed)     │
   │                │ │            │ │                  │
   │  - FFmpeg      │ │ - Transcr. │ │  - Hawaiian lang │
   │  - Transcode   │ │ - Speaker  │ │  - Bilingual     │
   │  - Thumbnails  │ │   diariz.  │ │  - Diacritical   │
   │  - Waveforms   │ │ - Hawaiian │ │    search        │
   │                │ │   model    │ │                  │
   └────────────────┘ └────────────┘ └──────────────────┘
             │
             ▼
   ┌──────────────────┐
   │  ANALYSIS        │
   │  PIPELINE        │
   │  (Fly.io worker) │
   │  - NLP/NER       │
   │  - Topic model   │
   │  - Geo extraction│
   │  - Timeline      │
   └──────────────────┘
```

#### 4.1 Platform Decision: Supabase as Core

Supabase is the chosen core backend platform, providing PostgreSQL + PostGIS,
authentication, object storage, auto-generated APIs, and realtime subscriptions in
one managed service. Vercel hosts the Next.js frontend. External services supplement
only where Supabase has gaps: media processing, transcription, and (potentially)
advanced search.

```
Vercel (frontend host)
├── Next.js App (App Router) ← SSR + ISR for public content, Server Components
├── Edge Middleware           ← Auth gate: check Supabase JWT before rendering
└── Image Optimization       ← Thumbnails and contributor photos

Supabase (core backend)
├── PostgreSQL 16 + PostGIS  ← All relational data, RLS-enforced access control
├── Supabase Auth            ← JWT-based auth, role claims, ʻohana affiliations
├── Supabase Storage         ← Media files (audio, video, images, consent forms)
├── Auto-generated REST API  ← CRUD for all tables, respects RLS policies
├── Realtime                 ← Live updates for collaborative transcription editing
└── Edge Functions           ← Lightweight API logic (webhooks, validation)

External services (supplement where Supabase has gaps)
├── Fly.io or Railway        ← Worker processes (FFmpeg transcode, async jobs)
├── OpenAI Whisper API       ← ASR transcription (or self-hosted for sovereignty)
└── Meilisearch              ← Advanced Hawaiian-language search (if pg_trgm +
                                full-text search prove insufficient)
```

**Media delivery note:** Audio and video are served directly from Supabase Storage
URLs (or a CDN in front of Storage), not through Vercel. The Next.js app only serves
HTML/JS/CSS — heavy media bytes never touch Vercel, keeping bandwidth costs low.

**Why Supabase:**
- Fastest path to MVP — auth, storage, API, and DB in one platform
- PostgreSQL RLS maps directly to the 4-tier access model (akea/kaiāulu/ʻohana/kapu)
- PostGIS extension supported natively for wahi pana geographic data
- Open source — can self-host later if community wants full physical data control
- Supabase Storage policies integrate with auth for media access control

**Supabase limitations to plan around:**
- Edge Functions have ~150s execution limits — heavy processing (transcode, ASR) must run on external workers
- Storage lacks native archival lifecycle policies (no auto-tier to cold storage like S3 Glacier)
- Full-text search is PostgreSQL-native (good, not great for Hawaiian tokenization) — may need Meilisearch later
- Supabase Cloud runs on AWS (us-east-1 by default) — acceptable for now, self-hosting is the sovereignty escape hatch

#### 4.2 Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend — Web** | Next.js 14+ (App Router) on Vercel | SSR/ISR for public SEO, Edge Middleware for auth gating, native Next.js host |
| **Frontend — Mobile** | React Native or PWA | Offline recording capability, shared component logic with web |
| **Frontend Host** | Vercel | Zero-config Next.js deployment, edge network, media served directly from Supabase Storage (not through Vercel) |
| **Core Platform** | Supabase | PostgreSQL + PostGIS, Auth, Storage, REST API, Realtime — single managed backend |
| **API — Custom Logic** | Supabase Edge Functions + external workers | Edge Functions for lightweight logic; external workers for heavy processing |
| **Search** | PostgreSQL full-text search (initial) → Meilisearch (if needed) | Start with built-in pg search; graduate to Meilisearch for Hawaiian tokenization if needed |
| **Transcription** | OpenAI Whisper (fine-tuned) + human review | Best available multilingual ASR; will need Hawaiian fine-tuning |
| **Video Processing** | FFmpeg (via worker on Fly.io/Railway) | Transcoding, thumbnail generation, audio extraction |
| **Queue** | pg_cron + pg_net (Supabase) or BullMQ (external worker) | Supabase-native for simple jobs; external queue for media pipeline |
| **Cache** | Supabase (connection pooling via Supavisor) | Built-in; add Redis only if needed for worker job queues |

---

### 5. Data Model (PostgreSQL)

```sql
-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE access_level AS ENUM (
    'akea',       -- Public
    'kaiaulu',    -- Community members only
    'ohana',      -- Family/lineage only
    'kapu'        -- Sacred/restricted — Kahu approval required
);

CREATE TYPE media_type AS ENUM ('audio', 'video');
CREATE TYPE consent_scope AS ENUM ('public', 'community', 'family', 'restricted', 'revoked');
CREATE TYPE transcription_status AS ENUM ('pending', 'processing', 'draft', 'reviewed', 'approved');

-- ============================================================
-- PEOPLE & AUTH
-- ============================================================

CREATE TABLE people (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Hawaiian name and English name
    inoa_hawaii     TEXT,                          -- Hawaiian name
    inoa_haole      TEXT,                          -- English name
    birth_year      INTEGER,
    death_year      INTEGER,
    is_living       BOOLEAN DEFAULT TRUE,
    bio             TEXT,
    photo_url       TEXT,
    access_level    access_level DEFAULT 'kaiaulu',
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id       UUID REFERENCES people(id),
    email           TEXT UNIQUE NOT NULL,
    role            TEXT NOT NULL CHECK (role IN (
                        'admin', 'kahu', 'mea_hoopaa', 'kupuna', 'mea_noii', 'lehulehu'
                    )),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- GENEALOGY
-- ============================================================

CREATE TABLE genealogy_trees (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,                 -- Family/lineage name
    description     TEXT,
    access_level    access_level DEFAULT 'ohana',
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE genealogy_links (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tree_id         UUID REFERENCES genealogy_trees(id),
    parent_id       UUID REFERENCES people(id),
    child_id        UUID REFERENCES people(id),
    relationship    TEXT CHECK (relationship IN ('makuakane', 'makuahine', 'hanai')),
                    -- father, mother, adopted
    created_at      TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tree_id, parent_id, child_id)
);

-- ============================================================
-- PLACES
-- ============================================================

CREATE TABLE wahi_pana (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inoa            TEXT NOT NULL,                  -- Hawaiian place name
    inoa_haole      TEXT,                           -- English/modern name
    mokupuni        TEXT,                           -- Island
    moku            TEXT,                           -- District
    ahupuaa         TEXT,                           -- Ahupuaʻa (land division)
    description     TEXT,
    description_haw TEXT,                           -- Description in ʻŌlelo Hawaiʻi
    geom            GEOMETRY(Geometry, 4326),       -- Point or polygon
    access_level    access_level DEFAULT 'akea',
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_wahi_pana_geom ON wahi_pana USING GIST(geom);

-- ============================================================
-- RECORDINGS & MEDIA
-- ============================================================

CREATE TABLE recordings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    title_haw       TEXT,                          -- Title in Hawaiian
    description     TEXT,
    media_type      media_type NOT NULL,
    -- File references
    original_url    TEXT NOT NULL,                  -- Archival original (S3)
    streaming_url   TEXT,                           -- Transcoded for playback
    thumbnail_url   TEXT,
    -- Metadata
    duration_secs   INTEGER,
    recorded_at     TIMESTAMPTZ,
    recorded_by     UUID REFERENCES users(id),
    location_id     UUID REFERENCES wahi_pana(id),
    location_raw    GEOMETRY(Point, 4326),          -- GPS if no wahi_pana match
    equipment       TEXT,
    -- Access
    access_level    access_level DEFAULT 'kaiaulu',
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Who appears in / contributes to a recording
CREATE TABLE recording_participants (
    recording_id    UUID REFERENCES recordings(id) ON DELETE CASCADE,
    person_id       UUID REFERENCES people(id),
    role            TEXT CHECK (role IN ('narrator', 'interviewer', 'subject', 'musician')),
    PRIMARY KEY (recording_id, person_id, role)
);

-- ============================================================
-- CONSENT TRACKING
-- ============================================================

CREATE TABLE consent_records (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id    UUID REFERENCES recordings(id) ON DELETE CASCADE,
    person_id       UUID REFERENCES people(id),      -- Who gave consent
    scope           consent_scope NOT NULL,
    consent_date    DATE NOT NULL,
    expiry_date     DATE,                             -- NULL = perpetual
    consent_form_url TEXT,                            -- Signed form scan
    notes           TEXT,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- TRANSCRIPTIONS
-- ============================================================

CREATE TABLE transcriptions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id    UUID REFERENCES recordings(id) ON DELETE CASCADE,
    language        TEXT DEFAULT 'haw',              -- ISO 639-3: haw, eng
    status          transcription_status DEFAULT 'pending',
    full_text       TEXT,
    reviewed_by     UUID REFERENCES users(id),
    approved_by     UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Time-aligned segments with speaker identification
CREATE TABLE transcription_segments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transcription_id UUID REFERENCES transcriptions(id) ON DELETE CASCADE,
    segment_index   INTEGER NOT NULL,
    start_ms        INTEGER NOT NULL,
    end_ms          INTEGER NOT NULL,
    speaker_id      UUID REFERENCES people(id),
    text            TEXT NOT NULL,
    confidence      REAL,                            -- ASR confidence score
    is_verified     BOOLEAN DEFAULT FALSE,           -- Human-verified
    created_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- STORIES (Moʻolelo)
-- ============================================================

CREATE TABLE moolelo (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    title_haw       TEXT,
    summary         TEXT,
    summary_haw     TEXT,
    narrative       TEXT,                            -- Rich text / markdown
    narrative_haw   TEXT,
    category        TEXT,                            -- e.g., creation, migration, battle
    access_level    access_level DEFAULT 'kaiaulu',
    version         INTEGER DEFAULT 1,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Link stories to their source recordings (segments)
CREATE TABLE moolelo_sources (
    moolelo_id      UUID REFERENCES moolelo(id) ON DELETE CASCADE,
    recording_id    UUID REFERENCES recordings(id),
    start_ms        INTEGER,                         -- Optional: specific segment
    end_ms          INTEGER,
    PRIMARY KEY (moolelo_id, recording_id)
);

-- Link stories to places
CREATE TABLE moolelo_places (
    moolelo_id      UUID REFERENCES moolelo(id) ON DELETE CASCADE,
    wahi_pana_id    UUID REFERENCES wahi_pana(id),
    context         TEXT,                            -- How the place relates
    PRIMARY KEY (moolelo_id, wahi_pana_id)
);

-- Link stories to people
CREATE TABLE moolelo_people (
    moolelo_id      UUID REFERENCES moolelo(id) ON DELETE CASCADE,
    person_id       UUID REFERENCES people(id),
    role            TEXT,                            -- 'subject', 'narrator', 'referenced'
    PRIMARY KEY (moolelo_id, person_id)
);

-- ============================================================
-- CHANTS & SONGS (Oli / Mele)
-- ============================================================

CREATE TABLE oli_mele (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    type            TEXT CHECK (type IN ('oli', 'mele')),
    lyrics_haw      TEXT,
    lyrics_eng      TEXT,
    notation        TEXT,                            -- Musical notation if available
    kumu            TEXT,                            -- Source teacher/lineage
    halau           TEXT,                            -- Hula school lineage
    recording_id    UUID REFERENCES recordings(id),
    access_level    access_level DEFAULT 'kaiaulu',
    created_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- THEMES & TAGGING
-- ============================================================

CREATE TABLE themes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_haw        TEXT NOT NULL,
    name_eng        TEXT NOT NULL,
    parent_id       UUID REFERENCES themes(id),      -- Hierarchical taxonomy
    description     TEXT
);

-- Polymorphic tagging — any entity can be themed
CREATE TABLE entity_themes (
    theme_id        UUID REFERENCES themes(id),
    entity_type     TEXT NOT NULL CHECK (entity_type IN (
                        'recording', 'moolelo', 'wahi_pana', 'oli_mele', 'person'
                    )),
    entity_id       UUID NOT NULL,
    PRIMARY KEY (theme_id, entity_type, entity_id)
);

-- ============================================================
-- COLLECTIONS & CURATION
-- ============================================================

CREATE TABLE collections (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    title_haw       TEXT,
    description     TEXT,
    curated_by      UUID REFERENCES users(id),
    access_level    access_level DEFAULT 'akea',
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE collection_items (
    collection_id   UUID REFERENCES collections(id) ON DELETE CASCADE,
    entity_type     TEXT NOT NULL,
    entity_id       UUID NOT NULL,
    sort_order      INTEGER,
    PRIMARY KEY (collection_id, entity_type, entity_id)
);

-- ============================================================
-- AUDIT LOG
-- ============================================================

CREATE TABLE audit_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id),
    action          TEXT NOT NULL,                    -- 'view', 'create', 'update', 'delete', 'export'
    entity_type     TEXT NOT NULL,
    entity_id       UUID NOT NULL,
    details         JSONB,
    ip_address      INET,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 6. Media Pipeline

```
┌──────────┐     ┌───────────┐     ┌──────────────┐     ┌─────────────┐
│  Upload  │────►│  Validate │────►│  Store        │────►│  Transcode  │
│  (Client)│     │  & Scan   │     │  Original     │     │  (FFmpeg)   │
└──────────┘     └───────────┘     │  (S3 Archive) │     └──────┬──────┘
                                   └──────────────┘            │
                                                                ▼
                                                    ┌──────────────────┐
                                                    │  Generate:       │
                                                    │  - Streaming copy│
                                                    │  - Thumbnail     │
                                                    │  - Waveform      │
                                                    │  - Audio extract │
                                                    │    (from video)  │
                                                    └────────┬─────────┘
                                                             │
                                                             ▼
                                                    ┌──────────────────┐
                                                    │  Transcription   │
                                                    │  Queue           │
                                                    │  (Whisper ASR)   │
                                                    └────────┬─────────┘
                                                             │
                                                             ▼
                                                    ┌──────────────────┐
                                                    │  Human Review    │
                                                    │  Interface       │
                                                    │  (Corrections)   │
                                                    └──────────────────┘
```

**Upload flow:**
1. Client uploads to Supabase Storage (supports resumable uploads for large media files)
2. Supabase Database Webhook triggers validation Edge Function (file type, size, integrity)
3. Original preserved in dedicated `archival` storage bucket (lossless formats)
4. Edge Function enqueues transcode job → Fly.io media worker picks it up
5. Worker transcodes, generates thumbnails/waveforms, writes streaming copies back to `public` storage bucket
6. Worker enqueues Whisper ASR job → transcription written back to PostgreSQL
7. Draft transcription queued for human review in transcription editor

**Offline support:**
- Field recorder app stores locally (IndexedDB / device storage)
- Captures GPS, timestamp, and basic metadata offline
- Syncs when connectivity is available (background upload with resume)
- Conflict resolution: server timestamp wins, but local edits are preserved as drafts

---

### 7. ʻŌlelo Hawaiʻi Language Support

Hawaiian language support is a critical differentiator. Key challenges:

**7.1 Text Handling**
- Full Unicode support for ʻokina (ʻ — U+02BB) and kahakō (macrons: ā ē ī ō ū)
- Database collation must sort Hawaiian correctly
- Search must treat ʻokina and kahakō as significant (pāʻū ≠ paau ≠ pau)
- Input methods: virtual keyboard with Hawaiian characters in the UI

**7.2 ASR / Transcription**
- OpenAI Whisper has limited Hawaiian support out of the box
- Strategy: fine-tune Whisper on existing Hawaiian audio corpora
- Partner with existing efforts:
  - ʻAha Pūnana Leo (Hawaiian language immersion)
  - University of Hawaiʻi linguistics department
  - Ulukau Hawaiian Electronic Library
- Human-in-the-loop is essential — ASR is a starting point, not final product
- Build a transcription editor that lets reviewers correct in-context

**7.3 Search**
- Custom analyzer for Meilisearch/Elasticsearch
- Handle diacritical-insensitive search (user types "ohana" → finds "ʻohana")
- Hawaiian-English bilingual search (query in either language)
- Custom stop words for Hawaiian
- Stemming is language-specific — may need custom rules

---

### 8. Access Control System

This is not a simple RBAC system. Hawaiian cultural protocols require nuanced access.

```
┌─────────────────────────────────────────────────────────┐
│                    ACCESS DECISION                       │
│                                                         │
│  1. What is the entity's access_level?                  │
│     └─► akea → ALLOW (anyone)                          │
│     └─► kaiaulu → Is user authenticated + community?   │
│     └─► ohana → Is user in the correct ʻohana?         │
│     └─► kapu → Has a Kahu granted explicit access?     │
│                                                         │
│  2. Is this a living person's data?                     │
│     └─► Apply additional privacy protections            │
│                                                         │
│  3. Is there an active consent record?                  │
│     └─► Check scope matches requested access            │
│     └─► Check not expired or revoked                    │
│                                                         │
│  4. Audit log the access attempt (allow or deny)        │
└─────────────────────────────────────────────────────────┘
```

**Implementation: Supabase Auth + Row-Level Security**
- Supabase Auth issues JWTs with custom claims: role, community membership, ʻohana affiliations
- Each table with `access_level` gets Supabase RLS policies (enforced on every API call automatically)
- RLS policies evaluate `access_level` against JWT claims via `auth.jwt()` function
- Supabase Storage policies mirror RLS — media files inherit access control from their parent recording
- Kapu access requires explicit grant records (separate table, checked in RLS policy)

**Consent enforcement:**
- Every recording has consent records for each participant
- If any participant revokes consent → recording becomes inaccessible
- Consent scope determines maximum visibility (can't make public if consent is "family only")
- The more restrictive of consent scope and access_level wins

---

### 9. Analysis Capabilities

#### 9.1 Linguistic Analysis
- Word frequency across corpus (Hawaiian vocabulary mapping)
- Dialect variation tracking (island/region differences)
- Loanword identification (English words adopted into Hawaiian speech)
- Pronunciation variation documentation

#### 9.2 Thematic / Narrative Analysis
- NLP-based topic modeling across transcriptions
- Named entity recognition (people, places, events) — custom model for Hawaiian
- Story interconnection mapping (which moʻolelo reference each other)
- Cultural practice documentation (how practices are described across sources)

#### 9.3 Geographic Analysis
- Interactive map of wahi pana with linked stories
- Ahupuaʻa-based browsing (traditional land divisions)
- Migration and movement pattern visualization
- Place name etymology mapping

#### 9.4 Temporal Analysis
- Timeline construction from narrative references
- Generational knowledge mapping (what each generation emphasizes)
- Historical event correlation (oral accounts vs. written records)
- Change-over-time analysis (how stories evolve across tellings)

---

### 10. Key Screens / User Flows

#### 10.1 Field Recording (Mobile)
```
[Open App] → [New Recording] → [Select Type: Story / Chant / Interview]
    → [Record Audio/Video] → [Tag: People, Place, Topics]
    → [Set Access Level] → [Capture Consent (photo of form / digital signature)]
    → [Save Locally] → [Sync when online]
```

#### 10.2 Transcription Review (Web)
```
[Open Queue] → [Select Recording] → [Audio Player + Text Editor side-by-side]
    → [Play segment] → [Edit/Correct text] → [Mark speaker]
    → [Flag uncertain passages] → [Submit for approval]
```

#### 10.3 Story Assembly (Web)
```
[New Moʻolelo] → [Search/Browse recordings] → [Select segments]
    → [Arrange narrative] → [Add context & translation]
    → [Link to places, people, genealogy] → [Set access level]
    → [Submit for Kahu review]
```

#### 10.4 Public Discovery (Web)
```
[Landing Page] → [Browse by: Map | Theme | Timeline | Collection]
    → [View Story] → [Play recording + read transcription]
    → [Explore linked places, people, related stories]
```

#### 10.5 Genealogy Explorer (Web)
```
[Search Person] → [View Family Tree] → [Linked Stories & Recordings]
    → [Navigate generations] → [See geographic connections]
```

---

### 11. Integration Points

| Service | Purpose | Notes |
|---------|---------|-------|
| **Supabase** | Core backend: PostgreSQL + PostGIS, Auth, Storage, REST API, Realtime | Open source; can self-host for full sovereignty later |
| **Vercel** | Frontend host: Next.js SSR/ISR, Edge Middleware, image optimization | Media served from Supabase Storage, not through Vercel |
| **OpenAI Whisper API** | ASR transcription | Consider self-hosting on Fly.io for data sovereignty |
| **Fly.io / Railway** | Worker processes: FFmpeg transcode, analysis pipelines | Colocate with Supabase region for low latency |
| **Mapbox / MapLibre** | Interactive maps | MapLibre (open source) preferred for sovereignty |
| **Anthropic Claude API** | Analysis assistance | Thematic analysis, translation aid, summarization |
| **Meilisearch** | Advanced search (if needed) | Only if PostgreSQL full-text search proves insufficient for Hawaiian |

---

### 12. Data Sovereignty & Preservation

**Export & Portability:**
- Full data export in open formats (JSON, CSV, WAV, MKV)
- Dublin Core + PBCore metadata standards for archival interoperability
- IIIF manifests for media if integrating with digital library systems

**Backup & Redundancy:**
- Supabase provides daily automated backups (Pro plan: point-in-time recovery)
- Supplement with scheduled pg_dump exports to community-controlled storage
- Media files: replicate Supabase Storage bucket to a secondary location (e.g., Backblaze B2)
- Consider physical backup at a Hawaiian institution (Bishop Museum, UH Mānoa)
- Encrypted backups with community-held keys

**Long-term Viability:**
- No proprietary formats for primary storage
- Database schema documented and versioned
- Supabase is open source — can self-host the entire stack if needed for full sovereignty
- Migration path: Supabase Cloud → self-hosted Supabase → raw PostgreSQL + S3 (progressive independence)
- Open source the platform code (community can fork if needed)

---

### 13. Phased Implementation

#### Phase 1: Foundation (MVP)
- Supabase project setup: database schema, RLS policies, storage buckets, auth configuration
- User authentication (Supabase Auth) & role-based access with custom JWT claims
- Recording upload (audio + video) to Supabase Storage with metadata
- Basic consent tracking
- Wahi pana (places) with map view (PostGIS + MapLibre)
- Simple search (PostgreSQL full-text search)
- Public browsing of akea-level content via Next.js on Vercel + Supabase client
- Vercel deployment with Edge Middleware for access-level gating

#### Phase 2: Transcription & Stories
- Whisper integration for automated transcription
- Transcription review/editing interface
- Moʻolelo (story) creation and curation
- Time-aligned transcript playback
- Enhanced search with Hawaiian language support

#### Phase 3: Genealogy & Relationships
- Moʻokūʻauhau (genealogy) tree builder
- Entity linking (stories ↔ people ↔ places)
- Collections and curated pathways
- Oli/Mele (chant/song) support

#### Phase 4: Analysis & Intelligence
- NLP pipeline for thematic analysis
- Geographic analysis and visualization
- Timeline construction
- Linguistic analysis tools
- AI-assisted translation support

#### Phase 5: Community & Scale
- Offline-first mobile field recording app
- Community contribution portal
- API for researchers
- Multi-community / multi-language generalization
- Digital exhibit builder

---

### 14. Open Questions

1. **Supabase plan tier** — Free tier for prototyping, Pro ($25/mo) for MVP, Team/Enterprise for production? Storage and bandwidth limits will matter for video-heavy workload.
2. **Supabase region** — Default is us-east-1. Should we request a specific AWS region closer to Hawaiʻi (us-west-2 Oregon)?
3. **Hawaiian ASR** — Is there an existing fine-tuned model, or do we need to build training data? Partner with UH?
4. **Legal framework** — What legal entity holds the data? Community trust? Nonprofit?
5. **Existing digital archives** — Integration with Ulukau, Bishop Museum, or other Hawaiian archives?
6. **Funding model** — Grants, community-funded, institutional support?
7. **Community governance** — How are Kahu (guardians) selected? How are access disputes resolved?
8. **Self-hosting timeline** — At what point (if ever) should the community migrate from Supabase Cloud to self-hosted Supabase for full physical data control?

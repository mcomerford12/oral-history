-- =============================================================================
-- Migration: 00001_initial_schema.sql
-- Project:   Hawaiian Oral History Platform
-- Purpose:   Core schema — extensions, enums, and all domain tables
-- Database:  PostgreSQL 15+ (Supabase)
-- Notes:     Uses auth.users() for Supabase Auth integration.
--            Hawaiian language text (ʻokina, kahakō) is stored as UTF-8.
--            All UUID primary keys use gen_random_uuid() (pgcrypto built-in).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------

-- PostGIS: geographic geometry storage and spatial queries
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- pg_trgm: trigram-based fuzzy text matching for Hawaiian name search
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- unaccent: strips diacriticals for diacritic-insensitive full-text search
-- NOTE: Hawaiian uses ʻokina (ʻ) and kahakō (macrons: āēīōū). The unaccent
-- extension normalises kahakō (a → a, ē → e, etc.) but the ʻokina is a
-- Unicode letter (U+02BB) and requires additional handling — see the
-- normalize_hawaiian() function in migration 00003.
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

-- ---------------------------------------------------------------------------
-- Helper: updated_at auto-stamp (referenced before trigger function in 00003,
-- declared here so tables can reference the trigger name during schema load;
-- the trigger function body is defined in 00003 — Supabase runs migrations
-- in order, so the trigger function must exist before ATTACH in 00003).
-- We therefore declare a forward-compatible stub here and replace it in 00003.
-- ---------------------------------------------------------------------------
-- (trigger function is created in 00003_indexes_and_functions.sql)


-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

-- Four-tier culturally aligned access hierarchy
CREATE TYPE public.access_level AS ENUM (
    'akea',      -- Public — anyone may access
    'kaiaulu',   -- Community — authenticated community members
    'ohana',     -- Family — specific ʻohana lineages
    'kapu'       -- Sacred/Restricted — kahu and explicit grants only
);

-- Media artifact types
CREATE TYPE public.media_type AS ENUM (
    'audio',
    'video'
);

-- Consent states tracking what a contributor has agreed to share
CREATE TYPE public.consent_scope AS ENUM (
    'public',       -- May be shared publicly
    'community',    -- Hawaiian community members only
    'family',       -- ʻOhana only
    'restricted',   -- Controlled access, case-by-case
    'revoked'       -- Consent withdrawn — content must be suppressed
);

-- Transcription workflow states
CREATE TYPE public.transcription_status AS ENUM (
    'pending',      -- Awaiting assignment
    'processing',   -- Active AI or human work in progress
    'draft',        -- Initial pass complete, awaiting review
    'reviewed',     -- Reviewed by kupuna or language expert
    'approved'      -- Approved for publication
);


-- ---------------------------------------------------------------------------
-- Table: people
-- Represents any person appearing in or associated with oral history records.
-- is_living controls extra-cautious access rules for living individuals.
-- ---------------------------------------------------------------------------
CREATE TABLE public.people (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inoa_hawaii  TEXT,                           -- Hawaiian name
    inoa_haole   TEXT,                           -- English/legal name
    birth_year   INT,
    death_year   INT,
    is_living    BOOLEAN NOT NULL DEFAULT TRUE,
    bio          TEXT,
    photo_url    TEXT,
    access_level public.access_level NOT NULL DEFAULT 'kaiaulu',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT people_birth_death_check
        CHECK (death_year IS NULL OR birth_year IS NULL OR death_year >= birth_year)
);

COMMENT ON TABLE public.people IS
    'Any person connected to the oral history record — narrator, subject, genealogy node, etc.';
COMMENT ON COLUMN public.people.inoa_hawaii IS 'Hawaiian name, including ʻokina and kahakō.';
COMMENT ON COLUMN public.people.inoa_haole  IS 'English or legal name used for cross-referencing.';
COMMENT ON COLUMN public.people.is_living   IS
    'When TRUE, additional privacy protections apply regardless of access_level.';


-- ---------------------------------------------------------------------------
-- Table: users
-- Application user profiles linked to Supabase Auth (auth.users).
-- role drives RLS policy decisions platform-wide.
-- ---------------------------------------------------------------------------
CREATE TABLE public.users (
    id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    person_id   UUID REFERENCES public.people(id) ON DELETE SET NULL,
    email       TEXT UNIQUE NOT NULL,
    role        TEXT NOT NULL CHECK (role IN (
                    'admin',        -- Full system access
                    'kahu',         -- Cultural guardian — sets access policies
                    'mea_hoopaa',   -- Recorder / archivist
                    'kupuna',       -- Elder contributor / transcription reviewer
                    'mea_noii',     -- Researcher — read only within permissions
                    'lehulehu'      -- General public — minimal access
                )),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.users IS
    'Application-level user profiles. id must match an auth.users row.';
COMMENT ON COLUMN public.users.role IS
    'Controls row-level security access. See RLS policies in migration 00002.';


-- ---------------------------------------------------------------------------
-- Table: genealogy_trees
-- A named moʻokūʻauhau (genealogy tree) owned by a user/community group.
-- ---------------------------------------------------------------------------
CREATE TABLE public.genealogy_trees (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name         TEXT NOT NULL,
    description  TEXT,
    access_level public.access_level NOT NULL DEFAULT 'ohana',
    created_by   UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.genealogy_trees IS
    'A moʻokūʻauhau — named genealogy tree. Default access is ʻohana (family).';


-- ---------------------------------------------------------------------------
-- Table: genealogy_links
-- Parent-child or hānai (adoptive) relationships within a genealogy tree.
-- Composite unique constraint prevents duplicate links within a tree.
-- ---------------------------------------------------------------------------
CREATE TABLE public.genealogy_links (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tree_id      UUID NOT NULL REFERENCES public.genealogy_trees(id) ON DELETE CASCADE,
    parent_id    UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    child_id     UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    relationship TEXT NOT NULL CHECK (relationship IN (
                    'makuakane',  -- Father
                    'makuahine',  -- Mother
                    'hanai'       -- Hānai (adoptive/chosen family)
                )),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT genealogy_links_unique UNIQUE (tree_id, parent_id, child_id)
);

COMMENT ON TABLE public.genealogy_links IS
    'Directed parent→child relationships within a genealogy tree.';
COMMENT ON COLUMN public.genealogy_links.relationship IS
    'makuakane=father, makuahine=mother, hanai=hānai (adoptive).';


-- ---------------------------------------------------------------------------
-- Table: wahi_pana
-- Storied places — geographically and culturally significant locations.
-- Supports point, line, and polygon geometries (ahupuaʻa boundaries, etc.).
-- ---------------------------------------------------------------------------
CREATE TABLE public.wahi_pana (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inoa             TEXT,                              -- Hawaiian place name
    inoa_haole       TEXT,                             -- English place name
    mokupuni         TEXT,                             -- Island (e.g., Oʻahu, Maui)
    moku             TEXT,                             -- District
    ahupuaa          TEXT,                             -- Ahupuaʻa land division
    description      TEXT,                             -- Description in English
    description_haw  TEXT,                             -- Description in ʻŌlelo Hawaiʻi
    geom             geometry(Geometry, 4326),          -- WGS-84; point, poly, or line
    access_level     public.access_level NOT NULL DEFAULT 'akea',
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.wahi_pana IS
    'Wahi pana — culturally significant places. geom accepts any PostGIS geometry in WGS-84.';
COMMENT ON COLUMN public.wahi_pana.ahupuaa IS
    'Traditional Hawaiian land division running mountain-to-sea.';


-- ---------------------------------------------------------------------------
-- Table: recordings
-- The primary artifact — a captured audio or video oral history session.
-- ---------------------------------------------------------------------------
CREATE TABLE public.recordings (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title          TEXT NOT NULL,
    title_haw      TEXT,                               -- Hawaiian-language title
    description    TEXT,
    media_type     public.media_type NOT NULL,
    original_url   TEXT,                               -- Archival-grade original (WAV/MKV)
    streaming_url  TEXT,                               -- Lossy streaming copy (AAC/MP4)
    thumbnail_url  TEXT,
    duration_secs  INT CHECK (duration_secs > 0),
    recorded_at    TIMESTAMPTZ,
    recorded_by    UUID REFERENCES public.users(id) ON DELETE SET NULL,
    location_id    UUID REFERENCES public.wahi_pana(id) ON DELETE SET NULL,
    location_raw   geometry(Point, 4326),              -- GPS point if no wahi_pana match
    equipment      TEXT,                               -- Mic, recorder model, etc.
    access_level   public.access_level NOT NULL DEFAULT 'kaiaulu',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.recordings IS
    'Primary oral history artifact. original_url should be lossless archival format.';
COMMENT ON COLUMN public.recordings.location_raw IS
    'GPS coordinates from the field device. Use location_id when a wahi_pana has been matched.';


-- ---------------------------------------------------------------------------
-- Table: recording_participants
-- Who was present in a recording and in what capacity.
-- ---------------------------------------------------------------------------
CREATE TABLE public.recording_participants (
    recording_id  UUID NOT NULL REFERENCES public.recordings(id) ON DELETE CASCADE,
    person_id     UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    role          TEXT NOT NULL CHECK (role IN (
                      'narrator',     -- Primary oral history contributor
                      'interviewer',  -- Person conducting the session
                      'subject',      -- Person being discussed (may not be present)
                      'musician'      -- Performer in musical recordings
                  )),

    PRIMARY KEY (recording_id, person_id)
);

COMMENT ON TABLE public.recording_participants IS
    'Junction: who participated in a recording and in what role.';


-- ---------------------------------------------------------------------------
-- Table: consent_records
-- OCAP-compliant consent tracking. A revoked record suppresses the content.
-- ---------------------------------------------------------------------------
CREATE TABLE public.consent_records (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id      UUID NOT NULL REFERENCES public.recordings(id) ON DELETE CASCADE,
    person_id         UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    scope             public.consent_scope NOT NULL,
    consent_date      DATE NOT NULL,
    expiry_date       DATE,                            -- NULL = no expiry
    consent_form_url  TEXT,                            -- Link to signed form in storage
    notes             TEXT,
    revoked_at        TIMESTAMPTZ,                     -- Populated when consent withdrawn
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.consent_records IS
    'OCAP-compliant consent records. When scope=revoked or revoked_at IS NOT NULL, '
    'the recording must be suppressed from all non-admin access.';


-- ---------------------------------------------------------------------------
-- Table: transcriptions
-- A full transcription of a recording, potentially in Hawaiian or English.
-- One recording may have multiple transcriptions (e.g., Hawaiian + English).
-- ---------------------------------------------------------------------------
CREATE TABLE public.transcriptions (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id UUID NOT NULL REFERENCES public.recordings(id) ON DELETE CASCADE,
    language     TEXT NOT NULL DEFAULT 'haw',          -- BCP-47: 'haw', 'en', etc.
    status       public.transcription_status NOT NULL DEFAULT 'pending',
    full_text    TEXT,
    reviewed_by  UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_by  UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.transcriptions IS
    'Full transcription of a recording. reviewed_by and approved_by track the '
    'workflow — typically a kupuna reviews, a kahu or admin approves.';


-- ---------------------------------------------------------------------------
-- Table: transcription_segments
-- Time-coded, speaker-attributed segments enabling sync playback and search.
-- ---------------------------------------------------------------------------
CREATE TABLE public.transcription_segments (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transcription_id  UUID NOT NULL REFERENCES public.transcriptions(id) ON DELETE CASCADE,
    segment_index     INT NOT NULL,                    -- Ordering within the transcription
    start_ms          INT NOT NULL CHECK (start_ms >= 0),
    end_ms            INT NOT NULL CHECK (end_ms > start_ms),
    speaker_id        UUID REFERENCES public.people(id) ON DELETE SET NULL,
    text              TEXT NOT NULL,
    confidence        REAL CHECK (confidence BETWEEN 0.0 AND 1.0),
    is_verified       BOOLEAN NOT NULL DEFAULT FALSE,  -- TRUE once reviewed by kupuna
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.transcription_segments IS
    'Time-coded segments enabling word-level synchronised playback. '
    'confidence is an AI model score (0.0–1.0); is_verified marks human review.';


-- ---------------------------------------------------------------------------
-- Table: moolelo
-- Curated narrative units — the moʻolelo (story/history).
-- A moʻolelo may draw from multiple recordings and has its own access level.
-- Supports versioning so stories can evolve as context accumulates.
-- ---------------------------------------------------------------------------
CREATE TABLE public.moolelo (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title         TEXT NOT NULL,
    title_haw     TEXT,
    summary       TEXT,
    summary_haw   TEXT,
    narrative     TEXT,
    narrative_haw TEXT,
    category      TEXT,
    access_level  public.access_level NOT NULL DEFAULT 'kaiaulu',
    version       INT NOT NULL DEFAULT 1,
    created_by    UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.moolelo IS
    'A moʻolelo — curated narrative. May span many recordings. '
    'version increments on each published revision.';


-- ---------------------------------------------------------------------------
-- Table: moolelo_sources
-- Links a moʻolelo to the recording segments it is derived from.
-- start_ms / end_ms are optional clip boundaries within the recording.
-- ---------------------------------------------------------------------------
CREATE TABLE public.moolelo_sources (
    moolelo_id    UUID NOT NULL REFERENCES public.moolelo(id) ON DELETE CASCADE,
    recording_id  UUID NOT NULL REFERENCES public.recordings(id) ON DELETE CASCADE,
    start_ms      INT CHECK (start_ms >= 0),
    end_ms        INT CHECK (end_ms > start_ms),

    PRIMARY KEY (moolelo_id, recording_id)
);

COMMENT ON TABLE public.moolelo_sources IS
    'Which recordings (and optional clip boundaries) contribute to a moʻolelo.';


-- ---------------------------------------------------------------------------
-- Table: moolelo_places
-- Associates a moʻolelo with the wahi pana it references.
-- ---------------------------------------------------------------------------
CREATE TABLE public.moolelo_places (
    moolelo_id    UUID NOT NULL REFERENCES public.moolelo(id) ON DELETE CASCADE,
    wahi_pana_id  UUID NOT NULL REFERENCES public.wahi_pana(id) ON DELETE CASCADE,
    context       TEXT,                               -- How this place relates to the story

    PRIMARY KEY (moolelo_id, wahi_pana_id)
);

COMMENT ON TABLE public.moolelo_places IS
    'Wahi pana referenced within a moʻolelo narrative.';


-- ---------------------------------------------------------------------------
-- Table: moolelo_people
-- Associates a moʻolelo with the people featured in or who shaped it.
-- ---------------------------------------------------------------------------
CREATE TABLE public.moolelo_people (
    moolelo_id  UUID NOT NULL REFERENCES public.moolelo(id) ON DELETE CASCADE,
    person_id   UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    role        TEXT,                                 -- e.g., 'narrator', 'subject'

    PRIMARY KEY (moolelo_id, person_id)
);

COMMENT ON TABLE public.moolelo_people IS
    'People featured in or who shaped a moʻolelo.';


-- ---------------------------------------------------------------------------
-- Table: oli_mele
-- Chants (oli) and songs (mele) — distinct cultural artifacts.
-- ---------------------------------------------------------------------------
CREATE TABLE public.oli_mele (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title        TEXT NOT NULL,
    type         TEXT NOT NULL CHECK (type IN (
                     'oli',   -- Chant (unaccompanied)
                     'mele'   -- Song (may be accompanied)
                 )),
    lyrics_haw   TEXT,
    lyrics_eng   TEXT,
    notation     TEXT,                               -- Laban or textual notation
    kumu         TEXT,                               -- Kumu hula or source tradition
    halau        TEXT,                               -- Hālau (school/group)
    recording_id UUID REFERENCES public.recordings(id) ON DELETE SET NULL,
    access_level public.access_level NOT NULL DEFAULT 'kaiaulu',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.oli_mele IS
    'Oli (chants) and mele (songs) as distinct cultural objects.';
COMMENT ON COLUMN public.oli_mele.kumu IS 'Kumu hula or authoritative source of this chant/song.';
COMMENT ON COLUMN public.oli_mele.halau IS 'Hālau — the school or performing group.';


-- ---------------------------------------------------------------------------
-- Table: themes
-- Hierarchical thematic taxonomy in Hawaiian and English.
-- parent_id enables a nested category tree (e.g., Moana > Lawaiʻa > Aku).
-- ---------------------------------------------------------------------------
CREATE TABLE public.themes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_haw    TEXT,                                -- Hawaiian theme name
    name_eng    TEXT,                                -- English theme name
    parent_id   UUID REFERENCES public.themes(id) ON DELETE SET NULL,
    description TEXT
);

COMMENT ON TABLE public.themes IS
    'Hierarchical thematic taxonomy. parent_id supports nested categories.';


-- ---------------------------------------------------------------------------
-- Table: entity_themes
-- Polymorphic junction: any major entity can be tagged with themes.
-- entity_type constrains the valid domain; entity_id is untyped UUID.
-- ---------------------------------------------------------------------------
CREATE TABLE public.entity_themes (
    theme_id     UUID NOT NULL REFERENCES public.themes(id) ON DELETE CASCADE,
    entity_type  TEXT NOT NULL CHECK (entity_type IN (
                     'recording',
                     'moolelo',
                     'wahi_pana',
                     'oli_mele',
                     'person'
                 )),
    entity_id    UUID NOT NULL,

    PRIMARY KEY (theme_id, entity_type, entity_id)
);

COMMENT ON TABLE public.entity_themes IS
    'Polymorphic theme tagging. entity_id references the PK of the given entity_type table.';


-- ---------------------------------------------------------------------------
-- Table: collections
-- Curated groupings of mixed content — an edited exhibit or resource set.
-- ---------------------------------------------------------------------------
CREATE TABLE public.collections (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title        TEXT NOT NULL,
    title_haw    TEXT,
    description  TEXT,
    curated_by   UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    access_level public.access_level NOT NULL DEFAULT 'akea',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.collections IS
    'Curated exhibit or resource collection grouping any mix of entity types.';


-- ---------------------------------------------------------------------------
-- Table: collection_items
-- Items within a collection, with display ordering.
-- ---------------------------------------------------------------------------
CREATE TABLE public.collection_items (
    collection_id  UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
    entity_type    TEXT NOT NULL,
    entity_id      UUID NOT NULL,
    sort_order     INT NOT NULL DEFAULT 0,

    PRIMARY KEY (collection_id, entity_type, entity_id)
);

COMMENT ON TABLE public.collection_items IS
    'Ordered items within a collection. sort_order controls display sequence.';


-- ---------------------------------------------------------------------------
-- Table: audit_log
-- Append-only log of all write operations for OCAP accountability.
-- No UPDATE or DELETE is permitted on this table (enforced via RLS + policy).
-- ---------------------------------------------------------------------------
CREATE TABLE public.audit_log (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action       TEXT NOT NULL,                      -- e.g., 'INSERT', 'UPDATE', 'DELETE'
    entity_type  TEXT NOT NULL,
    entity_id    UUID,
    details      JSONB,                              -- Before/after state snapshot
    ip_address   INET,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.audit_log IS
    'Append-only OCAP audit trail. No UPDATE or DELETE permitted via RLS. '
    'Tracks all write operations including consent changes and access denials.';

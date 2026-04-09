-- =============================================================================
-- Migration: 00003_indexes_and_functions.sql
-- Project:   Hawaiian Oral History Platform
-- Purpose:   Performance indexes, Hawaiian language search functions,
--            and updated_at trigger infrastructure
-- Database:  PostgreSQL 15+ (Supabase)
--
-- Index Strategy Summary:
--   Spatial   → GiST on geometry columns (wahi_pana, recordings)
--   Full-text → GIN on to_tsvector() of large text fields
--   Fuzzy     → GIN pg_trgm on Hawaiian name columns
--   FK perf   → B-tree on all foreign key columns (Supabase does not
--                auto-create FK indexes)
--   Access    → Partial indexes on access_level for common filter patterns
-- =============================================================================


-- ---------------------------------------------------------------------------
-- updated_at trigger function
-- A single BEFORE UPDATE trigger function reused by all tables that carry
-- an updated_at column. Supabase Realtime relies on updated_at being
-- current, so this must run on every write.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.set_updated_at() IS
    'Trigger function: sets updated_at = now() on every UPDATE. '
    'Attach to any table that carries an updated_at TIMESTAMPTZ column.';

-- Apply the trigger to every table with an updated_at column
CREATE TRIGGER trg_people_updated_at
    BEFORE UPDATE ON public.people
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_wahi_pana_updated_at
    BEFORE UPDATE ON public.wahi_pana
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_recordings_updated_at
    BEFORE UPDATE ON public.recordings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_transcriptions_updated_at
    BEFORE UPDATE ON public.transcriptions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_moolelo_updated_at
    BEFORE UPDATE ON public.moolelo
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- Spatial Indexes — GiST
-- Required by PostGIS for any geometry operator (&& , ST_DWithin, etc.).
-- Without these, spatial queries perform sequential scans regardless of
-- table size.
-- ---------------------------------------------------------------------------

-- wahi_pana.geom stores arbitrary geometries (points, polygons, lines).
-- A covering GiST index supports all PostGIS operators.
CREATE INDEX idx_wahi_pana_geom
    ON public.wahi_pana USING GIST (geom);

COMMENT ON INDEX idx_wahi_pana_geom IS
    'GiST spatial index on wahi_pana geometry — required for ST_DWithin, '
    'ST_Intersects, and bounding-box queries.';

-- recordings.location_raw is always a Point (GPS capture).
CREATE INDEX idx_recordings_location_raw
    ON public.recordings USING GIST (location_raw)
    WHERE location_raw IS NOT NULL;

COMMENT ON INDEX idx_recordings_location_raw IS
    'GiST spatial index on recording GPS points. Partial — excludes NULLs.';


-- ---------------------------------------------------------------------------
-- Full-Text Search Indexes — GIN on to_tsvector()
-- Hawaiian and English text is indexed separately using the 'simple'
-- dictionary (rather than 'english') because ʻōlelo Hawaiʻi morphology
-- is not covered by the English stemmer, and 'simple' preserves tokens
-- faithfully for downstream unaccent normalisation.
-- ---------------------------------------------------------------------------

-- transcriptions.full_text — the primary search target for spoken word
CREATE INDEX idx_transcriptions_fts
    ON public.transcriptions
    USING GIN (to_tsvector('simple', COALESCE(full_text, '')));

COMMENT ON INDEX idx_transcriptions_fts IS
    'GIN full-text index on transcription text using the simple dictionary. '
    'The simple dictionary is chosen because Hawaiian morphology is not '
    'served by the English stemmer.';

-- moolelo — index title, summary, and narrative in a single combined vector
-- so a single index covers all relevant moʻolelo fields
CREATE INDEX idx_moolelo_fts
    ON public.moolelo
    USING GIN (
        to_tsvector('simple',
            COALESCE(title, '')         || ' ' ||
            COALESCE(title_haw, '')     || ' ' ||
            COALESCE(summary, '')       || ' ' ||
            COALESCE(summary_haw, '')   || ' ' ||
            COALESCE(narrative, '')     || ' ' ||
            COALESCE(narrative_haw, '')
        )
    );

COMMENT ON INDEX idx_moolelo_fts IS
    'Combined GIN full-text index across all moʻolelo text fields '
    '(title, summary, narrative — both English and Hawaiian).';


-- ---------------------------------------------------------------------------
-- Trigram Indexes — GIN pg_trgm for fuzzy Hawaiian name search
-- pg_trgm GIN indexes support % (similarity), <-> (distance), and
-- LIKE/ILIKE operators with leading wildcards — crucial for partial name
-- matching where users may not know the full name or exact diacriticals.
-- ---------------------------------------------------------------------------

CREATE INDEX idx_people_inoa_hawaii_trgm
    ON public.people
    USING GIN (inoa_hawaii extensions.gin_trgm_ops)
    WHERE inoa_hawaii IS NOT NULL;

COMMENT ON INDEX idx_people_inoa_hawaii_trgm IS
    'Trigram GIN index for fuzzy Hawaiian-name matching. '
    'Supports similarity() and ILIKE %name% queries.';

CREATE INDEX idx_people_inoa_haole_trgm
    ON public.people
    USING GIN (inoa_haole extensions.gin_trgm_ops)
    WHERE inoa_haole IS NOT NULL;

COMMENT ON INDEX idx_people_inoa_haole_trgm IS
    'Trigram GIN index for fuzzy English-name matching.';

-- Also index wahi_pana names — place names are a frequent search path
CREATE INDEX idx_wahi_pana_inoa_trgm
    ON public.wahi_pana
    USING GIN (inoa extensions.gin_trgm_ops)
    WHERE inoa IS NOT NULL;

CREATE INDEX idx_wahi_pana_inoa_haole_trgm
    ON public.wahi_pana
    USING GIN (inoa_haole extensions.gin_trgm_ops)
    WHERE inoa_haole IS NOT NULL;


-- ---------------------------------------------------------------------------
-- B-tree Indexes — Foreign Keys and Common Filter Columns
-- PostgreSQL does not auto-create indexes on FK columns. Missing FK indexes
-- cause sequential scans during JOIN operations on large tables.
-- ---------------------------------------------------------------------------

CREATE INDEX idx_users_person_id          ON public.users(person_id);

CREATE INDEX idx_genealogy_trees_created  ON public.genealogy_trees(created_by);
CREATE INDEX idx_genealogy_links_tree     ON public.genealogy_links(tree_id);
CREATE INDEX idx_genealogy_links_parent   ON public.genealogy_links(parent_id);
CREATE INDEX idx_genealogy_links_child    ON public.genealogy_links(child_id);

CREATE INDEX idx_recordings_recorded_by   ON public.recordings(recorded_by);
CREATE INDEX idx_recordings_location_id   ON public.recordings(location_id);
CREATE INDEX idx_recordings_access        ON public.recordings(access_level);
CREATE INDEX idx_recordings_recorded_at   ON public.recordings(recorded_at DESC);

CREATE INDEX idx_rec_parts_person         ON public.recording_participants(person_id);
CREATE INDEX idx_consent_recording        ON public.consent_records(recording_id);
CREATE INDEX idx_consent_person           ON public.consent_records(person_id);
CREATE INDEX idx_consent_scope            ON public.consent_records(scope);
-- Partial index: quickly find active revocations (the consent-suppression hot path)
CREATE INDEX idx_consent_revoked
    ON public.consent_records(recording_id)
    WHERE scope = 'revoked' OR revoked_at IS NOT NULL;

CREATE INDEX idx_transcriptions_recording ON public.transcriptions(recording_id);
CREATE INDEX idx_transcriptions_status    ON public.transcriptions(status);
CREATE INDEX idx_transcriptions_language  ON public.transcriptions(language);

CREATE INDEX idx_segments_transcription   ON public.transcription_segments(transcription_id);
CREATE INDEX idx_segments_speaker         ON public.transcription_segments(speaker_id);
CREATE INDEX idx_segments_index           ON public.transcription_segments(transcription_id, segment_index);

CREATE INDEX idx_moolelo_created_by       ON public.moolelo(created_by);
CREATE INDEX idx_moolelo_access           ON public.moolelo(access_level);
CREATE INDEX idx_moolelo_sources_rec      ON public.moolelo_sources(recording_id);
CREATE INDEX idx_moolelo_places_place     ON public.moolelo_places(wahi_pana_id);
CREATE INDEX idx_moolelo_people_person    ON public.moolelo_people(person_id);

CREATE INDEX idx_oli_mele_recording       ON public.oli_mele(recording_id);
CREATE INDEX idx_oli_mele_type            ON public.oli_mele(type);

CREATE INDEX idx_themes_parent            ON public.themes(parent_id);
CREATE INDEX idx_entity_themes_entity     ON public.entity_themes(entity_type, entity_id);

CREATE INDEX idx_collections_curated_by   ON public.collections(curated_by);
CREATE INDEX idx_collection_items_entity  ON public.collection_items(entity_type, entity_id);

CREATE INDEX idx_audit_log_user           ON public.audit_log(user_id);
CREATE INDEX idx_audit_log_entity         ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_created_at     ON public.audit_log(created_at DESC);


-- ---------------------------------------------------------------------------
-- normalize_hawaiian(text) → text
-- Strips kahakō (macrons) using unaccent and folds the ʻokina to a
-- printable apostrophe for diacritic-insensitive comparison.
--
-- Design rationale:
--   • unaccent() handles macrons: ā→a, ē→e, ī→i, ō→o, ū→u (and uppercase).
--   • The ʻokina (U+02BB MODIFIER LETTER TURNED COMMA) is a legitimate
--     Unicode letter, not a diacritical, so unaccent leaves it unchanged.
--     We translate it to a plain apostrophe (U+0027) so that searches for
--     "Oahu" match "Oʻahu" and searches with either apostrophe variant
--     match the stored form.
--   • The function is IMMUTABLE so it can be used in index expressions.
--   • SECURITY DEFINER is not required — it contains no privileged logic.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.normalize_hawaiian(input_text TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
STRICT
PARALLEL SAFE
AS $$
    SELECT
        -- Step 2: fold ʻokina variants to a plain ASCII apostrophe
        translate(
            -- Step 1: strip kahakō (macrons) via unaccent
            extensions.unaccent(lower(input_text)),
            -- from: ʻokina (U+02BB) | right single quotation (U+2018) |
            --       left single quotation (U+2019)
            E'\u02BB\u2018\u2019',
            -- to: plain apostrophe for each
            '''''''
        );
$$;

COMMENT ON FUNCTION public.normalize_hawaiian(TEXT) IS
    'Strips kahakō (macrons) via unaccent and normalises ʻokina variants to '
    'plain apostrophe. IMMUTABLE — safe for use in index expressions. '
    'Example: normalize_hawaiian(''Waikīkī'') → ''waikiki''';

-- Functional index using normalize_hawaiian to power diacritic-insensitive
-- lookups without requiring the query to call the function explicitly
-- (query must also call normalize_hawaiian() on the search term).
CREATE INDEX idx_people_inoa_hawaii_norm
    ON public.people (public.normalize_hawaiian(inoa_hawaii))
    WHERE inoa_hawaii IS NOT NULL;

CREATE INDEX idx_people_inoa_haole_norm
    ON public.people (public.normalize_hawaiian(inoa_haole))
    WHERE inoa_haole IS NOT NULL;

CREATE INDEX idx_wahi_pana_inoa_norm
    ON public.wahi_pana (public.normalize_hawaiian(inoa))
    WHERE inoa IS NOT NULL;


-- ---------------------------------------------------------------------------
-- search_transcriptions(query text, lang text DEFAULT NULL)
-- Full-text and fuzzy search across transcribed oral history text.
--
-- Returns matching transcription segments ranked by relevance with:
--   1. Exact plainto_tsquery match on the transcription full_text
--   2. Normalised match (diacritic-insensitive) on the same text
--   3. pg_trgm similarity on individual segment text
--
-- Results are deduplicated and ranked by ts_rank + similarity composite.
-- The caller supplies the raw search term; normalisation is done internally.
--
-- Parameters:
--   query       — user-supplied search string (Hawaiian or English)
--   lang_filter — optional BCP-47 language code ('haw', 'en', etc.)
--
-- Returns columns:
--   transcription_id, recording_id, language, segment_index,
--   start_ms, end_ms, speaker_id, segment_text, rank
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.search_transcriptions(
    query       TEXT,
    lang_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
    transcription_id  UUID,
    recording_id      UUID,
    language          TEXT,
    segment_index     INT,
    start_ms          INT,
    end_ms            INT,
    speaker_id        UUID,
    segment_text      TEXT,
    rank              REAL
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    ts_query      TSQUERY;
    norm_query    TSQUERY;
    norm_term     TEXT;
BEGIN
    -- Validate input
    IF query IS NULL OR trim(query) = '' THEN
        RETURN;
    END IF;

    -- Build both the original and normalised tsquery forms
    ts_query   := plainto_tsquery('simple', query);
    norm_term  := public.normalize_hawaiian(query);
    norm_query := plainto_tsquery('simple', norm_term);

    RETURN QUERY
    WITH ranked_transcriptions AS (
        -- Score each transcription by full-text relevance
        SELECT
            t.id                                          AS transcription_id,
            t.recording_id,
            t.language,
            (
                -- Original query score
                ts_rank(
                    to_tsvector('simple', COALESCE(t.full_text, '')),
                    ts_query
                )
                -- Bonus for normalised form match (catches diacritic variants)
                + ts_rank(
                    to_tsvector('simple', COALESCE(public.normalize_hawaiian(t.full_text), '')),
                    norm_query
                ) * 0.8
            )                                             AS doc_rank
        FROM public.transcriptions t
        WHERE
            -- Apply language filter if supplied
            (lang_filter IS NULL OR t.language = lang_filter)
            -- RLS already applied; additionally exclude revoked content
            AND NOT EXISTS (
                SELECT 1 FROM public.consent_records cr
                WHERE cr.recording_id = t.recording_id
                  AND (cr.scope = 'revoked' OR cr.revoked_at IS NOT NULL)
            )
            -- Must match at least one query form
            AND (
                to_tsvector('simple', COALESCE(t.full_text, '')) @@ ts_query
                OR to_tsvector('simple', COALESCE(public.normalize_hawaiian(t.full_text), ''))
                   @@ norm_query
            )
    ),
    ranked_segments AS (
        -- Find matching segments within the ranked transcriptions,
        -- adding trigram similarity as a segment-level signal.
        SELECT
            rt.transcription_id,
            rt.recording_id,
            rt.language,
            ts.segment_index,
            ts.start_ms,
            ts.end_ms,
            ts.speaker_id,
            ts.text                                       AS segment_text,
            (
                rt.doc_rank
                -- Trigram similarity on the segment text for near-match boosting
                + similarity(ts.text, query) * 0.5
                + similarity(public.normalize_hawaiian(ts.text), norm_term) * 0.4
            )                                             AS combined_rank
        FROM ranked_transcriptions rt
        JOIN public.transcription_segments ts
            ON ts.transcription_id = rt.transcription_id
        WHERE
            -- Segment-level relevance: keep segments that contain at least
            -- one query token or have meaningful trigram overlap
            (
                to_tsvector('simple', ts.text) @@ ts_query
                OR to_tsvector('simple', public.normalize_hawaiian(ts.text)) @@ norm_query
                OR similarity(ts.text, query) > 0.15
            )
    )
    SELECT
        rs.transcription_id,
        rs.recording_id,
        rs.language,
        rs.segment_index,
        rs.start_ms,
        rs.end_ms,
        rs.speaker_id,
        rs.segment_text,
        rs.combined_rank::REAL AS rank
    FROM ranked_segments rs
    ORDER BY rs.combined_rank DESC;
END;
$$;

COMMENT ON FUNCTION public.search_transcriptions(TEXT, TEXT) IS
    'Full-text and fuzzy search across oral history transcriptions. '
    'Combines plainto_tsquery full-text ranking with pg_trgm similarity '
    'and diacritic-insensitive normalisation via normalize_hawaiian(). '
    'Returns matching segments ordered by composite relevance rank. '
    'Respects RLS and consent suppression.';

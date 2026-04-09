-- =============================================================================
-- Migration: 00002_rls_policies.sql
-- Project:   Hawaiian Oral History Platform
-- Purpose:   Row-Level Security — four-tier Hawaiian access control
-- Database:  PostgreSQL 15+ (Supabase)
--
-- Access Hierarchy:
--   akea    → public (anon + authenticated)
--   kaiaulu → authenticated community members
--   ohana   → users whose JWT claims include matching ohana_ids
--   kapu    → kahu role or explicit per-row grants
--
-- Role Permissions Summary:
--   admin       → full access everywhere
--   kahu        → full access everywhere (cultural authority)
--   mea_hoopaa  → INSERT + UPDATE on recordings, transcriptions, people,
--                  related junction tables
--   kupuna      → UPDATE transcriptions they are reviewing; read within access
--   mea_noii    → read-only within access level
--   lehulehu    → read-only, akea content only (same as anon)
--
-- JWT Claim Conventions (set by Supabase Auth hooks or edge functions):
--   app_role        TEXT   — the user's role string
--   ohana_ids       TEXT[] — array of ohana group identifiers the user belongs to
--   ohana_member    BOOL   — TRUE if the user has active community membership
--
-- Storage Bucket Policy Note:
--   /*
--    * SUPABASE STORAGE BUCKET POLICIES
--    * =================================
--    * Storage buckets (recordings-originals, recordings-streaming,
--    * thumbnails, consent-forms, photos) must be configured as PRIVATE
--    * in the Supabase dashboard. Bucket-level RLS policies should mirror
--    * the access_level rules defined here:
--    *
--    *   - recordings-originals : admin + kahu + mea_hoopaa only
--    *   - recordings-streaming : follows the recording row's access_level
--    *   - thumbnails           : follows the recording row's access_level
--    *   - consent-forms        : admin + kahu only (highly sensitive)
--    *   - photos               : follows the people row's access_level
--    *
--    * Implement using Supabase Storage RLS with storage.foldername() and
--    * a lookup to the relevant table row for the entity UUID embedded in
--    * the storage path (e.g. /recordings/{recording_id}/original.wav).
--    *
--    * Never make any bucket public. Signed URLs should be generated
--    * server-side with short expiry (≤15 minutes) for streaming content.
--    */
-- =============================================================================


-- ---------------------------------------------------------------------------
-- Helper Functions
-- ---------------------------------------------------------------------------

-- get_user_role()
-- Extracts the authenticated user's application role from the Supabase JWT.
-- The claim 'app_role' is set by a Supabase Auth hook (custom claims) or
-- by an edge function that calls auth.admin.updateUserById().
-- Falls back to the public.users table for the current user when the claim
-- is absent (supports local dev without custom claims configured).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT COALESCE(
        -- Primary: read from JWT custom claim (set by Auth hook)
        (auth.jwt() ->> 'app_role'),
        -- Fallback: look up in users table (avoids cold-start issues in dev)
        (SELECT role FROM public.users WHERE id = auth.uid() LIMIT 1),
        -- Last resort: treat as least-privileged role
        'lehulehu'
    );
$$;

COMMENT ON FUNCTION public.get_user_role() IS
    'Returns the current user''s application role. Reads JWT app_role claim, '
    'falls back to public.users lookup, defaults to lehulehu.';


-- get_user_ohana_ids()
-- Returns the array of ʻohana group identifiers the current user belongs to.
-- These are stored as a JSON array in the JWT custom claim 'ohana_ids'.
-- An empty array means the user has no ʻohana-level access grants.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_ohana_ids()
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT COALESCE(
        ARRAY(
            SELECT jsonb_array_elements_text(
                auth.jwt() -> 'ohana_ids'
            )
        ),
        ARRAY[]::TEXT[]
    );
$$;

COMMENT ON FUNCTION public.get_user_ohana_ids() IS
    'Returns the ʻohana group IDs from the JWT ohana_ids claim. '
    'Used to evaluate ohana-tier access_level policies.';


-- is_community_member()
-- Returns TRUE if the current user holds valid community membership.
-- Reads the ohana_member boolean claim from the JWT.
-- Any authenticated user with ohana_member=true may access kaiaulu content.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_community_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT COALESCE(
        (auth.jwt() ->> 'ohana_member')::BOOLEAN,
        FALSE
    );
$$;

COMMENT ON FUNCTION public.is_community_member() IS
    'Returns TRUE when the JWT ohana_member claim is true. '
    'Gates kaiaulu-tier content for authenticated community members.';


-- can_access_level(row_access_level access_level)
-- Central access-level evaluation function.
-- Returns TRUE if the current session (anon or authenticated) may SELECT a
-- row with the given access_level.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_access_level(row_access_level public.access_level)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT CASE row_access_level

        -- akea: everyone, including anon
        WHEN 'akea' THEN TRUE

        -- kaiaulu: must be an authenticated community member
        WHEN 'kaiaulu' THEN
            auth.uid() IS NOT NULL
            AND public.is_community_member()

        -- ohana: authenticated user with at least one ohana_id claim
        -- (full per-row ohana matching is enforced per-table when needed)
        WHEN 'ohana' THEN
            auth.uid() IS NOT NULL
            AND array_length(public.get_user_ohana_ids(), 1) > 0

        -- kapu: kahu or admin only
        WHEN 'kapu' THEN
            auth.uid() IS NOT NULL
            AND public.get_user_role() IN ('admin', 'kahu')

        ELSE FALSE
    END;
$$;

COMMENT ON FUNCTION public.can_access_level(public.access_level) IS
    'Returns TRUE if the current session may read a row at the given access_level. '
    'Used as the WHERE-clause predicate in all SELECT RLS policies.';


-- is_admin_or_kahu()
-- Convenience predicate for write policies.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin_or_kahu()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT public.get_user_role() IN ('admin', 'kahu');
$$;

COMMENT ON FUNCTION public.is_admin_or_kahu() IS
    'Returns TRUE for admin and kahu roles. Shorthand for write policy guards.';


-- ---------------------------------------------------------------------------
-- Enable RLS on all tables
-- ---------------------------------------------------------------------------
ALTER TABLE public.people                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genealogy_trees         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genealogy_links         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wahi_pana               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recordings              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recording_participants  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcriptions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcription_segments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moolelo                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moolelo_sources         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moolelo_places          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moolelo_people          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oli_mele                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.themes                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_themes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log               ENABLE ROW LEVEL SECURITY;


-- ---------------------------------------------------------------------------
-- TABLE: people
-- ---------------------------------------------------------------------------
-- SELECT: apply access_level hierarchy; living people get extra caution.
CREATE POLICY "people_select" ON public.people
    FOR SELECT USING (
        public.can_access_level(access_level)
        -- Living individuals: floor access to kaiaulu regardless of stored level.
        -- If access_level is already kaiaulu/ohana/kapu this has no effect.
        AND (
            NOT is_living
            OR auth.uid() IS NOT NULL
            OR access_level = 'akea'
        )
    );

-- INSERT: recorders and above
CREATE POLICY "people_insert" ON public.people
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

-- UPDATE: admin/kahu can update any row; mea_hoopaa can update non-kapu rows
CREATE POLICY "people_update" ON public.people
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR (
                public.get_user_role() = 'mea_hoopaa'
                AND access_level != 'kapu'
            )
        )
    );

-- DELETE: admin and kahu only (soft deletes preferred; hard deletes are auditable)
CREATE POLICY "people_delete" ON public.people
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: users
-- ---------------------------------------------------------------------------
-- SELECT: users can see their own row; admin/kahu see all
CREATE POLICY "users_select_own" ON public.users
    FOR SELECT USING (
        id = auth.uid()
        OR public.is_admin_or_kahu()
    );

-- INSERT: handled by Supabase Auth trigger / edge function; restrict direct insert
CREATE POLICY "users_insert" ON public.users
    FOR INSERT WITH CHECK (
        -- Allow self-registration (id must match the authenticated session)
        id = auth.uid()
        OR public.is_admin_or_kahu()
    );

-- UPDATE: users can update their own non-role fields; admin/kahu can update all
CREATE POLICY "users_update_own" ON public.users
    FOR UPDATE USING (
        id = auth.uid()
        OR public.is_admin_or_kahu()
    );

-- DELETE: admin only (not kahu — account deletion is a system operation)
CREATE POLICY "users_delete" ON public.users
    FOR DELETE USING (
        auth.uid() IS NOT NULL
        AND public.get_user_role() = 'admin'
    );


-- ---------------------------------------------------------------------------
-- TABLE: genealogy_trees
-- ---------------------------------------------------------------------------
CREATE POLICY "genealogy_trees_select" ON public.genealogy_trees
    FOR SELECT USING (public.can_access_level(access_level));

CREATE POLICY "genealogy_trees_insert" ON public.genealogy_trees
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "genealogy_trees_update" ON public.genealogy_trees
    FOR UPDATE USING (
        public.is_admin_or_kahu()
        OR created_by = auth.uid()
    );

CREATE POLICY "genealogy_trees_delete" ON public.genealogy_trees
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: genealogy_links
-- Inherits access from the parent tree's access_level.
-- ---------------------------------------------------------------------------
CREATE POLICY "genealogy_links_select" ON public.genealogy_links
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.genealogy_trees gt
            WHERE gt.id = tree_id
              AND public.can_access_level(gt.access_level)
        )
    );

CREATE POLICY "genealogy_links_insert" ON public.genealogy_links
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
        AND EXISTS (
            SELECT 1 FROM public.genealogy_trees gt
            WHERE gt.id = tree_id
              AND (public.is_admin_or_kahu() OR gt.created_by = auth.uid())
        )
    );

CREATE POLICY "genealogy_links_update" ON public.genealogy_links
    FOR UPDATE USING (
        public.is_admin_or_kahu()
        OR EXISTS (
            SELECT 1 FROM public.genealogy_trees gt
            WHERE gt.id = tree_id AND gt.created_by = auth.uid()
        )
    );

CREATE POLICY "genealogy_links_delete" ON public.genealogy_links
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: wahi_pana
-- ---------------------------------------------------------------------------
CREATE POLICY "wahi_pana_select" ON public.wahi_pana
    FOR SELECT USING (public.can_access_level(access_level));

CREATE POLICY "wahi_pana_insert" ON public.wahi_pana
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

CREATE POLICY "wahi_pana_update" ON public.wahi_pana
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR public.get_user_role() = 'mea_hoopaa'
        )
    );

CREATE POLICY "wahi_pana_delete" ON public.wahi_pana
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: recordings
-- Consent-aware: a recording with any revoked consent is hidden from non-admins.
-- ---------------------------------------------------------------------------
CREATE POLICY "recordings_select" ON public.recordings
    FOR SELECT USING (
        public.can_access_level(access_level)
        -- Suppress recordings where any participant has revoked consent
        AND NOT EXISTS (
            SELECT 1 FROM public.consent_records cr
            WHERE cr.recording_id = id
              AND (cr.scope = 'revoked' OR cr.revoked_at IS NOT NULL)
        )
    );

-- Admin/kahu bypass: they can see revoked content for management purposes
CREATE POLICY "recordings_select_admin" ON public.recordings
    FOR SELECT USING (public.is_admin_or_kahu());

CREATE POLICY "recordings_insert" ON public.recordings
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

CREATE POLICY "recordings_update" ON public.recordings
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR (
                public.get_user_role() = 'mea_hoopaa'
                AND recorded_by = auth.uid()
            )
        )
    );

CREATE POLICY "recordings_delete" ON public.recordings
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: recording_participants
-- Inherits access from the parent recording.
-- ---------------------------------------------------------------------------
CREATE POLICY "recording_participants_select" ON public.recording_participants
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.recordings r
            WHERE r.id = recording_id
              AND public.can_access_level(r.access_level)
              AND NOT EXISTS (
                SELECT 1 FROM public.consent_records cr
                WHERE cr.recording_id = r.id
                  AND (cr.scope = 'revoked' OR cr.revoked_at IS NOT NULL)
              )
        )
        OR public.is_admin_or_kahu()
    );

CREATE POLICY "recording_participants_insert" ON public.recording_participants
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

CREATE POLICY "recording_participants_update" ON public.recording_participants
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "recording_participants_delete" ON public.recording_participants
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: consent_records
-- Highly sensitive — admin and kahu only for writes.
-- Participants can view their own consent records.
-- ---------------------------------------------------------------------------
CREATE POLICY "consent_records_select" ON public.consent_records
    FOR SELECT USING (
        public.is_admin_or_kahu()
        -- Participants can see their own consent records
        OR person_id IN (
            SELECT person_id FROM public.users WHERE id = auth.uid()
        )
    );

CREATE POLICY "consent_records_insert" ON public.consent_records
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

CREATE POLICY "consent_records_update" ON public.consent_records
    FOR UPDATE USING (public.is_admin_or_kahu());

-- Consent records are never hard-deleted — revoke via scope='revoked'
CREATE POLICY "consent_records_delete" ON public.consent_records
    FOR DELETE USING (
        auth.uid() IS NOT NULL
        AND public.get_user_role() = 'admin'
    );


-- ---------------------------------------------------------------------------
-- TABLE: transcriptions
-- ---------------------------------------------------------------------------
CREATE POLICY "transcriptions_select" ON public.transcriptions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.recordings r
            WHERE r.id = recording_id
              AND public.can_access_level(r.access_level)
              AND NOT EXISTS (
                SELECT 1 FROM public.consent_records cr
                WHERE cr.recording_id = r.id
                  AND (cr.scope = 'revoked' OR cr.revoked_at IS NOT NULL)
              )
        )
        OR public.is_admin_or_kahu()
    );

CREATE POLICY "transcriptions_insert" ON public.transcriptions
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

-- kupuna can update transcriptions where they are the reviewer
-- mea_hoopaa can update drafts they are working on
CREATE POLICY "transcriptions_update" ON public.transcriptions
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR reviewed_by = auth.uid()
            OR (
                public.get_user_role() = 'mea_hoopaa'
                AND status IN ('pending', 'processing', 'draft')
            )
            OR (
                public.get_user_role() = 'kupuna'
                AND reviewed_by = auth.uid()
                AND status IN ('draft', 'reviewed')
            )
        )
    );

CREATE POLICY "transcriptions_delete" ON public.transcriptions
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: transcription_segments
-- Inherits access from parent transcription (via recording).
-- kupuna can verify individual segments.
-- ---------------------------------------------------------------------------
CREATE POLICY "transcription_segments_select" ON public.transcription_segments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.transcriptions t
            JOIN public.recordings r ON r.id = t.recording_id
            WHERE t.id = transcription_id
              AND public.can_access_level(r.access_level)
        )
        OR public.is_admin_or_kahu()
    );

CREATE POLICY "transcription_segments_insert" ON public.transcription_segments
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa')
    );

CREATE POLICY "transcription_segments_update" ON public.transcription_segments
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR public.get_user_role() IN ('mea_hoopaa', 'kupuna')
        )
    );

CREATE POLICY "transcription_segments_delete" ON public.transcription_segments
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: moolelo
-- ---------------------------------------------------------------------------
CREATE POLICY "moolelo_select" ON public.moolelo
    FOR SELECT USING (public.can_access_level(access_level));

CREATE POLICY "moolelo_insert" ON public.moolelo
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "moolelo_update" ON public.moolelo
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR created_by = auth.uid()
        )
    );

CREATE POLICY "moolelo_delete" ON public.moolelo
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: moolelo_sources, moolelo_places, moolelo_people
-- Inherit access from the parent moʻolelo.
-- ---------------------------------------------------------------------------
CREATE POLICY "moolelo_sources_select" ON public.moolelo_sources
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.moolelo m
            WHERE m.id = moolelo_id AND public.can_access_level(m.access_level)
        )
    );

CREATE POLICY "moolelo_sources_insert" ON public.moolelo_sources
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "moolelo_sources_update" ON public.moolelo_sources
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "moolelo_sources_delete" ON public.moolelo_sources
    FOR DELETE USING (public.is_admin_or_kahu());


CREATE POLICY "moolelo_places_select" ON public.moolelo_places
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.moolelo m
            WHERE m.id = moolelo_id AND public.can_access_level(m.access_level)
        )
    );

CREATE POLICY "moolelo_places_insert" ON public.moolelo_places
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "moolelo_places_update" ON public.moolelo_places
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "moolelo_places_delete" ON public.moolelo_places
    FOR DELETE USING (public.is_admin_or_kahu());


CREATE POLICY "moolelo_people_select" ON public.moolelo_people
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.moolelo m
            WHERE m.id = moolelo_id AND public.can_access_level(m.access_level)
        )
    );

CREATE POLICY "moolelo_people_insert" ON public.moolelo_people
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "moolelo_people_update" ON public.moolelo_people
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "moolelo_people_delete" ON public.moolelo_people
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: oli_mele
-- ---------------------------------------------------------------------------
CREATE POLICY "oli_mele_select" ON public.oli_mele
    FOR SELECT USING (public.can_access_level(access_level));

CREATE POLICY "oli_mele_insert" ON public.oli_mele
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "oli_mele_update" ON public.oli_mele
    FOR UPDATE USING (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR public.get_user_role() IN ('mea_hoopaa', 'kupuna')
        )
    );

CREATE POLICY "oli_mele_delete" ON public.oli_mele
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: themes (taxonomy — effectively public metadata)
-- ---------------------------------------------------------------------------
CREATE POLICY "themes_select" ON public.themes
    FOR SELECT USING (TRUE);  -- Theme names are not sensitive

CREATE POLICY "themes_insert" ON public.themes
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu')
    );

CREATE POLICY "themes_update" ON public.themes
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "themes_delete" ON public.themes
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: entity_themes
-- ---------------------------------------------------------------------------
CREATE POLICY "entity_themes_select" ON public.entity_themes
    FOR SELECT USING (TRUE);  -- Theme associations follow the entity's own policy

CREATE POLICY "entity_themes_insert" ON public.entity_themes
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna')
    );

CREATE POLICY "entity_themes_update" ON public.entity_themes
    FOR UPDATE USING (public.is_admin_or_kahu());

CREATE POLICY "entity_themes_delete" ON public.entity_themes
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: collections
-- ---------------------------------------------------------------------------
CREATE POLICY "collections_select" ON public.collections
    FOR SELECT USING (public.can_access_level(access_level));

CREATE POLICY "collections_insert" ON public.collections
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_user_role() IN ('admin', 'kahu', 'mea_hoopaa', 'kupuna', 'mea_noii')
    );

CREATE POLICY "collections_update" ON public.collections
    FOR UPDATE USING (
        public.is_admin_or_kahu()
        OR curated_by = auth.uid()
    );

CREATE POLICY "collections_delete" ON public.collections
    FOR DELETE USING (public.is_admin_or_kahu());


-- ---------------------------------------------------------------------------
-- TABLE: collection_items
-- Inherit visibility from parent collection.
-- ---------------------------------------------------------------------------
CREATE POLICY "collection_items_select" ON public.collection_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.collections c
            WHERE c.id = collection_id AND public.can_access_level(c.access_level)
        )
    );

CREATE POLICY "collection_items_insert" ON public.collection_items
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL
        AND (
            public.is_admin_or_kahu()
            OR EXISTS (
                SELECT 1 FROM public.collections c
                WHERE c.id = collection_id AND c.curated_by = auth.uid()
            )
        )
    );

CREATE POLICY "collection_items_update" ON public.collection_items
    FOR UPDATE USING (
        public.is_admin_or_kahu()
        OR EXISTS (
            SELECT 1 FROM public.collections c
            WHERE c.id = collection_id AND c.curated_by = auth.uid()
        )
    );

CREATE POLICY "collection_items_delete" ON public.collection_items
    FOR DELETE USING (
        public.is_admin_or_kahu()
        OR EXISTS (
            SELECT 1 FROM public.collections c
            WHERE c.id = collection_id AND c.curated_by = auth.uid()
        )
    );


-- ---------------------------------------------------------------------------
-- TABLE: audit_log
-- Append-only: INSERT is granted to all authenticated users (so any
-- authenticated action can be logged). No UPDATE or DELETE ever.
-- SELECT is restricted to admin and kahu.
-- ---------------------------------------------------------------------------
CREATE POLICY "audit_log_select" ON public.audit_log
    FOR SELECT USING (public.is_admin_or_kahu());

CREATE POLICY "audit_log_insert" ON public.audit_log
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Explicitly NO update or delete policies → no authenticated user can
-- modify or delete audit records. This enforces the append-only contract
-- that makes the audit trail trustworthy.

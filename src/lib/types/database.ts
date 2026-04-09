/**
 * Database type definitions for the Hawaiian Oral History Platform.
 * These types mirror the Supabase/PostgreSQL schema exactly.
 *
 * Hawaiian language notes:
 *   akea      = public, open (lit. "widespread")
 *   kaiāulu   = community (lit. "community gathering")
 *   ʻohana    = family
 *   kapu      = sacred/restricted (traditional Hawaiian concept)
 *   moʻolelo  = story, history, narrative
 *   wahi pana = storied/legendary place
 *   oli       = chant
 *   mele      = song
 *   kahu      = guardian, caretaker
 *   kupuna    = elder, ancestor
 */

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

/** Cultural access tiers, from open to sacred. */
export type AccessLevel = "akea" | "kaiaulu" | "ohana" | "kapu";

/** Media format of a recording. */
export type MediaType = "audio" | "video";

/**
 * Consent scope granted by the subject/contributor.
 * Drives both access control and downstream use restrictions.
 */
export type ConsentScope =
  | "public"      // Fully open — no restrictions
  | "community"   // Hawaiian community members only
  | "family"      // Specific ʻohana lineages only
  | "restricted"  // Named individuals or roles only
  | "revoked";    // Consent withdrawn — content must be suppressed

/** Workflow status for a transcription or translation. */
export type TranscriptionStatus =
  | "pending"     // Queued, not yet started
  | "processing"  // Automated pipeline running
  | "draft"       // Human draft in progress
  | "reviewed"    // Peer-reviewed, awaiting final approval
  | "approved";   // Kahu-approved, authoritative

/** Platform role governing RBAC permissions. */
export type UserRole =
  | "admin"        // System administrator
  | "kahu"         // Cultural guardian / gatekeeper
  | "mea_hoopaa"   // Mea Hoʻopaʻa — recorder / archivist
  | "kupuna"       // Elder / knowledge holder
  | "mea_noii"     // Mea Noiʻi — researcher
  | "lehulehu";    // General public

// ---------------------------------------------------------------------------
// Shared utility types
// ---------------------------------------------------------------------------

/** ISO 8601 timestamp string as returned by Supabase. */
type Timestamp = string;

/** UUID string. */
type UUID = string;

/** JSONB column — untyped object for flexible metadata. */
type JsonObject = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Core entities
// ---------------------------------------------------------------------------

export interface Person {
  id: UUID;
  full_name: string;
  hawaiian_name: string | null;
  preferred_name: string | null;
  /** ISO 3166-1 alpha-2 codes or free-form island/district identifiers. */
  island_affiliation: string | null;
  community_affiliation: string | null;
  /** Links to genealogy_trees rows. */
  genealogy_tree_id: UUID | null;
  bio: string | null;
  birth_year: number | null;
  death_year: number | null;
  profile_image_path: string | null;
  contact_email: string | null;
  is_public: boolean;
  access_level: AccessLevel;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface User {
  id: UUID; // References auth.users.id
  email: string;
  full_name: string | null;
  hawaiian_name: string | null;
  role: UserRole;
  person_id: UUID | null; // Link to their Person record, if any
  community_affiliation: string | null;
  is_active: boolean;
  last_sign_in: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Recording & media
// ---------------------------------------------------------------------------

export interface Recording {
  id: UUID;
  title: string;
  hawaiian_title: string | null;
  description: string | null;
  media_type: MediaType;
  /** Relative path within Supabase Storage bucket. */
  storage_path: string;
  /** Original file name as uploaded. */
  original_filename: string;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  recorded_at: Timestamp | null;
  recorded_location: string | null;
  /** PostGIS POINT stored as GeoJSON-compatible object. */
  recorded_coordinates: { lng: number; lat: number } | null;
  access_level: AccessLevel;
  /** Relates to a Moʻolelo narrative. */
  moolelo_id: UUID | null;
  /** Relates to a Wahi Pana (storied place). */
  wahi_pana_id: UUID | null;
  uploaded_by: UUID;
  is_archived: boolean;
  metadata: JsonObject | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface RecordingParticipant {
  id: UUID;
  recording_id: UUID;
  person_id: UUID;
  /** e.g. "speaker", "interviewer", "translator", "witness" */
  role: string;
  is_primary_speaker: boolean;
  notes: string | null;
  created_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

export interface ConsentRecord {
  id: UUID;
  recording_id: UUID;
  person_id: UUID;
  scope: ConsentScope;
  /** Free-text conditions attached to consent. */
  conditions: string | null;
  /** Date the subject signed / verbally granted consent. */
  consented_at: Timestamp;
  /** Date consent expires; null = no expiry. */
  expires_at: Timestamp | null;
  /** Path to signed form document in Storage. */
  document_path: string | null;
  recorded_by: UUID;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Transcription & translation
// ---------------------------------------------------------------------------

export interface Transcription {
  id: UUID;
  recording_id: UUID;
  /** BCP-47 language tag, e.g. "haw", "en", "haw-en" (mixed). */
  language_code: string;
  status: TranscriptionStatus;
  full_text: string | null;
  /** If produced by an AI/ASR system, note it here. */
  is_machine_generated: boolean;
  reviewed_by: UUID | null;
  approved_by: UUID | null;
  reviewed_at: Timestamp | null;
  approved_at: Timestamp | null;
  notes: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface TranscriptionSegment {
  id: UUID;
  transcription_id: UUID;
  /** Segment index for ordering. */
  sequence: number;
  start_ms: number;
  end_ms: number;
  speaker_person_id: UUID | null;
  text: string;
  /** Optional parallel translation of this segment. */
  translation: string | null;
  /** Confidence score from ASR (0.0–1.0); null for human-authored. */
  confidence: number | null;
  notes: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Cultural domain objects
// ---------------------------------------------------------------------------

export interface Moolelo {
  id: UUID;
  title: string;
  hawaiian_title: string | null;
  /** Narrative summary in English. */
  summary: string | null;
  /** Narrative summary in Hawaiian. */
  summary_haw: string | null;
  /** Ordered list of recording IDs composing this narrative. */
  recording_ids: UUID[];
  primary_wahi_pana_id: UUID | null;
  themes: string[];
  access_level: AccessLevel;
  created_by: UUID;
  /** Kahu who approved publication. */
  approved_by: UUID | null;
  approved_at: Timestamp | null;
  metadata: JsonObject | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface WahiPana {
  id: UUID;
  name: string;
  hawaiian_name: string | null;
  description: string | null;
  /** Cultural/historical narrative about this place. */
  significance: string | null;
  island: string | null;
  district: string | null;
  ahupuaa: string | null; // Traditional land division
  /** GeoJSON-compatible coordinates. */
  coordinates: { lng: number; lat: number } | null;
  /** GeoJSON polygon for area boundaries, if applicable. */
  boundary_geojson: JsonObject | null;
  access_level: AccessLevel;
  created_by: UUID;
  metadata: JsonObject | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface OliMele {
  id: UUID;
  title: string;
  hawaiian_title: string | null;
  /** "oli" = chant, "mele" = song */
  type: "oli" | "mele";
  composer: string | null;
  composer_person_id: UUID | null;
  /** Era / approximate date of composition. */
  era: string | null;
  /** Full text in Hawaiian. */
  text_haw: string | null;
  /** English translation. */
  text_en: string | null;
  /** Cultural and contextual notes. */
  notes: string | null;
  access_level: AccessLevel;
  /** Associated recordings. */
  recording_ids: UUID[];
  created_by: UUID;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Taxonomy & organization
// ---------------------------------------------------------------------------

export interface Theme {
  id: UUID;
  name: string;
  hawaiian_name: string | null;
  description: string | null;
  parent_theme_id: UUID | null;
  created_at: Timestamp;
}

export interface Collection {
  id: UUID;
  name: string;
  hawaiian_name: string | null;
  description: string | null;
  /** What types of items are in this collection. */
  item_type: "recording" | "moolelo" | "oli_mele" | "mixed";
  /** Array of item UUIDs (typed by item_type). */
  item_ids: UUID[];
  access_level: AccessLevel;
  created_by: UUID;
  is_public: boolean;
  cover_image_path: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Genealogy
// ---------------------------------------------------------------------------

export interface GenealogyTree {
  id: UUID;
  name: string;
  hawaiian_name: string | null;
  description: string | null;
  /** Root person of this tree (usually the oldest known ancestor). */
  root_person_id: UUID | null;
  access_level: AccessLevel;
  created_by: UUID;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface GenealogyLink {
  id: UUID;
  tree_id: UUID;
  person_id: UUID;
  related_person_id: UUID;
  /**
   * Relationship type using Hawaiian terminology where possible.
   * e.g. "makua" (parent), "keiki" (child), "kaikuaana" (older sibling),
   * "kaikaina" (younger sibling), "spouse"
   */
  relationship_type: string;
  notes: string | null;
  created_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export interface AuditLog {
  id: UUID;
  user_id: UUID | null;
  /** Name of the table affected. */
  table_name: string;
  record_id: UUID;
  /** SQL operation: INSERT, UPDATE, DELETE, SELECT (for sensitive reads). */
  operation: "INSERT" | "UPDATE" | "DELETE" | "SELECT";
  /** Previous row values (for UPDATE/DELETE). */
  old_data: JsonObject | null;
  /** New row values (for INSERT/UPDATE). */
  new_data: JsonObject | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Timestamp;
}

// ---------------------------------------------------------------------------
// Supabase Database shape (for createClient generic)
// ---------------------------------------------------------------------------

export interface Database {
  public: {
    Tables: {
      people: {
        Row: Person;
        Insert: Omit<Person, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Person, "id" | "created_at">>;
      };
      users: {
        Row: User;
        Insert: Omit<User, "created_at" | "updated_at">;
        Update: Partial<Omit<User, "id" | "created_at">>;
      };
      recordings: {
        Row: Recording;
        Insert: Omit<Recording, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Recording, "id" | "created_at">>;
      };
      recording_participants: {
        Row: RecordingParticipant;
        Insert: Omit<RecordingParticipant, "id" | "created_at">;
        Update: Partial<Omit<RecordingParticipant, "id" | "created_at">>;
      };
      consent_records: {
        Row: ConsentRecord;
        Insert: Omit<ConsentRecord, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<ConsentRecord, "id" | "created_at">>;
      };
      transcriptions: {
        Row: Transcription;
        Insert: Omit<Transcription, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Transcription, "id" | "created_at">>;
      };
      transcription_segments: {
        Row: TranscriptionSegment;
        Insert: Omit<TranscriptionSegment, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<TranscriptionSegment, "id" | "created_at">>;
      };
      moolelo: {
        Row: Moolelo;
        Insert: Omit<Moolelo, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Moolelo, "id" | "created_at">>;
      };
      wahi_pana: {
        Row: WahiPana;
        Insert: Omit<WahiPana, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<WahiPana, "id" | "created_at">>;
      };
      oli_mele: {
        Row: OliMele;
        Insert: Omit<OliMele, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<OliMele, "id" | "created_at">>;
      };
      themes: {
        Row: Theme;
        Insert: Omit<Theme, "id" | "created_at">;
        Update: Partial<Omit<Theme, "id" | "created_at">>;
      };
      collections: {
        Row: Collection;
        Insert: Omit<Collection, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Collection, "id" | "created_at">>;
      };
      genealogy_trees: {
        Row: GenealogyTree;
        Insert: Omit<GenealogyTree, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<GenealogyTree, "id" | "created_at">>;
      };
      genealogy_links: {
        Row: GenealogyLink;
        Insert: Omit<GenealogyLink, "id" | "created_at">;
        Update: Partial<Omit<GenealogyLink, "id" | "created_at">>;
      };
      audit_log: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at">;
        Update: never; // Audit records are immutable
      };
    };
    Enums: {
      access_level: AccessLevel;
      media_type: MediaType;
      consent_scope: ConsentScope;
      transcription_status: TranscriptionStatus;
      user_role: UserRole;
    };
  };
}

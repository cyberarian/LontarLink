export type ManuscriptGenre =
  | 'Babad'
  | 'Usada'
  | 'Kakawin'
  | 'Kidung'
  | 'Gaguritan'
  | 'Tutur'
  | 'Wariga';

export type ManuscriptLanguage = 'kaw' | 'ban' | 'sas' | 'jav';

export type RepositoryInstitution = 'UBL' | 'ANU' | 'USYD' | 'WERELDMUSEUM';

export type AssetType = 'IIIF_SCAN' | 'LATIN_TYPESCRIPT' | 'CATALOGUE';

export type LicenseStatus = 'PUBLIC_DOMAIN' | 'RESEARCH_ONLY';

export type CulturalSensitivityFlag =
  | 'Open'
  | 'Contextualized'
  | 'Restricted Ritual Text';

export type FolioVerificationStatus =
  | 'UNVERIFIED'
  | 'SCHOLAR_VERIFIED'
  | 'DISPUTED';

export type AssertionDomain =
  | 'USADA_REMEDY'
  | 'BABAD_GENEALOGY'
  | 'TOPONYM';

export type AssertionVerificationStatus =
  | 'Automated Extraction'
  | 'Scholar Verified'
  | 'Disputed';

export interface WorkRecord {
  work_id: string;
  canonical_title: string;
  alternate_titles: string[];
  genre: ManuscriptGenre;
  language: ManuscriptLanguage;
  saka_year: number | null;
  common_era_approx: string;
  origin_location: string;
  summary: string;
  sensitivity_flag: CulturalSensitivityFlag;
  custodian_note: string;
  vetted_by: string;
}

export type LinkVerificationStatus =
  | 'VERIFIED_HANDLE'
  | 'VERIFIED_COLLECTION_GUIDE'
  | 'VERIFIED_PORTAL'
  | 'PENDING_VERIFICATION';

export interface ManifestationRecord {
  manifestation_id: string;
  work_id: string;
  institution: RepositoryInstitution;
  shelfmark: string;
  collection_name: string;
  asset_type: AssetType;
  license_status: LicenseStatus;
  source_url: string;
  iiif_manifest_url: string | null;
  link_status: LinkVerificationStatus;
  link_note: string;
  last_checked_at: string;
  match_confidence: number;
  match_method: string;
  origin_griya: string;
  typist_checker: string;
  acquisition_history: string;
  curation_notes: string;
  folio_count: number;
}

export interface FolioRecord {
  folio_id: string;
  manifestation_id: string;
  work_id: string;
  folio_label: string;
  side: 'recto' | 'verso';
  leaf_number: number;
  iiif_canvas_id: string;
  raw_latin_text: string;
  normalized_ascii_text: string;
  verification_status: FolioVerificationStatus;
  verified_by: string | null;
  updated_at: string;
}

export interface KnowledgeAssertion {
  assertion_id: string;
  work_id: string;
  folio_id: string;
  domain: AssertionDomain;
  subject_entity: string;
  predicate: string;
  object_entity: string;
  botanical_or_geo_id: string | null;
  reference_url?: string | null;
  confidence: number;
  verification_status: AssertionVerificationStatus;
  verified_by: string | null;
  excerpt: string;
  created_at: string;
  source_method: 'Seeded Philological Index' | 'Gemini Extraction' | 'Manual Curation';
  honorific_title?: string;
  lat?: number;
  lng?: number;
  region?: string;
}

export interface HarvestLogEntry {
  harvest_id: string;
  endpoint: string;
  set_spec: string;
  status: 'reachable' | 'sandbox_notice' | 'error';
  records_fetched: number;
  message: string;
  timestamp: string;
}

export interface LontarDatabase {
  works: WorkRecord[];
  manifestations: ManifestationRecord[];
  folios: FolioRecord[];
  knowledge_assertions: KnowledgeAssertion[];
  harvest_logs: HarvestLogEntry[];
}

export interface WorkSummary extends WorkRecord {
  manifestations: ManifestationRecord[];
  folio_count: number;
  assertion_count: number;
  has_iiif: boolean;
  has_latin: boolean;
  has_research_only: boolean;
  best_confidence: number;
  matched_snippet?: string;
  matched_folio_label?: string;
  match_type?: 'raw' | 'folded' | 'metadata';
}

export interface OverviewStats {
  total_works: number;
  total_manifestations: number;
  total_folios: number;
  total_assertions: number;
  crosswalk_coverage_pct: number;
  provenance_integrity_pct: number;
  verified_handles_count: number;
  collection_guides_count: number;
  portal_links_count: number;
  sample_recall_gain_pct: number;
  verified_assertions_count: number;
  disputed_assertions_count: number;
  automated_assertions_count: number;
  by_genre: Record<string, number>;
  by_institution: Record<string, number>;
  by_language: Record<string, number>;
  by_sensitivity: Record<string, number>;
}

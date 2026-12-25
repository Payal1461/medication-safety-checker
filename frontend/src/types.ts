export type MatchType = 'exact' | 'fuzzy' | 'unknown';

export interface NormalizedMedicine {
  input: string;
  matched_name: string | null;
  ingredients: string[];
  match_type: MatchType;
}

export interface Condition {
  key: string;
  label: string;
}

export interface Question {
  key: string;
  question: string;
  rule_id: string;
}

export type FlagType = 'interaction' | 'duplicate' | 'age_risk' | 'missing';

export interface SourceDetail {
  code: string;
  family?: string;
  section: string;
  citation: string;
  url: string;
}

export interface Flag {
  rule_id: string;
  type: FlagType;
  medicines: string[];
  ingredients?: string[];
  message: string;
  question: string;
  why: string;
  source: string;
  source_detail: SourceDetail;
  review_status?: string;
}

export interface NotAssessed {
  rule_id: string;
  reason: string;
}

export interface CheckResponse {
  flags: Flag[];
  not_assessed: NotAssessed[];
  unrecognised: string[];
  conditions_provided: boolean;
  checks_needing_conditions: string[];
  prototype_notice?: string;
  disclaimer: string;
  medicines: NormalizedMedicine[];
}

export type AnswerValue = boolean | 'unsure';

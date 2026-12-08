export type FounderReadinessField = { key: string; label: string; placeholder: string };
export type FounderReadinessSection = { id: string; title: string; description: string; evidenceRequired: boolean; fields: FounderReadinessField[] };
export type FounderReadinessSectionResult = {
  id: string; title: string; completedFields: number; totalFields: number; missingFields: string[];
  evidenceRequired: boolean; evidenceProvided: boolean; evidenceMissing: boolean; complete: boolean;
};
export type FounderReadinessAssessment = {
  status: "not_started" | "in_progress" | "ready_for_human_review";
  completedSections: number; totalSections: number; completedFields: number; totalFields: number;
  completenessPercent: number; evidenceProvided: number; evidenceRequired: number;
  evidenceCoveragePercent: number; missingCount: number; sections: FounderReadinessSectionResult[];
};
export const FOUNDER_READINESS_SECTIONS: FounderReadinessSection[];
export function assessFounderReadiness(profile?: { answers?: Record<string, unknown>; evidence?: Record<string, unknown> }): FounderReadinessAssessment;
export function validateFounderReadinessProfile(input: Record<string, unknown>, startups?: Record<string, unknown>[]): string[];

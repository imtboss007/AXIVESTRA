export type EvidenceSource = { name: string; content: string; pages?: number; kind: string };
export type EvidenceChunk = { index: number; sourceName: string; part: number; kind: string; text: string };
export function chunkExtractedSources(sources: EvidenceSource[], maxChars?: number): EvidenceChunk[];
export function buildOfflineEvidenceReport(sources: EvidenceSource[], failures?: string[]): string;

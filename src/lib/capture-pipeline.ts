import { classifyCaptureText } from "./capture-intelligence";
import { localDb, type StoredCaptureItem } from "./local-db";

export type CaptureSourceInput = {
  source: StoredCaptureItem["source"];
  sourceLabel: string;
  text: string;
  scopeId: string;
  companyId?: string;
  sourceKey?: string;
  sourceRef?: string;
  linkedRecordId?: string;
  linkedDocumentIds?: string[];
  extractionMethod: NonNullable<StoredCaptureItem["extractionMethod"]>;
};

const MAX_STORED_CAPTURE_CHARS = 200_000;
const MAX_CLASSIFICATION_CHARS = 500_000;

function makeCaptureId() {
  return globalThis.crypto?.randomUUID?.()
    || "capture-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

/** Save a capture suggestion while preserving pointers to the original vault evidence.
 * A stable sourceKey makes retrying an import idempotent within the local vault.
 */
export async function persistCaptureSource(input: CaptureSourceInput): Promise<{ item: StoredCaptureItem; duplicate: boolean }> {
  const fullText = String(input.text || "").trim();
  if (!fullText) throw new Error("Capture source text is empty.");

  if (input.sourceKey) {
    const existing = await localDb.captureItems.where("sourceKey").equals(input.sourceKey).first();
    if (existing) return { item: existing, duplicate: true };
  }

  const classification = classifyCaptureText(fullText.slice(0, MAX_CLASSIFICATION_CHARS));
  const truncated = fullText.length > MAX_STORED_CAPTURE_CHARS;
  const now = new Date().toISOString();
  const item: StoredCaptureItem = {
    id: makeCaptureId(),
    companyId: input.companyId || undefined,
    scopeId: input.scopeId,
    source: input.source,
    sourceLabel: input.sourceLabel,
    sourceKey: input.sourceKey,
    sourceRef: input.sourceRef,
    linkedRecordId: input.linkedRecordId,
    linkedDocumentIds: input.linkedDocumentIds || [],
    extractionMethod: input.extractionMethod,
    truncated,
    originalText: truncated
      ? fullText.slice(0, MAX_STORED_CAPTURE_CHARS) + "\n\n[Capture preview truncated. Open the linked original source for the complete evidence.]"
      : fullText,
    primaryCategory: classification.primary.label,
    secondaryCategories: classification.related.map(route => route.label),
    documentType: classification.documentType,
    confidence: classification.confidence,
    facts: classification.facts,
    status: classification.requiresReview ? "needs-review" : "captured",
    createdAt: now,
    updatedAt: now
  };
  await localDb.captureItems.add(item);
  return { item, duplicate: false };
}

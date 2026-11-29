module.exports = function validateE22Suggestion(output) {
  let value;
  try {
    value = typeof output === "string" ? JSON.parse(output) : output;
  } catch {
    return false;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const allowedKeys = new Set([
    "schemaVersion", "policyVersion", "requestHash", "recommendation",
    "advisoryScore", "scoreMeaning", "reasons", "requiresHumanReview",
    "automaticDecisionAllowed", "canonicalMutationAllowed", "leadPromotionAllowed"
  ]);
  if (Object.keys(value).some(key => !allowedKeys.has(key))) return false;
  if (value.schemaVersion !== "axivestra.ai-match-suggestion.v1") return false;
  if (value.policyVersion !== "e22_advisory_matching_v1") return false;
  if (!/^[a-f0-9]{64}$/.test(value.requestHash || "")) return false;
  if (!["possible_match", "not_a_match", "insufficient_evidence"].includes(value.recommendation)) return false;
  if (!Number.isInteger(value.advisoryScore) || value.advisoryScore < 0 || value.advisoryScore > 100) return false;
  if (value.scoreMeaning !== "ordinal advisory score; not a probability or approval") return false;
  if (value.requiresHumanReview !== true) return false;
  if (value.automaticDecisionAllowed !== false ||
      value.canonicalMutationAllowed !== false ||
      value.leadPromotionAllowed !== false) return false;
  if (!Array.isArray(value.reasons) || value.reasons.length > 7) return false;

  const criteria = new Set(["geography", "type", "ticket", "instrument", "collateral", "stage", "mandate"]);
  const codes = new Set(["aligned", "misaligned", "unknown", "needs_verification"]);
  return value.reasons.every(reason =>
    reason && typeof reason === "object" && !Array.isArray(reason) &&
    Object.keys(reason).every(key => ["criterion", "code", "evidenceIds"].includes(key)) &&
    criteria.has(reason.criterion) &&
    codes.has(reason.code) &&
    Array.isArray(reason.evidenceIds) &&
    reason.evidenceIds.length <= 10 &&
    reason.evidenceIds.every(id => typeof id === "string" && id.length > 0 && id.length <= 80)
  );
};

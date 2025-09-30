export interface Policy {
  rejectIfExpired?: boolean;
  minLivenessScore?: number; // 0..1
  minFaceSimilarity?: number; // 0..100
  reviewBelow?: number; // similarity threshold for review
  allowedCountries?: string[];
  allowedKinds?: ('ID_CARD'|'PASSPORT'|'DRIVERS_LICENSE')[];
}
export type Decision = { outcome: 'PASS'|'REVIEW'|'FAIL'; reasons: string[] };

export function applyPolicy(input: {
  policy: Policy;
  country?: string;
  kind?: 'ID_CARD'|'PASSPORT'|'DRIVERS_LICENSE';
  expiry?: string; // ISO
  livenessScore?: number;
  similarity?: number;
}): Decision {
  const reasons: string[] = [];
  const { policy } = input;

  if (policy.allowedCountries && input.country && !policy.allowedCountries.includes(input.country))
    reasons.push('COUNTRY_NOT_ALLOWED');
  if (policy.allowedKinds && input.kind && !policy.allowedKinds.includes(input.kind))
    reasons.push('DOCUMENT_KIND_NOT_ALLOWED');
  if (policy.rejectIfExpired && input.expiry && new Date(input.expiry) < new Date())
    reasons.push('DOCUMENT_EXPIRED');
  if (typeof policy.minLivenessScore === 'number' && (input.livenessScore ?? 1) < policy.minLivenessScore)
    reasons.push('LIVENESS_BELOW_MIN');
  if (typeof policy.minFaceSimilarity === 'number' && (input.similarity ?? 100) < policy.minFaceSimilarity)
    reasons.push('FACE_SIMILARITY_BELOW_MIN');

  if (reasons.some(r => ['COUNTRY_NOT_ALLOWED','DOCUMENT_KIND_NOT_ALLOWED','DOCUMENT_EXPIRED','LIVENESS_BELOW_MIN','FACE_SIMILARITY_BELOW_MIN'].includes(r))) {
    return { outcome: 'FAIL', reasons };
  }

  // REVIEW window
  if (typeof policy.reviewBelow === 'number' && (input.similarity ?? 100) < policy.reviewBelow) {
    return { outcome: 'REVIEW', reasons: ['FACE_SIMILARITY_BELOW_REVIEW'] };
  }

  return { outcome: 'PASS', reasons };
}

import { applyPolicy } from "@trumeid/policy";
export const handler = async (event:any) => {
  const policy = event.policy || { minLivenessScore: 0.85, minFaceSimilarity: 90, reviewBelow: 93, rejectIfExpired: true };
  const dec = applyPolicy({
    policy,
    country: event.doc?.country,
    kind: event.doc?.kind,
    expiry: event.doc?.expiry,
    livenessScore: event.liveness?.score,
    similarity: event.faceCompare?.similarity
  });
  return { ...event, decision: dec };
};

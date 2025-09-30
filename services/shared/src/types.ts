export type DecisionOutcome = 'PASS' | 'REVIEW' | 'FAIL';
export interface Verification {
  verificationId: string;
  status: 'CREATED' | 'PROCESSING' | 'REVIEW' | 'PASSED' | 'FAILED';
  document?: any;
  liveness?: { score?: number; resultId?: string };
  faceCompare?: { similarity?: number };
  decision?: { outcome: DecisionOutcome; reasons: string[] };
  policySnapshot?: any;
  storagePointers?: any;
  createdAt: string;
  updatedAt: string;
}

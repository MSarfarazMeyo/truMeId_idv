import { LivenessEngine } from "@trumeid/engine-liveness";
export const handler = async (event:any) => {
  if (!event.livenessResultId) throw new Error('LIVENESS_RESULT_MISSING');
  const eng = new LivenessEngine();
  const liv = await eng.getResult(event.livenessResultId);
  return { ...event, liveness: { score: liv.score }, selfieBytes: liv.bestFrameBytes };
};

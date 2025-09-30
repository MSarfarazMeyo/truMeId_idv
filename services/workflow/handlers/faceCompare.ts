import { FaceCompareEngine } from "@trumeid/engine-facecompare";
export const handler = async (event:any) => {
  if (!event.doc?.headshotBytes || !event.selfieBytes) throw new Error('FACE_INPUTS_MISSING');
  const eng = new FaceCompareEngine();
  const cmp = await eng.compare(new Uint8Array(event.doc.headshotBytes.data || event.doc.headshotBytes), new Uint8Array(event.selfieBytes.data || event.selfieBytes));
  return { ...event, faceCompare: { similarity: cmp.similarity } };
};

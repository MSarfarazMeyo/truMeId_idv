"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const engine_facecompare_1 = require("@trumeid/engine-facecompare");
const handler = async (event) => {
    if (!event.doc?.headshotBytes || !event.selfieBytes)
        throw new Error('FACE_INPUTS_MISSING');
    const eng = new engine_facecompare_1.FaceCompareEngine();
    const cmp = await eng.compare(new Uint8Array(event.doc.headshotBytes.data || event.doc.headshotBytes), new Uint8Array(event.selfieBytes.data || event.selfieBytes));
    return { ...event, faceCompare: { similarity: cmp.similarity } };
};
exports.handler = handler;

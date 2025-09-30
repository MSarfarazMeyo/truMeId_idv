"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const engine_liveness_1 = require("@trumeid/engine-liveness");
const handler = async (event) => {
    if (!event.livenessResultId)
        throw new Error('LIVENESS_RESULT_MISSING');
    const eng = new engine_liveness_1.LivenessEngine();
    const liv = await eng.getResult(event.livenessResultId);
    return { ...event, liveness: { score: liv.score }, selfieBytes: liv.bestFrameBytes };
};
exports.handler = handler;

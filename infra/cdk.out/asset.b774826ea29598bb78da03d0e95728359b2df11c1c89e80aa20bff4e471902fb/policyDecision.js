"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const policy_1 = require("@trumeid/policy");
const handler = async (event) => {
    const policy = event.policy || { minLivenessScore: 0.85, minFaceSimilarity: 90, reviewBelow: 93, rejectIfExpired: true };
    const dec = (0, policy_1.applyPolicy)({
        policy,
        country: event.doc?.country,
        kind: event.doc?.kind,
        expiry: event.doc?.expiry,
        livenessScore: event.liveness?.score,
        similarity: event.faceCompare?.similarity
    });
    return { ...event, decision: dec };
};
exports.handler = handler;

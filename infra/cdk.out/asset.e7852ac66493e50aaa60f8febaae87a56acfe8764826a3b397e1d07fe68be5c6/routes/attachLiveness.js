"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const handler = async (event) => {
    const id = event.pathParameters?.id;
    const body = event.body ? JSON.parse(event.body) : {};
    // TODO: persist livenessResultId against verification record
    const resp = { verificationId: id, status: 'CREATED', liveness: { resultId: body.livenessResultId } };
    return { statusCode: 202, headers: { 'content-type': 'application/json' }, body: JSON.stringify(resp) };
};
exports.handler = handler;

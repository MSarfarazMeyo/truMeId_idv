"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_sfn_1 = require("@aws-sdk/client-sfn");
const sfn = new client_sfn_1.SFNClient({});
const WORKFLOW_ARN = process.env.WORKFLOW_ARN;
const handler = async (event) => {
    const id = event.pathParameters?.id;
    const tenantId = event.headers['x-tenant-id'] || event.headers['X-Tenant-Id'];
    const input = {
        tenantId,
        verificationId: id,
        lambdas: {
            validateId: process.env.LAMBDA_VALIDATE_ID,
            fetchLiveness: process.env.LAMBDA_FETCH_LIVENESS,
            faceCompare: process.env.LAMBDA_FACE_COMPARE,
            policyDecision: process.env.LAMBDA_POLICY_DECISION,
            persistAndEmit: process.env.LAMBDA_PERSIST_EMIT
        }
    };
    await sfn.send(new client_sfn_1.StartExecutionCommand({
        stateMachineArn: WORKFLOW_ARN,
        input: JSON.stringify(input)
    }));
    return { statusCode: 202, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ verificationId: id, status: 'PROCESSING' }) };
};
exports.handler = handler;

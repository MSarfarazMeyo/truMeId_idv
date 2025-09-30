"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const client_eventbridge_1 = require("@aws-sdk/client-eventbridge");
const ddb = lib_dynamodb_1.DynamoDBDocumentClient.from(new client_dynamodb_1.DynamoDBClient({}));
const evb = new client_eventbridge_1.EventBridgeClient({});
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE || 'Verifications';
const handler = async (event) => {
    const now = new Date().toISOString();
    const tenantId = event.tenantId;
    const verifId = event.verificationId;
    const status = event.decision?.outcome === 'PASS' ? 'PASSED' :
        (event.decision?.outcome === 'FAIL' ? 'FAILED' : 'REVIEW');
    const item = {
        pk: `TENANT#${tenantId}`,
        sk: `VERIF#${verifId}`,
        gsi1pk: `VERIF#${verifId}`,
        status,
        document: {
            kind: event.doc?.kind,
            country: event.doc?.country,
            summary: {
                idNumber: event.doc?.idNumber,
                firstName: event.doc?.firstName,
                lastName: event.doc?.lastName,
                dob: event.doc?.dob,
                expiry: event.doc?.expiry,
                confidence: event.doc?.confidence
            }
        },
        liveness: { score: event.liveness?.score },
        faceCompare: { similarity: event.faceCompare?.similarity },
        decision: event.decision,
        createdAt: event.createdAt || now,
        updatedAt: now
    };
    await ddb.send(new lib_dynamodb_1.PutCommand({ TableName: VERIFICATIONS_TABLE, Item: item }));
    // Emit verification.updated event
    await evb.send(new client_eventbridge_1.PutEventsCommand({
        Entries: [{
                Source: 'trumeid.verification',
                DetailType: 'verification.updated',
                Detail: JSON.stringify({
                    tenantId,
                    verificationId: verifId,
                    status,
                    decision: event.decision
                })
            }]
    }));
    return { ...event, persisted: true };
};
exports.handler = handler;

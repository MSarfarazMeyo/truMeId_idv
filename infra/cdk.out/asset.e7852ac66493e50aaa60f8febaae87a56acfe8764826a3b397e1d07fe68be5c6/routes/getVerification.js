"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const ddb = lib_dynamodb_1.DynamoDBDocumentClient.from(new client_dynamodb_1.DynamoDBClient({}));
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE;
const handler = async (event) => {
    const id = event.pathParameters?.id;
    const res = await ddb.send(new lib_dynamodb_1.QueryCommand({
        TableName: VERIFICATIONS_TABLE,
        IndexName: 'gsi1',
        KeyConditionExpression: 'gsi1pk = :g',
        ExpressionAttributeValues: { ':g': `VERIF#${id}` },
        Limit: 1
    }));
    const item = res.Items?.[0];
    if (!item)
        return { statusCode: 404, body: JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Verification not found' } }) };
    const out = {
        verificationId: id,
        status: item.status,
        document: item.document,
        liveness: item.liveness,
        faceCompare: item.faceCompare,
        decision: item.decision,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
    };
    return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(out) };
};
exports.handler = handler;

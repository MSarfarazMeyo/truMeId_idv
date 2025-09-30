"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const crypto_1 = require("crypto");
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const ddb = lib_dynamodb_1.DynamoDBDocumentClient.from(new client_dynamodb_1.DynamoDBClient({}));
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE;
const handler = async (event) => {
    const body = event.body ? JSON.parse(event.body) : {};
    const verificationId = (0, crypto_1.randomUUID)();
    const now = new Date().toISOString();
    const tenantId = event.headers['x-tenant-id'] || event.headers['X-Tenant-Id'];
    const item = {
        pk: `TENANT#${tenantId}`,
        sk: `VERIF#${verificationId}`,
        gsi1pk: `VERIF#${verificationId}`,
        status: 'CREATED',
        storagePointers: body.storage || {},
        document: body.document || {},
        createdAt: now,
        updatedAt: now
    };
    await ddb.send(new lib_dynamodb_1.PutCommand({ TableName: VERIFICATIONS_TABLE, Item: item }));
    const resp = {
        verificationId,
        status: 'CREATED',
        storagePointers: body.storage || {},
        document: body.document || {},
        createdAt: now,
        updatedAt: now
    };
    return { statusCode: 201, headers: { 'content-type': 'application/json' }, body: JSON.stringify(resp) };
};
exports.handler = handler;

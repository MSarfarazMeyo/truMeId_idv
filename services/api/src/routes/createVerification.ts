import { APIGatewayProxyHandlerV2 } from 'aws-lambda';
import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE!;

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  const body = event.body ? JSON.parse(event.body) : {};
  const verificationId = randomUUID();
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
  await ddb.send(new PutCommand({ TableName: VERIFICATIONS_TABLE, Item: item }));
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

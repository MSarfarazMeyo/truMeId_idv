import { APIGatewayProxyHandlerV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE!;

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  const id = event.pathParameters?.id;
  const res = await ddb.send(new QueryCommand({
    TableName: VERIFICATIONS_TABLE,
    IndexName: 'gsi1',
    KeyConditionExpression: 'gsi1pk = :g',
    ExpressionAttributeValues: { ':g': `VERIF#${id}` },
    Limit: 1
  }));
  const item = res.Items?.[0];
  if (!item) return { statusCode: 404, body: JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Verification not found' } }) };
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

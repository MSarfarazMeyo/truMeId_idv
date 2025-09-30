import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.IDEMPOTENCY_TABLE!;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function getIdem(pk: string) {
  const res = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk } }));
  return res.Item;
}

export async function putIdem(pk: string, response: any, ttlSeconds=86400) {
  const ttl = Math.floor(Date.now()/1000) + ttlSeconds;
  await ddb.send(new PutCommand({ TableName: TABLE, Item: { pk, response, ttl }, ConditionExpression: 'attribute_not_exists(pk)' }));
  return { ok: true };
}

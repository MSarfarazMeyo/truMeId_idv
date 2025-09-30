import crypto from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sm = new SecretsManagerClient({});
const TENANTS_TABLE = process.env.TENANTS_TABLE || 'Tenants';

function canonical(ts: string, method: string, path: string, body: string) {
  const hash = crypto.createHash('sha256').update(body || '').digest('hex');
  return `${ts}\n${method}\n${path}\n${hash}`;
}

async function getTenant(tenantId: string) {
  const res = await ddb.send(new GetCommand({ TableName: TENANTS_TABLE, Key: { pk: `TENANT#${tenantId}` } }));
  return res.Item;
}

async function getSecret(secretArn: string) {
  const sec = await sm.send(new GetSecretValueCommand({ SecretId: secretArn }));
  const raw = sec.SecretString || Buffer.from(sec.SecretBinary || []).toString('utf-8');
  try { return JSON.parse(raw).secret || raw; } catch { return raw; }
}

export const handler = async (event:any) => {
  // EventBridge invokes with event.detail carrying our payload
  const detail = event.detail || {};
  const tenantId = detail.tenantId;
  if (!tenantId) return { ok: true, skip: 'no tenantId' };

  const tenant = await getTenant(tenantId);
  const webhook = tenant?.webhookDefaults;
  if (!webhook?.url || !webhook?.secretArn) {
    // No webhook configured; nothing to do
    return { ok: true, skip: 'no webhook configured' };
  }
  const secret = await getSecret(webhook.secretArn);

  const payload = {
    event: event['detail-type'] || 'verification.updated',
    deliveryId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    data: {
      tenantId,
      verificationId: detail.verificationId,
      status: detail.status,
      decision: detail.decision
    }
  };

  const ts = Math.floor(Date.now()/1000).toString();
  const body = JSON.stringify(payload);
  const sig = crypto.createHmac('sha256', secret).update(canonical(ts,'POST','/webhooks',body)).digest('hex');

  const res = await fetch(webhook.url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-signature': sig,
      'x-timestamp': ts,
      'x-event-type': payload.event,
      'x-delivery-id': payload.deliveryId
    },
    body
  } as any);

  if (!res.ok) {
    const text = await res.text().catch(()=>'');
    throw new Error(`Webhook delivery failed ${res.status}: ${text}`);
  }
  return { ok: true };
};

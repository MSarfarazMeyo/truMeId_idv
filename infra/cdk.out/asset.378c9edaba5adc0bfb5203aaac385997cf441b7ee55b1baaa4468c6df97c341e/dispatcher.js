"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const crypto_1 = __importDefault(require("crypto"));
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const client_secrets_manager_1 = require("@aws-sdk/client-secrets-manager");
const ddb = lib_dynamodb_1.DynamoDBDocumentClient.from(new client_dynamodb_1.DynamoDBClient({}));
const sm = new client_secrets_manager_1.SecretsManagerClient({});
const TENANTS_TABLE = process.env.TENANTS_TABLE || 'Tenants';
function canonical(ts, method, path, body) {
    const hash = crypto_1.default.createHash('sha256').update(body || '').digest('hex');
    return `${ts}\n${method}\n${path}\n${hash}`;
}
async function getTenant(tenantId) {
    const res = await ddb.send(new lib_dynamodb_1.GetCommand({ TableName: TENANTS_TABLE, Key: { pk: `TENANT#${tenantId}` } }));
    return res.Item;
}
async function getSecret(secretArn) {
    const sec = await sm.send(new client_secrets_manager_1.GetSecretValueCommand({ SecretId: secretArn }));
    const raw = sec.SecretString || Buffer.from(sec.SecretBinary || []).toString('utf-8');
    try {
        return JSON.parse(raw).secret || raw;
    }
    catch {
        return raw;
    }
}
const handler = async (event) => {
    // EventBridge invokes with event.detail carrying our payload
    const detail = event.detail || {};
    const tenantId = detail.tenantId;
    if (!tenantId)
        return { ok: true, skip: 'no tenantId' };
    const tenant = await getTenant(tenantId);
    const webhook = tenant?.webhookDefaults;
    if (!webhook?.url || !webhook?.secretArn) {
        // No webhook configured; nothing to do
        return { ok: true, skip: 'no webhook configured' };
    }
    const secret = await getSecret(webhook.secretArn);
    const payload = {
        event: event['detail-type'] || 'verification.updated',
        deliveryId: crypto_1.default.randomUUID(),
        timestamp: new Date().toISOString(),
        data: {
            tenantId,
            verificationId: detail.verificationId,
            status: detail.status,
            decision: detail.decision
        }
    };
    const ts = Math.floor(Date.now() / 1000).toString();
    const body = JSON.stringify(payload);
    const sig = crypto_1.default.createHmac('sha256', secret).update(canonical(ts, 'POST', '/webhooks', body)).digest('hex');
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
    });
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Webhook delivery failed ${res.status}: ${text}`);
    }
    return { ok: true };
};
exports.handler = handler;

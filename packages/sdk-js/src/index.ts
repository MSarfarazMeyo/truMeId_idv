import crypto from 'crypto';

export interface ClientOptions {
  baseUrl: string;
  tenantId: string;
  keyId: string;
  secret: string;
  fetchImpl?: typeof fetch;
}

export class TruMeIdClient {
  private baseUrl: string;
  private tenantId: string;
  private keyId: string;
  private secret: string;
  private f: typeof fetch;
  constructor(opts: ClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.tenantId = opts.tenantId;
    this.keyId = opts.keyId;
    this.secret = opts.secret;
    this.f = opts.fetchImpl || fetch;
  }
  private sign(ts: string, method: string, path: string, body: string) {
    const hash = crypto.createHash('sha256').update(body || '').digest('hex');
    const canonical = `${ts}\n${method}\n${path}\n${hash}`;
    return crypto.createHmac('sha256', this.secret).update(canonical).digest('hex');
  }
  private async req(method: string, path: string, body?: any, idempotencyKey?: string) {
    const ts = Math.floor(Date.now()/1000).toString();
    const json = body ? JSON.stringify(body) : '';
    const sig = this.sign(ts, method.toUpperCase(), path, json);
    const res = await this.f(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-tenant-id': this.tenantId,
        'authorization': `Bearer keyId=${this.keyId}, signature=${sig}, ts=${ts}`,
        ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {})
      },
      body: json || undefined
    } as any);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  createVerification(payload: any, idemKey: string) { return this.req('POST', '/v1/verifications', payload, idemKey); }
  attachLiveness(id: string, livenessResultId: string, idemKey: string) {
    return this.req('POST', `/v1/verifications/${id}/events/liveness`, { livenessResultId }, idemKey);
  }
  confirm(id: string, idemKey: string) { return this.req('POST', `/v1/verifications/${id}:confirm`, {}, idemKey); }
  getVerification(id: string) { return this.req('GET', `/v1/verifications/${id}`); }
}

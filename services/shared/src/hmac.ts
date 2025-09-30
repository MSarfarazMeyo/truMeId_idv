import crypto from 'crypto';

export function canonicalString(ts: string, method: string, path: string, body: string) {
  const hash = crypto.createHash('sha256').update(body || '').digest('hex');
  return `${ts}\n${method.toUpperCase()}\n${path}\n${hash}`;
}

export function verifySignature({ ts, method, path, body, secret, signature }: {
  ts: string; method: string; path: string; body: string; secret: string; signature: string;
}) {
  const canonical = canonicalString(ts, method, path, body);
  const expected = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature || '', 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

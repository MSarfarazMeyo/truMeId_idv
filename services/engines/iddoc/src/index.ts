import { GetSecretValueCommand, SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import type { Readable } from "stream";

export interface IdDocNormalize {
  idNumber?: string;
  firstName?: string;
  lastName?: string;
  dob?: string;      // ISO date
  expiry?: string;   // ISO date
  country?: string;  // ISO-3166-1 alpha-2
  kind?: 'ID_CARD'|'PASSPORT'|'DRIVERS_LICENSE';
  confidence?: number; // 0..1
  headshotBytes?: Uint8Array; // cropped face extracted by provider
  raw?: any; // raw response stored internally (never returned externally)
}

export interface ValidateIdInput {
  // Either provide bytes OR S3 reference (customer or provider bucket)
  imageBytes?: Uint8Array;
  s3?: { bucket: string; key: string };
  document: { kind: 'ID_CARD'|'PASSPORT'|'DRIVERS_LICENSE'; country?: string };
  tenantId: string;
  correlationId?: string;
}

export class IdDocClient {
  private region = process.env.AWS_REGION || 'us-east-1';
  private secretArn = process.env.IDMISSION_SECRET_ARN || ''; // JSON with { baseUrl, apiKey, customerId }
  private sm = new SecretsManagerClient({});
  private s3 = new S3Client({});

  private async getSecrets() {
    if (!this.secretArn) throw new Error('Missing IDMISSION_SECRET_ARN');
    const sec = await this.sm.send(new GetSecretValueCommand({ SecretId: this.secretArn }));
    const raw = sec.SecretString || Buffer.from(sec.SecretBinary || []).toString('utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed.baseUrl || !parsed.apiKey) throw new Error('Invalid secrets for ID Doc Validate');
    return parsed as { baseUrl: string; apiKey: string; customerId?: string };
  }

  private async loadBytesFromS3(ref: {bucket:string; key:string}) {
    const obj = await this.s3.send(new GetObjectCommand({ Bucket: ref.bucket, Key: ref.key }));
    const stream = obj.Body as Readable;
    const chunks: Buffer[] = [];
    for await (const c of stream) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    return new Uint8Array(Buffer.concat(chunks));
  }

  /**
   * Calls the upstream ID document validation endpoint and normalizes output.
   * This wrapper hides vendor details and returns TruMeID-normalized fields.
   */
  async validateId(input: ValidateIdInput): Promise<IdDocNormalize> {
    const secrets = await this.getSecrets();
    const bytes = input.imageBytes || (input.s3 ? await this.loadBytesFromS3(input.s3) : undefined);
    if (!bytes) throw new Error('No image provided');

    // Build request; vendor expects base64 image (placeholder schema)
    const payload = {
      documentType: input.document.kind,
      country: input.document.country,
      image: Buffer.from(bytes).toString('base64'),
      correlationId: input.correlationId,
      // Additional tuning fields go here
    };

    // Use Node 18+/20 native fetch
    const res = await fetch(`${secrets.baseUrl}/v4/customer/validate-id`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': secrets.apiKey
      },
      body: JSON.stringify(payload)
    } as any);

    if (!res.ok) {
      const txt = await res.text().catch(()=>'');
      const err = new Error(`ID document validation failed: HTTP ${res.status} ${txt}`);
      (err as any).code = 'DOC_VALIDATION_FAILED';
      throw err;
    }

    const data = await res.json();

    // ---- Normalization (adjust mapping to actual provider schema) ----
    const out: IdDocNormalize = {
      idNumber: data?.document?.number || data?.idNumber,
      firstName: data?.person?.firstName || data?.firstName,
      lastName: data?.person?.lastName || data?.lastName,
      dob: data?.person?.dob || data?.dob,
      expiry: data?.document?.expiry || data?.expiry,
      country: input.document.country,
      kind: input.document.kind,
      confidence: typeof data?.quality?.score === 'number' ? data.quality.score : 0.9,
      headshotBytes: data?.face?.imageBase64 ? Buffer.from(data.face.imageBase64, 'base64') : undefined,
      raw: data
    };
    return out;
  }
}

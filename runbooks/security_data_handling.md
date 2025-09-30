# Security & Data Handling

- KMS-SSE for all data stores.
- PII minimization: store pointers/hashes; delete raw images ≤ 24h from provider bucket.
- No vendor/provider identifiers are exposed in external APIs.
- Signed webhooks; idempotent processing; least-privilege IAM.

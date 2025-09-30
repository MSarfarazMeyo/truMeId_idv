# Tenant Onboarding (Customer-Managed S3)

1) Create an IAM Role in customer's account with ExternalId.
2) Trust policy grants our provider account to AssumeRole with ExternalId.
3) Inline policy: s3:GetObject/PutObject to bucket/prefix `kyc/<tenantId>/*`.
4) Provide Role ARN, ExternalId, Bucket, Prefix to TruMeID.

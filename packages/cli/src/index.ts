#!/usr/bin/env node
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { SecretsManagerClient, CreateSecretCommand, PutSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { STSClient, AssumeRoleCommand } from '@aws-sdk/client-sts';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sm = new SecretsManagerClient({});
const sts = new STSClient({});
const s3 = new S3Client({});

const TENANTS_TABLE = process.env.TENANTS_TABLE || process.env.TenantsTable || 'Tenants';

yargs(hideBin(process.argv))
  .command('tenant:create <tenantId> [name]', 'Create a tenant and API key', y => y, async argv => {
    const tenantId = String(argv.tenantId);
    const name = String(argv.name || tenantId);
    const keyId = 'key_' + randomUUID().slice(0, 8);
    const secret = 'sk_' + randomUUID().replace(/-/g, '');
    // store secret in Secrets Manager
    const secName = `trumeid/tenants/${tenantId}/keys/${keyId}`;
    try {
      await sm.send(new CreateSecretCommand({ Name: secName, SecretString: JSON.stringify({ secret }) }));
    } catch (e: any) {
      if (e.name === 'ResourceExistsException') {
        await sm.send(new PutSecretValueCommand({ SecretId: secName, SecretString: JSON.stringify({ secret }) }));
      } else throw e;
    }
    // upsert tenant row
    await ddb.send(new PutCommand({
      TableName: TENANTS_TABLE,
      Item: {
        pk: `TENANT#${tenantId}`, name, status: 'ACTIVE',
        apiKeys: [{ keyId, secretArn: secName, status: 'ACTIVE', createdAt: new Date().toISOString() }],
        createdAt: new Date().toISOString()
      }
    }));
    console.log(JSON.stringify({ tenantId, keyId, secretRef: secName }, null, 2));
  })
  .command('tenant:role:test <roleArn> <externalId> <bucket> <key>', 'Validate customer AssumeRole + S3 access', y => y, async argv => {
    const { roleArn, externalId, bucket, key } = argv as any;
    const { Credentials }: any = await sts.send(new AssumeRoleCommand({
      RoleArn: roleArn, RoleSessionName: 'trumeid-cli-test', ExternalId: externalId, DurationSeconds: 900
    }));
    const client = new S3Client({ credentials: Credentials });
    const payload = Buffer.from('trumeid storage test ' + new Date().toISOString());
    // console.log("bucket", bucket)
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: payload }));
    console.log('PUT OK to s3://%s/%s', bucket, key);
  })
  .demandCommand()
  .help()
  .strict()
  .parse();

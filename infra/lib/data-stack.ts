import { Stack, StackProps, Duration, aws_dynamodb as ddb, aws_s3 as s3 } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class DataStack extends Stack {
  public readonly verifications: ddb.Table;
  public readonly tenants: ddb.Table;
  public readonly audit: ddb.Table;
  public readonly usage: ddb.Table;
  public readonly idem: ddb.Table;
  public readonly providerBucket: s3.Bucket;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
    const tableProps = {
      billingMode: ddb.BillingMode.PAY_PER_REQUEST,
      encryption: ddb.TableEncryption.AWS_MANAGED,
      pointInTimeRecovery: true
    } as const;

    this.verifications = new ddb.Table(this, 'Verifications', {
      partitionKey: { name: 'pk', type: ddb.AttributeType.STRING },
      sortKey: { name: 'sk', type: ddb.AttributeType.STRING },
      ...tableProps
    });
    this.verifications.addGlobalSecondaryIndex({
      indexName: 'gsi1',
      partitionKey: { name: 'gsi1pk', type: ddb.AttributeType.STRING }
    });

    this.tenants = new ddb.Table(this, 'Tenants', {
      partitionKey: { name: 'pk', type: ddb.AttributeType.STRING },
      ...tableProps
    });

    this.audit = new ddb.Table(this, 'Audit', {
      partitionKey: { name: 'pk', type: ddb.AttributeType.STRING },
      sortKey: { name: 'sk', type: ddb.AttributeType.STRING },
      timeToLiveAttribute: 'ttl',
      ...tableProps
    });

    this.usage = new ddb.Table(this, 'Usage', {
      partitionKey: { name: 'pk', type: ddb.AttributeType.STRING },
      ...tableProps
    });

    this.idem = new ddb.Table(this, 'Idempotency', {
      partitionKey: { name: 'pk', type: ddb.AttributeType.STRING },
      timeToLiveAttribute: 'ttl',
      ...tableProps
    });

    this.providerBucket = new s3.Bucket(this, 'ProviderBucket', {
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      lifecycleRules: [{ expiration: Duration.hours(24) }]
    });
  }
}

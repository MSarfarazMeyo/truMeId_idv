import { Stack, StackProps, Duration, aws_events as events, aws_events_targets as targets, aws_lambda as lambda, aws_sqs as sqs, aws_iam as iam } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class ObservabilityStack extends Stack {
  public readonly webhookFn: lambda.Function;
  constructor(scope: Construct, id: string, props: StackProps & { tenantsTableName?: string; tenantsTableArn?: string }) {
    super(scope, id, props);
    const dlq = new sqs.Queue(this, 'WebhookDLQ', { retentionPeriod: Duration.days(14) });
    this.webhookFn = new lambda.Function(this, 'WebhookDispatcher', {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 512,
      timeout: Duration.seconds(30),
      code: lambda.Code.fromAsset('../services/webhooks/dist'),
      handler: 'src/dispatcher.handler',
      environment: {
        TENANTS_TABLE: props.tenantsTableName || ''
      }
    });
    this.webhookFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ['dynamodb:GetItem'],
      resources: [props.tenantsTableArn || '*']
    }));
    this.webhookFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ['secretsmanager:GetSecretValue'],
      resources: ['*']
    }));
    const rule = new events.Rule(this, 'VerificationUpdatedRule', {
      eventPattern: { source: ['trumeid.verification'], detailType: ['verification.updated'] }
    });
    rule.addTarget(new targets.LambdaFunction(this.webhookFn, {
      deadLetterQueue: dlq,
      retryAttempts: 6,
      maxEventAge: Duration.hours(12)
    }));
  }
}
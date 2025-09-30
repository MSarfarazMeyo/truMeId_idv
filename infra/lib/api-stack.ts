import * as cdk from 'aws-cdk-lib';
import { Stack, StackProps, aws_apigateway as apigw, aws_lambda as lambda, aws_iam as iam } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { DataStack } from './data-stack';
import { NetworkingStack } from './networking-stack';
import { ObservabilityStack } from './observability-stack';
import { WorkflowStack } from './workflow-stack';

interface ApiProps extends StackProps {
  dataStack: DataStack;
  networkingStack: NetworkingStack;
  observabilityStack: ObservabilityStack;
  workflowStack: WorkflowStack;
}

export class ApiStack extends Stack {
  constructor(scope: Construct, id: string, props: ApiProps) {
    super(scope, id, props);
    const api = new apigw.RestApi(this, 'Api', {
      restApiName: 'TruMeID IDV API',
      deployOptions: { stageName: 'v1' }
    });

    const lambdaDefaults = {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 512,
      timeout: cdk.Duration.seconds(29)
    } as any;

    const mkFn = (name: string) => new lambda.Function(this, name, {
      ...lambdaDefaults,
      code: lambda.Code.fromAsset('../services/api/dist'),
      handler: `index.${name}`
    });

    const create = mkFn('createVerification');
    const attach = mkFn('attachLiveness');
    const confirm = mkFn('confirmVerification');
    const get = mkFn('getVerification');

    props.dataStack.verifications.grantReadWriteData(create);
    props.dataStack.verifications.grantReadWriteData(attach);
    props.dataStack.verifications.grantReadWriteData(confirm);
    props.dataStack.verifications.grantReadData(get);

    const verifs = api.root.addResource('verifications');

    const byId = verifs.addResource('{id}');
    byId.addMethod('GET', new apigw.LambdaIntegration(get));

    const events = byId.addResource('events').addResource('liveness');
    events.addMethod('POST', new apigw.LambdaIntegration(attach));

    const confirmRes = byId.addResource('confirm'); // REUSE byId
    confirmRes.addMethod('POST', new apigw.LambdaIntegration(confirm));


  }
}


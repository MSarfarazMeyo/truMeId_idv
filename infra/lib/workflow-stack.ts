import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { aws_lambda as lambda, aws_iam as iam, aws_stepfunctions as sfn } from 'aws-cdk-lib';
import * as fs from 'fs';
import * as path from 'path';
import { DataStack } from './data-stack';

export class WorkflowStack extends cdk.Stack {
  public readonly stateMachine: sfn.CfnStateMachine;
  public readonly handlers: Record<string, lambda.Function>;
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const lambdaDefaults = {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: 512,
      timeout: cdk.Duration.seconds(60),
      code: lambda.Code.fromAsset('../services/workflow/dist')
    };

    const validateId = new lambda.Function(this, 'ValidateIdHandler', { ...lambdaDefaults, handler: 'handlers/validateId.handler' });
    const fetchLiveness = new lambda.Function(this, 'FetchLivenessHandler', { ...lambdaDefaults, handler: 'handlers/fetchLiveness.handler' });
    const faceCompare = new lambda.Function(this, 'FaceCompareHandler', { ...lambdaDefaults, handler: 'handlers/faceCompare.handler' });
    const policyDecision = new lambda.Function(this, 'PolicyDecisionHandler', { ...lambdaDefaults, handler: 'handlers/policyDecision.handler' });
    const persistAndEmit = new lambda.Function(this, 'PersistAndEmitHandler', { ...lambdaDefaults, handler: 'handlers/persistAndEmit.handler', environment: { VERIFICATIONS_TABLE: process.env.VERIFICATIONS_TABLE || '' } });

    // Allow these handlers to call Rekognition/Secrets/S3/etc as needed later via IAM attach outside (kept minimal here).

    const aslPath = path.join(__dirname, '../../services/workflow/definition.asl.json');
    const asl = fs.readFileSync(aslPath, 'utf-8');

    // Pass IAM role for state machine
    const sfnRole = new iam.Role(this, 'StateMachineRole', {
      assumedBy: new iam.ServicePrincipal('states.amazonaws.com')
    });

    // Allow Step Functions to invoke our handlers
    [validateId, fetchLiveness, faceCompare, policyDecision, persistAndEmit].forEach(fn => {
      fn.grantInvoke(sfnRole);
    });

    this.stateMachine = new sfn.CfnStateMachine(this, 'VerificationStateMachine', {
      definitionString: asl,
      roleArn: sfnRole.roleArn,
      stateMachineType: 'STANDARD',
      stateMachineName: 'TruMeID-Verification'
    });

    this.handlers = {
      validateId, fetchLiveness, faceCompare, policyDecision, persistAndEmit
    } as any;
  }
}

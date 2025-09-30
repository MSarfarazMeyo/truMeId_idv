#!/usr/bin/env node
import 'dotenv/config';
import * as cdk from 'aws-cdk-lib';
import { ApiStack } from '../lib/api-stack';
import { DataStack } from '../lib/data-stack';
import { NetworkingStack } from '../lib/networking-stack';
import { ObservabilityStack } from '../lib/observability-stack';
import { WorkflowStack } from '../lib/workflow-stack';

const app = new cdk.App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION };

const networking = new NetworkingStack(app, 'TruMeID-Networking', { env });
const data = new DataStack(app, 'TruMeID-Data', { env });
const observability = new ObservabilityStack(app, 'TruMeID-Observability', { env, tenantsTableName: data.tenants.tableName, tenantsTableArn: data.tenants.tableArn });
const workflow = new WorkflowStack(app, 'TruMeID-Workflow', { env });
new ApiStack(app, 'TruMeID-Api', { env, dataStack: data, networkingStack: networking, observabilityStack: observability, workflowStack: workflow });


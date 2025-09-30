import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const evb = new EventBridgeClient({});
const VERIFICATIONS_TABLE = process.env.VERIFICATIONS_TABLE || 'Verifications';

export const handler = async (event:any) => {
  const now = new Date().toISOString();
  const tenantId = event.tenantId;
  const verifId = event.verificationId;

  const status =
    event.decision?.outcome === 'PASS' ? 'PASSED' :
    (event.decision?.outcome === 'FAIL' ? 'FAILED' : 'REVIEW');

  const item = {
    pk: `TENANT#${tenantId}`,
    sk: `VERIF#${verifId}`,
    gsi1pk: `VERIF#${verifId}`,
    status,
    document: {
      kind: event.doc?.kind,
      country: event.doc?.country,
      summary: {
        idNumber: event.doc?.idNumber,
        firstName: event.doc?.firstName,
        lastName: event.doc?.lastName,
        dob: event.doc?.dob,
        expiry: event.doc?.expiry,
        confidence: event.doc?.confidence
      }
    },
    liveness: { score: event.liveness?.score },
    faceCompare: { similarity: event.faceCompare?.similarity },
    decision: event.decision,
    createdAt: event.createdAt || now,
    updatedAt: now
  };

  await ddb.send(new PutCommand({ TableName: VERIFICATIONS_TABLE, Item: item }));

  // Emit verification.updated event
  await evb.send(new PutEventsCommand({
    Entries: [{
      Source: 'trumeid.verification',
      DetailType: 'verification.updated',
      Detail: JSON.stringify({
        tenantId,
        verificationId: verifId,
        status,
        decision: event.decision
      })
    }]
  }));

  return { ...event, persisted: true };
};

import { APIGatewayProxyHandlerV2 } from 'aws-lambda';

export const handler: APIGatewayProxyHandlerV2 = async (event: any) => {
  const id = event.pathParameters?.id;
  const body = event.body ? JSON.parse(event.body) : {};
  // TODO: persist livenessResultId against verification record
  const resp = { verificationId: id, status: 'CREATED', liveness: { resultId: body.livenessResultId } };
  return { statusCode: 202, headers: { 'content-type': 'application/json' }, body: JSON.stringify(resp) };
};

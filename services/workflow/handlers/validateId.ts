import { IdDocClient } from "@trumeid/engine-iddoc";
export const handler = async (event:any) => {
  const client = new IdDocClient();
  const doc = await client.validateId({
    document: { kind: event.document?.kind || 'ID_CARD', country: event.document?.country },
    tenantId: event.tenantId,
    s3: event.image?.s3
  });
  return { ...event, doc };
};

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const engine_iddoc_1 = require("@trumeid/engine-iddoc");
const handler = async (event) => {
    const client = new engine_iddoc_1.IdDocClient();
    const doc = await client.validateId({
        document: { kind: event.document?.kind || 'ID_CARD', country: event.document?.country },
        tenantId: event.tenantId,
        s3: event.image?.s3
    });
    return { ...event, doc };
};
exports.handler = handler;

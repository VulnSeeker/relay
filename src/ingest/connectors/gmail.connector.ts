import { registerConnector, type Connector } from "../connector.registry.js";
export const gmailConnector: Connector = {
  provider: "gmail",
  async pull(_orgId, _cursor) {
    // TODO: use Integration.encryptedTokens to call Gmail API.
    // Return { messages: [NormalizedMessage], nextCursor }
    return { messages: [], nextCursor: null };
  },
};
registerConnector(gmailConnector);

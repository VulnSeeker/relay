import { Channel } from "@prisma/client";
import { registerConnector, type Connector } from "../connector.registry.js";
export const manualConnector: Connector = {
  provider: "manual",
  async pull() { return { messages: [], nextCursor: null }; },
};
registerConnector(manualConnector);

export function manualMessage(body: string): import("../normalizer.js").NormalizedMessage {
  return {
    channel: Channel.MANUAL,
    externalId: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    body,
    participants: [{ name: "Unknown", role: "external" }],
    sentAt: new Date(),
  };
}

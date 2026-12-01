import { logger } from "../core/logger.js";
import { inapp } from "./channels/inapp.js";
import { email } from "./channels/email.js";
import { slack } from "./channels/slack.js";

const channels = [inapp, email, slack];
export async function notify(orgId: string, kind: string, data: Record<string, unknown>) {
  await Promise.allSettled(channels.map((ch) => ch.send(orgId, kind, data)));
  logger.info("notify.sent", { orgId, kind });
}
export interface NotifyChannel { send(orgId: string, kind: string, data: Record<string, unknown>): Promise<void>; }

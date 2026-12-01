import type { NotifyChannel } from "../notifier.js";
import { logger } from "../../core/logger.js";
export const inapp: NotifyChannel = {
  async send(orgId, kind, data) { logger.info("inapp.push", { orgId, kind, data }); },
};

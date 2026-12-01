import type { NotifyChannel } from "../notifier.js";
import { logger } from "../../core/logger.js";

const WEBHOOK = process.env.SLACK_WEBHOOK_URL;

export const slack: NotifyChannel = {
  async send(orgId, kind, data) {
    if (!WEBHOOK) {
      logger.warn("slack.no_webhook", { orgId, kind });
      return;
    }
    const res = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `*[Relay]* ${kind}\n\`\`\`${JSON.stringify(data, null, 2)}\`\`\``,
      }),
    });
    if (!res.ok) {
      logger.error("slack.failed", { status: res.status, orgId, kind });
    }
  },
};

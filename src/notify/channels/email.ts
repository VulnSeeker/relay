import type { NotifyChannel } from "../notifier.js";
import { logger } from "../../core/logger.js";

const KEY = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM ?? "relay@example.com";

export const email: NotifyChannel = {
  async send(orgId, kind, data) {
    if (!KEY) {
      logger.warn("email.no_key", { orgId, kind });
      return;
    }
    const to = (data.to as string[] | undefined) ?? [];
    if (to.length === 0) {
      logger.warn("email.no_recipients", { orgId, kind });
      return;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to,
        subject: `[Relay] ${kind.replace(/_/g, " ")}`,
        text: JSON.stringify(data, null, 2),
      }),
    });
    if (!res.ok) {
      logger.error("email.failed", { status: res.status, orgId, kind });
    }
  },
};

import { prisma } from "../db.js";
import { transition } from "../audit/audit.service.js";
import { logger } from "../core/logger.js";

/** Sweep overdue commitments; call from cron/worker. */
export async function sweepOverdue() {
  const now = new Date();
  const due = await prisma.commitment.findMany({
    where: { status: "ACTIVE", dueAt: { lt: now } },
    select: { id: true, organizationId: true },
  });
  for (const c of due) {
    try { await transition(c.id, "OVERDUE", undefined, { swept: now.toISOString() }); }
    catch (e) { logger.warn("verify.overdue_skip", { id: c.id }); }
  }
  return due.length;
}

/** Heuristic fulfillment check on a new message against open commitments in the same thread. */
export async function tryAutoFulfill(messageId: string) {
  const msg = await prisma.message.findUnique({ where: { id: messageId } });
  if (!msg?.threadId) return 0;
  const text = msg.body.toLowerCase();
  const candidates = await prisma.commitment.findMany({
    where: { status: "ACTIVE", sourceMessage: { threadId: msg.threadId } },
  });
  let n = 0;
  for (const c of candidates) {
    const keyword = (c.object ?? c.action).split(/\s+/)[0].toLowerCase();
    if (keyword && text.includes(keyword) && /(done|sent|attached|processed|complete)/.test(text)) {
      await transition(c.id, "FULFILLED", undefined, { via: "auto", messageId });
      n++;
    }
  }
  return n;
}

import { prisma } from "../db.js";
import { transition } from "../audit/audit.service.js";
import { logger } from "../core/logger.js";

export async function sweepOverdue() {
  const now = new Date();
  const due = await prisma.commitment.findMany({
    where: { status: "ACTIVE", dueAt: { lt: now } },
    select: { id: true, organizationId: true },
  });

  for (const c of due) {
    try {
      await transition(c.id, c.organizationId, "OVERDUE", undefined, {
        swept: now.toISOString(),
      });
    } catch (e) {
      logger.warn("verify.overdue_skip", { id: c.id, e: String(e) });
    }
  }
  return due.length;
}

export async function tryAutoFulfill(messageId: string) {
  const msg = await prisma.message.findUnique({ where: { id: messageId } });
  if (!msg?.threadId) return 0;

  const text = msg.body.toLowerCase();
  const candidates = await prisma.commitment.findMany({
    where: { status: "ACTIVE", sourceMessage: { threadId: msg.threadId } },
    select: { id: true, organizationId: true, action: true, object: true },
  });

  let n = 0;
  for (const c of candidates) {
    const keyword = (c.object ?? c.action).split(/\s+/)[0].toLowerCase();
    if (!keyword) continue;
    const fulfills =
      text.includes(keyword) && /(done|sent|attached|processed|complete)/.test(text);
    if (!fulfills) continue;
    await transition(c.id, c.organizationId, "FULFILLED", undefined, {
      via: "auto",
      messageId,
    });
    n++;
  }
  return n;
}

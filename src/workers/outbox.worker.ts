import { prisma } from "../db.js";
import { scheduleForCommitment, cancelForCommitment } from "../reminders/scheduler.js";
import { logger } from "../core/logger.js";

type Payload = { commitmentId: string; organizationId: string; from: string; to: string };

const HANDLERS: Record<string, (p: Payload) => Promise<void>> = {
  "commitment.changed": async (p) => {
    if (p.to === "ACTIVE") {
      await scheduleForCommitment(p.commitmentId, p.organizationId);
    }
    if (["FULFILLED", "CANCELLED", "DISMISSED"].includes(p.to)) {
      await cancelForCommitment(p.commitmentId);
    }
  },
};

export async function drainOutbox() {
  const batch = await prisma.outboxEvent.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  for (const evt of batch) {
    const claimed = await prisma.outboxEvent.updateMany({
      where: { id: evt.id, status: "PENDING" },
      data: { status: "PROCESSING", attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;

    try {
      const handler = HANDLERS[evt.topic];
      if (!handler) throw new Error(`no handler for topic ${evt.topic}`);
      await handler(evt.payload as Payload);
      await prisma.outboxEvent.update({ where: { id: evt.id }, data: { status: "SENT" } });
    } catch (e) {
      const failed = evt.attempts + 1 >= 5;
      await prisma.outboxEvent.update({
        where: { id: evt.id },
        data: { status: failed ? "FAILED" : "PENDING", lastError: String(e) },
      });
      if (failed) logger.error("outbox.dlq", { id: evt.id, topic: evt.topic, error: String(e) });
    }
  }
}

import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { notify } from "../notify/notifier.js";
import { logger } from "../core/logger.js";

export const redis = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
export const reminderQueue = new Queue("reminders", { connection: redis });

export async function scheduleForCommitment(commitmentId: string, organizationId: string) {
  const c = await prisma.commitment.findFirst({ where: { id: commitmentId, organizationId } });
  if (!c || !c.dueAt) return;
  const fireAt = new Date(c.dueAt.getTime() - 24 * 3600_000);
  if (fireAt.getTime() <= Date.now()) return;

  await reminderQueue.add(
    "due-soon",
    { commitmentId, organizationId },
    {
      jobId: `rem-${commitmentId}-due-soon`,
      delay: fireAt.getTime() - Date.now(),
      removeOnComplete: true,
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
    },
  );
}

export async function cancelForCommitment(commitmentId: string) {
  await reminderQueue.remove(`rem-${commitmentId}-due-soon`);
}

/** Called by the worker when a scheduled job fires. */
export async function fireReminder(commitmentId: string, organizationId: string) {
  const c = await prisma.commitment.findFirst({ where: { id: commitmentId, organizationId } });
  if (!c) return;
  // Guard against late jobs — the commitment may already be closed.
  if (c.status === "FULFILLED" || c.status === "CANCELLED" || c.status === "DISMISSED") return;

  await prisma.reminder.create({
    data: {
      commitmentId,
      scheduledAt: new Date(),
      sentAt: new Date(),
      escalationLevel: 1,
    },
  });

  await prisma.commitmentEvent.create({
    data: { commitmentId, type: "REMINDER_SENT", payload: { level: 1 } },
  });

  await notify(organizationId, "commitment.due_soon", { commitmentId });

  if (c.dueAt && c.dueAt < new Date()) {
    await prisma.commitmentEvent.create({
      data: { commitmentId, type: "ESCALATED", payload: { level: 2 } },
    });
    await notify(organizationId, "commitment.escalated", { commitmentId });
    logger.warn("reminder.escalated", { commitmentId });
  }
}

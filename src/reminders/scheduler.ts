import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { transition } from "../audit/audit.service.js";
import { notify } from "../notify/notifier.js";
import { logger } from "../core/logger.js";

export const redis = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
export const reminderQueue = new Queue("reminders", { connection: redis });

export async function scheduleForCommitment(commitmentId: string) {
  const c = await prisma.commitment.findUnique({ where: { id: commitmentId } });
  if (!c || !c.dueAt) return;
  const at = new Date(c.dueAt.getTime() - 24 * 3600_000);
  if (at < new Date()) return;
  await reminderQueue.add("due-soon", { commitmentId }, { delay: at.getTime() - Date.now(), removeOnComplete: true });
}

/** Called by worker. Sends reminder + escalates if overdue. */
export async function fireReminder(commitmentId: string) {
  const c = await prisma.commitment.findUniqueOrThrow({ where: { id: commitmentId } });
  await prisma.reminder.create({ data: { commitmentId, scheduledAt: new Date(), sentAt: new Date(), escalationLevel: 1 } });
  await notify(c.organizationId, "commitment.due_soon", { commitmentId });
  await prisma.commitmentEvent.create({ data: { commitmentId, type: "REMINDER_SENT", payload: { level: 1 } } });
  if (c.dueAt && c.dueAt < new Date()) {
    await prisma.commitmentEvent.create({ data: { commitmentId, type: "ESCALATED", payload: { level: 2 } } });
    await notify(c.organizationId, "commitment.escalated", { commitmentId });
    logger.warn("reminder.escalated", { commitmentId });
  }
}

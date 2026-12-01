import { Worker } from "bullmq";
import { redis, fireReminder } from "../reminders/scheduler.js";
import { sweepOverdue } from "../verification/verifier.js";
import { logger } from "../core/logger.js";

new Worker("reminders", async (job) => {
  if (job.name === "due-soon") await fireReminder(job.data.commitmentId);
}, { connection: redis });

setInterval(() => sweepOverdue().catch((e) => logger.error("sweep.fail", { e: String(e) })), 60_000);
logger.info("reminders.worker.started");

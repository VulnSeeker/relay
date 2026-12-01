import { Worker } from "bullmq";
import { redis, fireReminder } from "../reminders/scheduler.js";
import { sweepOverdue } from "../verification/verifier.js";
import { drainOutbox } from "./outbox.worker.js";
import { logger } from "../core/logger.js";

new Worker(
  "reminders",
  async (job) => {
    if (job.name === "due-soon") {
      const { commitmentId, organizationId } = job.data;
      await fireReminder(commitmentId, organizationId);
    }
  },
  { connection: redis },
);

setInterval(
  () => drainOutbox().catch((e) => logger.error("outbox.loop_fail", { e: String(e) })),
  2_000,
);

setInterval(
  () => sweepOverdue().catch((e) => logger.error("sweep.fail", { e: String(e) })),
  60_000,
);

logger.info("workers.started");

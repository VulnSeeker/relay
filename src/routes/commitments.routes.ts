import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { prisma } from "../db.js";
import { transition, timeline } from "../audit/audit.service.js";
import { scheduleForCommitment } from "../reminders/scheduler.js";
export const commitmentsRouter = Router(); commitmentsRouter.use(authenticate);

commitmentsRouter.get("/", async (req, res, next) => {
  try {
    const rows = await prisma.commitment.findMany({
      where: { organizationId: auth(req).organizationId },
      orderBy: { dueAt: "asc" }, take: 500,
    });
    res.json(rows);
  } catch (e) { next(e); }
});
commitmentsRouter.get("/:id/timeline", async (req, res, next) => {
  try { res.json(await timeline(req.params.id)); } catch (e) { next(e); }
});
commitmentsRouter.post("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body as { status: any };
    const out = await transition(req.params.id, status, auth(req).userId, { via: "api" });
    await scheduleForCommitment(req.params.id);
    res.json(out);
  } catch (e) { next(e); }
});

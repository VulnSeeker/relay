import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { prisma } from "../db.js";
import { transition, timeline } from "../audit/audit.service.js";
import { AppError } from "../core/errors.js";

export const commitmentsRouter = Router();
commitmentsRouter.use(authenticate);

commitmentsRouter.get("/", async (req, res, next) => {
  try {
    const { organizationId } = auth(req);
    const rows = await prisma.commitment.findMany({
      where: { organizationId },
      orderBy: { dueAt: "asc" },
      take: 500,
    });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

commitmentsRouter.get("/:id/timeline", async (req, res, next) => {
  try {
    const { organizationId } = auth(req);
    const c = await prisma.commitment.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!c) throw new AppError("NOT_FOUND", "commitment not found", 404);
    res.json(await timeline(req.params.id));
  } catch (e) {
    next(e);
  }
});

commitmentsRouter.post("/:id/status", async (req, res, next) => {
  try {
    const { userId, organizationId } = auth(req);
    const { status } = req.body as { status: any };
    // Transition writes the outbox event; the worker schedules/cancels reminders.
    const out = await transition(req.params.id, organizationId, status, userId, { via: "api" });
    res.json(out);
  } catch (e) {
    next(e);
  }
});

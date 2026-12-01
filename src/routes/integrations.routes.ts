import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { prisma } from "../db.js";
export const integrationsRouter = Router(); integrationsRouter.use(authenticate);
integrationsRouter.get("/", async (req, res, next) => {
  try {
    const rows = await prisma.integration.findMany({ where: { organizationId: auth(req).organizationId }, select: { provider: true, status: true } });
    res.json(rows);
  } catch (e) { next(e); }
});

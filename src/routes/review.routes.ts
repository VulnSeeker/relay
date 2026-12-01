import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { listProposed, approve, dismiss } from "../review/review.service.js";

export const reviewRouter = Router();
reviewRouter.use(authenticate);

reviewRouter.get("/", async (req, res, next) => {
  try {
    const { organizationId } = auth(req);
    res.json(await listProposed(organizationId));
  } catch (e) {
    next(e);
  }
});

reviewRouter.post("/:id/approve", async (req, res, next) => {
  try {
    const { userId, organizationId } = auth(req);
    res.json(await approve(req.params.id, organizationId, userId));
  } catch (e) {
    next(e);
  }
});

reviewRouter.post("/:id/dismiss", async (req, res, next) => {
  try {
    const { userId, organizationId } = auth(req);
    res.json(await dismiss(req.params.id, organizationId, userId));
  } catch (e) {
    next(e);
  }
});

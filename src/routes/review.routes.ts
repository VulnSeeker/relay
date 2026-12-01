import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { listProposed, approve, dismiss } from "../review/review.service.js";
export const reviewRouter = Router(); reviewRouter.use(authenticate);
reviewRouter.get("/", async (req, res, next) => {
  try { res.json(await listProposed(auth(req).organizationId)); } catch (e) { next(e); }
});
reviewRouter.post("/:id/approve", async (req, res, next) => {
  try { res.json(await approve(req.params.id, auth(req).userId)); } catch (e) { next(e); }
});
reviewRouter.post("/:id/dismiss", async (req, res, next) => {
  try { res.json(await dismiss(req.params.id, auth(req).userId)); } catch (e) { next(e); }
});

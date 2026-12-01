import { Router } from "express";
import { authenticate, auth } from "../auth/middleware.js";
import { overview, recurringDelays } from "../analytics/analytics.service.js";
export const analyticsRouter = Router(); analyticsRouter.use(authenticate);
analyticsRouter.get("/overview", async (req, res, next) => { try { res.json(await overview(auth(req).organizationId)); } catch (e) { next(e); } });
analyticsRouter.get("/recurring-delays", async (req, res, next) => { try { res.json(await recurringDelays(auth(req).organizationId)); } catch (e) { next(e); } });

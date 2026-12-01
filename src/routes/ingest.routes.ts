import { Router } from "express";
import { z } from "zod";
import { authenticate, auth } from "../auth/middleware.js";
import { manualMessage } from "../ingest/connectors/manual.connector.js";
import { ingestAndExtract } from "../extraction/extractor.js";

export const ingestRouter = Router();
ingestRouter.use(authenticate);

ingestRouter.post("/manual", async (req, res, next) => {
  try {
    const { body } = z.object({ body: z.string().min(1) }).parse(req.body);
    const msg = manualMessage(body);
    const out = await ingestAndExtract(auth(req).organizationId, msg);
    res.json({ messageId: out.message.id, proposed: out.proposed.length });
  } catch (e) { next(e); }
});

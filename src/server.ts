import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { logger } from "./core/logger.js";
import { AppError } from "./core/errors.js";
import { authRouter } from "./routes/auth.routes.js";
import { ingestRouter } from "./routes/ingest.routes.js";
import { reviewRouter } from "./routes/review.routes.js";
import { commitmentsRouter } from "./routes/commitments.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { integrationsRouter } from "./routes/integrations.routes.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/ingest", ingestRouter);
app.use("/api/review", reviewRouter);
app.use("/api/commitments", commitmentsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/integrations", integrationsRouter);

app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ code: err.code, message: err.message });
    }
    logger.error("unhandled", { err: String(err) });
    res.status(500).json({ code: "INTERNAL", message: "internal error" });
  },
);

app.listen(config.PORT, () => logger.info("relay.api.listening", { port: config.PORT }));

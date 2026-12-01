import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { AppError } from "../core/errors.js";
import { can } from "./rbac.js";
import type { Role } from "@prisma/client";

export interface AuthedReq extends Request {
  auth?: { userId: string; organizationId: string; role: Role };
}

export async function authenticate(req: AuthedReq, _res: Response, next: NextFunction) {
  try {
    const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    if (!token) throw new AppError("UNAUTHENTICATED", "missing token", 401);
    const { sub } = jwt.verify(token, config.JWT_SECRET) as { sub: string };
    const orgId = String(req.headers["x-org-id"] ?? "");
    if (!orgId) throw new AppError("NO_ORG", "missing x-org-id", 400);
    const m = await prisma.membership.findUnique({
      where: { userId_organizationId: { userId: sub, organizationId: orgId } },
    });
    if (!m) throw new AppError("FORBIDDEN", "not a member", 403);
    req.auth = { userId: sub, organizationId: orgId, role: m.role };
    next();
  } catch (e) { next(e); }
}

export const requireRole = (role: Role) => (req: AuthedReq, _res: Response, next: NextFunction) => {
  if (!req.auth || !can(req.auth.role, role))
    return next(new AppError("FORBIDDEN", "insufficient role", 403));
  next();
};

export const auth = (req: AuthedReq) => req.auth!;

import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { AppError } from "../core/errors.js";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = z
      .object({ email: z.string().email(), password: z.string().min(1) })
      .parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError("INVALID_CREDENTIALS", "invalid credentials", 401);
    }

    const memberships = await prisma.membership.findMany({
      where: { userId: user.id },
      select: { organizationId: true, role: true },
    });
    if (memberships.length === 0) {
      throw new AppError("NO_ORG", "user has no organization", 403);
    }

    const token = jwt.sign({ sub: user.id }, config.JWT_SECRET, { expiresIn: "7d" });
    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
      memberships,
    });
  } catch (e) {
    next(e);
  }
});

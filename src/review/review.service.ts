import { prisma } from "../db.js";
import { transition } from "../audit/audit.service.js";

export const listProposed = (orgId: string) =>
  prisma.commitment.findMany({
    where: { organizationId: orgId, status: "PROPOSED" },
    orderBy: { createdAt: "desc" }, take: 200,
    include: { sourceMessage: true },
  });import { prisma } from "../db.js";
import { transition } from "../audit/audit.service.js";

export const listProposed = (organizationId: string) =>
  prisma.commitment.findMany({
    where: { organizationId, status: "PROPOSED" },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { sourceMessage: true },
  });

export const approve = (id: string, organizationId: string, actorId: string) =>
  transition(id, organizationId, "ACTIVE", actorId, { via: "review" });

export const dismiss = (id: string, organizationId: string, actorId: string) =>
  transition(id, organizationId, "DISMISSED", actorId, { via: "review" });

export const approve = (id: string, actorId: string) => transition(id, "ACTIVE", actorId, { via: "review" });
export const dismiss = (id: string, actorId: string) => transition(id, "DISMISSED", actorId, { via: "review" });

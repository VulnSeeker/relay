import { prisma } from "../db.js";

export async function overview(orgId: string) {
  const [open, overdue, fulfilled, avg] = await Promise.all([
    prisma.commitment.count({ where: { organizationId: orgId, status: { in: ["ACTIVE","OVERDUE"] } } }),
    prisma.commitment.count({ where: { organizationId: orgId, status: "OVERDUE" } }),
    prisma.commitment.count({ where: { organizationId: orgId, status: "FULFILLED" } }),
    prisma.commitment.aggregate({
      where: { organizationId: orgId, status: "FULFILLED", dueAt: { not: null } },
      _avg: { confidence: true },
    }),
  ]);
  const overdueRate = open === 0 ? 0 : overdue / open;
  return { open, overdue, fulfilled, overdueRate, avgConfidence: avg._avg.confidence ?? 0 };
}

export async function recurringDelays(orgId: string) {
  const rows = await prisma.commitment.groupBy({
    by: ["promisorLabel"],
    where: { organizationId: orgId, status: { in: ["OVERDUE","DISPUTED"] } },
    _count: { _all: true },
    orderBy: { _count: { promisorLabel: "desc" } },
    take: 10,
  });
  return rows.map((r) => ({ promisor: r.promisorLabel, overdueCount: r._count._all }));
}

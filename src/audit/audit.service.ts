import { CommitmentStatus } from "@prisma/client";
import { prisma } from "../db.js";
import { assertTransition, eventFor } from "../domain/state-machine.js";

export async function transition(
  commitmentId: string,
  organizationId: string,
  to: CommitmentStatus,
  actorId?: string,
  payload?: Record<string, unknown>,
) {
  return prisma.$transaction(async (tx) => {
    const c = await tx.commitment.findFirstOrThrow({
      where: { id: commitmentId, organizationId },
    });

    assertTransition(c.status, to);

    const updated = await tx.commitment.update({
      where: { id: commitmentId },
      data: { status: to },
    });

    const event = await tx.commitmentEvent.create({
      data: {
        commitmentId,
        type: eventFor(to),
        actorId,
        payload: { from: c.status, to, ...payload },
      },
    });

    // Transactional outbox — side effects (reminders, notify) fire here, atomically.
    await tx.outboxEvent.create({
      data: {
        topic: "commitment.changed",
        payload: { commitmentId, organizationId, from: c.status, to },
      },
    });

    return { updated, event };
  });
}

export const timeline = (commitmentId: string) =>
  prisma.commitmentEvent.findMany({
    where: { commitmentId },
    orderBy: { createdAt: "asc" },
  });

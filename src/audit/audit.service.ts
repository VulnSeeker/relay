import { EventType, CommitmentStatus } from "@prisma/client";
import { prisma } from "../db.js";
import { assertTransition, eventFor } from "../domain/state-machine.js";
import { bus } from "../core/events.js";

export async function transition(commitmentId: string, to: CommitmentStatus, actorId?: string, payload?: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    const c = await tx.commitment.findUniqueOrThrow({ where: { id: commitmentId } });
    assertTransition(c.status, to);
    const updated = await tx.commitment.update({ where: { id: commitmentId }, data: { status: to } });
    const ev = await tx.commitmentEvent.create({
      data: { commitmentId, type: eventFor(to), actorId, payload: { from: c.status, to, ...payload } },
    });
    bus.emit("commitment.changed", { commitmentId, from: c.status, to });
    return { updated, event: ev };
  });
}
export const timeline = (commitmentId: string) =>
  prisma.commitmentEvent.findMany({ where: { commitmentId }, orderBy: { createdAt: "asc" } });

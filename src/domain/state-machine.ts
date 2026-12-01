import { CommitmentStatus, EventType } from "@prisma/client";
import { badRequest } from "../core/errors.js";

const ALLOWED: Record<CommitmentStatus, CommitmentStatus[]> = {
  PROPOSED: ["ACTIVE", "DISMISSED"],
  ACTIVE: ["FULFILLED", "OVERDUE", "DISPUTED", "CANCELLED"],
  OVERDUE: ["FULFILLED", "DISPUTED", "CANCELLED"],
  DISPUTED: ["ACTIVE", "FULFILLED", "DISMISSED"],
  FULFILLED: [],
  DISMISSED: [],
  CANCELLED: [],
};

export function assertTransition(from: CommitmentStatus, to: CommitmentStatus) {
  if (!ALLOWED[from].includes(to)) throw badRequest(`illegal transition ${from} -> ${to}`);
}

export function eventFor(to: CommitmentStatus): EventType {
  switch (to) {
    case "ACTIVE": return "CONFIRMED";
    case "FULFILLED": return "MARKED_FULFILLED";
    case "OVERDUE": return "DEADLINE_PASSED";
    case "DISPUTED": return "DISPUTED";
    case "DISMISSED": return "DISMISSED";
    case "CANCELLED": return "CANCELLED";
    default: return "EDITED";
  }
}

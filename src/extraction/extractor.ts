import { config } from "../config.js";
import { logger } from "../core/logger.js";
import { prisma } from "../db.js";
import type { NormalizedMessage } from "../ingest/normalizer.js";
import { isCandidate } from "./prefilter.js";
import { resolveDueAt } from "./date-resolver.js";
import { openaiProvider } from "../llm/openai.provider.js";
import { transition } from "../audit/audit.service.js";

export async function ingestAndExtract(orgId: string, msg: NormalizedMessage) {
  const message = await prisma.message.upsert({
    where: {
      organizationId_channel_externalId: {
        organizationId: orgId,
        channel: msg.channel,
        externalId: msg.externalId,
      },
    },
    update: {},
    create: {
      organizationId: orgId,
      channel: msg.channel,
      externalId: msg.externalId,
      threadId: msg.threadId,
      permalink: msg.permalink,
      body: msg.body,
      participants: msg.participants,
      sentAt: msg.sentAt,
    },
  });

  if (!isCandidate(msg.body)) return { message, proposed: [] };

  const extracted = await openaiProvider.extractCommitments({
    body: msg.body,
    sentAt: msg.sentAt.toISOString(),
    participants: msg.participants.map((p) => p.name),
  });

  const proposed = [];
  for (const e of extracted) {
    const dueAt = e.dueAt ? new Date(e.dueAt) : resolveDueAt(e.quote, msg.sentAt);
    const autoTrack = e.confidence >= config.CONFIDENCE_THRESHOLD;

    // Always create as PROPOSED. Auto-tracked ones then transition through
    // the ledger so the outbox writes and reminders get scheduled.
    const c = await prisma.commitment.create({
      data: {
        organizationId: orgId,
        promisorLabel: e.promisorLabel,
        promiseeLabel: e.promiseeLabel,
        action: e.action,
        object: e.object ?? null,
        dueAt,
        confidence: e.confidence,
        sourceMessageId: message.id,
        sourceQuote: e.quote,
        status: "PROPOSED",
        events: { create: { type: "CREATED", payload: { autoTrack } } },
      },
    });

    if (autoTrack) {
      await transition(c.id, orgId, "ACTIVE", undefined, { via: "extraction" });
    }

    proposed.push(c);
    logger.info("commitment.proposed", {
      id: c.id,
      confidence: c.confidence,
      autoTrack,
    });
  }

  return { message, proposed };
}

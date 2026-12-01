import OpenAI from "openai";
import { config } from "../config.js";
import { logger } from "../core/logger.js";
import type { LLMProvider, ExtractInput, ExtractedCommitment } from "./provider.js";

const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });

const SYSTEM = `You extract commitments from a single message.
A commitment is a promise by one party to do something by a time.
Return STRICT JSON: {"commitments":[{promisorLabel,promiseeLabel,action,object?,dueAt?,confidence,quote}]}
Rules:
- dueAt must be ISO 8601 or null. Use the message sentAt as "now".
- confidence in [0,1]. Lower when vague.
- quote MUST be the exact substring proving the commitment.
- Omit non-commitments ("we appreciate", "FYI").`;

export const openaiProvider: LLMProvider = {
  async extractCommitments(input: ExtractInput): Promise<ExtractedCommitment[]> {
    const user = JSON.stringify(input);
    const res = await openai.chat.completions.create({
      model: config.LLM_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }],
    });
    const raw = res.choices[0]?.message?.content ?? "{}";
    try {
      const parsed = JSON.parse(raw) as { commitments?: ExtractedCommitment[] };
      return (parsed.commitments ?? []).filter(
        (c) => c.action && typeof c.confidence === "number"
      );
    } catch (e) {
      logger.warn("llm.parse_failed", { raw });
      return [];
    }
  },
};

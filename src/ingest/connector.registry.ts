import type { NormalizedMessage } from "./normalizer.js";
export interface Connector {
  provider: string;
  /** Pull new messages since cursor; return next cursor. */
  pull(orgId: string, cursor: string | null): Promise<{ messages: NormalizedMessage[]; nextCursor: string | null }>;
}
const registry = new Map<string, Connector>();
export const registerConnector = (c: Connector) => registry.set(c.provider, c);
export const getConnector = (p: string) => registry.get(p) ?? null;

import { Channel } from "@prisma/client";
export interface NormalizedMessage {
  channel: Channel; externalId: string; threadId?: string;
  permalink?: string; body: string;
  participants: { name: string; email?: string; phone?: string; role: "internal" | "external" }[];
  sentAt: Date;
}

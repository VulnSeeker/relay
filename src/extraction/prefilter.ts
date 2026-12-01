const PATTERN = /\b(i'?ll|we'?ll|will (send|call|refund|visit|deliver|fix|follow|get back)|tomorrow|next week|by (monday|tuesday|wednesday|thursday|friday|eod)|promise|commit)\b/i;
export const isCandidate = (body: string) => PATTERN.test(body) && body.length < 4000;

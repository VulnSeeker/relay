const DAYS = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
export function resolveDueAt(text: string, now: Date): Date | null {
  const lower = text.toLowerCase();
  if (/\btomorrow\b/.test(lower)) { const d = new Date(now); d.setDate(d.getDate()+1); return d; }
  if (/\btoday\b/.test(lower)) return now;
  const m = lower.match(/\bnext (monday|tuesday|wednesday|thursday|friday)\b/);
  if (m) {
    const target = DAYS.indexOf(m[1]); const d = new Date(now);
    const diff = (target + 7 - d.getDay()) % 7 || 7; d.setDate(d.getDate()+diff); return d;
  }
  return null;
}

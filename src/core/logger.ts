type Level = "debug" | "info" | "warn" | "error";
const emit = (level: Level, msg: string, meta?: Record<string, unknown>) =>
  console[level === "debug" ? "log" : level](
    JSON.stringify({ ts: new Date().toISOString(), level, msg, ...meta })
  );
export const logger = {
  debug: (m: string, x?: Record<string, unknown>) => emit("debug", m, x),
  info:  (m: string, x?: Record<string, unknown>) => emit("info", m, x),
  warn:  (m: string, x?: Record<string, unknown>) => emit("warn", m, x),
  error: (m: string, x?: Record<string, unknown>) => emit("error", m, x),
};

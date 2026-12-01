export class AppError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}
export const notFound = (w: string) => new AppError("NOT_FOUND", `${w} not found`, 404);
export const forbidden = () => new AppError("FORBIDDEN", "forbidden", 403);
export const badRequest = (m: string) => new AppError("BAD_REQUEST", m, 400);

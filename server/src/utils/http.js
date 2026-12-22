export class AppError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message); this.statusCode = statusCode; this.details = details;
  }
}
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function sendList(res, data, total, page, limit) {
  res.json({ success: true, data, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}

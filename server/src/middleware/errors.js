import mongoose from 'mongoose';
export function notFound(req, res) { res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` }); }
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = err.statusCode || 500; let message = err.message || 'Internal server error';
  if (err instanceof mongoose.Error.ValidationError) { status = 400; message = Object.values(err.errors).map(e => e.message).join(', '); }
  if (err instanceof mongoose.Error.CastError) { status = 400; message = 'Invalid resource identifier'; }
  if (err.code === 11000) { status = 409; message = 'A record with these unique values already exists'; }
  if (process.env.NODE_ENV === 'production' && status === 500) message = 'An unexpected server error occurred';
  res.status(status).json({ success: false, message, ...(err.details ? { details: err.details } : {}) });
}

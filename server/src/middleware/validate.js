import { AppError } from '../utils/http.js';
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
  if (!result.success) return next(new AppError('Request validation failed', 400, result.error.issues.map(i => ({ path: i.path.join('.'), message: i.message }))));
  req.validated = result.data;
  req.body = result.data.body;
  next();
};

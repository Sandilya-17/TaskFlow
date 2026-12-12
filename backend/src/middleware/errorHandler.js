const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ success: false, error: "Invalid JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ success: false, error: "Request too large" });
  if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ success: false, error: "File too large" });
  // Zod validation errors
  if (err.name === 'ZodError' || err.issues) {
    const issues = err.issues || err.flatten?.().fieldErrors?.['__all__'] || [];
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: err.issues?.map(i => ({
        field: (i.path || []).join('.') || 'body',
        message: i.message,
      })) || err.errors || [],
    });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      error: `${field} already exists`,
    });
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: Object.values(err.errors).map(e => ({ field: e.path, message: e.message })),
    });
  }

  // Mongoose cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, error: 'Token expired' });
  }

  // Generic
  const status = err.statusCode || err.status || 500;
  const message = status >= 500 ? 'Internal server error' : (err.message || 'Request failed');

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({ success: false, error: message });
};

module.exports = errorHandler;
const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

const notFoundHandler = (req, res, next) => {
  next(
    new AppError(
      `Route ${req.method} ${req.originalUrl} not found`,
      404,
      'ROUTE_NOT_FOUND'
    )
  );
};

const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError || err?.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    const details = issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      error: {
        code: 'VALIDATION_ERROR',
        details,
      },
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body',
      error: {
        code: 'INVALID_JSON',
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: {
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Resource already exists',
      error: {
        code: 'DUPLICATE_RESOURCE',
      },
    });
  }

  if (err.code === '22P02' || err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Invalid database input',
      error: {
        code: 'INVALID_INPUT',
      },
    });
  }

  if (
    err.code === 'ECONNREFUSED' ||
    err.code === 'ENOTFOUND' ||
    err.code === '57P01'
  ) {
    return res.status(500).json({
      success: false,
      message: 'Database service unavailable',
      error: {
        code: 'DATABASE_ERROR',
      },
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err.message);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: {
      code: 'INTERNAL_SERVER_ERROR',
    },
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};


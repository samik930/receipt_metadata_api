const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Authentication token is required', 401, 'AUTH_TOKEN_MISSING')
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError('Authentication token is required', 401, 'AUTH_TOKEN_MISSING')
    );
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded || !decoded.sub) {
      return next(
        new AppError('Invalid authentication token', 401, 'AUTH_TOKEN_INVALID')
      );
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(
        new AppError('Authentication token has expired', 401, 'AUTH_TOKEN_EXPIRED')
      );
    }
    return next(
      new AppError('Invalid authentication token', 401, 'AUTH_TOKEN_INVALID')
    );
  }
};

module.exports = {
  authenticate,
};


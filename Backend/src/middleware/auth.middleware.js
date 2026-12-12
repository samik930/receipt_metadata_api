const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const parseCookie = (cookieHeader, name) => {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const [rawKey, ...rawVal] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rawVal.join('='));
    }
  }
  return null;
};

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    token = parseCookie(req.headers.cookie, 'auth_token');
  }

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


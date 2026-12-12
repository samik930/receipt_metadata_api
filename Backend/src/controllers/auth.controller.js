const authService = require('../services/auth.service');
const userRepository = require('../repositories/user.repository');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');

const COOKIE_NAME = 'auth_token';

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: env.nodeEnv === 'production',
  path: '/',
  maxAge: 24 * 60 * 60 * 1000,
});

const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);

  res.cookie(COOKIE_NAME, result.token, getCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  const { maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(COOKIE_NAME, clearOptions);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: null,
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await userRepository.findById(req.user.id);

  res.status(200).json({
    success: true,
    message: 'Authenticated user retrieved successfully',
    data: {
      user,
    },
  });
});

module.exports = {
  register,
  login,
  logout,
  me,
};


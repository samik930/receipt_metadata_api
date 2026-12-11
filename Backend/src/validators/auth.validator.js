const { z } = require('zod');

const registerSchema = z.object({
  body: z
    .object({
      name: z
        .string({ required_error: 'Name is required' })
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name must not exceed 100 characters'),
      email: z
        .string({ required_error: 'Email is required' })
        .trim()
        .email('Invalid email format')
        .max(255, 'Email must not exceed 255 characters'),
      password: z
        .string({ required_error: 'Password is required' })
        .min(8, 'Password must be at least 8 characters')
        .max(128, 'Password must not exceed 128 characters'),
    })
    .strict(),
});

const loginSchema = z.object({
  body: z
    .object({
      email: z
        .string({ required_error: 'Email is required' })
        .trim()
        .email('Invalid email format'),
      password: z
        .string({ required_error: 'Password is required' })
        .min(1, 'Password is required'),
    })
    .strict(),
});

module.exports = {
  registerSchema,
  loginSchema,
};


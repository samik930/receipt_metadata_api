const dotenv = require('dotenv');

dotenv.config();

const validateEnv = () => {
  const requiredVars = ['JWT_SECRET'];

  if (process.env.NODE_ENV === 'test') {
    requiredVars.push('TEST_DATABASE_URL');
  } else {
    requiredVars.push('DATABASE_URL');
  }

  const missing = requiredVars.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (process.env.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long');
  }
};

validateEnv();

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
};


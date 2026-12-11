const env = require('./config/env');
const { pool, testConnection } = require('./config/db');
const app = require('./app');

const startServer = async () => {
  try {
    await testConnection();
    console.log('Connected to PostgreSQL successfully');

    const server = app.listen(env.port, () => {
      console.log(
        `Receipt Metadata API listening on port ${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();


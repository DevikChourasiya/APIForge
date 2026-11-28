const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let server;

async function startServer() {
  try {
    await connectDB(env.mongodbUri);

    server = app.listen(env.port, () => {
      console.log(
        `[APIForge] Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
      );
      console.log(
        `[APIForge] Swagger UI available at http://localhost:${env.port}/api-docs`
      );
    });

    server.on('error', async (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(
          `[APIForge] Port ${env.port} is already in use. Update PORT in .env or stop the conflicting process.`
        );
      } else {
        console.error('[APIForge] HTTP server error:', error.message);
      }
      await disconnectDB();
      process.exit(1);
    });
  } catch (error) {
    console.error('[APIForge] Failed to start server:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[APIForge] Received ${signal}. Shutting down gracefully...`);

  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[APIForge] Unhandled Promise Rejection:', reason);
  shutdown('unhandledRejection');
});

startServer();

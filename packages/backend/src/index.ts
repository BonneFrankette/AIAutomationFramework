import dotenv from 'dotenv';
import { createServer } from './server';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase } from './utils/database';
import { connectRedis, disconnectRedis } from './utils/redis';
import { validateEnvironmentVariables, retryConnect } from './utils/validation';

dotenv.config();

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || 'localhost';

async function bootstrap() {
  try {
    logger.info('🚀 Starting AI Automation Framework Backend...');

    // Validate environment variables
    validateEnvironmentVariables();
    logger.info('✅ Environment variables validated');

    // Connect to database with retry
    await retryConnect(connectDatabase, 'Database', 10, 3000);
    logger.info('✅ Database connected');

    // Connect to Redis with retry
    await retryConnect(connectRedis, 'Redis', 10, 2000);
    logger.info('✅ Redis connected');

    const { app } = createServer();

    const server = app.listen(PORT, HOST, () => {
      logger.info(`✅ Server running on http://${HOST}:${PORT}`);
      logger.info(`✅ WebSocket server ready`);
      logger.info(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    const shutdown = async () => {
      logger.info('🔄 Graceful shutdown initiated...');

      server.close(async () => {
        try {
          await disconnectDatabase();
          await disconnectRedis();
          logger.info('✅ All connections closed');
          process.exit(0);
        } catch (error) {
          logger.error('❌ Error during shutdown:', error);
          process.exit(1);
        }
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error('❌ Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      logger.error('❌ Uncaught exception:', error);
      shutdown();
    });

    process.on('unhandledRejection', (reason) => {
      logger.error('❌ Unhandled rejection:', reason);
      shutdown();
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

void bootstrap();

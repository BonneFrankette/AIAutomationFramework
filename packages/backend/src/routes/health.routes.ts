import { Router } from 'express';
import { prisma } from '../utils/database';
import { getRedisClient } from '../utils/redis';
import { logger } from '../utils/logger';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redis = getRedisClient();
    await redis.ping();

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: 'healthy',
        redis: 'healthy',
      },
    });
  } catch (error) {
    logger.error('Health check failed:', error);

    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      message: 'Service temporarily unavailable',
    });
  }
});

import { PrismaClient } from '@prisma/client';
import { logger } from './logger';
import { withTimeout } from './validation';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

export async function connectDatabase(): Promise<void> {
  try {
    await withTimeout(prisma.$connect(), 10000, 'Database connection timeout after 10s');
    logger.info('Database connected successfully');
  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await withTimeout(
      prisma.$disconnect(),
      5000,
      'Database disconnection timeout after 5s'
    );
    logger.info('Database disconnected');
  } catch (error) {
    logger.error('Error disconnecting database:', error);
    throw error;
  }
}

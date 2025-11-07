import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { createServer as createHttpServer } from 'http';
import { errorHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { authRouter } from './routes/auth.routes';
import { projectRouter } from './routes/project.routes';
import { createTestRoutes } from './routes/test.routes';
import { llmRouter } from './routes/llm.routes';
import { healthRouter } from './routes/health.routes';
import { artifactRouter } from './routes/artifact.routes';

export function createServer() {
  const app: Express = express();
  const httpServer = createHttpServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
  });

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/projects', projectRouter);
  app.use('/api/tests', createTestRoutes(io));
  app.use('/api/llm', llmRouter);
  app.use('/api/artifacts', artifactRouter);

  // WebSocket authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token as string;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const { verifyToken } = await import('./utils/jwt');
      const { prisma } = await import('./utils/database');

      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true },
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.data.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  const MAX_ROOMS_PER_SOCKET = 50;

  io.on('connection', (socket) => {
    const { logger } = require('./utils/logger');
    logger.info('WebSocket client connected', {
      socketId: socket.id,
      userId: socket.data.user.id,
    });

    socket.on('subscribe:execution', async (executionId: string) => {
      try {
        const { prisma } = await import('./utils/database');

        // Verify user has access to this execution
        const execution = await prisma.testExecution.findFirst({
          where: {
            id: executionId,
            createdBy: socket.data.user.id,
          },
        });

        if (!execution) {
          socket.emit('error', {
            message: 'Execution not found or access denied',
          });
          return;
        }

        // Limit number of rooms
        const rooms = Array.from(socket.rooms).filter((r) => r !== socket.id);
        if (rooms.length >= MAX_ROOMS_PER_SOCKET) {
          socket.emit('error', {
            message: 'Maximum rooms limit reached',
          });
          return;
        }

        socket.join(`execution:${executionId}`);
        socket.emit('subscribed', { executionId });
      } catch (error) {
        logger.error('Socket subscription error:', error);
        socket.emit('error', { message: 'Subscription failed' });
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info('WebSocket client disconnected', {
        socketId: socket.id,
        userId: socket.data.user.id,
        reason,
      });
    });
  });

  app.set('io', io);
  app.use(errorHandler);

  return { app, io };
}

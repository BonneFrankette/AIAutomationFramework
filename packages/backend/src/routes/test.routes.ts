import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { TestGeneratorService } from '../services/test-generator.service';
import { TestExecutionService } from '../services/test-execution.service';
import { AppError } from '../middleware/error.middleware';
import { sanitizeString } from '@ai-automation/shared';
import { Server as SocketServer } from 'socket.io';

export function createTestRoutes(io?: SocketServer) {
  const testRouter = express.Router();
  const generatorService = new TestGeneratorService();
  const executionService = new TestExecutionService(io);

  // Apply authentication to all routes
  testRouter.use(authenticate);

  /**
   * POST /api/tests/generate
   * Generate a new test from natural language description
   */
  testRouter.post('/generate', async (req: AuthRequest, res, next) => {
    try {
      const { projectId, testType, description, config, llmProvider, llmModel } = req.body;

      // Validation
      if (!projectId || !testType || !description || !config) {
        throw new AppError(400, 'Missing required fields: projectId, testType, description, config');
      }

      // Sanitize inputs
      const sanitizedDescription = sanitizeString(description);
      if (sanitizedDescription.length < 10) {
        throw new AppError(400, 'Description must be at least 10 characters');
      }

      const result = await generatorService.generateTest(
        {
          projectId,
          testType,
          description: sanitizedDescription,
          config,
          llmProvider,
          llmModel,
        },
        req.user!.id
      );

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * POST /api/tests/:testPlanId/regenerate
   * Regenerate a test with optional feedback
   */
  testRouter.post('/:testPlanId/regenerate', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;
      const { feedback } = req.body;

      const sanitizedFeedback = feedback ? sanitizeString(feedback) : undefined;

      const result = await generatorService.regenerateTest(
        testPlanId,
        req.user!.id,
        sanitizedFeedback
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /api/tests/:testPlanId
   * Get test plan details
   */
  testRouter.get('/:testPlanId', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;

      const testPlan = await generatorService.getTestPlan(testPlanId, req.user!.id);

      res.status(200).json({
        success: true,
        data: testPlan,
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * PATCH /api/tests/:testPlanId
   * Update test plan
   */
  testRouter.patch('/:testPlanId', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;
      const { name, description, code, config, status } = req.body;

      const updates: any = {};
      if (name) updates.name = sanitizeString(name);
      if (description) updates.description = sanitizeString(description);
      if (code) updates.code = code;
      if (config) updates.config = config;
      if (status) updates.status = status;

      const testPlan = await generatorService.updateTestPlan(testPlanId, req.user!.id, updates);

      res.status(200).json({
        success: true,
        data: testPlan,
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * DELETE /api/tests/:testPlanId
   * Delete test plan
   */
  testRouter.delete('/:testPlanId', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;

      await generatorService.deleteTestPlan(testPlanId, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Test plan deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * POST /api/tests/:testPlanId/execute
   * Execute a test plan
   */
  testRouter.post('/:testPlanId/execute', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;
      const { maxParallel, stopOnFailure, retries, timeout } = req.body;

      const executionId = await executionService.executeTest(
        {
          testPlanId,
          config: {
            maxParallel,
            stopOnFailure,
            retries,
            timeout,
          },
        },
        req.user!.id
      );

      res.status(202).json({
        success: true,
        data: {
          executionId,
          message: 'Test execution started',
        },
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /api/tests/executions/:executionId
   * Get execution details
   */
  testRouter.get('/executions/:executionId', async (req: AuthRequest, res, next) => {
    try {
      const { executionId } = req.params;

      const execution = await executionService.getExecution(executionId, req.user!.id);

      res.status(200).json({
        success: true,
        data: execution,
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * POST /api/tests/executions/:executionId/cancel
   * Cancel a running execution
   */
  testRouter.post('/executions/:executionId/cancel', async (req: AuthRequest, res, next) => {
    try {
      const { executionId } = req.params;

      await executionService.cancelExecution(executionId, req.user!.id);

      res.status(200).json({
        success: true,
        message: 'Execution cancelled',
      });
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /api/tests/:testPlanId/history
   * Get execution history for a test plan
   */
  testRouter.get('/:testPlanId/history', async (req: AuthRequest, res, next) => {
    try {
      const { testPlanId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;

      const history = await executionService.getExecutionHistory(
        testPlanId,
        req.user!.id,
        Math.min(limit, 50) // Cap at 50
      );

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  });

  return testRouter;
}

// Export for backward compatibility
export const testRouter = createTestRoutes();

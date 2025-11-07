import { TestType, TestStatus } from '@ai-automation/shared';
import { UnifiedTestRunner, UnifiedTestPlan, TestDefinition } from '@ai-automation/modules';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { Server as SocketServer } from 'socket.io';

export interface TestExecutionRequest {
  testPlanId: string;
  config?: {
    maxParallel?: number;
    stopOnFailure?: boolean;
    retries?: number;
    timeout?: number;
  };
}

export class TestExecutionService {
  private runners: Map<string, UnifiedTestRunner> = new Map();

  constructor(private io?: SocketServer) {}

  async executeTest(request: TestExecutionRequest, userId: string): Promise<string> {
    // Get test plan
    const testPlan = await prisma.testPlan.findFirst({
      where: {
        id: request.testPlanId,
        createdBy: userId,
      },
      include: {
        testCases: true,
        project: true,
      },
    });

    if (!testPlan) {
      throw new AppError(404, 'Test plan not found or access denied');
    }

    if (!testPlan.code || testPlan.testCases.length === 0) {
      throw new AppError(400, 'Test plan has no test cases or code');
    }

    // Create execution record
    const execution = await prisma.testExecution.create({
      data: {
        testPlanId: testPlan.id,
        status: TestStatus.RUNNING,
        startedAt: new Date(),
        createdBy: userId,
        config: request.config as any,
      },
    });

    // Build unified test plan
    const unifiedPlan: UnifiedTestPlan = {
      id: execution.id,
      name: testPlan.name,
      description: testPlan.description || '',
      tests: [
        {
          id: testPlan.id,
          name: testPlan.name,
          type: testPlan.type as TestType,
          config: testPlan.config as any,
          testCases: testPlan.testCases.map((tc) => tc.config),
          parallel: true,
        },
      ],
      config: {
        maxParallel: request.config?.maxParallel || 3,
        stopOnFailure: request.config?.stopOnFailure || false,
        retries: request.config?.retries || 0,
        timeout: request.config?.timeout || 300000, // 5 minutes default
        artifactsDir: `./test-results/${execution.id}`,
      },
    };

    // Execute in background
    this.executeInBackground(execution.id, unifiedPlan, userId);

    return execution.id;
  }

  private async executeInBackground(
    executionId: string,
    plan: UnifiedTestPlan,
    userId: string
  ): Promise<void> {
    const runner = new UnifiedTestRunner();
    this.runners.set(executionId, runner);

    // Setup event listeners for real-time updates
    runner.on((event) => {
      // Emit to WebSocket if available
      if (this.io) {
        this.io.to(`execution:${executionId}`).emit('execution:event', {
          executionId,
          ...event,
        });
      }
    });

    try {
      // Execute the test plan
      const result = await runner.executePlan(plan);

      // Update execution in database
      await prisma.testExecution.update({
        where: { id: executionId },
        data: {
          status: result.status,
          completedAt: result.completedAt,
          duration: result.duration,
          results: result.results as any,
          summary: result.summary as any,
          artifacts: result.artifacts as any,
        },
      });

      // Emit completion event
      if (this.io) {
        this.io.to(`execution:${executionId}`).emit('execution:completed', {
          executionId,
          status: result.status,
          summary: result.summary,
        });
      }
    } catch (error) {
      // Update execution with error
      await prisma.testExecution.update({
        where: { id: executionId },
        data: {
          status: TestStatus.FAILED,
          completedAt: new Date(),
          error: error instanceof Error ? error.message : String(error),
          stackTrace: error instanceof Error ? error.stack : undefined,
        },
      });

      // Emit error event
      if (this.io) {
        this.io.to(`execution:${executionId}`).emit('execution:error', {
          executionId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    } finally {
      this.runners.delete(executionId);
    }
  }

  async getExecution(executionId: string, userId: string): Promise<any> {
    const execution = await prisma.testExecution.findFirst({
      where: {
        id: executionId,
        createdBy: userId,
      },
      include: {
        testPlan: {
          include: {
            project: true,
          },
        },
      },
    });

    if (!execution) {
      throw new AppError(404, 'Execution not found or access denied');
    }

    return execution;
  }

  async cancelExecution(executionId: string, userId: string): Promise<void> {
    const execution = await prisma.testExecution.findFirst({
      where: {
        id: executionId,
        createdBy: userId,
      },
    });

    if (!execution) {
      throw new AppError(404, 'Execution not found or access denied');
    }

    if (execution.status !== TestStatus.RUNNING) {
      throw new AppError(400, 'Execution is not running');
    }

    // Stop the runner if it exists
    const runner = this.runners.get(executionId);
    if (runner) {
      // Note: Would need to add cancellation support to UnifiedTestRunner
      this.runners.delete(executionId);
    }

    // Update status
    await prisma.testExecution.update({
      where: { id: executionId },
      data: {
        status: TestStatus.SKIPPING,
        completedAt: new Date(),
        error: 'Execution cancelled by user',
      },
    });
  }

  async getExecutionHistory(
    testPlanId: string,
    userId: string,
    limit: number = 10
  ): Promise<any[]> {
    const executions = await prisma.testExecution.findMany({
      where: {
        testPlanId,
        createdBy: userId,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        testPlan: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    });

    return executions;
  }
}

import { TestType, TestStatus } from '@ai-automation/shared';
import { E2ETestRunner } from '../e2e/runner';
import { APITestRunner } from '../api/runner';
import { VisualTestRunner } from '../visual/runner';
import {
  UnifiedTestPlan,
  TestDefinition,
  UnifiedExecutionResult,
  TestExecutionResult,
  ExecutionSummary,
  ArtifactCollection,
  ExecutionEventCallback,
  ExecutionEvent,
} from './types';
import * as fs from 'fs/promises';
import * as path from 'path';

export class UnifiedTestRunner {
  private eventCallbacks: ExecutionEventCallback[] = [];
  private artifacts: ArtifactCollection = {
    screenshots: [],
    videos: [],
    logs: [],
    reports: [],
    traces: [],
  };

  constructor() {}

  on(callback: ExecutionEventCallback): void {
    this.eventCallbacks.push(callback);
  }

  async executePlan(plan: UnifiedTestPlan): Promise<UnifiedExecutionResult> {
    const startedAt = new Date();
    const results: TestExecutionResult[] = [];

    this.emitEvent({
      type: 'started',
      planId: plan.id,
      timestamp: startedAt,
      data: { totalTests: plan.tests.length },
    });

    try {
      // Build dependency graph
      const executionOrder = this.resolveDependencies(plan.tests);

      // Execute tests in order
      for (const batch of executionOrder) {
        const batchResults = await this.executeBatch(batch, plan, results);
        results.push(...batchResults);

        // Stop on failure if configured
        if (plan.config.stopOnFailure && batchResults.some((r) => r.status === TestStatus.FAILED)) {
          // Mark remaining tests as skipped
          const executedIds = new Set(results.map((r) => r.testId));
          for (const test of plan.tests) {
            if (!executedIds.has(test.id)) {
              results.push(this.createSkippedResult(test));
            }
          }
          break;
        }
      }

      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();

      // Generate summary
      const summary = this.generateSummary(results, duration);

      // Determine overall status
      const overallStatus =
        summary.failed > 0
          ? TestStatus.FAILED
          : summary.skipped > 0
            ? TestStatus.SKIPPING
            : TestStatus.PASSED;

      const executionResult: UnifiedExecutionResult = {
        planId: plan.id,
        status: overallStatus,
        duration,
        startedAt,
        completedAt,
        results,
        summary,
        artifacts: this.artifacts,
      };

      this.emitEvent({
        type: 'completed',
        planId: plan.id,
        timestamp: completedAt,
        data: { summary },
      });

      return executionResult;
    } catch (error) {
      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();

      this.emitEvent({
        type: 'error',
        planId: plan.id,
        timestamp: completedAt,
        data: { error: error instanceof Error ? error.message : String(error) },
      });

      return {
        planId: plan.id,
        status: TestStatus.FAILED,
        duration,
        startedAt,
        completedAt,
        results,
        summary: this.generateSummary(results, duration),
        artifacts: this.artifacts,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private async executeBatch(
    batch: TestDefinition[],
    plan: UnifiedTestPlan,
    previousResults: TestExecutionResult[]
  ): Promise<TestExecutionResult[]> {
    const maxParallel = plan.config.maxParallel || 3;
    const results: TestExecutionResult[] = [];

    // Split batch into parallel and sequential
    const parallelTests = batch.filter((t) => t.parallel !== false);
    const sequentialTests = batch.filter((t) => t.parallel === false);

    // Execute parallel tests
    if (parallelTests.length > 0) {
      const chunks = this.chunkArray(parallelTests, maxParallel);
      for (const chunk of chunks) {
        const chunkResults = await Promise.all(
          chunk.map((test) => this.executeTestWithRetry(test, plan.config.retries || 0))
        );
        results.push(...chunkResults);
      }
    }

    // Execute sequential tests
    for (const test of sequentialTests) {
      const result = await this.executeTestWithRetry(test, plan.config.retries || 0);
      results.push(result);
    }

    return results;
  }

  private async executeTestWithRetry(test: TestDefinition, maxRetries: number): Promise<TestExecutionResult> {
    let lastError: Error | undefined;
    let retries = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attempt > 0) {
        this.emitEvent({
          type: 'testRetrying',
          planId: '',
          testId: test.id,
          timestamp: new Date(),
          data: { attempt, maxRetries },
        });
        retries++;
      }

      try {
        const result = await this.executeTest(test);
        if (result.status === TestStatus.PASSED) {
          result.retries = retries;
          return result;
        }
        lastError = new Error(result.error || 'Test failed');
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
      }
    }

    // All retries failed
    return this.createFailedResult(test, lastError, retries);
  }

  private async executeTest(test: TestDefinition): Promise<TestExecutionResult> {
    const startedAt = new Date();

    this.emitEvent({
      type: 'testStarted',
      planId: '',
      testId: test.id,
      timestamp: startedAt,
      data: { name: test.name, type: test.type },
    });

    try {
      let details: any;

      switch (test.type) {
        case TestType.E2E_WEB:
          details = await this.executeE2ETest(test);
          break;
        case TestType.API:
          details = await this.executeAPITest(test);
          break;
        case TestType.VISUAL:
          details = await this.executeVisualTest(test);
          break;
        default:
          throw new Error(`Unsupported test type: ${test.type}`);
      }

      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();

      const result: TestExecutionResult = {
        testId: test.id,
        testName: test.name,
        type: test.type,
        status: details.status,
        duration,
        startedAt,
        completedAt,
        error: details.error,
        stackTrace: details.stackTrace,
        retries: 0,
        details,
      };

      this.emitEvent({
        type: details.status === TestStatus.PASSED ? 'testCompleted' : 'testFailed',
        planId: '',
        testId: test.id,
        timestamp: completedAt,
        data: { status: details.status, duration },
      });

      return result;
    } catch (error) {
      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();

      this.emitEvent({
        type: 'testFailed',
        planId: '',
        testId: test.id,
        timestamp: completedAt,
        data: { error: error instanceof Error ? error.message : String(error) },
      });

      return {
        testId: test.id,
        testName: test.name,
        type: test.type,
        status: TestStatus.FAILED,
        duration,
        startedAt,
        completedAt,
        error: error instanceof Error ? error.message : String(error),
        stackTrace: error instanceof Error ? error.stack : undefined,
        retries: 0,
        details: null,
      };
    }
  }

  private async executeE2ETest(test: TestDefinition): Promise<any> {
    const runner = new E2ETestRunner(test.config as any);
    await runner.initialize();

    const results = [];
    for (const testCase of test.testCases as any[]) {
      // Execute generated test code
      const code = this.generateE2ETestCode(testCase);
      const result = await runner.executeTest(code);
      results.push(result);

      // Collect artifacts
      if (result.screenshots) this.artifacts.screenshots.push(...result.screenshots);
      if (result.videos) this.artifacts.videos.push(...result.videos);
      if (result.logs) this.artifacts.logs.push(...result.logs);
    }

    await runner.cleanup();

    const allPassed = results.every((r) => r.status === TestStatus.PASSED);
    return {
      status: allPassed ? TestStatus.PASSED : TestStatus.FAILED,
      duration: results.reduce((sum, r) => sum + r.duration, 0),
      testCaseResults: results,
    };
  }

  private async executeAPITest(test: TestDefinition): Promise<any> {
    const runner = new APITestRunner(test.config as any);
    const results = [];

    for (const testCase of test.testCases as any[]) {
      const result = await runner.executeTestCase(testCase);
      results.push(result);
    }

    const allPassed = results.every((r) => r.status === TestStatus.PASSED);
    return {
      status: allPassed ? TestStatus.PASSED : TestStatus.FAILED,
      duration: results.reduce((sum, r) => sum + r.duration, 0),
      testCaseResults: results,
    };
  }

  private async executeVisualTest(test: TestDefinition): Promise<any> {
    const runner = new VisualTestRunner(test.config as any);
    const result = await runner.executeAll(test.testCases as any[]);

    // Collect screenshots
    for (const comparison of result.comparisons) {
      if (comparison.baselinePath) this.artifacts.screenshots.push(comparison.baselinePath);
      if (comparison.actualPath) this.artifacts.screenshots.push(comparison.actualPath);
      if (comparison.diffPath) this.artifacts.screenshots.push(comparison.diffPath);
    }

    return result;
  }

  private resolveDependencies(tests: TestDefinition[]): TestDefinition[][] {
    const batches: TestDefinition[][] = [];
    const completed = new Set<string>();
    const remaining = [...tests];

    while (remaining.length > 0) {
      const batch = remaining.filter((test) => {
        if (!test.dependsOn || test.dependsOn.length === 0) return true;
        return test.dependsOn.every((dep) => completed.has(dep));
      });

      if (batch.length === 0) {
        throw new Error('Circular dependency detected or missing dependencies');
      }

      batches.push(batch);
      batch.forEach((test) => {
        completed.add(test.id);
        const index = remaining.indexOf(test);
        if (index > -1) remaining.splice(index, 1);
      });
    }

    return batches;
  }

  private generateE2ETestCode(testCase: any): string {
    // Generate executable Playwright code from test case
    // This is a simplified version - actual implementation would be more sophisticated
    let code = '';
    for (const step of testCase.steps || []) {
      switch (step.action) {
        case 'navigate':
          code += `await page.goto('${step.url}');\n`;
          break;
        case 'click':
          code += `await page.click('${step.selector}');\n`;
          break;
        case 'fill':
          code += `await page.fill('${step.selector}', '${step.value}');\n`;
          break;
        // Add more actions as needed
      }
    }
    return code;
  }

  private createSkippedResult(test: TestDefinition): TestExecutionResult {
    const now = new Date();
    return {
      testId: test.id,
      testName: test.name,
      type: test.type,
      status: TestStatus.SKIPPING,
      duration: 0,
      startedAt: now,
      completedAt: now,
      retries: 0,
      details: null,
    };
  }

  private createFailedResult(test: TestDefinition, error: Error | undefined, retries: number): TestExecutionResult {
    const now = new Date();
    return {
      testId: test.id,
      testName: test.name,
      type: test.type,
      status: TestStatus.FAILED,
      duration: 0,
      startedAt: now,
      completedAt: now,
      error: error?.message || 'Test failed',
      stackTrace: error?.stack,
      retries,
      details: null,
    };
  }

  private generateSummary(results: TestExecutionResult[], duration: number): ExecutionSummary {
    const total = results.length;
    const passed = results.filter((r) => r.status === TestStatus.PASSED).length;
    const failed = results.filter((r) => r.status === TestStatus.FAILED).length;
    const skipped = results.filter((r) => r.status === TestStatus.SKIPPING).length;
    const successRate = total > 0 ? (passed / total) * 100 : 0;

    return {
      total,
      passed,
      failed,
      skipped,
      duration,
      successRate,
    };
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  private emitEvent(event: ExecutionEvent): void {
    for (const callback of this.eventCallbacks) {
      try {
        callback(event);
      } catch (error) {
        console.error('Error in event callback:', error);
      }
    }
  }
}

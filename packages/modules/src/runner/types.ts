import { TestType, TestStatus } from '@ai-automation/shared';
import { E2ETestConfig, E2ETestCase } from '../e2e/types';
import { APITestConfig, APITestCase } from '../api/types';
import { VisualTestConfig, VisualTestCase } from '../visual/types';

export interface UnifiedTestPlan {
  id: string;
  name: string;
  description?: string;
  tests: TestDefinition[];
  config: TestRunnerConfig;
}

export interface TestDefinition {
  id: string;
  name: string;
  type: TestType;
  config: E2ETestConfig | APITestConfig | VisualTestConfig;
  testCases: E2ETestCase[] | APITestCase[] | VisualTestCase[];
  dependsOn?: string[]; // IDs of tests that must complete first
  parallel?: boolean; // Can run in parallel with other tests
}

export interface TestRunnerConfig {
  maxParallel?: number; // Maximum parallel executions
  stopOnFailure?: boolean; // Stop execution if a test fails
  retries?: number; // Number of retries on failure
  timeout?: number; // Overall timeout in ms
  artifactsDir?: string; // Directory for storing artifacts
  reportFormat?: 'json' | 'html' | 'junit' | 'allure';
}

export interface UnifiedExecutionResult {
  planId: string;
  status: TestStatus;
  duration: number;
  startedAt: Date;
  completedAt: Date;
  results: TestExecutionResult[];
  summary: ExecutionSummary;
  artifacts: ArtifactCollection;
  error?: string;
}

export interface TestExecutionResult {
  testId: string;
  testName: string;
  type: TestType;
  status: TestStatus;
  duration: number;
  startedAt: Date;
  completedAt: Date;
  error?: string;
  stackTrace?: string;
  retries: number;
  details: any; // Type-specific execution details
}

export interface ExecutionSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  successRate: number;
}

export interface ArtifactCollection {
  screenshots: string[];
  videos: string[];
  logs: string[];
  reports: string[];
  traces: string[];
}

export type ExecutionEventType =
  | 'started'
  | 'testStarted'
  | 'testCompleted'
  | 'testFailed'
  | 'testRetrying'
  | 'completed'
  | 'error';

export interface ExecutionEvent {
  type: ExecutionEventType;
  planId: string;
  testId?: string;
  timestamp: Date;
  data?: any;
}

export type ExecutionEventCallback = (event: ExecutionEvent) => void;

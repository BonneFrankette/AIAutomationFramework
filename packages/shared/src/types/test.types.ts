export enum TestType {
  E2E_WEB = 'e2e_web',
  API = 'api',
  VISUAL = 'visual',
  UNIT = 'unit',
}

export enum TestStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  PASSED = 'passed',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  HEALING = 'healing',
}

export interface TestPlan {
  id: string;
  projectId: string;
  name: string;
  description: string;
  type: TestType;
  naturalLanguageSteps: string;
  generatedCode?: string;
  status: TestStatus;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface TestExecution {
  id: string;
  testPlanId: string;
  status: TestStatus;
  startedAt: Date;
  finishedAt?: Date;
  duration?: number;
  error?: string;
  stackTrace?: string;
  screenshots?: string[];
  videos?: string[];
  logs?: string[];
  healingAttempts?: HealingAttempt[];
}

export interface HealingAttempt {
  attemptNumber: number;
  timestamp: Date;
  detectedIssue: string;
  proposedFix: string;
  fixApplied: boolean;
  success: boolean;
  confidenceScore: number;
}

export interface TestStep {
  order: number;
  description: string;
  code?: string;
  expectedResult?: string;
  actualResult?: string;
  status: TestStatus;
  error?: string;
}

export interface GenerateTestRequest {
  type: TestType;
  naturalLanguageDescription: string;
  projectId: string;
  additionalContext?: Record<string, unknown>;
}

export interface GenerateTestResponse {
  testPlan: TestPlan;
  generatedCode: string;
  steps: TestStep[];
  warnings?: string[];
}

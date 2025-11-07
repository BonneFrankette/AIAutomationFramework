import { TestType } from '@ai-automation/shared';
import { getLLMProvider } from '@ai-automation/llm';
import {
  E2ETestGenerator,
  E2ETestConfig,
  APITestGenerator,
  APITestConfig,
  VisualTestGenerator,
  VisualTestConfig,
} from '@ai-automation/modules';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';

export interface TestGenerationRequest {
  projectId: string;
  testType: TestType;
  description: string;
  config: E2ETestConfig | APITestConfig | VisualTestConfig;
  llmProvider?: string;
  llmModel?: string;
}

export interface TestGenerationResponse {
  testPlanId: string;
  code: string;
  testCases: any[];
  dependencies: string[];
  estimatedDuration?: number;
}

export class TestGeneratorService {
  async generateTest(
    request: TestGenerationRequest,
    userId: string
  ): Promise<TestGenerationResponse> {
    // Verify project access
    const project = await prisma.project.findFirst({
      where: {
        id: request.projectId,
        createdBy: userId,
      },
    });

    if (!project) {
      throw new AppError(404, 'Project not found or access denied');
    }

    // Get LLM provider
    const providerName = request.llmProvider || 'openai';
    const modelName = request.llmModel || 'gpt-4o';
    const llmProvider = getLLMProvider(providerName as any, { model: modelName });

    try {
      // Validate LLM configuration
      const isValid = await llmProvider.validateConfig();
      if (!isValid) {
        throw new AppError(400, 'Invalid LLM configuration');
      }
    } catch (error) {
      throw new AppError(500, `LLM provider validation failed: ${error instanceof Error ? error.message : String(error)}`);
    }

    let generatedTest: any;
    let testCases: any[];

    // Generate test based on type
    switch (request.testType) {
      case TestType.E2E_WEB:
        generatedTest = await this.generateE2ETest(
          request.description,
          request.config as E2ETestConfig,
          llmProvider
        );
        testCases = generatedTest.testCases;
        break;

      case TestType.API:
        generatedTest = await this.generateAPITest(
          request.description,
          request.config as APITestConfig,
          llmProvider
        );
        testCases = generatedTest.testCases;
        break;

      case TestType.VISUAL:
        generatedTest = await this.generateVisualTest(
          request.description,
          request.config as VisualTestConfig,
          llmProvider
        );
        testCases = generatedTest.testCases;
        break;

      default:
        throw new AppError(400, `Unsupported test type: ${request.testType}`);
    }

    // Save test plan to database
    const testPlan = await prisma.testPlan.create({
      data: {
        name: `Generated ${request.testType} test`,
        description: request.description,
        type: request.testType,
        projectId: request.projectId,
        createdBy: userId,
        code: generatedTest.code,
        config: request.config as any,
        status: 'draft',
      },
    });

    // Save test cases
    for (const testCase of testCases) {
      await prisma.testCase.create({
        data: {
          name: testCase.name,
          description: testCase.description || '',
          testPlanId: testPlan.id,
          config: testCase as any,
        },
      });
    }

    return {
      testPlanId: testPlan.id,
      code: generatedTest.code,
      testCases,
      dependencies: generatedTest.dependencies || [],
      estimatedDuration: this.estimateDuration(testCases, request.testType),
    };
  }

  private async generateE2ETest(
    description: string,
    config: E2ETestConfig,
    llmProvider: any
  ): Promise<any> {
    const generator = new E2ETestGenerator(llmProvider);
    return await generator.generateFromNaturalLanguage(description, config);
  }

  private async generateAPITest(
    description: string,
    config: APITestConfig,
    llmProvider: any
  ): Promise<any> {
    const generator = new APITestGenerator(llmProvider);
    return await generator.generateFromNaturalLanguage(description, config);
  }

  private async generateVisualTest(
    description: string,
    config: VisualTestConfig,
    llmProvider: any
  ): Promise<any> {
    const generator = new VisualTestGenerator(llmProvider);
    return await generator.generateFromNaturalLanguage(description, config);
  }

  private estimateDuration(testCases: any[], testType: TestType): number {
    // Rough estimation in seconds
    const baseTime: Record<TestType, number> = {
      [TestType.E2E_WEB]: 30, // 30 seconds per E2E test
      [TestType.API]: 5, // 5 seconds per API test
      [TestType.VISUAL]: 20, // 20 seconds per visual test
      [TestType.UNIT]: 1, // 1 second per unit test
    };

    return testCases.length * (baseTime[testType] || 10);
  }

  async regenerateTest(
    testPlanId: string,
    userId: string,
    feedback?: string
  ): Promise<TestGenerationResponse> {
    // Get existing test plan
    const testPlan = await prisma.testPlan.findFirst({
      where: {
        id: testPlanId,
        createdBy: userId,
      },
      include: {
        project: true,
      },
    });

    if (!testPlan) {
      throw new AppError(404, 'Test plan not found or access denied');
    }

    // Build description with feedback
    let description = testPlan.description || '';
    if (feedback) {
      description += `\n\nFeedback for improvement:\n${feedback}`;
    }

    // Regenerate test
    return await this.generateTest(
      {
        projectId: testPlan.projectId,
        testType: testPlan.type as TestType,
        description,
        config: testPlan.config as any,
      },
      userId
    );
  }

  async getTestPlan(testPlanId: string, userId: string): Promise<any> {
    const testPlan = await prisma.testPlan.findFirst({
      where: {
        id: testPlanId,
        createdBy: userId,
      },
      include: {
        testCases: true,
        executions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!testPlan) {
      throw new AppError(404, 'Test plan not found or access denied');
    }

    return testPlan;
  }

  async updateTestPlan(
    testPlanId: string,
    userId: string,
    updates: {
      name?: string;
      description?: string;
      code?: string;
      config?: any;
      status?: string;
    }
  ): Promise<any> {
    const testPlan = await prisma.testPlan.findFirst({
      where: {
        id: testPlanId,
        createdBy: userId,
      },
    });

    if (!testPlan) {
      throw new AppError(404, 'Test plan not found or access denied');
    }

    return await prisma.testPlan.update({
      where: { id: testPlanId },
      data: updates,
    });
  }

  async deleteTestPlan(testPlanId: string, userId: string): Promise<void> {
    const testPlan = await prisma.testPlan.findFirst({
      where: {
        id: testPlanId,
        createdBy: userId,
      },
    });

    if (!testPlan) {
      throw new AppError(404, 'Test plan not found or access denied');
    }

    await prisma.testPlan.delete({
      where: { id: testPlanId },
    });
  }
}

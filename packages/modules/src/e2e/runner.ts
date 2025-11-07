import { chromium, firefox, webkit, Browser, BrowserContext, Page } from 'playwright';
import { TestExecution, TestStatus } from '@ai-automation/shared';
import { E2ETestConfig } from './types';

export interface ExecutionResult {
  status: TestStatus;
  duration: number;
  error?: string;
  stackTrace?: string;
  screenshots: string[];
  videos: string[];
  logs: string[];
}

export class E2ETestRunner {
  private browser?: Browser;
  private context?: BrowserContext;
  private page?: Page;

  constructor(private config: E2ETestConfig) {}

  async initialize(): Promise<void> {
    const browserType = this.config.browsers?.[0] || 'chromium';

    switch (browserType) {
      case 'chromium':
        this.browser = await chromium.launch({ headless: this.config.headless ?? true });
        break;
      case 'firefox':
        this.browser = await firefox.launch({ headless: this.config.headless ?? true });
        break;
      case 'webkit':
        this.browser = await webkit.launch({ headless: this.config.headless ?? true });
        break;
    }

    this.context = await this.browser.newContext({
      viewport: this.config.viewport || { width: 1280, height: 720 },
      recordVideo:
        this.config.video !== 'off'
          ? {
              dir: './test-results/videos',
              size: this.config.viewport || { width: 1280, height: 720 },
            }
          : undefined,
    });

    // Collect console logs
    this.context.on('console', (msg) => {
      console.log(`Browser console [${msg.type()}]:`, msg.text());
    });

    this.page = await this.context.newPage();
  }

  async executeTest(testCode: string): Promise<ExecutionResult> {
    const startTime = Date.now();
    const screenshots: string[] = [];
    const logs: string[] = [];

    try {
      if (!this.page) {
        throw new Error('Test runner not initialized. Call initialize() first.');
      }

      // Execute the generated test code
      // Note: In production, use a safer eval alternative or run in isolated context
      const testFunction = new Function('page', 'expect', testCode);

      await testFunction(this.page, this.createExpectHelper());

      const duration = Date.now() - startTime;

      return {
        status: TestStatus.PASSED,
        duration,
        screenshots,
        videos: [],
        logs,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      // Capture screenshot on failure
      if (this.page && this.config.screenshots !== 'off') {
        const screenshotPath = `./test-results/screenshots/failure-${Date.now()}.png`;
        await this.page.screenshot({ path: screenshotPath, fullPage: true });
        screenshots.push(screenshotPath);
      }

      return {
        status: TestStatus.FAILED,
        duration,
        error: error instanceof Error ? error.message : String(error),
        stackTrace: error instanceof Error ? error.stack : undefined,
        screenshots,
        videos: [],
        logs,
      };
    }
  }

  async cleanup(): Promise<void> {
    await this.page?.close();
    await this.context?.close();
    await this.browser?.close();
  }

  private createExpectHelper() {
    return {
      toBe: (actual: any, expected: any) => {
        if (actual !== expected) {
          throw new Error(`Expected ${actual} to be ${expected}`);
        }
      },
      toContain: (actual: string, expected: string) => {
        if (!actual.includes(expected)) {
          throw new Error(`Expected "${actual}" to contain "${expected}"`);
        }
      },
      toBeVisible: async (element: any) => {
        const isVisible = await element.isVisible();
        if (!isVisible) {
          throw new Error('Expected element to be visible');
        }
      },
    };
  }
}

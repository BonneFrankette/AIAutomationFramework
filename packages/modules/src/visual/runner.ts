import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import * as fs from 'fs/promises';
import * as path from 'path';
import { TestStatus } from '@ai-automation/shared';
import { VisualTestConfig, VisualTestCase, VisualComparisonResult } from './types';

export interface VisualExecutionResult {
  status: TestStatus;
  duration: number;
  error?: string;
  stackTrace?: string;
  comparisons: VisualComparisonResult[];
  totalTests: number;
  passed: number;
  failed: number;
}

export class VisualTestRunner {
  private browser?: Browser;
  private context?: BrowserContext;
  private page?: Page;

  constructor(private config: VisualTestConfig) {}

  async initialize(): Promise<void> {
    this.browser = await chromium.launch({ headless: true });

    // Ensure output directories exist
    await this.ensureDirectories();
  }

  async executeTestCase(testCase: VisualTestCase): Promise<VisualComparisonResult[]> {
    if (!this.browser) {
      throw new Error('Test runner not initialized. Call initialize() first.');
    }

    const results: VisualComparisonResult[] = [];
    const viewports = testCase.viewports || this.config.viewports || [{ width: 1280, height: 720 }];

    for (const viewport of viewports) {
      const result = await this.captureAndCompare(testCase, viewport);
      results.push(result);
    }

    return results;
  }

  async executeAll(testCases: VisualTestCase[]): Promise<VisualExecutionResult> {
    const startTime = Date.now();
    const comparisons: VisualComparisonResult[] = [];

    try {
      await this.initialize();

      for (const testCase of testCases) {
        const results = await this.executeTestCase(testCase);
        comparisons.push(...results);
      }

      const duration = Date.now() - startTime;
      const passed = comparisons.filter((c) => c.passed).length;
      const failed = comparisons.length - passed;

      await this.cleanup();

      return {
        status: failed === 0 ? TestStatus.PASSED : TestStatus.FAILED,
        duration,
        comparisons,
        totalTests: comparisons.length,
        passed,
        failed,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      await this.cleanup();

      return {
        status: TestStatus.FAILED,
        duration,
        error: error instanceof Error ? error.message : String(error),
        stackTrace: error instanceof Error ? error.stack : undefined,
        comparisons,
        totalTests: testCases.length,
        passed: comparisons.filter((c) => c.passed).length,
        failed: testCases.length - comparisons.filter((c) => c.passed).length,
      };
    }
  }

  private async captureAndCompare(
    testCase: VisualTestCase,
    viewport: { width: number; height: number; name?: string }
  ): Promise<VisualComparisonResult> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    // Create new context for each viewport
    this.context = await this.browser.newContext({
      viewport,
    });
    this.page = await this.context.newPage();

    try {
      // Navigate to URL
      await this.page.goto(testCase.url, { waitUntil: 'networkidle' });

      // Wait for specific selector if provided
      if (testCase.waitForSelector) {
        await this.page.waitForSelector(testCase.waitForSelector, {
          timeout: testCase.waitForTimeout || this.config.waitForTimeout || 30000,
        });
      }

      // Hide dynamic elements
      if (testCase.hideSelectors && testCase.hideSelectors.length > 0) {
        for (const selector of testCase.hideSelectors) {
          await this.page.evaluate((sel) => {
            const elements = document.querySelectorAll(sel);
            elements.forEach((el) => {
              (el as HTMLElement).style.visibility = 'hidden';
            });
          }, selector);
        }
      }

      // Capture screenshot
      const viewportName = viewport.name || `${viewport.width}x${viewport.height}`;
      const testName = this.sanitizeFileName(testCase.name);
      const fileName = `${testName}-${viewportName}.png`;

      const baselinePath = path.join(this.config.baselineDir, fileName);
      const actualPath = path.join(this.config.outputDir, 'actual', fileName);
      const diffPath = path.join(this.config.outputDir, 'diff', fileName);

      // Capture element or full page
      const screenshotOptions: any = {
        path: actualPath,
        fullPage: this.config.fullPage ?? true,
      };

      if (testCase.selector) {
        const element = await this.page.locator(testCase.selector).first();
        await element.screenshot(screenshotOptions);
      } else {
        await this.page.screenshot(screenshotOptions);
      }

      // Compare with baseline
      const result = await this.compareImages(
        baselinePath,
        actualPath,
        diffPath,
        testCase.threshold || this.config.threshold
      );

      await this.context.close();

      return {
        testName: testCase.name,
        viewport: viewportName,
        ...result,
      };
    } catch (error) {
      await this.context.close();
      throw error;
    }
  }

  private async compareImages(
    baselinePath: string,
    actualPath: string,
    diffPath: string,
    threshold: number
  ): Promise<Omit<VisualComparisonResult, 'testName' | 'viewport'>> {
    try {
      // Check if baseline exists
      const baselineExists = await this.fileExists(baselinePath);

      if (!baselineExists) {
        // Create baseline from actual
        await fs.copyFile(actualPath, baselinePath);
        return {
          passed: true,
          diffPixels: 0,
          diffPercentage: 0,
          baselinePath,
          actualPath,
          diffPath,
          threshold,
        };
      }

      // Load images
      const baseline = PNG.sync.read(await fs.readFile(baselinePath));
      const actual = PNG.sync.read(await fs.readFile(actualPath));

      // Check dimensions match
      if (baseline.width !== actual.width || baseline.height !== actual.height) {
        throw new Error(
          `Image dimensions mismatch: baseline (${baseline.width}x${baseline.height}) vs actual (${actual.width}x${actual.height})`
        );
      }

      // Compare
      const diff = new PNG({ width: baseline.width, height: baseline.height });
      const diffPixels = pixelmatch(
        baseline.data,
        actual.data,
        diff.data,
        baseline.width,
        baseline.height,
        {
          threshold: this.config.includeAA ? 0.1 : 0.2,
          alpha: this.config.alpha || 0.1,
          diffColor: this.config.diffColor || [255, 0, 0],
        }
      );

      const totalPixels = baseline.width * baseline.height;
      const diffPercentage = (diffPixels / totalPixels) * 100;
      const passed = diffPercentage <= threshold * 100;

      // Save diff image if failed
      if (!passed) {
        await fs.writeFile(diffPath, PNG.sync.write(diff));
      }

      return {
        passed,
        diffPixels,
        diffPercentage,
        baselinePath,
        actualPath,
        diffPath: passed ? '' : diffPath,
        threshold,
      };
    } catch (error) {
      throw new Error(`Image comparison failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async cleanup(): Promise<void> {
    await this.page?.close();
    await this.context?.close();
    await this.browser?.close();
  }

  private async ensureDirectories(): Promise<void> {
    await fs.mkdir(this.config.baselineDir, { recursive: true });
    await fs.mkdir(path.join(this.config.outputDir, 'actual'), { recursive: true });
    await fs.mkdir(path.join(this.config.outputDir, 'diff'), { recursive: true });
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private sanitizeFileName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
}

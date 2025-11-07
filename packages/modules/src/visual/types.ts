export interface VisualTestConfig {
  baselineDir: string;
  outputDir: string;
  threshold: number; // 0-1, percentage of acceptable difference
  includeAA?: boolean; // Include anti-aliasing in comparison
  alpha?: number; // Opacity threshold (0-1)
  diffColor?: [number, number, number]; // RGB color for diff pixels
  browsers?: ('chromium' | 'firefox' | 'webkit')[];
  viewports?: ViewportSize[];
  fullPage?: boolean;
  waitForSelector?: string;
  waitForTimeout?: number;
}

export interface ViewportSize {
  width: number;
  height: number;
  name?: string;
}

export interface VisualTestCase {
  name: string;
  url: string;
  description?: string;
  selector?: string; // Optional: capture only specific element
  hideSelectors?: string[]; // Elements to hide before capture
  waitForSelector?: string;
  waitForTimeout?: number;
  threshold?: number; // Override global threshold
  viewports?: ViewportSize[];
}

export interface VisualComparisonResult {
  testName: string;
  viewport: string;
  passed: boolean;
  diffPixels: number;
  diffPercentage: number;
  baselinePath: string;
  actualPath: string;
  diffPath: string;
  threshold: number;
}

export interface GeneratedVisualTest {
  code: string;
  testCases: VisualTestCase[];
  dependencies: string[];
  config: VisualTestConfig;
}

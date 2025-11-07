export interface E2ETestConfig {
  baseUrl: string;
  browsers?: ('chromium' | 'firefox' | 'webkit')[];
  headless?: boolean;
  viewport?: {
    width: number;
    height: number;
  };
  timeout?: number;
  retries?: number;
  screenshots?: 'on' | 'off' | 'only-on-failure';
  video?: 'on' | 'off' | 'retain-on-failure';
}

export interface E2ETestStep {
  action: 'navigate' | 'click' | 'fill' | 'select' | 'wait' | 'assert' | 'screenshot';
  description: string;
  selector?: string;
  value?: string;
  expectedValue?: string;
  timeout?: number;
}

export interface E2ETestCase {
  name: string;
  description?: string;
  steps: E2ETestStep[];
  setup?: E2ETestStep[];
  teardown?: E2ETestStep[];
}

export interface PageObjectModel {
  name: string;
  url: string;
  selectors: Record<string, string>;
  methods: PageObjectMethod[];
}

export interface PageObjectMethod {
  name: string;
  description: string;
  steps: E2ETestStep[];
}

export interface GeneratedTest {
  code: string;
  pageObjects: PageObjectModel[];
  testCases: E2ETestCase[];
  dependencies: string[];
}

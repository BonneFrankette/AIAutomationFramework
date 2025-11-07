export interface Project {
  id: string;
  name: string;
  description?: string;
  repository?: string;
  framework?: string;
  language?: string;
  settings: ProjectSettings;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface ProjectSettings {
  defaultTestType?: string;
  browserConfig?: BrowserConfig;
  apiConfig?: APIConfig;
  visualConfig?: VisualConfig;
  aiConfig?: AIConfig;
}

export interface BrowserConfig {
  browsers?: ('chromium' | 'firefox' | 'webkit')[];
  headless?: boolean;
  slowMo?: number;
  viewport?: { width: number; height: number };
  deviceScale?: number;
  locale?: string;
}

export interface APIConfig {
  baseUrl?: string;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
}

export interface VisualConfig {
  threshold?: number;
  fullPage?: boolean;
  animations?: 'disabled' | 'allow';
}

export interface AIConfig {
  provider: string;
  model: string;
  enableAutoHealing?: boolean;
  enableCodeReview?: boolean;
  cacheEnabled?: boolean;
}

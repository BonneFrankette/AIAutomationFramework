export const DEFAULT_LLM_CONFIG = {
  temperature: 0.7,
  maxTokens: 4000,
  timeout: 30000,
};

export const DEFAULT_BROWSER_CONFIG = {
  browsers: ['chromium'] as const,
  headless: true,
  viewport: { width: 1280, height: 720 },
};

export const DEFAULT_API_CONFIG = {
  timeout: 30000,
  retries: 3,
};

export const DEFAULT_VISUAL_CONFIG = {
  threshold: 0.1,
  fullPage: false,
  animations: 'disabled' as const,
};

export const SUPPORTED_TEST_TYPES = ['e2e_web', 'api', 'visual', 'unit'] as const;

export const CACHE_TTL = {
  LLM_RESPONSE: 3600, // 1 hour
  TEST_RESULT: 86400, // 24 hours
  PROJECT_SETTINGS: 300, // 5 minutes
};

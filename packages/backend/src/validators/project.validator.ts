import Joi from 'joi';

const browserConfigSchema = Joi.object({
  browsers: Joi.array()
    .items(Joi.string().valid('chromium', 'firefox', 'webkit'))
    .max(3)
    .optional(),
  headless: Joi.boolean().optional(),
  slowMo: Joi.number().min(0).max(10000).optional(),
  viewport: Joi.object({
    width: Joi.number().min(320).max(7680).required(),
    height: Joi.number().min(240).max(4320).required(),
  }).optional(),
  deviceScale: Joi.number().min(0.5).max(4).optional(),
  locale: Joi.string().max(10).optional(),
});

const apiConfigSchema = Joi.object({
  baseUrl: Joi.string().uri().max(500).optional(),
  headers: Joi.object()
    .pattern(Joi.string().max(100), Joi.string().max(1000))
    .max(50)
    .optional(),
  timeout: Joi.number().min(1000).max(120000).optional(),
  retries: Joi.number().min(0).max(10).optional(),
});

const visualConfigSchema = Joi.object({
  threshold: Joi.number().min(0).max(1).optional(),
  fullPage: Joi.boolean().optional(),
  animations: Joi.string().valid('disabled', 'allow').optional(),
});

const aiConfigSchema = Joi.object({
  provider: Joi.string().valid('openai', 'anthropic', 'ollama').required(),
  model: Joi.string().max(100).required(),
  enableAutoHealing: Joi.boolean().optional(),
  enableCodeReview: Joi.boolean().optional(),
  cacheEnabled: Joi.boolean().optional(),
});

const settingsSchema = Joi.object({
  defaultTestType: Joi.string().valid('e2e_web', 'api', 'visual', 'unit').optional(),
  browserConfig: browserConfigSchema.optional(),
  apiConfig: apiConfigSchema.optional(),
  visualConfig: visualConfigSchema.optional(),
  aiConfig: aiConfigSchema.optional(),
}).unknown(false);

export const createProjectSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(1000).optional().allow(''),
  repository: Joi.string().uri().max(500).optional(),
  framework: Joi.string().max(50).optional(),
  language: Joi.string().max(50).optional(),
  settings: settingsSchema.optional(),
});

export const updateProjectSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  description: Joi.string().max(1000).optional().allow(''),
  repository: Joi.string().uri().max(500).optional(),
  framework: Joi.string().max(50).optional(),
  language: Joi.string().max(50).optional(),
  settings: settingsSchema.optional(),
}).min(1);

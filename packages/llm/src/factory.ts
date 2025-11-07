import {
  ILLMProvider,
  LLMConfig,
  LLMProvider as LLMProviderEnum,
} from '@ai-automation/shared';

import { AnthropicProvider } from './providers/anthropic.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { OpenAIProvider } from './providers/openai.provider';

export class LLMFactory {
  static createProvider(config: LLMConfig): ILLMProvider {
    switch (config.provider) {
      case LLMProviderEnum.OPENAI:
        return new OpenAIProvider(config);
      case LLMProviderEnum.ANTHROPIC:
        return new AnthropicProvider(config);
      case LLMProviderEnum.OLLAMA:
        return new OllamaProvider(config);
      default:
        throw new Error(`Unsupported LLM provider: ${config.provider}`);
    }
  }

  static async validateProvider(config: LLMConfig): Promise<boolean> {
    try {
      const provider = this.createProvider(config);
      return await provider.validateConfig();
    } catch (error) {
      console.error('Provider validation failed:', error);
      return false;
    }
  }
}

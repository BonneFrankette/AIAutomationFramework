import {
  ILLMProvider,
  LLMCompletionRequest,
  LLMCompletionResponse,
  LLMProvider,
} from '@ai-automation/shared';
import crypto from 'crypto';

interface CacheEntry {
  response: LLMCompletionResponse;
  timestamp: number;
}

export class CachedLLMProvider implements ILLMProvider {
  name: LLMProvider;
  private provider: ILLMProvider;
  private cache: Map<string, CacheEntry> = new Map();
  private ttl: number;

  constructor(provider: ILLMProvider, ttlSeconds = 3600) {
    this.provider = provider;
    this.name = provider.name;
    this.ttl = ttlSeconds * 1000;
  }

  private getCacheKey(request: LLMCompletionRequest): string {
    const normalized = {
      messages: request.messages,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
    };
    return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
  }

  private isExpired(timestamp: number): boolean {
    return Date.now() - timestamp > this.ttl;
  }

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse> {
    const cacheKey = this.getCacheKey(request);
    const cached = this.cache.get(cacheKey);

    if (cached && !this.isExpired(cached.timestamp)) {
      console.log('LLM cache hit');
      return { ...cached.response, cached: true };
    }

    const response = await this.provider.complete(request);
    this.cache.set(cacheKey, {
      response,
      timestamp: Date.now(),
    });

    this.cleanExpiredCache();
    return response;
  }

  async streamComplete(
    request: LLMCompletionRequest,
    onChunk: (chunk: string) => void
  ): Promise<LLMCompletionResponse> {
    const cacheKey = this.getCacheKey(request);
    const cached = this.cache.get(cacheKey);

    if (cached && !this.isExpired(cached.timestamp)) {
      console.log('LLM cache hit (stream mode)');
      onChunk(cached.response.content);
      return { ...cached.response, cached: true };
    }

    const response = await this.provider.streamComplete(request, onChunk);
    this.cache.set(cacheKey, {
      response,
      timestamp: Date.now(),
    });

    this.cleanExpiredCache();
    return response;
  }

  async validateConfig(): Promise<boolean> {
    return this.provider.validateConfig();
  }

  clearCache(): void {
    this.cache.clear();
  }

  private cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttl) {
        this.cache.delete(key);
      }
    }
  }

  getCacheStats(): { size: number; keys: number } {
    return {
      size: this.cache.size,
      keys: this.cache.size,
    };
  }
}

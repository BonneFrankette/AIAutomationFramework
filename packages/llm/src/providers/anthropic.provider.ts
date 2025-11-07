import {
  ILLMProvider,
  LLMCompletionRequest,
  LLMCompletionResponse,
  LLMConfig,
  LLMProvider,
} from '@ai-automation/shared';
import Anthropic from '@anthropic-ai/sdk';

export class AnthropicProvider implements ILLMProvider {
  name = LLMProvider.ANTHROPIC;
  private client: Anthropic;
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
    });
  }

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse> {
    try {
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter((m) => m.role !== 'system');

      const response = await this.client.messages.create({
        model: this.config.model,
        system: systemMessage?.content,
        messages: conversationMessages.map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        })),
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? this.config.maxTokens ?? 4000,
      });

      const textContent = response.content.find((c) => c.type === 'text');
      if (!textContent || textContent.type !== 'text') {
        throw new Error('No text content in Anthropic response');
      }

      return {
        content: textContent.text,
        model: response.model,
        usage: {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
      };
    } catch (error) {
      console.error('Anthropic completion error:', error);
      throw new Error(`Anthropic API error: ${String(error)}`);
    }
  }

  async streamComplete(
    request: LLMCompletionRequest,
    onChunk: (chunk: string) => void
  ): Promise<LLMCompletionResponse> {
    try {
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter((m) => m.role !== 'system');

      const stream = await this.client.messages.create({
        model: this.config.model,
        system: systemMessage?.content,
        messages: conversationMessages.map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        })),
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? this.config.maxTokens ?? 4000,
        stream: true,
      });

      let fullContent = '';
      let modelName = this.config.model;

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          const delta = event.delta.text;
          fullContent += delta;
          onChunk(delta);
        }
        if (event.type === 'message_start') {
          modelName = event.message.model;
        }
      }

      return {
        content: fullContent,
        model: modelName,
      };
    } catch (error) {
      console.error('Anthropic streaming error:', error);
      throw new Error(`Anthropic streaming error: ${String(error)}`);
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      await this.client.messages.create({
        model: this.config.model,
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 10,
      });
      return true;
    } catch (error) {
      console.error('Anthropic config validation failed:', error);
      return false;
    }
  }
}

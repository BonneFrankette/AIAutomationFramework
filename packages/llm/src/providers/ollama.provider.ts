import {
  ILLMProvider,
  LLMCompletionRequest,
  LLMCompletionResponse,
  LLMConfig,
  LLMProvider,
} from '@ai-automation/shared';
import axios, { AxiosInstance } from 'axios';

interface OllamaMessage {
  role: string;
  content: string;
}

interface OllamaResponse {
  model: string;
  created_at: string;
  message: OllamaMessage;
  done: boolean;
  total_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
}

export class OllamaProvider implements ILLMProvider {
  name = LLMProvider.OLLAMA;
  private client: AxiosInstance;
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
    const baseURL = config.baseUrl || 'http://localhost:11434';

    this.client = axios.create({
      baseURL,
      timeout: config.timeout || 60000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse> {
    try {
      const response = await this.client.post<OllamaResponse>('/api/chat', {
        model: this.config.model,
        messages: request.messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        stream: false,
        options: {
          temperature: request.temperature ?? this.config.temperature ?? 0.7,
          num_predict: request.maxTokens ?? this.config.maxTokens ?? 4000,
        },
      });

      const data = response.data;

      return {
        content: data.message.content,
        model: data.model,
        usage: {
          promptTokens: data.prompt_eval_count ?? 0,
          completionTokens: data.eval_count ?? 0,
          totalTokens: (data.prompt_eval_count ?? 0) + (data.eval_count ?? 0),
        },
      };
    } catch (error) {
      console.error('Ollama completion error:', error);
      throw new Error(`Ollama API error: ${String(error)}`);
    }
  }

  async streamComplete(
    request: LLMCompletionRequest,
    onChunk: (chunk: string) => void
  ): Promise<LLMCompletionResponse> {
    try {
      const response = await this.client.post(
        '/api/chat',
        {
          model: this.config.model,
          messages: request.messages.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          stream: true,
          options: {
            temperature: request.temperature ?? this.config.temperature ?? 0.7,
            num_predict: request.maxTokens ?? this.config.maxTokens ?? 4000,
          },
        },
        {
          responseType: 'stream',
        }
      );

      let fullContent = '';
      let modelName = this.config.model;

      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk: Buffer) => {
          const lines = chunk.toString().split('\n').filter(Boolean);

          for (const line of lines) {
            try {
              const json = JSON.parse(line) as OllamaResponse;
              if (json.message?.content) {
                const delta = json.message.content;
                fullContent += delta;
                onChunk(delta);
              }
              if (json.model) {
                modelName = json.model;
              }
              if (json.done) {
                resolve({
                  content: fullContent,
                  model: modelName,
                  usage: {
                    promptTokens: json.prompt_eval_count ?? 0,
                    completionTokens: json.eval_count ?? 0,
                    totalTokens: (json.prompt_eval_count ?? 0) + (json.eval_count ?? 0),
                  },
                });
              }
            } catch (parseError) {
              console.error('Failed to parse Ollama stream chunk:', parseError);
            }
          }
        });

        response.data.on('error', (error: Error) => {
          reject(new Error(`Ollama streaming error: ${error.message}`));
        });
      });
    } catch (error) {
      console.error('Ollama streaming error:', error);
      throw new Error(`Ollama streaming error: ${String(error)}`);
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      const response = await this.client.get('/api/tags');
      const models = response.data?.models || [];
      const modelExists = models.some(
        (m: { name: string }) => m.name === this.config.model
      );

      if (!modelExists) {
        console.warn(
          `Model ${this.config.model} not found in Ollama. Available models:`,
          models.map((m: { name: string }) => m.name)
        );
        return false;
      }

      return true;
    } catch (error) {
      console.error('Ollama config validation failed:', error);
      return false;
    }
  }
}

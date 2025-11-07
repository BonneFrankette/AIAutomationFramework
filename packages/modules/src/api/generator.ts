import { ILLMProvider, TestType } from '@ai-automation/shared';
import { getTestGeneratorPrompt } from '@ai-automation/llm';
import { APITestCase, APITestConfig, GeneratedAPITest } from './types';

export class APITestGenerator {
  constructor(private llmProvider: ILLMProvider) {}

  async generateFromNaturalLanguage(
    description: string,
    config: APITestConfig
  ): Promise<GeneratedAPITest> {
    const testCases = await this.parseDescription(description, config);
    const code = await this.generateTestCode(testCases, config);

    return {
      code,
      testCases,
      dependencies: ['axios', '@types/node'],
    };
  }

  private async parseDescription(
    description: string,
    config: APITestConfig
  ): Promise<APITestCase[]> {
    const prompt = `Parse this API test description into structured test cases.

Description:
${description}

Base URL: ${config.baseUrl}

Return a JSON array of API test cases:
{
  "testCases": [
    {
      "name": "Test case name",
      "description": "What this test does",
      "method": "GET|POST|PUT|DELETE|PATCH",
      "endpoint": "/api/endpoint",
      "headers": {},
      "body": {},
      "queryParams": {},
      "expectedStatus": 200,
      "assertions": [
        {
          "type": "status|body|header|jsonPath|responseTime",
          "path": "data.users[0].email",
          "operator": "equals|contains|matches|lessThan|greaterThan",
          "value": "expected value"
        }
      ]
    }
  ]
}

Important:
- Include all HTTP methods (GET, POST, PUT, DELETE, PATCH)
- Add realistic request bodies for POST/PUT
- Include relevant query parameters
- Add comprehensive assertions`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.API, '') },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
    });

    try {
      const parsed = JSON.parse(this.extractJsonFromResponse(response.content));
      return parsed.testCases || [];
    } catch (error) {
      throw new Error(`Failed to parse LLM response: ${String(error)}`);
    }
  }

  private async generateTestCode(
    testCases: APITestCase[],
    config: APITestConfig
  ): Promise<string> {
    const prompt = `Generate TypeScript API test code using axios.

Test Cases:
${JSON.stringify(testCases, null, 2)}

Configuration:
${JSON.stringify(config, null, 2)}

Requirements:
- Use TypeScript
- Use axios for HTTP requests
- Include proper error handling
- Add request/response logging
- Validate status codes
- Validate response structure
- Include response time checks
- Add descriptive test names
- Use async/await

Generate complete, runnable code.`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.API, '') },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
      maxTokens: 4000,
    });

    return this.extractCodeFromResponse(response.content);
  }

  private extractJsonFromResponse(response: string): string {
    const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/\{[\s\S]*\}/);
    return jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : response;
  }

  private extractCodeFromResponse(response: string): string {
    const codeMatch =
      response.match(/```typescript\n([\s\S]*?)\n```/) ||
      response.match(/```ts\n([\s\S]*?)\n```/) ||
      response.match(/```javascript\n([\s\S]*?)\n```/);

    return codeMatch ? codeMatch[1] : response;
  }
}

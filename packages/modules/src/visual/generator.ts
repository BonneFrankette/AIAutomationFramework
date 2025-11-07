import { ILLMProvider, TestType } from '@ai-automation/shared';
import { getTestGeneratorPrompt } from '@ai-automation/llm';
import { VisualTestCase, VisualTestConfig, GeneratedVisualTest } from './types';

export class VisualTestGenerator {
  constructor(private llmProvider: ILLMProvider) {}

  async generateFromNaturalLanguage(
    description: string,
    config: VisualTestConfig
  ): Promise<GeneratedVisualTest> {
    const testCases = await this.parseDescription(description, config);
    const code = await this.generateTestCode(testCases, config);

    return {
      code,
      testCases,
      dependencies: ['playwright', 'pixelmatch', 'pngjs'],
      config,
    };
  }

  private async parseDescription(
    description: string,
    config: VisualTestConfig
  ): Promise<VisualTestCase[]> {
    const prompt = `Parse this visual regression test description into structured test cases.

Description:
${description}

Configuration:
${JSON.stringify(config, null, 2)}

Return a JSON array of visual test cases:
{
  "testCases": [
    {
      "name": "Test case name",
      "url": "https://example.com/page",
      "description": "What this test validates",
      "selector": "Optional CSS selector for specific element",
      "hideSelectors": ["selector1", "selector2"],
      "waitForSelector": "selector to wait for before capture",
      "waitForTimeout": 5000,
      "threshold": 0.01,
      "viewports": [
        { "width": 1920, "height": 1080, "name": "desktop" },
        { "width": 375, "height": 667, "name": "mobile" }
      ]
    }
  ]
}

Important:
- Include URLs for all pages to test
- Specify viewports for responsive testing
- Add selectors to hide dynamic content (dates, ads, animations)
- Set appropriate thresholds for acceptable differences
- Consider different user states (logged in/out, different roles)`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.VISUAL, '') },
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
    testCases: VisualTestCase[],
    config: VisualTestConfig
  ): Promise<string> {
    const prompt = `Generate TypeScript visual regression test code using Playwright and pixelmatch.

Test Cases:
${JSON.stringify(testCases, null, 2)}

Configuration:
${JSON.stringify(config, null, 2)}

Requirements:
- Use TypeScript with Playwright
- Use pixelmatch for image comparison
- Capture screenshots for each viewport
- Hide dynamic elements before capture
- Compare against baseline images
- Generate diff images on mismatch
- Handle missing baseline (create new)
- Return detailed comparison results
- Use async/await
- Include error handling

Generate complete, runnable code.`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.VISUAL, '') },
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

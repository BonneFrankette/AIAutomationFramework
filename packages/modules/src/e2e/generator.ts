import { ILLMProvider, TestType } from '@ai-automation/shared';
import { getTestGeneratorPrompt } from '@ai-automation/llm';
import { E2ETestCase, E2ETestConfig, GeneratedTest, PageObjectModel } from './types';

export class E2ETestGenerator {
  constructor(private llmProvider: ILLMProvider) {}

  async generateFromNaturalLanguage(
    description: string,
    config: E2ETestConfig
  ): Promise<GeneratedTest> {
    // Parse the description to extract test cases
    const testCases = await this.parseDescription(description);

    // Generate page objects
    const pageObjects = await this.generatePageObjects(testCases, config);

    // Generate the actual test code
    const code = await this.generateTestCode(testCases, pageObjects, config);

    return {
      code,
      pageObjects,
      testCases,
      dependencies: ['@playwright/test', 'playwright'],
    };
  }

  private async parseDescription(description: string): Promise<E2ETestCase[]> {
    const prompt = `Parse this test description into structured test cases.

Description:
${description}

Return a JSON array of test cases with this structure:
{
  "testCases": [
    {
      "name": "Test case name",
      "description": "What this test does",
      "steps": [
        {
          "action": "navigate|click|fill|select|wait|assert|screenshot",
          "description": "Human readable step description",
          "selector": "CSS selector or data-testid",
          "value": "Value to input (for fill/select)",
          "expectedValue": "Expected value (for assert)",
          "timeout": 5000
        }
      ]
    }
  ]
}

Important:
- Prefer data-testid selectors when possible
- Use semantic selectors as fallback
- Include clear assertions
- Add waits for dynamic content`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.E2E_WEB, '') },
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

  private async generatePageObjects(
    testCases: E2ETestCase[],
    config: E2ETestConfig
  ): Promise<PageObjectModel[]> {
    // Extract unique pages from test cases
    const pages = new Set<string>();
    testCases.forEach((tc) => {
      tc.steps.forEach((step) => {
        if (step.action === 'navigate' && step.value) {
          const url = new URL(step.value, config.baseUrl);
          pages.add(url.pathname);
        }
      });
    });

    const pageObjects: PageObjectModel[] = [];

    for (const pagePath of pages) {
      const pageSteps = testCases
        .flatMap((tc) => tc.steps)
        .filter((step) => {
          if (step.action === 'navigate' && step.value) {
            const url = new URL(step.value, config.baseUrl);
            return url.pathname === pagePath;
          }
          return false;
        });

      const selectors: Record<string, string> = {};
      const methods: any[] = [];

      // Extract selectors from steps
      testCases.forEach((tc) => {
        tc.steps.forEach((step) => {
          if (step.selector) {
            const selectorName = this.generateSelectorName(step.description);
            selectors[selectorName] = step.selector;
          }
        });
      });

      pageObjects.push({
        name: this.generatePageObjectName(pagePath),
        url: pagePath,
        selectors,
        methods,
      });
    }

    return pageObjects;
  }

  private async generateTestCode(
    testCases: E2ETestCase[],
    pageObjects: PageObjectModel[],
    config: E2ETestConfig
  ): Promise<string> {
    const prompt = `Generate Playwright test code for these test cases.

Test Cases:
${JSON.stringify(testCases, null, 2)}

Page Objects:
${JSON.stringify(pageObjects, null, 2)}

Configuration:
${JSON.stringify(config, null, 2)}

Requirements:
- Use TypeScript
- Use Playwright's test and expect APIs
- Implement page object pattern
- Use async/await
- Include proper error handling
- Add descriptive test names
- Use data-testid selectors preferably
- Add comments for complex steps

Generate complete, runnable Playwright test code.`;

    const response = await this.llmProvider.complete({
      messages: [
        { role: 'system', content: getTestGeneratorPrompt(TestType.E2E_WEB, '') },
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

    if (codeMatch) {
      return codeMatch[1];
    }

    // If no code block found, return the whole response
    return response;
  }

  private generatePageObjectName(pagePath: string): string {
    const parts = pagePath.split('/').filter(Boolean);
    if (parts.length === 0) return 'HomePage';

    return (
      parts
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('') + 'Page'
    );
  }

  private generateSelectorName(description: string): string {
    return description
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
  }
}

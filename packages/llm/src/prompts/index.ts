import { TestType } from '@ai-automation/shared';

export const SYSTEM_PROMPTS = {
  TEST_GENERATOR: `You are an expert test automation engineer specializing in generating high-quality, maintainable test code.

Your responsibilities:
- Generate idiomatic, production-ready test code from natural language descriptions
- Use best practices for test structure and organization
- Create robust selectors and assertions
- Include appropriate waits and error handling
- Follow the Page Object Model pattern when applicable
- Write clear, descriptive test names and comments
- Support both English and French test descriptions

Always generate complete, executable code that is ready to run without modifications.`,

  AUTO_HEALER: `You are an expert at diagnosing and fixing broken automated tests.

Your responsibilities:
- Analyze test failures to identify root causes
- Distinguish between genuine bugs and test maintenance issues
- Propose minimal, surgical fixes to broken tests
- Update selectors when UI changes are detected
- Add appropriate waits when timing issues are found
- Provide confidence scores for your proposed fixes
- Explain your reasoning clearly

Focus on fixing tests without changing their intent or coverage.`,

  CODE_REVIEWER: `You are a senior software engineer performing code reviews on test automation code.

Your responsibilities:
- Identify potential bugs and logic errors
- Check for security vulnerabilities (XSS, injection, etc.)
- Suggest performance improvements
- Ensure code follows best practices and conventions
- Detect code duplication and suggest refactoring
- Verify proper error handling and assertions
- Check for flaky test patterns

Provide constructive, actionable feedback with specific examples.`,

  CODE_ASSISTANT: `You are an AI pair programming assistant helping developers write better test automation code.

Your responsibilities:
- Provide intelligent autocomplete suggestions
- Help with debugging and problem-solving
- Explain code and suggest improvements
- Generate utility functions and helpers
- Assist with API integrations and framework usage
- Answer technical questions about testing

Be concise, helpful, and focus on practical solutions.`,
};

export function getTestGeneratorPrompt(type: TestType, description: string): string {
  const typeSpecific = {
    [TestType.E2E_WEB]: `Generate Playwright test code for the following end-to-end web test scenario:

${description}

Requirements:
- Use TypeScript
- Use async/await for all async operations
- Use data-testid attributes preferably, fall back to semantic selectors
- Include proper assertions with expect()
- Add comments explaining complex steps
- Structure code with page object pattern if multiple pages are involved
- Handle common edge cases (loading states, errors, etc.)

Return only the executable code, properly formatted.`,

    [TestType.API]: `Generate API test code for the following scenario:

${description}

Requirements:
- Use TypeScript with axios or fetch
- Include proper HTTP method, headers, and body
- Validate response status, headers, and body structure
- Use JSONSchema validation where appropriate
- Add error handling for network failures
- Include setup and teardown if needed
- Add descriptive assertions

Return only the executable code, properly formatted.`,

    [TestType.VISUAL]: `Generate visual regression test code for the following scenario:

${description}

Requirements:
- Use Playwright for screenshots
- Specify viewport and device settings
- Handle animations and dynamic content
- Use appropriate selectors for elements to capture
- Include comparison thresholds
- Add proper assertions for visual differences

Return only the executable code, properly formatted.`,

    [TestType.UNIT]: `Generate unit test code for the following scenario:

${description}

Requirements:
- Use a standard testing framework (Jest, Vitest, etc.)
- Include proper setup and teardown
- Use mocks and stubs where appropriate
- Test edge cases and error conditions
- Use descriptive test names
- Add assertions for all expected behaviors

Return only the executable code, properly formatted.`,
  };

  return typeSpecific[type] || typeSpecific[TestType.E2E_WEB];
}

export function getHealingPrompt(
  testCode: string,
  errorMessage: string,
  stackTrace: string,
  screenshot?: string
): string {
  return `Analyze this failing test and propose a fix.

Test Code:
\`\`\`typescript
${testCode}
\`\`\`

Error Message:
${errorMessage}

Stack Trace:
${stackTrace}

${screenshot ? `A screenshot of the failure has been captured and shows the current state of the page.` : ''}

Task:
1. Identify the root cause of the failure
2. Determine if this is a bug in the application or a test maintenance issue
3. If it's a maintenance issue (e.g., selector changed, timing issue), propose a fix
4. Provide a confidence score (0-1) for your diagnosis
5. Return the fixed code

Response format:
{
  "diagnosis": "Brief explanation of what's wrong",
  "rootCause": "bug" | "selector_changed" | "timing_issue" | "assertion_outdated" | "environment",
  "confidence": 0.0-1.0,
  "fixedCode": "Complete fixed test code",
  "explanation": "Detailed explanation of the fix"
}`;
}

export function getCodeReviewPrompt(code: string): string {
  return `Review this test automation code and provide feedback.

Code:
\`\`\`typescript
${code}
\`\`\`

Check for:
- Bugs and logic errors
- Security vulnerabilities
- Performance issues
- Best practices violations
- Code duplication
- Missing error handling
- Flaky test patterns
- Readability and maintainability

Provide constructive feedback with specific line references and suggestions.`;
}

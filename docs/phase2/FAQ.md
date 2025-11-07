# Frequently Asked Questions (FAQ)

## General

### Q: What types of tests can I generate?
**A:** Currently supports:
- **E2E Web Tests** - Browser automation with Playwright
- **API Tests** - REST/GraphQL endpoint testing
- **Visual Tests** - Screenshot comparison for UI regression

### Q: Which LLM providers are supported?
**A:**
- OpenAI (GPT-4o, GPT-4, GPT-3.5-turbo)
- Anthropic (Claude 3.5 Sonnet, Claude 3 Opus)
- Ollama (local models - llama2, codellama, mistral)

### Q: Can I use it without an LLM API key?
**A:** Yes! Use Ollama for local, free LLM inference. No API keys needed.

## Test Generation

### Q: How do I write effective test descriptions?
**A:** Be specific and use step-by-step format:
```
Good:
1. Navigate to /login
2. Fill email: user@test.com
3. Click Submit
4. Verify redirect to /dashboard

Bad:
Test the login
```

### Q: Can I edit generated tests?
**A:** Yes! Use the `PATCH /api/tests/:id` endpoint to update the code.

### Q: What if the generated test doesn't work?
**A:** Use the regenerate endpoint with feedback:
```bash
POST /api/tests/:id/regenerate
{ "feedback": "The selector is wrong, use data-testid='submit-btn'" }
```

### Q: How long does test generation take?
**A:** Typically 5-15 seconds depending on:
- LLM provider (OpenAI fastest, Ollama slowest)
- Test complexity
- Network latency

## Test Execution

### Q: Can I run tests in parallel?
**A:** Yes! Configure `maxParallel` in execution config:
```json
{
  "maxParallel": 5
}
```

### Q: How do I handle flaky tests?
**A:** Use the `retries` option:
```json
{
  "retries": 3
}
```

### Q: Can I cancel running tests?
**A:** Yes! `POST /api/tests/executions/:id/cancel`

### Q: Where are test artifacts stored?
**A:** In `./test-artifacts/` by default. Configure with `ARTIFACTS_DIR` env variable.

## E2E Tests

### Q: Which browsers are supported?
**A:** Chromium, Firefox, and WebKit (via Playwright)

### Q: Can I run tests in headless mode?
**A:** Yes, it's the default. Set `headless: false` to see the browser.

### Q: How do I debug E2E tests?
**A:** Set:
```json
{
  "headless": false,
  "slowMo": 1000,
  "screenshots": "on"
}
```

### Q: What if an element selector changes?
**A:** The framework uses robust selector strategies with fallbacks:
1. data-testid (preferred)
2. ARIA roles
3. Text content
4. Placeholders

## API Tests

### Q: Can I test authenticated APIs?
**A:** Yes! Add headers to your test config:
```json
{
  "headers": {
    "Authorization": "Bearer your-token"
  }
}
```

### Q: How do I test GraphQL?
**A:** Use POST method with GraphQL query in body:
```json
{
  "method": "POST",
  "endpoint": "/graphql",
  "body": {
    "query": "{ user(id: 1) { name } }"
  }
}
```

### Q: Can I validate response schemas?
**A:** Yes! Use JSONPath assertions:
```json
{
  "type": "jsonPath",
  "path": "data.user.email",
  "operator": "matches",
  "value": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
}
```

## Visual Tests

### Q: What is a good threshold value?
**A:**
- `0.001` - Static pages with no dynamic content
- `0.01` - Normal pages (recommended)
- `0.05` - Pages with some dynamic content
- `0.10` - Very dynamic pages

### Q: How do I handle dynamic content?
**A:** Use `hideSelectors` to hide dynamic elements:
```json
{
  "hideSelectors": [".timestamp", ".advertisement"]
}
```

### Q: When should I update baselines?
**A:** Only when you intentionally change the UI design.

### Q: Can I test responsive design?
**A:** Yes! Specify multiple viewports:
```json
{
  "viewports": [
    {"width": 1920, "height": 1080, "name": "desktop"},
    {"width": 375, "height": 667, "name": "mobile"}
  ]
}
```

## Performance

### Q: How many tests can run concurrently?
**A:** Default is 3. Increase with `maxParallel` but consider:
- Server resources
- Database connections
- API rate limits

### Q: How do I optimize test execution speed?
**A:**
- Run tests in parallel
- Use headless mode for E2E
- Cache API responses
- Use faster LLM models (gpt-3.5-turbo vs gpt-4o)

### Q: What's the maximum test plan size?
**A:** No hard limit, but recommended < 100 test cases per plan for maintainability.

## Troubleshooting

### Q: Test generation fails with "LLM provider error"
**A:** Check:
1. API key is correct
2. API key has credits/quota
3. Network connectivity
4. LLM provider status page

### Q: E2E test fails with "Element not found"
**A:**
1. Add explicit waits: `waitForSelector`
2. Increase timeout
3. Check if element uses dynamic IDs
4. Try different selector strategy

### Q: Visual test always fails
**A:**
- Check if dynamic elements are hidden
- Verify fonts are loaded
- Increase threshold
- Ensure stable test environment

### Q: WebSocket disconnects
**A:** Check:
- JWT token is valid
- Network stability
- Server logs for errors

## Integration

### Q: Can I integrate with CI/CD?
**A:** Yes! Coming in Phase 4. Manual integration possible via API.

### Q: Can I export test results?
**A:** Yes! Results are available via:
- JSON API response
- Artifacts (screenshots, videos, logs)

### Q: Can I run tests locally without the backend?
**A:** The generated code is standard Playwright/Axios - you can run it independently!

## Pricing & Limits

### Q: Is there a rate limit?
**A:** Yes:
- Auth endpoints: 5 requests / 15 minutes
- API endpoints: 100 requests / 15 minutes

### Q: What are LLM costs?
**A:**
- OpenAI GPT-4o: ~$0.01-0.05 per test
- Anthropic Claude: ~$0.01-0.03 per test
- Ollama: Free (local)

### Q: Can I use it commercially?
**A:** Yes! MIT License - free for commercial use.

## Contributing

### Q: How can I contribute?
**A:** See [CONTRIBUTING.md](../../CONTRIBUTING.md)

### Q: Can I add support for other test types?
**A:** Yes! The architecture is modular. See [CONTRIBUTING_PHASE2.md](./CONTRIBUTING.md)

### Q: Where do I report bugs?
**A:** [GitHub Issues](https://github.com/BonneFrankette/AIAutomationFramework/issues)

---

**Still have questions?**
- Check [Troubleshooting Guide](./TROUBLESHOOTING.md)
- Ask in [GitHub Discussions](https://github.com/BonneFrankette/AIAutomationFramework/discussions)

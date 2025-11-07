# Phase 2 Quick Start Guide - 5 Minutes

Get started with AI-powered test generation and execution in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Docker and Docker Compose installed
- pnpm installed (`npm install -g pnpm`)
- OpenAI API key OR Anthropic API key (or use local Ollama)

## Step 1: Clone and Install (1 minute)

```bash
git clone https://github.com/BonneFrankette/AIAutomationFramework.git
cd AIAutomationFramework
pnpm install
```

## Step 2: Start Services (1 minute)

```bash
# Start PostgreSQL, Redis, and Ollama
docker-compose up -d

# Wait for services to be ready (check with)
docker-compose ps
```

## Step 3: Configure Environment (30 seconds)

```bash
cd packages/backend

# Copy example env file
cp .env.example .env

# Edit .env and add your LLM API key
nano .env
```

Add your API key:
```env
# Choose ONE:
OPENAI_API_KEY=sk-your-key-here
# OR
ANTHROPIC_API_KEY=sk-ant-your-key-here
# OR use local Ollama (no key needed)
```

## Step 4: Run Database Migration (30 seconds)

```bash
# Still in packages/backend
npx prisma migrate dev
npx prisma generate
```

## Step 5: Start Backend (30 seconds)

```bash
# Still in packages/backend
pnpm run dev
```

You should see:
```
Server running on http://localhost:3000
WebSocket server ready
```

## Step 6: Test the API (1 minute)

### Create a User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "SecurePass123"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "...",
      "email": "test@example.com",
      "name": "Test User"
    }
  }
}
```

**Save the token!** You'll need it for authenticated requests.

### Create a Project

```bash
export TOKEN="your-token-from-above"

curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "My First Project",
    "description": "Testing the AI Automation Framework",
    "framework": "playwright",
    "language": "typescript"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "proj-123...",
    "name": "My First Project",
    ...
  }
}
```

**Save the project ID!**

## Step 7: Generate Your First Test (1 minute)

### E2E Test Example

```bash
export PROJECT_ID="your-project-id-from-above"

curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "'$PROJECT_ID'",
    "testType": "e2e_web",
    "description": "Test the login page:\n1. Go to https://example.com/login\n2. Enter email: user@test.com\n3. Enter password: password123\n4. Click Login button\n5. Verify dashboard appears",
    "config": {
      "baseUrl": "https://example.com",
      "browsers": ["chromium"],
      "headless": true
    },
    "llmProvider": "openai",
    "llmModel": "gpt-4o"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "testPlanId": "test-456...",
    "code": "// Generated Playwright test code...",
    "testCases": [...],
    "dependencies": ["playwright", "@playwright/test"],
    "estimatedDuration": 30
  }
}
```

### API Test Example

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "'$PROJECT_ID'",
    "testType": "api",
    "description": "Test the /users API:\n1. GET /users - should return 200\n2. POST /users with name and email - should return 201\n3. GET /users/:id - should return the user\n4. DELETE /users/:id - should return 204",
    "config": {
      "baseUrl": "https://jsonplaceholder.typicode.com",
      "timeout": 10000
    }
  }'
```

### Visual Test Example

```bash
curl -X POST http://localhost:3000/api/tests/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "projectId": "'$PROJECT_ID'",
    "testType": "visual",
    "description": "Test homepage for visual regressions:\n- Desktop (1920x1080)\n- Mobile (375x667)\nHide: .advertisement, .timestamp",
    "config": {
      "baselineDir": "./baselines",
      "outputDir": "./test-results",
      "threshold": 0.01,
      "viewports": [
        {"width": 1920, "height": 1080, "name": "desktop"},
        {"width": 375, "height": 667, "name": "mobile"}
      ]
    }
  }'
```

## Step 8: Execute a Test (30 seconds)

```bash
export TEST_PLAN_ID="test-456..."

curl -X POST http://localhost:3000/api/tests/$TEST_PLAN_ID/execute \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "maxParallel": 3,
    "retries": 2
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "executionId": "exec-789...",
    "message": "Test execution started"
  }
}
```

## Step 9: Check Execution Status

```bash
export EXECUTION_ID="exec-789..."

curl -X GET http://localhost:3000/api/tests/executions/$EXECUTION_ID \
  -H "Authorization: Bearer $TOKEN"
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "exec-789...",
    "status": "passed",
    "duration": 15234,
    "summary": {
      "total": 5,
      "passed": 5,
      "failed": 0,
      "skipped": 0,
      "successRate": 100
    },
    "results": [...],
    "artifacts": {
      "screenshots": ["..."],
      "videos": ["..."],
      "logs": ["..."]
    }
  }
}
```

## Step 10: View Artifacts

```bash
# Get all artifacts for the execution
curl -X GET http://localhost:3000/api/artifacts/executions/$EXECUTION_ID \
  -H "Authorization: Bearer $TOKEN"

# Download a specific artifact
curl -X GET http://localhost:3000/api/artifacts/artifact-id-123/download \
  -H "Authorization: Bearer $TOKEN" \
  --output screenshot.png
```

## Congratulations! 🎉

You've successfully:
- ✅ Set up the AI Automation Framework
- ✅ Created a user and project
- ✅ Generated tests using AI (E2E, API, or Visual)
- ✅ Executed a test
- ✅ Retrieved results and artifacts

## Next Steps

1. **Read the Tutorials:**
   - [E2E Testing Tutorial](./TUTORIAL_E2E.md)
   - [API Testing Tutorial](./TUTORIAL_API.md)
   - [Visual Testing Tutorial](./TUTORIAL_VISUAL.md)

2. **Explore the Cookbook:**
   - [20+ Practical Recipes](./COOKBOOK.md)

3. **Check the API Reference:**
   - [Complete API Documentation](./API_REFERENCE.md)

4. **Learn Advanced Features:**
   - [Architecture Guide](./ARCHITECTURE.md)
   - [Troubleshooting Guide](./TROUBLESHOOTING.md)
   - [FAQ](./FAQ.md)

## WebSocket Real-time Updates

Want to monitor test execution in real-time? Use WebSocket!

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:3000', {
  auth: { token: 'your-jwt-token' }
});

socket.on('connect', () => {
  console.log('WebSocket connected');
  socket.emit('subscribe:execution', 'exec-789...');
});

socket.on('execution:event', (event) => {
  console.log('Event:', event);
});

socket.on('execution:completed', (data) => {
  console.log('Execution completed:', data);
});
```

## Need Help?

- 📖 [Documentation](../../README.md)
- 🐛 [Report Issues](https://github.com/BonneFrankette/AIAutomationFramework/issues)
- 💬 [Discussions](https://github.com/BonneFrankette/AIAutomationFramework/discussions)

Happy Testing! 🚀

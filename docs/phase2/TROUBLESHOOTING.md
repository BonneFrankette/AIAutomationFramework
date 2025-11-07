# Troubleshooting Guide

Common issues and their solutions.

## Installation Issues

### Error: "pnpm: command not found"

**Solution:**
```bash
npm install -g pnpm
```

### Error: "Docker daemon not running"

**Solution:**
```bash
# Windows
Start Docker Desktop

# Linux
sudo systemctl start docker

# Mac
open -a Docker
```

### Error: "Port 3000 already in use"

**Solution:**
```bash
# Find process using port 3000
# Windows
netstat -ano | findstr :3000

# Linux/Mac
lsof -i :3000

# Kill the process or change port in .env
PORT=3001
```

## Database Issues

### Error: "P1001: Can't reach database server"

**Solution:**
```bash
# Check if PostgreSQL is running
docker-compose ps

# Restart PostgreSQL
docker-compose restart postgres

# Check DATABASE_URL in .env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_automation_dev"
```

### Error: "Prisma schema validation failed"

**Solution:**
```bash
cd packages/backend
npx prisma format
npx prisma generate
npx prisma migrate dev
```

### Error: "Table does not exist"

**Solution:**
```bash
# Run migrations
cd packages/backend
npx prisma migrate dev
```

## Test Generation Issues

### Error: "LLM provider validation failed"

**Causes:**
- Invalid API key
- No API credits
- Network issues

**Solution:**
```bash
# Check API key in .env
OPENAI_API_KEY=sk-your-real-key-here

# Test connectivity
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"

# Try different provider
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

### Error: "Failed to parse LLM response"

**Cause:** LLM returned invalid JSON

**Solution:**
```bash
# Retry the generation
POST /api/tests/:id/regenerate

# Try different model
"llmModel": "gpt-4o"  # instead of gpt-3.5-turbo

# Add more context in description
```

### Generated test code is incorrect

**Solution:**
```bash
# Regenerate with feedback
POST /api/tests/:id/regenerate
{
  "feedback": "The login button uses data-testid='login-btn', not role=button"
}

# Edit the code manually
PATCH /api/tests/:id
{
  "code": "// your corrected code"
}
```

## Test Execution Issues

### E2E Tests

#### Error: "Element not found"

**Solutions:**
```typescript
// Add explicit wait
await page.waitForSelector('[data-testid="submit-btn"]', {
  timeout: 10000
});

// Wait for network
await page.waitForLoadState('networkidle');

// Try different selector
await page.getByRole('button', { name: 'Submit' }).click();
```

#### Error: "Timeout exceeded"

**Solutions:**
```json
{
  "config": {
    "timeout": 60000  // Increase timeout to 60s
  }
}
```

#### Error: "Element is not clickable"

**Solutions:**
```typescript
// Wait for element to be visible
await page.getByTestId('button').waitFor({ state: 'visible' });

// Scroll into view
await page.getByTestId('button').scrollIntoViewIfNeeded();

// Force click
await page.getByTestId('button').click({ force: true });
```

#### Tests are flaky

**Solutions:**
1. Add proper waits
2. Use `waitForLoadState('networkidle')`
3. Increase timeouts
4. Use stable selectors (data-testid)
5. Enable retries:
```json
{
  "retries": 3
}
```

### API Tests

#### Error: "ECONNREFUSED"

**Cause:** API server not reachable

**Solution:**
```bash
# Check baseUrl is correct
{
  "config": {
    "baseUrl": "https://api.example.com"  // NOT localhost if testing remote
  }
}

# Check network/firewall
ping api.example.com
```

#### Error: "401 Unauthorized"

**Solution:**
```json
{
  "headers": {
    "Authorization": "Bearer your-valid-token"
  }
}
```

#### Error: "Assertion failed"

**Solution:**
```bash
# Check actual response
GET /api/tests/executions/:id

# Update assertions
{
  "assertions": [
    {
      "type": "jsonPath",
      "path": "data.user.id",  // Correct path
      "operator": "equals",
      "value": 123
    }
  ]
}
```

### Visual Tests

#### All comparisons fail

**Causes:**
- No baseline exists
- Font rendering differences
- Dynamic content

**Solutions:**
```bash
# Create baseline
# First run will auto-create baseline

# Hide dynamic elements
{
  "hideSelectors": [".timestamp", ".ad"]
}

# Increase threshold
{
  "threshold": 0.02  // 2% instead of 1%
}
```

#### Baseline vs actual dimensions mismatch

**Cause:** Viewport size changed

**Solution:**
```bash
# Delete old baseline
rm baselines/homepage-desktop.png

# Re-run to create new baseline
POST /api/tests/:id/execute
```

#### Too many false positives

**Solutions:**
```json
{
  "hideSelectors": [
    ".advertisement",
    ".timestamp",
    ".random-content",
    ".live-chat"
  ],
  "threshold": 0.03,
  "waitForTimeout": 5000  // Wait for images to load
}
```

## WebSocket Issues

### WebSocket not connecting

**Solutions:**
```javascript
// Check token is valid
const socket = io('http://localhost:3000', {
  auth: { token: 'valid-jwt-token' }
});

// Check server logs
docker-compose logs backend

// Try reconnection
socket.on('disconnect', () => {
  socket.connect();
});
```

### Not receiving execution updates

**Solution:**
```javascript
// Ensure you subscribed
socket.emit('subscribe:execution', executionId);

// Check event listeners
socket.on('execution:event', (event) => {
  console.log('Event:', event);
});

socket.on('connect_error', (error) => {
  console.error('Connection error:', error);
});
```

## Performance Issues

### Test execution is slow

**Solutions:**
1. **Run in parallel:**
```json
{
  "maxParallel": 5
}
```

2. **Use headless mode:**
```json
{
  "headless": true
}
```

3. **Optimize waits:**
```typescript
// Don't use arbitrary waits
// await page.waitForTimeout(5000);  // BAD

// Use smart waits
await page.waitForLoadState('networkidle');  // GOOD
```

4. **Cache LLM responses:** Already enabled by default

### Database queries are slow

**Solution:**
```bash
# Check indexes exist
cd packages/backend
npx prisma studio

# Run query analysis
# Check backend/prisma/schema.prisma for @@index directives
```

## Artifact Issues

### Artifacts not saved

**Solutions:**
```bash
# Check artifacts directory exists
mkdir -p ./test-artifacts

# Check permissions
chmod 755 ./test-artifacts

# Check disk space
df -h

# Set env variable
ARTIFACTS_DIR=./test-artifacts
```

### Cannot download artifacts

**Solutions:**
```bash
# Check file exists
ls -la ./test-artifacts/screenshots/

# Check artifact ID is correct
GET /api/artifacts/executions/:executionId

# Try direct download
curl -O http://localhost:3000/api/artifacts/:id/download \
  -H "Authorization: Bearer $TOKEN"
```

## Authentication Issues

### Error: "Token has been revoked"

**Cause:** Logged out or token invalidated

**Solution:**
```bash
# Login again
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password"
}
```

### Error: "JWT malformed"

**Solution:**
```bash
# Check Authorization header format
Authorization: Bearer eyJhbGc...  # NOT "eyJhbGc..."
```

### Token expires too quickly

**Solution:**
```bash
# Tokens expire in 7 days by default
# Login again or implement refresh token (future feature)
```

## Logging & Debugging

### Enable debug logs

```bash
# Backend
cd packages/backend
DEBUG=* pnpm run dev

# Specific module
DEBUG=express:* pnpm run dev
```

### Check Docker logs

```bash
# All services
docker-compose logs

# Specific service
docker-compose logs backend
docker-compose logs postgres
docker-compose logs redis

# Follow logs
docker-compose logs -f backend
```

### Check database state

```bash
cd packages/backend
npx prisma studio
# Opens GUI at http://localhost:5555
```

## Getting Help

1. **Check logs:**
   - Backend: `docker-compose logs backend`
   - Database: `docker-compose logs postgres`
   - Browser console (F12)

2. **Enable verbose mode:**
   ```json
   {
     "headless": false,
     "slowMo": 1000,
     "screenshots": "on"
   }
   ```

3. **Search existing issues:**
   - [GitHub Issues](https://github.com/BonneFrankette/AIAutomationFramework/issues)

4. **Create new issue:**
   - Include error message
   - Include logs
   - Include steps to reproduce
   - Include environment (OS, Node version, Docker version)

5. **Ask in Discussions:**
   - [GitHub Discussions](https://github.com/BonneFrankette/AIAutomationFramework/discussions)

---

**Still stuck?** Create an issue with:
- Error message
- Full stack trace
- Steps to reproduce
- Environment details
- Relevant logs

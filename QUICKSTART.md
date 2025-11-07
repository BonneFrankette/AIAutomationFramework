# Quick Start Guide

Get the AI Automation Framework running in 5 minutes!

## Prerequisites Check

```bash
node --version  # Should be 20+
pnpm --version  # Should be 8+
docker --version
docker-compose --version
```

If you don't have pnpm:
```bash
npm install -g pnpm
```

## Step-by-Step Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Start Infrastructure

```bash
docker-compose up -d
```

Verify services are running:
```bash
docker-compose ps
```

You should see:
- `ai-automation-db` (PostgreSQL) - port 5432
- `ai-automation-redis` (Redis) - port 6379
- `ai-automation-ollama` (Ollama) - port 11434

### 3. Configure Backend

```bash
cd packages/backend
cp .env.example .env
```

Edit `.env`:
```bash
# Minimal configuration for local development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_automation?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="change-this-in-production-use-random-string"

# Choose your LLM provider
# Option A: Use Ollama (local, free, private)
DEFAULT_LLM_PROVIDER=ollama
DEFAULT_LLM_MODEL=llama3.2
OLLAMA_BASE_URL=http://localhost:11434

# Option B: Use OpenAI (requires API key)
# DEFAULT_LLM_PROVIDER=openai
# DEFAULT_LLM_MODEL=gpt-4o
# OPENAI_API_KEY=sk-...

# Option C: Use Anthropic (requires API key)
# DEFAULT_LLM_PROVIDER=anthropic
# DEFAULT_LLM_MODEL=claude-3-5-sonnet-20241022
# ANTHROPIC_API_KEY=sk-ant-...
```

### 4. Setup Database

```bash
# From packages/backend directory
pnpm db:push
```

This creates all tables in PostgreSQL.

### 5. (Optional) Pull Ollama Model

If using Ollama as your LLM provider:

```bash
docker exec -it ai-automation-ollama ollama pull llama3.2
```

Available models:
- `llama3.2` - 3B params, fast, good for testing
- `llama3.2:7b` - 7B params, better quality
- `mistral` - Alternative option
- `codellama` - Specialized for code

### 6. Start Development Servers

```bash
# From root directory
pnpm dev
```

This starts:
- Backend API on `http://localhost:3000`
- Hot-reload enabled for all packages

### 7. Test the API

Check health:
```bash
curl http://localhost:3000/api/health
```

Register a user:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

You'll receive a JWT token in the response.

## Troubleshooting

### Database connection failed

```bash
# Check PostgreSQL is running
docker-compose ps

# Check logs
docker-compose logs postgres

# Restart if needed
docker-compose restart postgres
```

### Redis connection failed

```bash
# Check Redis is running
docker-compose ps

# Test connection
docker exec -it ai-automation-redis redis-cli ping
# Should return: PONG

# Restart if needed
docker-compose restart redis
```

### Ollama model not found

```bash
# List available models
docker exec -it ai-automation-ollama ollama list

# Pull the model
docker exec -it ai-automation-ollama ollama pull llama3.2

# Test the model
docker exec -it ai-automation-ollama ollama run llama3.2 "Hello"
```

### Port already in use

If ports 3000, 5432, 6379, or 11434 are in use:

1. Stop conflicting services
2. Or modify ports in:
   - `docker-compose.yml` for infrastructure
   - `packages/backend/.env` for backend
   - Update DATABASE_URL and REDIS_URL accordingly

### pnpm install fails

```bash
# Clear cache and reinstall
pnpm store prune
rm -rf node_modules packages/*/node_modules
pnpm install
```

## Next Steps

1. **Explore the API**: Check `packages/backend/src/routes/` for available endpoints
2. **Database GUI**: Run `pnpm db:studio` to open Prisma Studio
3. **Add a project**: Use POST `/api/projects` to create your first test project
4. **Monitor logs**: Watch `packages/backend` terminal for API logs
5. **Read the docs**: See README.md for complete documentation

## Useful Commands

```bash
# View all running services
docker-compose ps

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v

# Restart a service
docker-compose restart postgres

# Access PostgreSQL CLI
docker exec -it ai-automation-db psql -U postgres -d ai_automation

# Access Redis CLI
docker exec -it ai-automation-redis redis-cli

# Build all packages
pnpm build

# Run type checking
pnpm typecheck

# Run linting
pnpm lint

# Format code
pnpm format
```

## Development Workflow

1. Start infrastructure: `docker-compose up -d`
2. Start dev server: `pnpm dev`
3. Make changes to code
4. Hot reload applies automatically
5. Test with curl or Postman
6. Check logs for errors
7. Use Prisma Studio for database inspection

## Production Considerations

Before deploying:

1. Change `JWT_SECRET` to a strong random value
2. Use strong database passwords
3. Enable SSL for PostgreSQL and Redis
4. Set `NODE_ENV=production`
5. Configure proper CORS origins
6. Set up proper logging (file rotation)
7. Use a process manager (PM2)
8. Configure firewalls
9. Use HTTPS
10. Set up monitoring and alerts

## Getting Help

- Check logs: `docker-compose logs -f`
- Read error messages carefully
- Check `.env` configuration
- Verify all services are running
- See CONTRIBUTING.md for development guidelines
- Open an issue on GitHub

Happy coding! 🚀

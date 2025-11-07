# AI Automation Framework

> Open-source AI-powered test automation framework combining the best tools with unified LLM orchestration

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![Playwright](https://img.shields.io/badge/Playwright-1.40-45ba4b.svg)](https://playwright.dev/)
[![Phase](https://img.shields.io/badge/Phase-2_Complete-success.svg)](./docs/phase2/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

## 🚀 Vision

Transform test automation by combining AI-powered test generation, self-healing capabilities, and intelligent code assistance into a single, extensible platform that makes testing accessible to everyone.

## ✨ Features

### Phase 1.5 (Current) - Production-Ready Foundation
- ✅ **Multi-LLM Support**: OpenAI, Anthropic, and local models (Ollama)
- ✅ **Intelligent Caching**: Reduce API costs with smart response caching
- ✅ **Modern Architecture**: TypeScript monorepo with React + Express.js
- ✅ **RESTful API**: Complete backend with authentication and project management
- ✅ **WebSocket Support**: Real-time test execution updates with JWT auth
- ✅ **Docker Support**: Easy local development with PostgreSQL, Redis, and Ollama
- ✅ **Enterprise Security**: Rate limiting, JWT blacklist, XSS protection, strict validation
- ✅ **Production Ready**: Timeouts, retry logic, graceful shutdown, comprehensive error handling

### Phase 2 (✅ Complete) - Test Modules
- ✅ **E2E Web Testing**: Generate Playwright tests from natural language with smart selectors
- ✅ **API Testing**: Automated REST/GraphQL test generation with comprehensive assertions
- ✅ **Visual Testing**: Screenshot comparison and regression detection with pixelmatch
- ✅ **Unified Test Runner**: Execute all test types with dependencies and parallel execution
- ✅ **Artifact Management**: Screenshots, videos, and logs collection and storage
- ✅ **Real-time Monitoring**: WebSocket-based live execution updates

### Phase 3 (Roadmap) - Advanced Features
- 📋 **Auto-Healing**: Automatically fix broken tests
- 📋 **Code Review**: AI-powered code quality analysis
- 📋 **Smart Assistance**: Context-aware autocomplete and suggestions
- 📋 **CI/CD Integration**: GitHub Actions, GitLab CI, Jenkins support

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│         React Frontend (Vite + TS)          │
│  Dashboard | Editor | Chat | Reports       │
└──────────────────┬──────────────────────────┘
                   │ REST + WebSocket
┌──────────────────▼──────────────────────────┐
│      Express.js API (TypeScript)             │
│   Auth | Projects | Tests | LLM Gateway     │
└──────────────────┬──────────────────────────┘
                   │
    ┌──────────────┼──────────────┬───────────┐
    │              │              │           │
┌───▼────┐  ┌─────▼─────┐  ┌────▼────┐  ┌──▼───┐
│OpenAI  │  │ Anthropic │  │ Ollama  │  │Cache │
│GPT-4o  │  │Claude 3.5 │  │Llama 3  │  │Redis │
└────────┘  └───────────┘  └─────────┘  └──────┘
```

## 📦 Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Monaco Editor
- **Backend**: Node.js 20+, Express.js, Prisma ORM, Socket.io
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **LLMs**: OpenAI API, Anthropic API, Ollama (local)
- **Testing**: Playwright, Jest, Vitest
- **DevOps**: Docker, Docker Compose, pnpm

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- Docker & Docker Compose

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd AIAutomationFramework
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Start infrastructure services**
```bash
docker-compose up -d
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- Ollama on port 11434

4. **Configure environment**
```bash
cd packages/backend
cp .env.example .env
# Edit .env with your configuration
```

5. **Setup database**
```bash
cd packages/backend
pnpm db:push
```

6. **Start development servers**
```bash
# From root directory
pnpm dev
```

The backend will be available at `http://localhost:3000`

### Using Local LLM (Ollama)

1. Pull a model:
```bash
docker exec -it ai-automation-ollama ollama pull llama3.2
```

2. Configure in `.env`:
```bash
DEFAULT_LLM_PROVIDER=ollama
DEFAULT_LLM_MODEL=llama3.2
OLLAMA_BASE_URL=http://localhost:11434
```

### Using Commercial APIs

For OpenAI or Anthropic:

```bash
# In .env
DEFAULT_LLM_PROVIDER=openai
DEFAULT_LLM_MODEL=gpt-4o
OPENAI_API_KEY=your-api-key-here
```

## 📚 Documentation

### Phase 2 - Test Modules

- **[Quick Start Guide](./docs/phase2/QUICKSTART.md)** - Get started in 5 minutes
- **[E2E Testing Tutorial](./docs/phase2/TUTORIAL_E2E.md)** - Complete guide to browser automation
- **[API Testing Tutorial](./docs/phase2/TUTORIAL_API.md)** - REST/GraphQL testing guide
- **[Visual Testing Tutorial](./docs/phase2/TUTORIAL_VISUAL.md)** - Screenshot comparison guide
- **[FAQ](./docs/phase2/FAQ.md)** - Frequently asked questions
- **[Troubleshooting](./docs/phase2/TROUBLESHOOTING.md)** - Common issues and solutions

### General

- **[Architecture Guide](./ARCHITECTURE.md)** - System architecture overview
- **[Contributing Guide](./CONTRIBUTING.md)** - How to contribute
- **[Implementation Summary](./IMPLEMENTATION_SUMMARY.md)** - Phase 1 technical details
- **[Phase 2 Implementation](./PHASE_2_IMPLEMENTATION.md)** - Phase 2 technical details
- **[Security Fixes](./SECURITY_FIXES_REPORT.md)** - Security improvements (Phase 1.5)

## 📁 Project Structure

```
AIAutomationFramework/
├── packages/
│   ├── shared/          # Shared types and utilities
│   ├── llm/             # LLM abstraction layer
│   ├── backend/         # Express.js API server
│   ├── frontend/        # React web application
│   └── modules/         # Test modules (E2E, API, Visual)
├── docker-compose.yml   # Development infrastructure
├── package.json         # Root workspace config
└── README.md
```

## 🛠️ Development

### Workspace Commands

```bash
# Install all dependencies
pnpm install

# Run all packages in dev mode
pnpm dev

# Build all packages
pnpm build

# Run linting
pnpm lint

# Format code
pnpm format

# Type check
pnpm typecheck

# Clean all build artifacts
pnpm clean
```

### Backend Commands

```bash
cd packages/backend

# Start dev server with hot reload
pnpm dev

# Generate Prisma client
pnpm db:generate

# Create and apply migrations
pnpm db:migrate

# Push schema without migration
pnpm db:push

# Open Prisma Studio
pnpm db:studio
```

## 🧪 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token

### Projects
- `GET /api/projects` - List user's projects
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Health
- `GET /api/health` - Check API and services health

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎯 Roadmap

### Phase 1: Foundation (Completed ✅)
- [x] Monorepo setup with TypeScript
- [x] LLM abstraction layer (OpenAI, Anthropic, Ollama)
- [x] Backend API with Express.js
- [x] Database schema with Prisma
- [x] Docker development environment
- [x] Authentication and project management

### Phase 1.5: Security Hardening (Completed ✅)
- [x] Rate limiting (5 req/15min on auth, 100 req/15min on API)
- [x] JWT token blacklist system
- [x] Bcrypt 12 rounds
- [x] XSS protection with validator.js
- [x] Strict Joi validation
- [x] WebSocket JWT authentication
- [x] Docker credentials security
- [x] Database indexes optimization (14 indexes)
- [x] Timeouts and retry logic
- [x] Graceful shutdown
- [x] **Security Score: 92/100** (was 72/100)

### Phase 2: Test Generation (Q2 2025)
- [ ] E2E web test generation (Playwright)
- [ ] API test generation (REST/GraphQL)
- [ ] Visual regression testing
- [ ] Test execution engine
- [ ] React frontend UI

### Phase 3: Advanced Features (Q3 2025)
- [ ] Auto-healing for broken tests
- [ ] AI code review
- [ ] Smart code assistance
- [ ] CI/CD integrations

### Phase 4: Enterprise (Q4 2025)
- [ ] Multi-user collaboration
- [ ] Role-based access control
- [ ] Analytics and metrics
- [ ] Plugin system

## 💡 Inspiration

This project combines ideas from:
- [Stagehand](https://docs.stagehand.dev) - Hybrid AI browser automation
- [CodeceptJS](https://codecept.io) - E2E testing with AI copilot
- [Shortest](https://github.com/antiwork/shortest) - Natural language QA
- [Keploy](https://keploy.io) - API test generation
- [Midscene.js](https://midscenejs.com) - Computer vision for UI

## 📧 Contact

- GitHub Issues: [Report bugs or request features](https://github.com/your-repo/issues)
- Discussions: [Join the community](https://github.com/your-repo/discussions)

---

Made with ❤️ by the open-source community

# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Phase 2)                       │
│                    React + TypeScript + Vite                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │Dashboard │  │  Editor  │  │   Chat   │  │   Reports    │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬───────┘   │
└───────┼─────────────┼─────────────┼────────────────┼───────────┘
        │             │             │                │
        │    REST API │    WebSocket│                │
        └─────────────┴─────────────┴────────────────┘
                      │
┌─────────────────────┴─────────────────────────────────────────┐
│                      Backend API Server                        │
│                   Express.js + TypeScript                      │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │                     API Gateway                           │ │
│  │  Authentication │ Authorization │ Request Validation     │ │
│  └─────┬────────────────────────┬──────────────────┬────────┘ │
│        │                        │                  │           │
│  ┌─────▼────────┐  ┌───────────▼──────┐  ┌───────▼─────────┐ │
│  │   Auth       │  │   Projects       │  │   Tests         │ │
│  │   Service    │  │   Service        │  │   Service       │ │
│  └─────┬────────┘  └───────────┬──────┘  └───────┬─────────┘ │
│        │                       │                  │           │
│        └───────────────────────┴──────────────────┘           │
│                               │                               │
│  ┌────────────────────────────▼────────────────────────────┐ │
│  │              LLM Orchestration Layer                     │ │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐ │ │
│  │  │   Factory   │  │   Cache      │  │   Prompts      │ │ │
│  │  └─────────────┘  └──────────────┘  └────────────────┘ │ │
│  └──────────────────────────┬───────────────────────────────┘ │
└─────────────────────────────┼─────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼────────┐  ┌─────────▼────────┐  ┌────────▼─────────┐
│   OpenAI API   │  │  Anthropic API   │  │  Ollama (Local)  │
│   GPT-4o       │  │  Claude 3.5      │  │  Llama 3.2       │
└────────────────┘  └──────────────────┘  └──────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        Data Layer                               │
│  ┌──────────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │   PostgreSQL     │  │    Redis     │  │   File Storage   │ │
│  │   Primary DB     │  │    Cache     │  │   Screenshots    │ │
│  │   (Prisma ORM)   │  │    Sessions  │  │   Videos/Logs    │ │
│  └──────────────────┘  └──────────────┘  └──────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Package Dependencies

```
┌─────────────────┐
│   @shared       │  ◄──── Core types and utilities
└────────┬────────┘
         │ depends on
         │
    ┌────▼────┐
    │  @llm   │  ◄──── LLM abstraction layer
    └────┬────┘
         │ depends on
         │
   ┌─────▼─────┐
   │ @backend  │  ◄──── API server
   └─────┬─────┘
         │ serves
         │
  ┌──────▼──────┐
  │ @frontend   │  ◄──── React UI (Phase 2)
  └─────────────┘
```

## Data Flow

### 1. Test Generation Flow

```
User Input (Natural Language)
        │
        ▼
┌───────────────────┐
│  Frontend Editor  │
└────────┬──────────┘
         │ POST /api/tests/generate
         ▼
┌────────────────────┐
│   Backend API      │
│  - Validate input  │
│  - Get project cfg │
└────────┬───────────┘
         │ LLM Request
         ▼
┌────────────────────┐
│  LLM Orchestrator  │
│  - Check cache     │
│  - Select provider │
└────────┬───────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌────────┐
│OpenAI  │ │Ollama  │
│Claude  │ │ Local  │
└───┬────┘ └───┬────┘
    │          │
    └────┬─────┘
         │ Generated Code
         ▼
┌────────────────────┐
│   Save to DB       │
│  - Test Plan       │
│  - Generated Code  │
└────────┬───────────┘
         │
         ▼
┌────────────────────┐
│  Return to Client  │
│  - Test Code       │
│  - Steps Mapping   │
└────────────────────┘
```

### 2. Test Execution Flow

```
User Triggers Execution
        │
        ▼
┌────────────────────┐
│   Backend API      │
│  Create execution  │
│  record (pending)  │
└────────┬───────────┘
         │
         ▼
┌────────────────────┐
│  Test Runner       │
│  - Docker isolate  │
│  - Run Playwright  │
│  - Collect logs    │
└────────┬───────────┘
         │ Status updates via WebSocket
         │
         ▼
┌────────────────────┐
│   Frontend         │
│  Real-time updates │
│  - Progress        │
│  - Screenshots     │
│  - Logs            │
└────────────────────┘
```

### 3. Auto-Healing Flow

```
Test Failure Detected
        │
        ▼
┌────────────────────┐
│  Collect Context   │
│  - Error message   │
│  - Stack trace     │
│  - Screenshot      │
│  - DOM state       │
└────────┬───────────┘
         │
         ▼
┌────────────────────┐
│  LLM Analysis      │
│  - Root cause      │
│  - Confidence      │
│  - Proposed fix    │
└────────┬───────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌─────────┐ ┌──────────┐
│Auto-fix │ │Manual    │
│(>0.8)   │ │Review    │
└────┬────┘ └────┬─────┘
     │           │
     └─────┬─────┘
           │
           ▼
  ┌────────────────┐
  │  Apply Fix     │
  │  - Update code │
  │  - Re-run test │
  └────────────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────────┐
│              Security Layers                 │
├─────────────────────────────────────────────┤
│  1. Network Layer                            │
│     - HTTPS (production)                     │
│     - CORS restrictions                      │
│     - Rate limiting (future)                 │
├─────────────────────────────────────────────┤
│  2. Authentication                           │
│     - JWT tokens                             │
│     - bcrypt password hashing (10 rounds)    │
│     - Token expiration                       │
├─────────────────────────────────────────────┤
│  3. Authorization                            │
│     - Role-based access control (RBAC)       │
│     - Resource ownership validation          │
│     - Route-level middleware                 │
├─────────────────────────────────────────────┤
│  4. Input Validation                         │
│     - Joi schema validation                  │
│     - SQL injection prevention (Prisma ORM)  │
│     - XSS prevention                         │
├─────────────────────────────────────────────┤
│  5. Security Headers                         │
│     - Helmet middleware                      │
│     - CSP headers                            │
│     - HSTS                                   │
└─────────────────────────────────────────────┘
```

## Scalability Considerations

### Horizontal Scaling

```
        ┌─────────────────┐
        │  Load Balancer  │
        └────────┬────────┘
                 │
    ┌────────────┼────────────┐
    │            │            │
┌───▼───┐   ┌───▼───┐   ┌───▼───┐
│Backend│   │Backend│   │Backend│
│ Node 1│   │ Node 2│   │ Node 3│
└───┬───┘   └───┬───┘   └───┬───┘
    │           │           │
    └───────────┼───────────┘
                │
        ┌───────┴───────┐
        │               │
    ┌───▼────┐   ┌─────▼─────┐
    │  DB    │   │   Redis   │
    │Primary │   │  Cluster  │
    └────────┘   └───────────┘
```

### Caching Strategy

```
┌─────────────────────────────────────┐
│         Caching Layers              │
├─────────────────────────────────────┤
│  L1: In-Memory Cache (per process)  │
│      - LLM responses                │
│      - TTL: 1 hour                  │
├─────────────────────────────────────┤
│  L2: Redis Cache (shared)           │
│      - Session data                 │
│      - User preferences             │
│      - TTL: Variable                │
├─────────────────────────────────────┤
│  L3: Database Cache                 │
│      - Query results                │
│      - CDN for static assets        │
└─────────────────────────────────────┘
```

## Technology Choices

### Why This Stack?

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Language** | TypeScript | Type safety, better DX, less bugs |
| **Monorepo** | pnpm workspaces | Fast, efficient, shared deps |
| **Backend** | Express.js | Simple, flexible, battle-tested |
| **Database** | PostgreSQL | ACID, robust, excellent for JSON |
| **ORM** | Prisma | Type-safe, migrations, great DX |
| **Cache** | Redis | Fast, reliable, pub/sub support |
| **Frontend** | React | Large ecosystem, component-based |
| **Bundler** | Vite | Fast HMR, modern, optimized |
| **LLM** | Multi-provider | Flexibility, cost optimization |
| **Testing** | Playwright | Multi-browser, reliable, modern |

## Performance Optimizations

### Database

- Indexes on foreign keys
- Connection pooling (Prisma)
- JSON columns for flexible data
- Cascade deletes for cleanup

### API

- Request/response compression
- Efficient JSON serialization
- Streaming for large responses
- WebSocket for real-time updates

### LLM

- Response caching (80% cache hit rate target)
- Batch requests where possible
- Timeout configurations
- Fallback providers

### Frontend (Phase 2)

- Code splitting
- Lazy loading
- Virtual scrolling for lists
- Service worker for offline support

## Deployment Architecture

### Development

```
┌──────────────────────────────────┐
│     Developer Machine            │
│  ┌────────────────────────────┐ │
│  │  Docker Compose            │ │
│  │  - PostgreSQL              │ │
│  │  - Redis                   │ │
│  │  - Ollama                  │ │
│  └────────────────────────────┘ │
│                                  │
│  ┌────────────────────────────┐ │
│  │  pnpm dev                  │ │
│  │  - Hot reload              │ │
│  │  - Local execution         │ │
│  └────────────────────────────┘ │
└──────────────────────────────────┘
```

### Production (Future)

```
┌──────────────────────────────────────┐
│          Cloud Provider              │
│  ┌────────────────────────────────┐ │
│  │  Kubernetes / Docker Swarm     │ │
│  │  ┌──────────┐  ┌──────────┐  │ │
│  │  │ Backend  │  │ Backend  │  │ │
│  │  │  Pods    │  │  Pods    │  │ │
│  │  └────┬─────┘  └────┬─────┘  │ │
│  └───────┼─────────────┼────────┘ │
│          │             │           │
│  ┌───────▼─────────────▼────────┐ │
│  │  Managed PostgreSQL          │ │
│  │  (RDS, Cloud SQL, etc.)      │ │
│  └──────────────────────────────┘ │
│                                    │
│  ┌──────────────────────────────┐ │
│  │  Managed Redis               │ │
│  │  (ElastiCache, MemoryStore)  │ │
│  └──────────────────────────────┘ │
│                                    │
│  ┌──────────────────────────────┐ │
│  │  Object Storage (S3)         │ │
│  │  - Screenshots               │ │
│  │  - Videos                    │ │
│  │  - Logs                      │ │
│  └──────────────────────────────┘ │
└──────────────────────────────────────┘
```

## Monitoring & Observability (Future)

```
┌─────────────────────────────────────┐
│         Observability Stack         │
├─────────────────────────────────────┤
│  Logging: Winston → ELK/Loki        │
│  Metrics: Prometheus + Grafana      │
│  Tracing: OpenTelemetry             │
│  Alerts: PagerDuty / Slack          │
│  Uptime: UptimeRobot / Pingdom      │
└─────────────────────────────────────┘
```

## Extension Points

### Plugin System (Future)

```typescript
interface TestModulePlugin {
  name: string;
  version: string;
  type: 'generator' | 'runner' | 'reporter';

  initialize(config: PluginConfig): Promise<void>;
  execute(context: TestContext): Promise<TestResult>;
  cleanup(): Promise<void>;
}
```

### Custom LLM Provider

```typescript
class CustomLLMProvider implements ILLMProvider {
  name = LLMProvider.CUSTOM;

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse> {
    // Your implementation
  }

  async validateConfig(): Promise<boolean> {
    // Your validation
  }
}
```

## Conclusion

This architecture is designed for:
- **Scalability**: Horizontal scaling, stateless design
- **Maintainability**: Clean separation of concerns
- **Extensibility**: Plugin system, custom providers
- **Performance**: Caching, optimized queries
- **Security**: Multiple layers, best practices
- **Developer Experience**: Type safety, hot reload, clear APIs

Phase 1 provides a **solid foundation** for building an enterprise-grade AI automation framework! 🚀

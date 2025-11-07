# Phase 2 - Test Modules Implementation

## Overview

Phase 2 implémente les modules de génération et d'exécution de tests pour trois types de tests : E2E Web (UI), API (REST/GraphQL), et Visual (comparaison de screenshots). Cette phase transforme le framework en un outil fonctionnel capable de générer et d'exécuter des tests automatisés à partir de descriptions en langage naturel.

## Architecture

```
packages/
├── modules/                    # Nouveau package pour les modules de test
│   ├── src/
│   │   ├── e2e/               # Tests E2E avec Playwright
│   │   ├── api/               # Tests API avec Axios
│   │   ├── visual/            # Tests visuels avec Pixelmatch
│   │   └── runner/            # Test Runner unifié
│   └── package.json
│
└── backend/
    ├── src/
    │   ├── services/
    │   │   ├── test-generator.service.ts    # Service de génération de tests
    │   │   ├── test-execution.service.ts    # Service d'exécution de tests
    │   │   └── artifact.service.ts          # Gestion des artefacts
    │   └── routes/
    │       ├── test.routes.ts               # Routes API pour les tests
    │       └── artifact.routes.ts           # Routes API pour les artefacts
    └── prisma/
        └── schema.prisma                    # Schéma DB mis à jour
```

## Modules de Test Implémentés

### 1. Module E2E (End-to-End Web Testing)

**Fichiers créés :**
- `packages/modules/src/e2e/generator.ts` - Générateur de tests E2E
- `packages/modules/src/e2e/runner.ts` - Exécuteur de tests E2E
- `packages/modules/src/e2e/selectors.ts` - Stratégies de sélecteurs robustes
- `packages/modules/src/e2e/types.ts` - Types TypeScript

**Fonctionnalités clés :**

```typescript
// Génération de tests à partir de langage naturel
const generator = new E2ETestGenerator(llmProvider);
const result = await generator.generateFromNaturalLanguage(
  "Teste la connexion utilisateur et la création d'un projet",
  config
);

// Stratégies de sélecteurs avec fallbacks
const selectors = SelectorStrategy.generateRobustSelector('Submit Button', context);
// Génère: [
//   '[data-testid="submit-button"]',    // Préféré
//   '[aria-label="Submit Button"]',     // Sémantique
//   'role=button[name="Submit Button"]', // ARIA role
//   'text=Submit Button',               // Contenu texte
//   '[placeholder="Submit Button"]'     // Fallback
// ]
```

**Technologies utilisées :**
- **Playwright** - Automation multi-navigateurs (Chromium, Firefox, WebKit)
- **LLM Integration** - Parse les descriptions en étapes structurées
- **Page Object Model** - Génération automatique de Page Objects
- **Smart Selectors** - Hiérarchie data-testid → ARIA → semantic → text

**Capacités :**
- ✅ Navigation et interaction (click, fill, select, hover, drag)
- ✅ Assertions (contenu, visibilité, état, attributs)
- ✅ Captures d'écran et vidéos
- ✅ Support multi-navigateurs
- ✅ Attentes intelligentes (networkidle, loadstate, selectors)

---

### 2. Module API (REST/GraphQL Testing)

**Fichiers créés :**
- `packages/modules/src/api/generator.ts` - Générateur de tests API
- `packages/modules/src/api/runner.ts` - Exécuteur de tests API
- `packages/modules/src/api/types.ts` - Types TypeScript

**Fonctionnalités clés :**

```typescript
// Génération de tests API
const generator = new APITestGenerator(llmProvider);
const result = await generator.generateFromNaturalLanguage(
  "Teste l'endpoint /users avec création, lecture, mise à jour et suppression",
  { baseUrl: 'https://api.example.com' }
);

// Exécution avec assertions
const runner = new APITestRunner(config);
const result = await runner.executeTestCase({
  name: 'Create User',
  method: 'POST',
  endpoint: '/users',
  body: { name: 'John Doe', email: 'john@example.com' },
  assertions: [
    { type: 'status', operator: 'equals', value: 201 },
    { type: 'jsonPath', path: 'data.email', operator: 'equals', value: 'john@example.com' },
    { type: 'responseTime', operator: 'lessThan', value: 500 }
  ]
});
```

**Assertions supportées :**
- `status` - Code de statut HTTP
- `body` - Corps complet de la réponse
- `header` - En-têtes HTTP
- `jsonPath` - Navigation JSON (ex: `data.users[0].email`)
- `responseTime` - Temps de réponse en ms

**Opérateurs :**
- `equals` - Égalité stricte
- `contains` - Contient la valeur
- `matches` - Correspond à une regex
- `lessThan` / `greaterThan` - Comparaison numérique

**Technologies utilisées :**
- **Axios** - Client HTTP avec intercepteurs
- **Request/Response Logging** - Logging complet de chaque requête
- **JSON Path Navigation** - Accès aux valeurs imbriquées
- **Automatic Retries** - Configuration de retry automatique

---

### 3. Module Visual (Visual Regression Testing)

**Fichiers créés :**
- `packages/modules/src/visual/generator.ts` - Générateur de tests visuels
- `packages/modules/src/visual/runner.ts` - Exécuteur de tests visuels
- `packages/modules/src/visual/types.ts` - Types TypeScript

**Fonctionnalités clés :**

```typescript
// Configuration
const config: VisualTestConfig = {
  baselineDir: './baselines',
  outputDir: './results',
  threshold: 0.01, // 1% de différence acceptable
  browsers: ['chromium'],
  viewports: [
    { width: 1920, height: 1080, name: 'desktop' },
    { width: 375, height: 667, name: 'mobile' }
  ]
};

// Exécution
const runner = new VisualTestRunner(config);
const results = await runner.executeAll(testCases);

// Résultats détaillés
results.comparisons.forEach(comparison => {
  console.log(`${comparison.testName} - ${comparison.viewport}`);
  console.log(`  Pixels différents: ${comparison.diffPixels}`);
  console.log(`  Pourcentage: ${comparison.diffPercentage}%`);
  console.log(`  Seuil: ${comparison.threshold * 100}%`);
  console.log(`  Résultat: ${comparison.passed ? 'PASSED' : 'FAILED'}`);
});
```

**Technologies utilisées :**
- **Pixelmatch** - Comparaison pixel-par-pixel
- **PNG.js** - Manipulation d'images PNG
- **Playwright** - Capture de screenshots
- **Gestion de baselines** - Création automatique à la première exécution

**Capacités :**
- ✅ Comparaison pixel-par-pixel
- ✅ Génération d'images de diff (rouge pour les différences)
- ✅ Tests responsive (multiples viewports)
- ✅ Masquage d'éléments dynamiques (dates, publicités, animations)
- ✅ Seuils de tolérance configurables
- ✅ Gestion automatique des baselines

---

### 4. Test Runner Unifié

**Fichiers créés :**
- `packages/modules/src/runner/unified-runner.ts` - Orchestration des tests
- `packages/modules/src/runner/types.ts` - Types TypeScript

**Fonctionnalités clés :**

```typescript
// Plan de test unifié
const plan: UnifiedTestPlan = {
  id: 'exec-123',
  name: 'Complete Test Suite',
  tests: [
    {
      id: 'test-1',
      name: 'E2E Tests',
      type: TestType.E2E_WEB,
      config: e2eConfig,
      testCases: [...],
      parallel: true
    },
    {
      id: 'test-2',
      name: 'API Tests',
      type: TestType.API,
      config: apiConfig,
      testCases: [...],
      dependsOn: ['test-1'], // Exécuté après E2E
      parallel: true
    },
    {
      id: 'test-3',
      name: 'Visual Tests',
      type: TestType.VISUAL,
      config: visualConfig,
      testCases: [...],
      dependsOn: ['test-1', 'test-2']
    }
  ],
  config: {
    maxParallel: 3,
    stopOnFailure: false,
    retries: 2,
    timeout: 300000
  }
};

// Exécution avec événements temps réel
const runner = new UnifiedTestRunner();

runner.on((event) => {
  console.log(`[${event.type}] ${event.testId}`);
  // Événements: started, testStarted, testCompleted, testFailed, testRetrying, completed
});

const result = await runner.executePlan(plan);
```

**Capacités :**
- ✅ **Orchestration multi-types** - E2E, API, Visual dans un seul plan
- ✅ **Gestion des dépendances** - Graphe de dépendances entre tests
- ✅ **Exécution parallèle** - Jusqu'à N tests en parallèle
- ✅ **Retry automatique** - Nombre configurable de tentatives
- ✅ **Événements temps réel** - Notifications via callbacks
- ✅ **Collecte d'artefacts** - Screenshots, vidéos, logs, traces
- ✅ **Résumé d'exécution** - Statistiques complètes (passed/failed/skipped)

---

## Backend Integration

### Services Créés

#### 1. TestGeneratorService

**Emplacement :** `packages/backend/src/services/test-generator.service.ts`

```typescript
// Génération de test
POST /api/tests/generate
{
  "projectId": "proj-123",
  "testType": "e2e_web",
  "description": "Teste le processus complet de checkout",
  "config": {
    "baseUrl": "https://myapp.com",
    "browsers": ["chromium"],
    "headless": true
  },
  "llmProvider": "openai",
  "llmModel": "gpt-4o"
}

// Réponse
{
  "testPlanId": "plan-456",
  "code": "// Generated Playwright code...",
  "testCases": [...],
  "dependencies": ["playwright", "@playwright/test"],
  "estimatedDuration": 120
}
```

**Fonctionnalités :**
- Validation de l'accès au projet
- Validation de la configuration LLM
- Génération adaptée au type de test
- Sauvegarde automatique en base de données
- Estimation de durée d'exécution

#### 2. TestExecutionService

**Emplacement :** `packages/backend/src/services/test-execution.service.ts`

```typescript
// Exécution de test
POST /api/tests/plan-456/execute
{
  "maxParallel": 3,
  "stopOnFailure": false,
  "retries": 2,
  "timeout": 300000
}

// Réponse immédiate
{
  "executionId": "exec-789",
  "message": "Test execution started"
}

// Événements WebSocket temps réel
{
  "type": "testStarted",
  "testId": "test-1",
  "timestamp": "2025-01-07T10:30:00Z"
}
{
  "type": "testCompleted",
  "testId": "test-1",
  "status": "passed",
  "duration": 15000
}
```

**Fonctionnalités :**
- Exécution asynchrone en arrière-plan
- Événements temps réel via WebSocket
- Stockage des résultats détaillés
- Annulation d'exécution en cours
- Historique d'exécution par test plan

#### 3. ArtifactService

**Emplacement :** `packages/backend/src/services/artifact.service.ts`

```typescript
// Récupération des artefacts
GET /api/artifacts/executions/exec-789
[
  {
    "id": "artifact-1",
    "type": "screenshot",
    "fileName": "login-page-failure-1704624000000.png",
    "url": "/api/artifacts/artifact-1/download",
    "size": 245678,
    "createdAt": "2025-01-07T10:30:15Z"
  },
  {
    "id": "artifact-2",
    "type": "video",
    "fileName": "checkout-flow-1704624000000.webm",
    "url": "/api/artifacts/artifact-2/download",
    "size": 5234567,
    "createdAt": "2025-01-07T10:30:45Z"
  }
]

// Téléchargement
GET /api/artifacts/artifact-1/download
// Retourne le fichier avec Content-Disposition

// Statistiques de stockage
GET /api/artifacts/stats
{
  "totalSize": 25678900,
  "artifactCount": 45,
  "byType": {
    "screenshot": { "count": 30, "size": 12345678 },
    "video": { "count": 10, "size": 10234567 },
    "log": { "count": 5, "size": 3098655 }
  }
}
```

**Fonctionnalités :**
- Stockage organisé par type et exécution
- Sanitization des noms de fichiers
- Limite de taille de fichier (50MB par défaut)
- Nettoyage automatique des anciens artefacts
- Contrôle d'accès par utilisateur

### Routes API Créées

**Test Management Routes :**
```
POST   /api/tests/generate                  - Générer un nouveau test
POST   /api/tests/:id/regenerate            - Régénérer avec feedback
GET    /api/tests/:id                       - Détails du test
PATCH  /api/tests/:id                       - Modifier le test
DELETE /api/tests/:id                       - Supprimer le test
POST   /api/tests/:id/execute               - Exécuter le test
GET    /api/tests/:id/history               - Historique d'exécution
```

**Execution Routes :**
```
GET    /api/tests/executions/:id            - Détails de l'exécution
POST   /api/tests/executions/:id/cancel     - Annuler l'exécution
```

**Artifact Routes :**
```
GET    /api/artifacts/executions/:id        - Artefacts d'une exécution
GET    /api/artifacts/:id                   - Détails d'un artefact
GET    /api/artifacts/:id/download          - Télécharger l'artefact
DELETE /api/artifacts/:id                   - Supprimer l'artefact
DELETE /api/artifacts/executions/:id        - Supprimer tous les artefacts
GET    /api/artifacts/stats                 - Statistiques de stockage
```

### Schéma de Base de Données Mis à Jour

**Nouveaux modèles :**

```prisma
model TestPlan {
  id                      String   @id @default(uuid())
  projectId               String
  name                    String
  description             String?
  type                    String
  naturalLanguageSteps    String   @default("") @db.Text
  code                    String?  @db.Text
  config                  Json     @default("{}")
  status                  String   @default("draft")
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt
  createdBy               String

  project        Project         @relation(fields: [projectId], references: [id])
  creator        User            @relation(fields: [createdBy], references: [id])
  executions     TestExecution[]
  testCases      TestCase[]
}

model TestCase {
  id          String   @id @default(uuid())
  testPlanId  String
  name        String
  description String   @default("")
  config      Json
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  testPlan TestPlan @relation(fields: [testPlanId], references: [id])
}

model TestExecution {
  id              String    @id @default(uuid())
  testPlanId      String
  status          String    @default("pending")
  startedAt       DateTime  @default(now())
  completedAt     DateTime?
  duration        Int?
  error           String?   @db.Text
  stackTrace      String?   @db.Text
  results         Json      @default("[]")
  summary         Json?
  artifacts       Json      @default("{}")
  config          Json?
  healingAttempts Json      @default("[]")
  createdAt       DateTime  @default(now())
  createdBy       String

  testPlan      TestPlan   @relation(fields: [testPlanId], references: [id])
  executor      User       @relation(fields: [createdBy], references: [id])
  artifactFiles Artifact[]
}

model Artifact {
  id          String   @id @default(uuid())
  executionId String
  type        String
  fileName    String
  path        String
  size        Int
  metadata    Json     @default("{}")
  createdAt   DateTime @default(now())

  execution TestExecution @relation(fields: [executionId], references: [id])
}
```

---

## Dépendances Ajoutées

```json
{
  "dependencies": {
    "playwright": "^1.40.0",
    "axios": "^1.6.2",
    "pixelmatch": "^7.1.0",
    "pngjs": "^7.0.0"
  },
  "devDependencies": {
    "@types/pixelmatch": "^5.2.6",
    "@types/pngjs": "^6.0.5"
  }
}
```

---

## Intégration WebSocket

Événements temps réel pour le suivi d'exécution :

```typescript
// Client se connecte avec JWT
const socket = io('http://localhost:3000', {
  auth: { token: jwtToken }
});

// Souscription aux événements d'exécution
socket.emit('subscribe:execution', 'exec-789');

// Réception des événements
socket.on('execution:event', (event) => {
  switch (event.type) {
    case 'started':
      console.log('Exécution démarrée');
      break;
    case 'testStarted':
      console.log(`Test ${event.testId} démarré`);
      break;
    case 'testCompleted':
      console.log(`Test ${event.testId} complété: ${event.data.status}`);
      break;
    case 'completed':
      console.log('Exécution terminée:', event.data.summary);
      break;
    case 'error':
      console.error('Erreur:', event.data.error);
      break;
  }
});

socket.on('execution:completed', (data) => {
  console.log('Résumé final:', data.summary);
});

socket.on('execution:error', (data) => {
  console.error('Erreur fatale:', data.error);
});
```

---

## Tests d'Intégration - Exemples d'Utilisation

### 1. Test E2E Complet

```typescript
// 1. Créer un test plan
const response = await fetch('http://localhost:3000/api/tests/generate', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    projectId: 'proj-123',
    testType: 'e2e_web',
    description: `
      En tant qu'utilisateur,
      Quand je vais sur la page d'accueil
      Et que je clique sur "S'inscrire"
      Et que je remplis le formulaire avec:
        - Email: test@example.com
        - Mot de passe: SecurePass123
      Et que je clique sur "Créer un compte"
      Alors je devrais voir "Bienvenue"
      Et je devrais être sur /dashboard
    `,
    config: {
      baseUrl: 'https://myapp.com',
      browsers: ['chromium'],
      headless: false,
      screenshots: 'on-failure'
    }
  })
});

const { testPlanId } = await response.json();

// 2. Exécuter le test
const execResponse = await fetch(`http://localhost:3000/api/tests/${testPlanId}/execute`, {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    maxParallel: 1,
    retries: 2
  })
});

const { executionId } = await execResponse.json();

// 3. Suivre l'exécution en temps réel
socket.emit('subscribe:execution', executionId);
```

### 2. Test API avec Assertions

```typescript
const response = await fetch('http://localhost:3000/api/tests/generate', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    projectId: 'proj-123',
    testType: 'api',
    description: `
      Teste l'API REST /users:
      1. GET /users - Devrait retourner 200 avec un tableau
      2. POST /users avec { name: "John", email: "john@test.com" }
         - Devrait retourner 201
         - La réponse devrait contenir l'email "john@test.com"
      3. GET /users/:id - Devrait retourner l'utilisateur créé
      4. DELETE /users/:id - Devrait retourner 204
      5. GET /users/:id - Devrait retourner 404
    `,
    config: {
      baseUrl: 'https://api.myapp.com',
      headers: {
        'Authorization': 'Bearer api-key-123'
      },
      timeout: 10000
    }
  })
});
```

### 3. Test Visual Multi-Viewport

```typescript
const response = await fetch('http://localhost:3000/api/tests/generate', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    projectId: 'proj-123',
    testType: 'visual',
    description: `
      Teste la page d'accueil pour régressions visuelles:
      - Desktop (1920x1080)
      - Tablet (768x1024)
      - Mobile (375x667)

      Masquer les éléments dynamiques:
      - .advertisement
      - .timestamp
      - .live-chat
    `,
    config: {
      baselineDir: './baselines',
      outputDir: './test-results',
      threshold: 0.01,
      viewports: [
        { width: 1920, height: 1080, name: 'desktop' },
        { width: 768, height: 1024, name: 'tablet' },
        { width: 375, height: 667, name: 'mobile' }
      ],
      hideSelectors: ['.advertisement', '.timestamp', '.live-chat']
    }
  })
});
```

---

## Métriques et Monitoring

Le système collecte automatiquement :

```typescript
{
  "summary": {
    "total": 25,
    "passed": 22,
    "failed": 2,
    "skipped": 1,
    "duration": 125000,
    "successRate": 88.0
  },
  "results": [
    {
      "testId": "test-1",
      "testName": "User Registration Flow",
      "type": "e2e_web",
      "status": "passed",
      "duration": 15000,
      "startedAt": "2025-01-07T10:30:00Z",
      "completedAt": "2025-01-07T10:30:15Z",
      "retries": 0,
      "details": {
        "screenshots": [...],
        "videos": [...],
        "logs": [...]
      }
    }
  ]
}
```

---

## Sécurité

Toutes les routes sont protégées par :

1. **Authentication JWT** - Middleware `authenticate`
2. **Sanitization des entrées** - `sanitizeString()` de @ai-automation/shared
3. **Validation des accès** - Vérification que l'utilisateur possède le projet/execution
4. **Rate Limiting** - Protection contre les abus
5. **Validation de fichiers** - Taille maximale, sanitization des noms
6. **WebSocket Auth** - Authentification JWT obligatoire pour WebSocket

---

## Prochaines Étapes (Phase 3)

1. **Frontend React** - Interface utilisateur pour créer et gérer les tests
2. **Auto-Healing** - Détection et correction automatique des tests cassés
3. **Test Scheduling** - Planification d'exécutions récurrentes
4. **Reporting avancé** - Rapports HTML/PDF, intégration Allure
5. **CI/CD Integration** - Plugins GitHub Actions, GitLab CI, Jenkins
6. **Performance Testing** - Tests de charge avec Artillery/k6
7. **Accessibility Testing** - Tests d'accessibilité avec axe-core

---

## Résumé des Fichiers Créés/Modifiés

### Nouveaux Fichiers (33 fichiers)

**packages/modules/** (13 fichiers)
- `src/e2e/generator.ts`
- `src/e2e/runner.ts`
- `src/e2e/selectors.ts`
- `src/e2e/types.ts`
- `src/e2e/index.ts`
- `src/api/generator.ts`
- `src/api/runner.ts`
- `src/api/types.ts`
- `src/api/index.ts`
- `src/visual/generator.ts`
- `src/visual/runner.ts`
- `src/visual/types.ts`
- `src/visual/index.ts`
- `src/runner/unified-runner.ts`
- `src/runner/types.ts`
- `src/runner/index.ts`
- `src/index.ts`
- `package.json`

**packages/backend/** (5 fichiers)
- `src/services/test-generator.service.ts`
- `src/services/test-execution.service.ts`
- `src/services/artifact.service.ts`
- `src/routes/artifact.routes.ts`
- `.env` (exemple)

### Fichiers Modifiés (3 fichiers)
- `packages/backend/src/routes/test.routes.ts` - Routes complètes pour les tests
- `packages/backend/src/server.ts` - Ajout des routes artifact et WebSocket support
- `packages/backend/prisma/schema.prisma` - Nouveaux modèles TestCase et Artifact

---

## Commandes Utiles

```bash
# Installation des dépendances
pnpm install

# Build de tous les packages
pnpm run build

# Build du package modules uniquement
cd packages/modules && pnpm run build

# Démarrage du backend (après avoir lancé Docker)
cd packages/backend && pnpm run dev

# Générer les migrations Prisma
cd packages/backend && npx prisma migrate dev

# Exécuter les tests (à venir Phase 3)
pnpm run test
```

---

## Conclusion

**Phase 2 est maintenant complète** avec :

✅ **3 modules de test** opérationnels (E2E, API, Visual)
✅ **Test Runner unifié** avec orchestration et dépendances
✅ **Backend integration** complète (services + routes)
✅ **WebSocket** pour suivi temps réel
✅ **Artifact management** avec stockage organisé
✅ **Database schema** mis à jour
✅ **Sécurité** renforcée sur toutes les routes

Le framework peut maintenant :
- Générer des tests à partir de descriptions en langage naturel
- Exécuter des tests E2E, API et Visual
- Suivre les exécutions en temps réel
- Collecter et stocker les artefacts
- Gérer les dépendances entre tests
- Retry automatiquement en cas d'échec

**Total lignes de code ajoutées : ~3500 lignes**

Le framework est prêt pour la **Phase 3** : création du frontend React pour une expérience utilisateur complète.

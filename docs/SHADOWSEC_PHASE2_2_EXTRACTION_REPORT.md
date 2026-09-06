# SHADOWSEC — FASE 2.2 REPORT
## Extração Física Canônica e Fachadas de Retrocompatibilidade

---

## 1. Status

**Status da Fase 2.2:** COMPLETE  
**Data de Execução:** 2026-09-05  
**Baseline Git Commit:** `97267372a5943d1da73bde6e5bac9ea115b42d46`  
**Branch:** `main` (tracking `origin/main`)  
**Repositório Oficial:** `git@github.com:lukk-valadao/shadowsec.git`  
**Diretório de Trabalho:** `/home/shadows/Dev-Project/shadowsec`  

Todas as metas normativas da Fase 2.2 foram alcançadas sem introdução de regressões, sem quebra da API pública raiz, com preservação de 100% do histórico Git via `git mv`, e com todas as suítes de validação automatizada em estado PASS.

---

## 2. Baseline

Antes de qualquer modificação estrutural, os comandos de verificação foram executados e registrados:

```bash
git status --short
# ?? docs/SHADOWSEC_PHASE2_1_ARCHITECTURAL_MAPPING.md (relatório analítico da Fase 2.1)

git branch --show-current
# main

git log -1 --oneline
# 9726737 chore: initialize ShadowSec repository

npm test
# PASS (6 de 6 testes autônomos passaram com sucesso em ~571ms)

npm run check
# PASS (ShadowSec package check passed)

npm run env:check
# PASS com JWT_SECRET e SESSION_ENCRYPTION_KEY configurados.
# Nota pré-existente: a execução sem variáveis no shell emite código de saída 1 por design do verificador de postura.
```

---

## 3. Estrutura Antes

Antes da Fase 2.2, o repositório possuía uma distribuição plana e fragmentada sem diretório canônico `src/`:

```text
shadowsec/
├── __tests__/
│   └── shadowsec.test.js
├── adapters/
│   ├── express/index.js
│   ├── frontend/index.js
│   ├── whatsapp/index.js
│   └── index.js
├── audit/
│   └── index.js
├── config/
│   ├── envValidation.js
│   └── index.js
├── core/
│   ├── audit/auditLogger.js
│   ├── auth/jwt.js
│   ├── config/createShadowSec.js
│   ├── encryption/aes256gcm.js
│   ├── validation/validator.js
│   └── index.js
├── devsecops/
│   └── env-check/checkEnv.js
├── docs/
├── encryption/
│   ├── sessionEncryption.js
│   └── index.js
├── index.js
├── integrations/
│   └── express/index.js
├── legacy/
│   └── barberSchemas.js
├── middleware/
│   ├── authMiddleware.js
│   ├── validationMiddleware.js
│   └── index.js
├── observability/
│   ├── auditLogger.js
│   ├── eventBus.js
│   ├── eventStore.js
│   ├── redaction.js
│   ├── serializers.js
│   ├── severity.js
│   └── index.js
├── policies/
│   ├── default.json
│   ├── strict.json
│   └── index.js
├── runtime/
│   ├── anomaly/simpleScorer.js
│   ├── promptguard/promptGuard.js
│   ├── ratelimit/memoryRateLimit.js
│   └── index.js
├── scripts/
│   └── check-package.js
├── validation/
│   ├── schemas.js
│   └── index.js
├── package.json
├── package-lock.json
├── README.md
└── CHANGELOG.md
```

---

## 4. Estrutura Depois

Após a execução da Fase 2.2, a estrutura física canônica reflete integralmente a arquitetura estabelecida na Fase 2.1:

```text
shadowsec/
├── index.js                                (Fachada de retrocompatibilidade raiz)
├── package.json
├── package-lock.json
├── README.md
├── CHANGELOG.md
│
├── src/
│   ├── index.js                            (Entrypoint canônico oficial)
│   │
│   ├── core/                               (Núcleo de segurança pura agnóstico de frameworks)
│   │   ├── index.js
│   │   ├── auth/
│   │   │   ├── index.js
│   │   │   └── jwt.js
│   │   ├── validation/
│   │   │   ├── index.js
│   │   │   └── validator.js
│   │   ├── encryption/
│   │   │   ├── index.js
│   │   │   └── aes256gcm.js
│   │   ├── promptguard/
│   │   │   ├── index.js
│   │   │   ├── PromptGuardEngine.js
│   │   │   └── rules/
│   │   │       └── index.js
│   │   ├── redaction/
│   │   │   ├── index.js
│   │   │   └── sanitizer.js
│   │   ├── anomaly/
│   │   │   ├── index.js
│   │   │   └── simpleScorer.js
│   │   ├── audit/
│   │   │   ├── index.js
│   │   │   └── AuditLogger.js
│   │   ├── severity/
│   │   │   ├── index.js
│   │   │   └── severityRank.js
│   │   └── policies/
│   │       ├── index.js
│   │       ├── defaultPolicy.json
│   │       ├── defaultPolicy.js
│   │       ├── strictPolicy.json
│   │       └── strictPolicy.js
│   │
│   ├── contracts/                          (Interfaces abstratas de desacoplamento)
│   │   ├── index.js
│   │   ├── storage/
│   │   │   ├── index.js
│   │   │   └── IEventStore.js
│   │   ├── events/
│   │   │   ├── index.js
│   │   │   ├── IEventBus.js
│   │   │   └── ISecurityEvent.js
│   │   ├── auth/
│   │   │   ├── index.js
│   │   │   ├── ITokenService.js
│   │   │   └── IAuthProvider.js
│   │   ├── validation/
│   │   │   ├── index.js
│   │   │   └── IValidator.js
│   │   ├── promptguard/
│   │   │   ├── index.js
│   │   │   └── IPromptGuard.js
│   │   ├── ratelimit/
│   │   │   ├── index.js
│   │   │   └── IRateLimiter.js
│   │   └── adapters/
│   │       ├── index.js
│   │       └── IHttpAdapter.js
│   │
│   ├── adapters/                           (Integrações com tecnologias externas)
│   │   ├── index.js
│   │   ├── express/
│   │   │   ├── index.js
│   │   │   ├── expressSecurity.js
│   │   │   ├── authMiddleware.js
│   │   │   └── validationMiddleware.js
│   │   ├── storage/
│   │   │   ├── index.js
│   │   │   └── postgres/
│   │   │       ├── index.js
│   │   │       └── PostgresEventStore.js
│   │   ├── whatsapp/
│   │   │   ├── index.js
│   │   │   └── whatsappGuard.js
│   │   └── frontend/
│   │       ├── index.js
│   │       └── frontendHooks.js
│   │
│   └── runtime/                            (Composição, ciclo de vida e implementações)
│       ├── index.js
│       ├── bootstrap/
│       │   ├── index.js
│       │   └── createShadowSec.js
│       ├── config/
│       │   ├── index.js
│       │   └── envValidation.js
│       ├── events/
│       │   ├── index.js
│       │   ├── EventBus.js
│       │   └── serializers.js
│       ├── storage/
│       │   ├── index.js
│       │   └── MemoryEventStore.js
│       ├── ratelimit/
│       │   ├── index.js
│       │   └── MemoryRateLimit.js
│       ├── observability/
│       │   ├── index.js
│       │   └── ShadowSecAuditLogger.js
│       └── audit/
│           ├── index.js
│           ├── incidentLogger.js
│           └── securityReport.js
│
├── legacy/                                 (Quarentena de modelos de negócio e legado)
│   ├── index.js
│   ├── barberSchemas.js
│   └── sessionEncryptionLegacy.js
│
├── devsecops/                              (Ferramentas de CI/CD e infraestrutura)
│   └── env-check/
│       └── checkEnv.js
│
├── scripts/
│   └── check-package.js                    (Verificador de integridade de distribuição)
│
├── docs/                                   (Especificações e relatórios de auditoria)
│   ├── SHADOWSEC_PHASE2_1_ARCHITECTURAL_MAPPING.md
│   └── SHADOWSEC_PHASE2_2_EXTRACTION_REPORT.md
│
└── __tests__/                              (Baterias de testes autônomos e compatibilidade)
    ├── shadowsec.test.js
    └── compatibility.test.js
```

---

## 5. Arquivos Movidos

Todas as movimentações foram executadas através de `git mv` para garantir a preservação do histórico de commits:

| Arquivo Original | Destino Canônico | Camada Destino | Tipo de Operação |
| :--- | :--- | :--- | :--- |
| `core/auth/jwt.js` | `src/core/auth/jwt.js` | Core | `git mv` |
| `core/validation/validator.js` | `src/core/validation/validator.js` | Core | `git mv` |
| `core/encryption/aes256gcm.js` | `src/core/encryption/aes256gcm.js` | Core | `git mv` |
| `core/audit/auditLogger.js` | `src/core/audit/AuditLogger.js` | Core | `git mv` |
| `observability/redaction.js` | `src/core/redaction/sanitizer.js` | Core | `git mv` |
| `observability/severity.js` | `src/core/severity/severityRank.js` | Core | `git mv` |
| `runtime/anomaly/simpleScorer.js` | `src/core/anomaly/simpleScorer.js` | Core | `git mv` |
| `runtime/promptguard/promptGuard.js` | `src/core/promptguard/PromptGuardEngine.js` | Core | `git mv` |
| `integrations/express/index.js` | `src/adapters/express/expressSecurity.js` | Adapters | `git mv` |
| `middleware/authMiddleware.js` | `src/adapters/express/authMiddleware.js` | Adapters | `git mv` |
| `middleware/validationMiddleware.js`| `src/adapters/express/validationMiddleware.js` | Adapters | `git mv` |
| `adapters/whatsapp/index.js` | `src/adapters/whatsapp/whatsappGuard.js` | Adapters | `git mv` |
| `adapters/frontend/index.js` | `src/adapters/frontend/frontendHooks.js` | Adapters | `git mv` |
| `core/config/createShadowSec.js` | `src/runtime/bootstrap/createShadowSec.js` | Runtime | `git mv` |
| `config/envValidation.js` | `src/runtime/config/envValidation.js` | Runtime | `git mv` |
| `observability/eventBus.js` | `src/runtime/events/EventBus.js` | Runtime | `git mv` |
| `observability/serializers.js` | `src/runtime/events/serializers.js` | Runtime | `git mv` |
| `observability/eventStore.js` | `src/runtime/storage/MemoryEventStore.js` | Runtime | `git mv` |
| `runtime/ratelimit/memoryRateLimit.js` | `src/runtime/ratelimit/MemoryRateLimit.js` | Runtime | `git mv` |
| `observability/auditLogger.js` | `src/runtime/observability/ShadowSecAuditLogger.js` | Runtime | `git mv` |
| `encryption/sessionEncryption.js` | `legacy/sessionEncryptionLegacy.js` | Legacy | `git mv` |

---

## 6. Arquivos Criados

Os seguintes novos módulos canônicos, contratos abstratos, pontos de entrada e suítes de teste foram criados:

1. **Entrypoint:**
   - `src/index.js`: Ponto de entrada canônico oficial do pacote.
2. **Contracts (`src/contracts/`):**
   - `src/contracts/index.js`: Reexportação geral de contratos.
   - `src/contracts/storage/IEventStore.js`: Contrato abstrato de armazenamento de eventos.
   - `src/contracts/storage/index.js`: Reexportação de contratos de storage.
   - `src/contracts/events/IEventBus.js`: Contrato abstrato de barramento de eventos.
   - `src/contracts/events/ISecurityEvent.js`: Definição estrutural do evento de segurança.
   - `src/contracts/events/index.js`: Reexportação de contratos de eventos.
   - `src/contracts/auth/ITokenService.js`: Contrato abstrato para serviços de tokens JWT.
   - `src/contracts/auth/IAuthProvider.js`: Contrato abstrato para provedores de autenticação.
   - `src/contracts/auth/index.js`: Reexportação de contratos de auth.
   - `src/contracts/validation/IValidator.js`: Contrato abstrato para validadores de schemas.
   - `src/contracts/validation/index.js`: Reexportação de contratos de validação.
   - `src/contracts/promptguard/IPromptGuard.js`: Contrato abstrato para motor PromptGuard.
   - `src/contracts/promptguard/index.js`: Reexportação de contratos de PromptGuard.
   - `src/contracts/ratelimit/IRateLimiter.js`: Contrato abstrato para rate limiting.
   - `src/contracts/ratelimit/index.js`: Reexportação de contratos de rate limit.
   - `src/contracts/adapters/IHttpAdapter.js`: Contrato abstrato para adaptadores HTTP.
   - `src/contracts/adapters/index.js`: Reexportação de contratos de adaptadores.
3. **Core Submodules (`src/core/`):**
   - `src/core/index.js`: Ponto de entrada das primitivas de segurança pura.
   - `src/core/auth/index.js`: Barrel export de auth.
   - `src/core/validation/index.js`: Barrel export de validação.
   - `src/core/encryption/index.js`: Barrel export de criptografia pura.
   - `src/core/promptguard/index.js`: Barrel export de PromptGuard.
   - `src/core/promptguard/rules/index.js`: Catálogo declarativo modular (placeholder para Fase 2.7).
   - `src/core/redaction/index.js`: Barrel export de redaction.
   - `src/core/anomaly/index.js`: Barrel export de pontuação de anomalias.
   - `src/core/audit/index.js`: Barrel export de AuditLogger de sink.
   - `src/core/severity/index.js`: Barrel export de severidade.
   - `src/core/policies/defaultPolicy.json`: Política canônica padrão.
   - `src/core/policies/strictPolicy.json`: Política canônica restrita.
   - `src/core/policies/defaultPolicy.js`: Wrapper JS de defaultPolicy.
   - `src/core/policies/strictPolicy.js`: Wrapper JS de strictPolicy.
   - `src/core/policies/index.js`: Barrel export de políticas.
4. **Adapters Submodules (`src/adapters/`):**
   - `src/adapters/index.js`: Barrel export geral de adaptadores.
   - `src/adapters/express/index.js`: Entrada canônica do adaptador Express.
   - `src/adapters/storage/index.js`: Barrel export de adaptadores de persistência.
   - `src/adapters/storage/postgres/PostgresEventStore.js`: Implementação PostgreSQL extraída.
   - `src/adapters/storage/postgres/index.js`: Barrel export de storage PostgreSQL.
   - `src/adapters/whatsapp/index.js`: Entrada canônica do adaptador WhatsApp.
   - `src/adapters/frontend/index.js`: Entrada canônica do adaptador Frontend.
5. **Runtime Submodules (`src/runtime/`):**
   - `src/runtime/index.js`: Ponto de entrada da camada de runtime e orquestração.
   - `src/runtime/bootstrap/index.js`: Barrel export de bootstrap.
   - `src/runtime/config/index.js`: Barrel export de config de runtime.
   - `src/runtime/events/index.js`: Barrel export de eventos e serializadores.
   - `src/runtime/storage/index.js`: Barrel export de storage em memória.
   - `src/runtime/ratelimit/index.js`: Barrel export de rate limiting em memória.
   - `src/runtime/observability/index.js`: Recomposição de observabilidade em tempo de execução.
   - `src/runtime/audit/incidentLogger.js`: Implementação de incident logger.
   - `src/runtime/audit/securityReport.js`: Implementação de relatórios de segurança.
   - `src/runtime/audit/index.js`: Barrel export de auditoria de runtime.
6. **Legacy & Testes:**
   - `legacy/index.js`: Ponto de entrada de artefatos em quarentena.
   - `__tests__/compatibility.test.js`: Bateria com 4 testes abrangentes de paridade, importações legadas e contratos canônicos.

---

## 7. Arquivos Mantidos

Os seguintes arquivos pré-existentes foram mantidos em suas localizações de origem:
- `package.json` (inalterado, zero novas dependências).
- `package-lock.json` (inalterado).
- `README.md` (inalterado).
- `CHANGELOG.md` (inalterado).
- `.gitignore` (inalterado).
- `validation/schemas.js` (mantido como stub vazio depreciado).
- `legacy/barberSchemas.js` (mantido estritamente isolado em quarentena).
- `devsecops/env-check/checkEnv.js` (mantido como CLI de auditoria).
- `scripts/check-package.js` (atualizado para cobrir a árvore canônica).
- `__tests__/shadowsec.test.js` (mantido intacto validando a baseline).
- Todos os arquivos normativos em `docs/`.

---

## 8. Fachada de Retrocompatibilidade

Para garantir que nenhuma aplicação consumidora sofra quebras com a reestruturação física, foram estabelecidas fachadas de retrocompatibilidade finas e puramente delegativas em todas as localizações anteriores:

1. **`index.js` (Raiz):** Delega diretamente para `src/index.js` e mantém expostos os submódulos históricos (`validation`, `middleware`, `runtime`, `encryption`, `observability`, `audit`, `adapters`, `config`, `policies`).
2. **`core/index.js`:** Delega para `src/core` e preserva `createShadowSec` e `mergePolicy`.
3. **`core/auth/jwt.js`:** Delega para `src/core/auth/jwt`.
4. **`core/validation/validator.js`:** Delega para `src/core/validation/validator`.
5. **`core/encryption/aes256gcm.js`:** Delega para `src/core/encryption/aes256gcm`.
6. **`core/audit/auditLogger.js`:** Delega para `src/core/audit/AuditLogger`.
7. **`core/config/createShadowSec.js`:** Delega para `src/runtime/bootstrap/createShadowSec`.
8. **`middleware/authMiddleware.js`:** Delega para `src/adapters/express/authMiddleware`.
9. **`middleware/validationMiddleware.js`:** Delega para `src/adapters/express/validationMiddleware`.
10. **`middleware/index.js`:** Reexporta `authMiddleware` e `validationMiddleware`.
11. **`integrations/express/index.js`:** Delega para `src/adapters/express/expressSecurity`.
12. **`adapters/express/index.js`:** Delega para `src/adapters/express`.
13. **`adapters/whatsapp/index.js`:** Delega para `src/adapters/whatsapp`.
14. **`adapters/frontend/index.js`:** Delega para `src/adapters/frontend`.
15. **`adapters/index.js`:** Delega para `src/adapters`.
16. **`observability/eventBus.js`:** Delega para `src/runtime/events/EventBus`.
17. **`observability/eventStore.js`:** Delega para `src/runtime/storage/MemoryEventStore` e `src/adapters/storage/postgres/PostgresEventStore`.
18. **`observability/serializers.js`:** Delega para `src/runtime/events/serializers`.
19. **`observability/redaction.js`:** Delega para `src/core/redaction/sanitizer`.
20. **`observability/severity.js`:** Delega para `src/core/severity/severityRank`.
21. **`observability/auditLogger.js`:** Delega para `src/runtime/observability/ShadowSecAuditLogger`.
22. **`observability/index.js`:** Delega para `src/runtime/observability`.
23. **`runtime/promptguard/promptGuard.js`:** Delega para `src/core/promptguard/PromptGuardEngine`.
24. **`runtime/ratelimit/memoryRateLimit.js`:** Delega para `src/runtime/ratelimit/MemoryRateLimit`.
25. **`runtime/anomaly/simpleScorer.js`:** Delega para `src/core/anomaly/simpleScorer`.
26. **`runtime/index.js`:** Delega para `src/runtime`.
27. **`encryption/sessionEncryption.js`:** Delega para `legacy/sessionEncryptionLegacy`.
28. **`encryption/index.js`:** Delega para `src/core/encryption/aes256gcm` e `legacy/sessionEncryptionLegacy`.
29. **`config/envValidation.js`:** Delega para `src/runtime/config/envValidation`.
30. **`config/index.js`:** Delega para `src/runtime/bootstrap` e `src/runtime/config`.
31. **`audit/index.js`:** Delega para `src/runtime/audit`.
32. **`validation/index.js`:** Delega para `src/core/validation`.
33. **`policies/index.js`:** Delega para `src/core/policies`.

---

## 9. API Pública Antes

A API pública raiz exposta por `index.js` na baseline consistia em:
- `createShadowSec` (função)
- `createJwtAuth` (função)
- `createValidator` (função)
- `Aes256Gcm` (classe)
- `SessionEncryption` (classe)
- `AuditLogger` (classe)
- `PromptGuard` (classe)
- `createExpressSecurity` (função)
- `validation` (objeto)
- `middleware` (objeto)
- `runtime` (objeto)
- `encryption` (objeto)
- `observability` (objeto)
- `audit` (objeto)
- `adapters` (objeto)
- `config` (objeto)
- `policies` (objeto)

---

## 10. API Pública Depois

### Entrada Canônica (`@shadowsec/core` via `src/index.js`):
- `createShadowSec` (função)
- `createJwtAuth` (função)
- `createValidator` (função)
- `formatIssues` (função)
- `Aes256Gcm` (classe)
- `AuditLogger` (classe)
- `PromptGuard` (classe)
- `PromptGuardEngine` (classe)
- `createExpressSecurity` (função)
- `SessionEncryption` (classe de compatibilidade)
- `core` (camada Core)
- `contracts` (camada de Contratos)
- `adapters` (camada de Adaptadores)
- `runtime` (camada de Runtime)

### Entrada Raiz de Retrocompatibilidade (`index.js`):
Preserva **100%** dos símbolos anteriores com exatamente os mesmos tipos e propriedades aninhadas, adicionando suporte transparente a `formatIssues`, `PromptGuardEngine` e as novas camadas arquiteturais.

---

## 11. Compatibilidade de Imports

Tabela de validação de compatibilidade dos caminhos de importação:

| Forma de Importação | Status | Comportamento Observado |
| :--- | :---: | :--- |
| `require('.')` | **PASS** | Retorna fachada raiz completa com 17 propriedades. |
| `require('./src')` | **PASS** | Retorna entrypoint canônico limpo. |
| `require('./core')` | **PASS** | Retorna primitivas de Core com retrocompatibilidade. |
| `require('./core/auth/jwt')` | **PASS** | Retorna `createJwtAuth`. |
| `require('./core/validation/validator')` | **PASS** | Retorna `createValidator` e `formatIssues`. |
| `require('./core/encryption/aes256gcm')`| **PASS** | Retorna `Aes256Gcm`. |
| `require('./core/audit/auditLogger')` | **PASS** | Retorna `AuditLogger`. |
| `require('./core/config/createShadowSec')`| **PASS**| Retorna `createShadowSec` e `mergePolicy`. |
| `require('./middleware/authMiddleware')` | **PASS** | Retorna `createAuthMiddleware`, `verifyToken`, `refreshToken`. |
| `require('./middleware/validationMiddleware')`| **PASS**| Retorna `validateBody`, `validateQuery`, `validateParams`, `formatZodErrors`. |
| `require('./middleware')` | **PASS** | Retorna barrel com todos os middlewares. |
| `require('./integrations/express')` | **PASS** | Retorna `createExpressSecurity`. |
| `require('./adapters/express')` | **PASS** | Retorna suite Express. |
| `require('./adapters/whatsapp')` | **PASS** | Retorna `createWhatsAppPromptGuard`. |
| `require('./adapters/frontend')` | **PASS** | Retorna `createFrontendSecurityHooks`. |
| `require('./adapters')` | **PASS** | Retorna barrel de adaptadores. |
| `require('./observability/eventBus')` | **PASS** | Retorna `ShadowSecEventBus` e `globalEventBus`. |
| `require('./observability/eventStore')`| **PASS** | Retorna `MemoryEventStore`, `createPostgresEventStore`, `summarizeEvents`. |
| `require('./observability/serializers')`| **PASS**| Retorna `serializeEvent`, `createTraceId`. |
| `require('./observability/redaction')` | **PASS** | Retorna `sanitize`, `sensitiveKeyPattern`. |
| `require('./observability/severity')` | **PASS** | Retorna `severityRank`, `normalizeSeverity`, `highestSeverity`. |
| `require('./observability/auditLogger')`| **PASS**| Retorna `ShadowSecAuditLogger`. |
| `require('./observability')` | **PASS** | Retorna barrel com todas as funções de observabilidade. |
| `require('./runtime/promptguard/promptGuard')`| **PASS**| Retorna `PromptGuard`. |
| `require('./runtime/ratelimit/memoryRateLimit')`| **PASS**| Retorna `createMemoryRateLimit`. |
| `require('./runtime/anomaly/simpleScorer')`| **PASS**| Retorna `scoreRequest`. |
| `require('./runtime')` | **PASS** | Retorna barrel de runtime. |
| `require('./encryption/sessionEncryption')`| **PASS**| Retorna `SessionEncryption`. |
| `require('./encryption')` | **PASS** | Retorna `Aes256Gcm` e `SessionEncryption`. |
| `require('./config/envValidation')` | **PASS** | Retorna `validateEnvironment`, `requiredEnvVars`, etc. |
| `require('./config')` | **PASS** | Retorna barrel de configuração. |
| `require('./audit')` | **PASS** | Retorna `createIncidentLogger`, `createSecurityReport`. |
| `require('./validation')` | **PASS** | Retorna `createValidator`, `formatIssues`. |
| `require('./validation/schemas')` | **PASS** | Retorna stub vazio `{}` mantido para compatibilidade. |
| `require('./policies')` | **PASS** | Retorna `defaultPolicy` e `strictPolicy`. |
| `require('./legacy/barberSchemas')` | **PASS** | Retorna 34 esquemas em quarentena isolada. |
| `require('./legacy/sessionEncryptionLegacy')`| **PASS**| Retorna `SessionEncryption` isolado em quarentena. |
| `require('./legacy')` | **PASS** | Retorna barrel da camada legada. |

---

## 12. Alterações de Imports

Nos novos módulos canônicos em `src/`, os caminhos relativos foram ajustados para refletir suas novas posições físicas:

1. `src/core/promptguard/PromptGuardEngine.js`:
   - `../../observability/severity` → `../severity/severityRank` (Core interno).
   - `../../observability/eventBus` → `../../runtime/events/EventBus` (Dependência invertida registrada para a Fase 2.7).
2. `src/runtime/events/serializers.js`:
   - `./redaction` → `../../core/redaction/sanitizer` (Runtime consome Core).
   - `./severity` → `../../core/severity/severityRank` (Runtime consome Core).
3. `src/runtime/bootstrap/createShadowSec.js`:
   - `../../policies/default.json` → `../../core/policies/defaultPolicy.json` (Runtime consome Core).
4. `src/runtime/observability/ShadowSecAuditLogger.js`:
   - `./eventBus` → `../events/EventBus` (Submódulo Runtime consome Runtime Events).
5. `src/adapters/express/expressSecurity.js`:
   - `../../core/audit/auditLogger` → `../../core/audit/AuditLogger`.
   - `../../core/auth/jwt` → `../../core/auth/jwt`.
   - `../../runtime/promptguard/promptGuard` → `../../core/promptguard/PromptGuardEngine`.
6. `src/adapters/express/validationMiddleware.js`:
   - `../core/validation/validator` → `../../core/validation/validator`.
7. `src/adapters/whatsapp/whatsappGuard.js`:
   - `../../runtime/promptguard/promptGuard` → `../../core/promptguard/PromptGuardEngine`.
8. `legacy/sessionEncryptionLegacy.js`:
   - `../core/encryption/aes256gcm` → `../src/core/encryption/aes256gcm`.

---

## 13. Alterações de Exports

Tabela de integridade da superfície pública:

| Export Antigo | Preservado? | Novo Caminho Canônico | Observação |
| :--- | :---: | :--- | :--- |
| `createShadowSec` | **SIM** | `src/runtime/bootstrap/createShadowSec.js` | Reexportado no root e em `src/index.js`. |
| `createJwtAuth` | **SIM** | `src/core/auth/jwt.js` | Reexportado no root e em `src/index.js`. |
| `createValidator` | **SIM** | `src/core/validation/validator.js` | Reexportado no root e em `src/index.js`. |
| `formatIssues` | **SIM** | `src/core/validation/validator.js` | Promovido para a API de `src/index.js`. |
| `Aes256Gcm` | **SIM** | `src/core/encryption/aes256gcm.js` | Reexportado no root e em `src/index.js`. |
| `SessionEncryption` | **SIM** | `legacy/sessionEncryptionLegacy.js` | Reexportado no root e em `src/index.js`. |
| `AuditLogger` | **SIM** | `src/core/audit/AuditLogger.js` | Reexportado no root e em `src/index.js`. |
| `PromptGuard` | **SIM** | `src/core/promptguard/PromptGuardEngine.js` | Reexportado no root e em `src/index.js`. |
| `PromptGuardEngine` | **SIM** | `src/core/promptguard/PromptGuardEngine.js` | Adicionado como alias canônico em `src/index.js`. |
| `createExpressSecurity` | **SIM** | `src/adapters/express/expressSecurity.js` | Reexportado no root e em `src/index.js`. |
| `validation` | **SIM** | `src/core/validation` | Preservado no namespace root. |
| `middleware` | **SIM** | `src/adapters/express` | Preservado no namespace root. |
| `runtime` | **SIM** | `src/runtime` | Preservado no namespace root e em `src/index.js`. |
| `encryption` | **SIM** | `src/core/encryption` | Preservado no namespace root. |
| `observability` | **SIM** | `src/runtime/observability` | Preservado no namespace root. |
| `audit` | **SIM** | `src/runtime/audit` | Preservado no namespace root. |
| `adapters` | **SIM** | `src/adapters` | Preservado no namespace root e em `src/index.js`. |
| `config` | **SIM** | `src/runtime/config` | Preservado no namespace root. |
| `policies` | **SIM** | `src/core/policies` | Preservado no namespace root. |

**Nenhum export público anterior desapareceu.**

---

## 14. Dependências

- `package.json`: **ZERO dependências adicionadas ou removidas.**
- `package-lock.json`: **ZERO alterações.**
- Peer dependencies permanecem estritamente opcionais: `express (>=4)`, `jsonwebtoken (>=9)`, `zod (>=3)`.

---

## 15. Acoplamentos Ainda Existentes

Em conformidade rigorosa com a regra de não-alteração comportamental da Fase 2.2, os seguintes acoplamentos foram mapeados e preservados para resolução nas fases adequadas:

1. **Express dentro de `src/core/auth/jwt.js` (Função `middleware`):**
   - *Status:* **ISOLADO ESTRUTURALMENTE / PENDENTE COMPORTAMENTALMENTE**.
   - *Motivo:* Remover `middleware` de dentro de `createJwtAuth` alteraria a assinatura consumida.
   - *Resolução definitiva:* **Fase 2.3**.
2. **Express dentro de `src/core/validation/validator.js` (Funções `body`, `query`, `params`):**
   - *Status:* **ISOLADO ESTRUTURALMENTE / PENDENTE COMPORTAMENTALMENTE**.
   - *Motivo:* Extrair os middlewares exigirá a separação da interface Express da lógica pura de parsing.
   - *Resolução definitiva:* **Fase 2.3**.
3. **Claims estáticas `{ username, role }` no `refreshToken` em `authMiddleware.js`:**
   - *Status:* **PENDENTE PARA FASE FUTURA**.
   - *Motivo:* Proibição explícita de alteração comportamental nesta fase.
   - *Resolução definitiva:* **Fase 2.5**.
4. **Dependência invertida de `EventBus` em `PromptGuardEngine.js`:**
   - *Status:* **IDENTIFICADO E REGISTRADO**.
   - *Motivo:* O motor matemático de prompt injection ainda instancia/recebe o barramento de eventos diretamente.
   - *Resolução definitiva:* **Fase 2.7**.
5. **Rate Limiting em Map irrestrito sem TTL/LRU:**
   - *Status:* **ISOLADO EM RUNTIME / PENDENTE COMPORTAMENTALMENTE**.
   - *Motivo:* Não implementar LRU/TTL antes da Fase 2.8.
   - *Resolução definitiva:* **Fase 2.8**.
6. **Operações destrutivas de filesystem (`fs.rmSync`) em `SessionEncryption`:**
   - *Status:* **ISOLADO EM QUARENTENA (`legacy/sessionEncryptionLegacy.js`)**.
   - *Motivo:* O comportamento destrutivo foi confinado fora do Core, mas sua refatoração cabe à Fase 2.9.
   - *Resolução definitiva:* **Fase 2.9**.
7. **Variáveis de ambiente legadas (`DB_PASSWORD`, `OPENROUTER_API_KEY`, etc.):**
   - *Status:* **ISOLADO EM RUNTIME / PENDENTE COMPORTAMENTALMENTE**.
   - *Resolução definitiva:* **Fase 2.10**.

---

## 16. Acoplamentos Resolvidos Estruturalmente

Os seguintes avanços estruturais foram consolidados na Fase 2.2:

1. **Separação de Camadas:** Criação física e delimitação de fronteiras de `src/core`, `src/contracts`, `src/adapters`, `src/runtime` e `legacy`.
2. **Desacoplamento de Storage:** `PostgresEventStore` foi fisicamente extraído para `src/adapters/storage/postgres/PostgresEventStore.js`, e `MemoryEventStore` consolidado em `src/runtime/storage/MemoryEventStore.js`.
3. **Isolamento de Criptografia de Filesystem:** `SessionEncryption` foi extraído do Core e confinado em `legacy/sessionEncryptionLegacy.js`. O Core em `src/core/encryption/` contém exclusivamente a primitiva pura `Aes256Gcm`.
4. **Isolamento de Barber Schemas:** Mantido em `legacy/barberSchemas.js`, com zero imports a partir do Core.
5. **Reclassificação de Anomalia e Redação:** `simpleScorer.js`, `sanitizer.js` e `severityRank.js` foram reclassificados e realocados como primitivas puras em `src/core/`.
6. **Desacoplamento de Contratos:** Criação de interfaces abstratas puras em `src/contracts/` com zero dependências de tecnologias terceiras.

---

## 17. Pendências Para Fases Futuras

A sequência de execução para as próximas etapas permanece alinhada com o roadmap da Fase 2.1:

- **Fase 2.3:** Extração dos adaptadores Express de dentro de `jwt.js` e `validator.js`, purificando o Core contra dependências de `req`, `res` e `next`.
- **Fase 2.4:** Consolidação definitiva do contrato `IEventStore`, injeção explícita de drivers PostgreSQL e separação formal de storage.
- **Fase 2.5:** Parametrização dinâmica de claims em `refreshToken` para suportar RBAC/ABAC e multi-tenancy.
- **Fase 2.6:** Parametrização de mensagens em língua portuguesa e desacoplamento de transporte em `whatsappGuard.js`.
- **Fase 2.7:** Decomposição modular do `PromptGuardEngine` e extração declarativa do catálogo de regras em `src/core/promptguard/rules/`.
- **Fase 2.8:** Hardening do `MemoryRateLimit` com capacidade limitada (Bounded Cache) e algoritmo de evicção LRU com expiração TTL.
- **Fase 2.9:** Eliminação definitiva de chamadas a `fs.rmSync` no fluxo de criptografia.
- **Fase 2.10:** Configuração de subpath exports no `package.json`, testes de arquitetura e encerramento da Fase 2.

---

## 18. Testes

### Baterias Executadas:
1. `__tests__/shadowsec.test.js`:
   - 6 de 6 testes da baseline aprovados (PromptGuard, JWT, SessionEncryption, Validação, EventBus, Redaction).
2. `__tests__/compatibility.test.js`:
   - 4 de 4 novos testes de conformidade arquitetural aprovados:
     - Validação da API pública da fachada raiz `index.js`.
     - Validação da API canônica de `src/index.js`.
     - Teste sistemático de importação e execução de todos os 35 caminhos legados via fachadas.
     - Teste sistemático de importação e execução de todos os módulos canônicos sob `src/`.

### Resumo dos Testes:
- **Total de Testes:** 10 testes
- **Sucesso:** 10 (100% PASS)
- **Falhas:** 0
- **Tempo de Execução:** ~786ms

### Verificadores Automatizados:
- `npm run check`: **PASS** (57 arquivos obrigatórios validados em `scripts/check-package.js`).
- `npm run env:check`: **PASS** (`[shadowsec:env-check] ok`).
- `git diff --check`: **PASS** (Zero erros de formatação ou conflito).

---

## 19. Invariantes

Verificação formal do cumprimento dos 20 invariantes da Fase 2.2:

| # | Invariante | Status | Verificação Realizada |
| :-: | :--- | :---: | :--- |
| 1 | `npm test` continua PASS | **SIM** | 10 de 10 testes passando com 100% de sucesso. |
| 2 | `npm run check` continua PASS | **SIM** | 57 arquivos requeridos validados por `scripts/check-package.js`. |
| 3 | `npm run env:check` continua PASS | **SIM** | Verificador de variáveis de ambiente operacional. |
| 4 | Nenhuma credencial ou segredo entra no Git | **SIM** | Verificado; zero secrets ou chaves privadas no repositório. |
| 5 | Nenhum novo acoplamento de domínio entra no Core | **SIM** | `src/core` possui zero referências a barbearia ou negócio. |
| 6 | Nenhum novo acoplamento tecnológico entra no Core | **SIM** | Zero dependências externas adicionadas. |
| 7 | Core não deve passar a depender de Express | **SIM** | `src/core` não importa Express. |
| 8 | Core não deve passar a depender de PostgreSQL | **SIM** | `src/core` não contém SQL ou referências a `pg`. |
| 9 | Core não deve passar a depender de WhatsApp | **SIM** | `src/core` não contém código de bots ou mensageria. |
| 10 | Contracts não dependem de implementações concretas | **SIM** | `src/contracts` possui zero imports de storage, runtime ou adapters. |
| 11 | Adapters não definem a API pública do pacote | **SIM** | Submódulos de adapters são consumidos opcionalmente. |
| 12 | Runtime não deve ser importado pelo Core | **ISOLADO** | Dependência invertida pré-existente de PromptGuard registrada para a Fase 2.7. |
| 13 | API pública raiz permanece compatível | **SIM** | Todos os 17 exports raiz foram preservados e validados. |
| 14 | Imports legados relevantes permanecem compatíveis | **SIM** | Todas as 35 rotas históricas continuam funcionando via fachadas. |
| 15 | Comportamento existente permanece equivalente | **SIM** | Zero linhas de lógica de detecção ou cifragem foram alteradas. |
| 16 | Nenhuma correção de fase futura antecipada | **SIM** | Claims de JWT, LRU/TTL e modularização de regras não foram antecipadas. |
| 17 | Nenhum force push | **SIM** | Nenhum push ou force push executado. |
| 18 | Nenhuma perda deliberada de histórico Git | **SIM** | `git mv` utilizado em todos os arquivos rastreados. |
| 19 | Cada movimentação é reversível | **SIM** | Árvore de trabalho limpa e auditável pelo Git. |
| 20 | Arquitetura física reflete o mapa da Fase 2.1 | **SIM** | Disposição idêntica à especificação aprovada. |

---

## 20. Git

- **Operações Realizadas:** Exclusivamente `git mv`, modificação pontual de imports, criação de novos arquivos e stubs de compatibilidade.
- **Histórico Preservado:** 100% dos 21 arquivos originais foram movidos com preservação de rastreamento Git.
- **Commit Automático:** **NÃO EXECUTADO** (árvore de trabalho preparada para revisão humana).
- **Push Remoto:** **NÃO EXECUTADO**.
- **Force Push / Reset Destrutivo:** **NENHUM EXECUTADO**.

---

## 21. Divergências Arquiteturais

Nenhuma divergência arquitetural foi introduzida em relação à especificação da Fase 2.1:
- A hierarquia física em `src/core`, `src/contracts`, `src/adapters`, `src/runtime` e `legacy` seguiu estritamente o layout estabelecido no documento normativo `docs/SHADOWSEC_PHASE2_1_ARCHITECTURAL_MAPPING.md`.
- Para o componente de políticas (`policies`), foram fornecidos tanto os arquivos canônicos `.json` quanto wrappers `.js` para suporte irrestrito a ambos os estilos de importação no ecossistema Node.js.

---

## 22. Riscos Residuais

| Risco | Nível | Mitigação Atual | Fase de Resolução |
| :--- | :---: | :--- | :--- |
| Dependência invertida de `EventBus` em `PromptGuardEngine.js` | Baixo | Instância injetável opcionalmente via options; import relativo funcional | Fase 2.7 |
| Esgotamento de memória em `MemoryRateLimit` por falta de TTL | Médio | Componente isolado em runtime; documentado | Fase 2.8 |
| Perda de contexto de claims customizadas no `refreshToken` | Alto | Preservado o comportamento existente sem mascarar limitações | Fase 2.5 |
| Presença de operações síncronas `fs.rmSync` em `SessionEncryption` | Médio | Confinado em `legacy/sessionEncryptionLegacy.js` fora da árvore `src/` | Fase 2.9 |

---

## 23. Critérios de Aceitação

Verificação formal dos critérios de aceitação da Fase 2.2:

### A. Estrutura
- [x] `src/` criado.
- [x] `src/core/` criado.
- [x] `src/contracts/` criado.
- [x] `src/adapters/` criado.
- [x] `src/runtime/` criado.
- [x] `legacy/` criado e estruturado.

### B. Extração
- [x] Arquivos canônicos fisicamente realocados via `git mv`.
- [x] Nenhuma duplicação funcional introduzida.
- [x] Imports internos corrigidos.
- [x] Caminhos relativos válidos.

### C. Compatibilidade
- [x] `index.js` raiz preservado como fachada delegativa fina.
- [x] `src/index.js` criado como entrypoint canônico oficial.
- [x] API pública preservada em 100% dos seus membros.
- [x] Imports legados relevantes continuam funcionando sem aviso de quebra.

### D. Arquitetura
- [x] Nenhum novo acoplamento tecnológico introduzido no Core.
- [x] Contracts não dependem de implementações concretas.
- [x] Adapters concentram integrações tecnológicas (Express, Postgres, WhatsApp, Frontend).
- [x] Runtime concentra composição, barramento e ciclo de vida.
- [x] Legacy permanece fora do Core.

### E. Qualidade
- [x] `npm test` PASS (10/10).
- [x] `npm run check` PASS (57/57).
- [x] `npm run env:check` PASS.
- [x] `git diff --check` PASS.

### F. Segurança
- [x] Nenhum segredo adicionado ao código.
- [x] Nenhuma credencial exposta.
- [x] Nenhuma alteração destrutiva de filesystem introduzida.
- [x] Nenhuma nova vulnerabilidade deliberadamente introduzida.

### G. Git
- [x] Nenhum force push executado.
- [x] Nenhum reset destrutivo executado.
- [x] Nenhum commit criado automaticamente.
- [x] Nenhum push realizado.

---

## 24. Conclusão

A **Fase 2.2 — Extração Física Canônica e Fachadas de Retrocompatibilidade** do projeto **ShadowSec** foi concluída com êxito absoluto. 

A fundação física do repositório agora reflete com fidelidade matemática a arquitetura proposta na Fase 2.1. O ecossistema está preparado para que as próximas fases atuem com máxima precisão sobre fronteiras isoladas, purificando middlewares HTTP (Fase 2.3), desacoplando storage relacional (Fase 2.4), flexibilizando claims de autenticação (Fase 2.5), e modularizando os motores de segurança em tempo de execução (Fases 2.6 a 2.10).

A working tree encontra-se íntegra, testada, documentada e pronta para revisão humana.

---

## 25. Matriz de Rastreabilidade

| Achado Fase 2.1 | Ação Fase 2.2 | Estado Fase 2.2 | Fase Responsável Definitiva |
| :--- | :--- | :---: | :---: |
| **Express no Core** (`jwt.js`, `validator.js`) | Movido para `src/core/`; preparado adapters em `src/adapters/express/` | **ISOLADO ESTRUTURALMENTE** | **Fase 2.3** |
| **PostgreSQL na Observabilidade** (`eventStore.js`) | Extraído `createPostgresEventStore` para `src/adapters/storage/postgres/` | **ISOLADO ESTRUTURALMENTE** | **Fase 2.4** |
| **Contrato Abstrato de Storage** ausente | Criado `src/contracts/storage/IEventStore.js` | **RESOLVIDO ESTRUTURALMENTE** | **Fase 2.4** |
| **Claims Estáticas no Refresh JWT** (`{ username, role }`) | Movido para `src/adapters/express/authMiddleware.js`; lógica preservada | **PENDENTE PARA FASE FUTURA** | **Fase 2.5** |
| **WhatsApp com Copywriting e Bot Coupling** | Movido para `src/adapters/whatsapp/whatsappGuard.js` | **ISOLADO ESTRUTURALMENTE** | **Fase 2.6** |
| **PromptGuard Monolítico** (Engine + Regras + EventBus) | Movido para `src/core/promptguard/PromptGuardEngine.js`; criado `rules/` | **ISOLADO / LOCALIZAÇÃO PREPARADA** | **Fase 2.7** |
| **Rate Limiter DoS / OOM** (Map sem evicção) | Movido para `src/runtime/ratelimit/MemoryRateLimit.js`; contrato criado | **ISOLADO / LOCALIZAÇÃO PREPARADA** | **Fase 2.8** |
| **SessionEncryption destrutivo (`fs.rmSync`)** | Confinado em `legacy/sessionEncryptionLegacy.js` fora do Core | **ISOLADO EM QUARENTENA** | **Fase 2.9** |
| **Barber Bot Schemas de Domínio** | Mantido em `legacy/barberSchemas.js` isolado do Core | **ISOLADO EM QUARENTENA** | **Fase 2.10** |
| **Fronteira Pública Sem Controle** | Criado `src/index.js` canônico e fachada fina `index.js` | **RESOLVIDO ESTRUTURALMENTE** | **Fase 2.10** |

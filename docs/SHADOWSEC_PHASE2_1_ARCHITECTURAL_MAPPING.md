# SHADOWSEC — FASE 2.1
## Architectural Mapping & Canonical Physical Structure

**Status:** COMPLETE  
**Data:** 2026-09-05  
**Baseline Git Commit:** `97267372a5943d1da73bde6e5bac9ea115b42d46`  
**Branch:** `main` (tracking `origin/main`)  
**Repositório Oficial:** `git@github.com:lukk-valadao/shadowsec.git`  
**Diretório do Projeto:** `/home/shadows/Dev-Project/shadowsec`  

---

### Sumário Executivo

Este documento estabelece o **Mapeamento Arquitetural Oficial** e a **Definição da Estrutura Física Canônica** do projeto **ShadowSec**, cumprindo integralmente o escopo da **Fase 2.1**. 

O ShadowSec está em transição de uma base legada originária de aplicações consumidoras específicas (Barber Bot, Lotofácil, integrações monolíticas de WhatsApp e Express) para um **pacote/framework de segurança agnóstico, reutilizável, modular e com dependência zero de domínio**.

Esta fase é **estritamente analítica e de planejamento**. Em observância rigorosa às diretrizes de governança:
- **Zero linhas de código funcional foram alteradas.**
- **Nenhum arquivo foi movido ou renomeado.**
- **Nenhuma dependência foi adicionada ou removida de `package.json`.**
- **Nenhum commit ou push foi executado.**
- **Todos os testes e verificações automatizadas (`npm test`, `npm run check`, `npm run env:check`) permanecem em estado PASS.**

---
## 1. Objetivo

O objetivo primordial da Fase 2.1 é mapear profundamente a anatomia atual do ShadowSec e projetar a organização física canônica que orientará as refatorações das Fases 2.2 a 2.10. 

A meta arquitetural de longo prazo é consolidar o ShadowSec como uma tríade de segurança:
1. **Application Security:** Proteção em nível de requisição, autenticação, autorização, validação de esquemas e higienização.
2. **Runtime Security:** Proteção em tempo de execução contra injeção de prompts (PromptGuard), detecção heurística de anomalias e limitação de taxa (Rate Limiting).
3. **Infrastructure Security:** Hardening de VPS, auditoria de variáveis de ambiente, verificação de pacotes e DevSecOps automatizado.

Para alcançar este objetivo sem quebrar aplicações consumidoras nem introduzir regressões, a Fase 2.1 formaliza:
- O inventário completo de todos os componentes do repositório.
- O grafo de dependências e os pontos críticos de acoplamento com tecnologias terceiras (Express, PostgreSQL, WhatsApp) e domínio legado.
- A classificação de cada módulo segundo as camadas fundamentais: **Core**, **Contracts**, **Adapters**, **Runtime**, **Legacy**, **Tooling/DevSecOps**, **Test** e **Documentation**.
- A taxonomia e o layout da futura árvore canônica em `src/`.
- A matriz de migração módulo a módulo com avaliação granular de riscos e estratégias de mitigação.
- O plano sequencial de execução das fases subsequentes (Fases 2.2 a 2.10).

---
## 2. Escopo

### 2.1. O que está no escopo da Fase 2.1
- Inspeção estática exaustiva dos 58 arquivos rastreados no repositório local.
- Varredura de chamadas `require()`, `process.env`, manipulação de sistema de arquivos (`fs`), e menções a bibliotecas ou termos de negócio legados.
- Análise aprofundada dos acoplamentos de Express dentro das primitivas de segurança em `core/`.
- Análise do acoplamento de PostgreSQL no subsistema de observabilidade (`observability/eventStore.js`).
- Análise de claims estáticas (`{ username, role }`) no ciclo de vida de tokens JWT (`middleware/authMiddleware.js`).
- Análise do adaptador de WhatsApp e seu vocabulário/copywriting em português.
- Análise do motor monolítico do PromptGuard visando a dissociação entre engine e catálogo de regras.
- Análise de vazamento de memória e negação de serviço no limitador em memória (`runtime/ratelimit/memoryRateLimit.js`).
- Auditoria do estado de isolamento dos esquemas legados em `legacy/barberSchemas.js`.
- Definição da fronteira do pacote npm (`package.json`, `index.js`) e minimização da superfície pública exposta.
- Elaboração da estrutura física canônica (`src/core/`, `src/contracts/`, `src/adapters/`, `src/runtime/`).
- Produção da Matriz de Migração e definição dos Invariantes Arquiteturais.

### 2.2. O que está explicitamente FORA de escopo (Não Executado)
- Nenhuma criação física de diretórios (`src/`, etc.).
- Nenhuma movimentação física de arquivos (`mv`, `git mv`).
- Nenhuma alteração em arquivos de código JS ou JSON.
- Nenhuma implementação de algoritmos de LRU ou TTL no rate limit.
- Nenhuma remoção de código depreciado.
- Nenhuma alteração nos contratos públicos ou nas assinaturas de funções.
- Nenhum commit ou sincronização remota via Git.

---
## 3. Estado da Baseline

A análise foi conduzida tomando como base o estado estável gerado na conclusão da Fase 1 e consolidado no primeiro commit Git oficial:

| Parâmetro | Valor Verificado |
| :--- | :--- |
| **Commit Hash** | `97267372a5943d1da73bde6e5bac9ea115b42d46` |
| **Mensagem do Commit** | `chore: initialize ShadowSec repository` |
| **Branch Ativa** | `main` |
| **Tracking Remoto** | `origin/main` (`git@github.com:lukk-valadao/shadowsec.git`) |
| **Working Tree** | Limpa (`working tree clean`, sem arquivos modificados ou untracked) |
| **Total de Arquivos Rastreados** | 58 arquivos |
| **npm test** | **PASS** (6 testes autônomos em `node:test`, 100% sucesso) |
| **npm run check** | **PASS** (26 arquivos canônicos verificados por `scripts/check-package.js`) |
| **npm run env:check** | **PASS** (Validação genérica de `JWT_SECRET` e `SESSION_ENCRYPTION_KEY`) |

---
## 4. Inventário Arquitetural Completo

O repositório é composto por 58 arquivos distribuídos em:
- **38 arquivos JavaScript (`.js`)**
- **4 arquivos JSON (`.json`)**
- **15 documentos Markdown (`.md`)**
- **1 arquivo de configuração Git (`.gitignore`)**

Abaixo, cada arquivo relevante é detalhado com sua responsabilidade, dependências e papel arquitetural:

| Caminho Atual | Responsabilidade Atual | Imports / Requires | Deps Externas | Deps Internas | Camada Candidata | Acoplamento Identificado | Risco de Migração |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `index.js` | Ponto de entrada raiz do pacote (barrel export) | 17 requires locais | Nenhuma | Praticamente todos os módulos | **Package Boundary** | Reexporta módulos internos, legados e adaptadores | Médio |
| `package.json` | Manifesto do pacote npm (`@shadowsec/core`) | N/A | `jsonwebtoken`, `zod`, `express` (peers) | N/A | **Tooling / Config** | Define scripts e peerDependencies | Baixo |
| `package-lock.json` | Lockfile de resolução de dependências | N/A | N/A | N/A | **Tooling / Config** | Nenhum | Baixo |
| `.gitignore` | Regras de exclusão do Git | N/A | N/A | N/A | **Tooling / Config** | Nenhum | Baixo |
| `README.md` | Documentação de apresentação do projeto | N/A | N/A | N/A | **Documentation** | Nenhum | Baixo |
| `CHANGELOG.md` | Histórico de versões e entregas | N/A | N/A | N/A | **Documentation** | Nenhum | Baixo |
| `core/index.js` | Barrel export da pasta `core/` | `./config/...`, `./auth/...`, `./validation/...`, etc. | Nenhuma | Módulos de `core/` | **Core** | Expõe primitivas misturadas com middleware | Médio |
| `core/auth/jwt.js` | Assinatura e verificação de JWT e middleware HTTP | `jsonwebtoken` (dinâmico) | `jsonwebtoken` | Nenhuma | **Core** (lógica) / **Adapter** (middleware) | Mistura primitivas puras (`sign`/`verify`) com middleware Express (`req, res, next`) | Alto |
| `core/validation/validator.js` | Parsing de esquemas Zod e middlewares Express | Nenhuma direta | Zod (via schema do consumidor) | Nenhuma | **Core** (lógica) / **Adapter** (middleware) | Mistura `parse`/`formatIssues` com middlewares Express de body, query e params | Alto |
| `core/encryption/aes256gcm.js` | Criptografia autenticada AES-256-GCM pura | `crypto` (nativo) | Nenhuma | Nenhuma | **Core** | Dependência de `process.env.SESSION_ENCRYPTION_KEY` como fallback | Baixo |
| `core/audit/auditLogger.js` | Emissor básico de logs de auditoria para sink | Nenhuma | Nenhuma | Nenhuma | **Core** | Usa console/sink direto; redundância de conceito com `observability/auditLogger` | Médio |
| `core/config/createShadowSec.js` | Fábrica de configuração e mesclagem de políticas | `../../policies/default.json` | Nenhuma | `policies/default.json` | **Runtime** | Caminho relativo transversal de subida de diretório | Baixo |
| `observability/index.js` | Barrel export da observabilidade | 7 requires locais | Nenhuma | Submódulos de `observability/` | **Runtime** | Exporta implementações de banco (`PostgresEventStore`) | Médio |
| `observability/eventBus.js` | Barramento em memória de eventos de segurança | `events`, `./serializers` | Nenhuma | `observability/serializers` | **Runtime** | Instância global singleton exposta | Baixo |
| `observability/eventStore.js` | Armazenamento de eventos (Memória e PostgreSQL) | Nenhuma direta | `pg` (implícito via pool passado pelo caller) | Nenhuma | **Runtime** (Memory) / **Adapter** (Postgres) / **Contract** | Acoplamento rígido de SQL PostgreSQL no mesmo arquivo do armazenamento em memória | Alto |
| `observability/redaction.js` | Sanitização de dados sensíveis e mascaramento | Nenhuma | Nenhuma | Nenhuma | **Core** | Determinístico e puro; livre de acoplamento | Baixo |
| `observability/serializers.js` | Serialização canônica de eventos e IDs de rastreio | `crypto`, `./redaction`, `./severity` | Nenhuma | Redaction, Severity | **Core** / **Runtime** | Nenhum | Baixo |
| `observability/severity.js` | Normalização e ranking de severidades de risco | Nenhuma | Nenhuma | Nenhuma | **Core** | Determinístico e puro; livre de acoplamento | Baixo |
| `observability/auditLogger.js` | Logger de auditoria conectado ao barramento de eventos | `./eventBus` | Nenhuma | `observability/eventBus` | **Runtime** | Nome sobreposto com `core/audit/auditLogger` | Médio |
| `audit/index.js` | Utilitários de incidentes e relatórios de segurança | `../core/audit/auditLogger` | Nenhuma | `core/audit/auditLogger` | **Runtime** | Wrapper utilitário | Baixo |
| `config/index.js` | Barrel export de configuração e validação de env | `../core/config/createShadowSec`, `./envValidation` | Nenhuma | Core config, Env validation | **Runtime** | Reexporta checagem de variáveis legadas | Baixo |
| `config/envValidation.js` | Validador de variáveis de ambiente de runtime | Nenhuma | Nenhuma | Nenhuma | **Runtime** | Mantém lista `legacyHostEnvVars` (`DB_PASSWORD`, `OPENROUTER_API_KEY`, etc.) | Médio |
| `middleware/index.js` | Barrel export dos middlewares legados | `./authMiddleware`, `./validationMiddleware` | Nenhuma | Middlewares locais | **Adapter** (Express) | Aliás legado | Baixo |
| `middleware/authMiddleware.js` | Middleware Express de autenticação e refresh de token | `jsonwebtoken` (dinâmico) | `jsonwebtoken` | Nenhuma | **Adapter** (Express) | **CRÍTICO:** `refreshToken` força claims restritas a `{ username, role }` | Crítico |
| `middleware/validationMiddleware.js` | Wrapper de validação Express para Zod | `../core/validation/validator` | Nenhuma | `core/validation/validator` | **Adapter** (Express) | Redundância com métodos dentro de `validator.js` | Baixo |
| `integrations/express/index.js` | Suite integrada de segurança Express | `../../core/audit/auditLogger`, `../../core/auth/jwt`, `../../runtime/...` | Nenhuma | Core, Runtime | **Adapter** (Express) | Acoplamento com contrato de Express; redundante com `adapters/express` | Médio |
| `adapters/index.js` | Barrel export de adaptadores | `./express`, `./whatsapp`, `./frontend` | Nenhuma | Adaptadores locais | **Adapter** | Agrupa tecnologias distintas | Baixo |
| `adapters/express/index.js` | Re-exportador do adaptador Express | `../../integrations/express` | Nenhuma | `integrations/express` | **Adapter** (Express) | Reexportação via caminho relativo longo | Baixo |
| `adapters/whatsapp/index.js` | Middleware de segurança para bot WhatsApp | `../../runtime/promptguard/promptGuard` | Nenhuma | `runtime/promptguard` | **Adapter** (WhatsApp / Legacy) | Mensagens hardcoded em PT-BR e premissas de interface de bot (`message.reply`) | Alto |
| `adapters/frontend/index.js` | Hooks de segurança para frontend | Nenhuma | Nenhuma | Nenhuma | **Adapter** (Frontend) | Implementação placeholder/minimalista | Baixo |
| `runtime/index.js` | Barrel export da camada de runtime | `./promptguard/...`, `./ratelimit/...`, `./anomaly/...` | Nenhuma | Submódulos runtime | **Runtime** | Mistura anomalia (pura) com rate limit e promptguard | Médio |
| `runtime/promptguard/promptGuard.js` | Detector de injeção de prompts e sanitizador | `../../observability/eventBus`, `../../observability/severity` | Nenhuma | Observability | **Core** (Engine) / **Runtime** (EventBus) | Monólito que une motor de avaliação, catálogo de regras fixas e barramento | Alto |
| `runtime/ratelimit/memoryRateLimit.js` | Limitador de taxa de requisições em memória | Nenhuma | Nenhuma | Nenhuma | **Runtime** | **CRÍTICO:** Map não expira chaves antigas. Risco de OOM/DoS sob ataque | Crítico |
| `runtime/anomaly/simpleScorer.js` | Pontuador de anomalias baseado em heurísticas | Nenhuma | Nenhuma | Nenhuma | **Core** | Função pura determinística; classificada incorretamente como runtime | Baixo |
| `encryption/index.js` | Barrel export de criptografia | `../core/encryption/aes256gcm`, `./sessionEncryption` | Nenhuma | Core encryption, Session encryption | **Core** / **Legacy** | Mistura primitiva segura com operações de filesystem depreciadas | Médio |
| `encryption/sessionEncryption.js` | Criptografia de dados e de arquivos em disco | `fs`, `path`, `crypto`, `../core/encryption/aes256gcm` | Nenhuma | `core/encryption/aes256gcm` | **Core** (JSON) / **Legacy** (Filesystem) | Operações destrutivas (`fs.rmSync`) e formato `__encrypted` legado | Alto |
| `legacy/barberSchemas.js` | 34 esquemas Zod de barbearia (em quarentena) | `zod` | `zod` | Nenhuma | **Legacy / Quarantine** | Esquemas de agendamentos, cortes, comissões. Completamente isolado | Baixo |
| `validation/index.js` | Barrel export de validação | `../core/validation/validator` | Nenhuma | `core/validation/validator` | **Adapter / Core** | Wrapper redundante | Baixo |
| `validation/schemas.js` | Stub vazio depreciado de esquemas | Nenhuma | Nenhuma | Nenhuma | **Legacy** | Objeto vazio para retrocompatibilidade | Baixo |
| `policies/index.js` | Carregador de políticas JSON | `./default.json`, `./strict.json` | Nenhuma | Políticas JSON | **Core** | Simples leitor de políticas | Baixo |
| `policies/default.json` | Política padrão de segurança (limites, timeouts) | N/A | N/A | N/A | **Core** | Configuração declarativa canônica | Baixo |
| `policies/strict.json` | Política restrita de segurança | N/A | N/A | N/A | **Core** | Configuração declarativa canônica | Baixo |
| `devsecops/env-check/checkEnv.js` | Script de validação de variáveis de ambiente | Nenhuma | Nenhuma | Nenhuma | **Tooling / DevSecOps** | Executável standalone de verificação de ambiente | Baixo |
| `scripts/check-package.js` | Script de validação da integridade de arquivos do pacote | `fs`, `path` | Nenhuma | Nenhuma | **Tooling / DevSecOps** | Lista estática de arquivos essenciais para `npm run check` | Baixo |
| `__tests__/shadowsec.test.js` | Bateria de testes automatizados autônomos | `node:test`, `node:assert/strict`, `jsonwebtoken`, `zod` | Peers | Módulos do ShadowSec | **Test** | Cobertura de PromptGuard, JWT, Sessão, Validação, Redaction e Eventos | Médio |
| `docs/ARCHITECTURE.md` | Arquitetura normativa de referência (Fase 0) | N/A | N/A | N/A | **Documentation** | Documentação conceitual normativa | Baixo |
| `docs/ARCHITECTURE_INVARIANTS.md` | Invariantes arquiteturais normativos (Fase 0) | N/A | N/A | N/A | **Documentation** | Regras fundamentais | Baixo |
| `docs/CONTRACTS.md` | Especificação de contratos abstratos (Fase 0) | N/A | N/A | N/A | **Documentation** | Contratos de interface | Baixo |
| `docs/DEPENDENCY_POLICY.md` | Política de dependências externas e peers (Fase 0) | N/A | N/A | N/A | **Documentation** | Governança de pacotes | Baixo |
| `docs/INFRASTRUCTURE_SECURITY.md` | Modelo de segurança de infraestrutura (Fase 0) | N/A | N/A | N/A | **Documentation** | Hardening e VPS | Baixo |
| `docs/REMEDIATION_MODEL.md` | Modelo de remediação e resposta (Fase 0) | N/A | N/A | N/A | **Documentation** | Fluxos de correção | Baixo |
| `docs/SECURITY_MODEL.md` | Modelo de ameaças e postulados de segurança (Fase 0) | N/A | N/A | N/A | **Documentation** | Filosofia de defesa em profundidade | Baixo |
| `docs/THREAT_MODEL.md` | Modelo de ameaças STRIDE detalhado (Fase 0) | N/A | N/A | N/A | **Documentation** | Mapeamento de riscos e vetores | Baixo |
| `docs/SHADOWSEC_INITIAL_ARCHITECTURE_AUDIT.md` | Relatório de auditoria inicial preliminar | N/A | N/A | N/A | **Documentation** | Histórico pré-Fase 0 | Baixo |
| `docs/SHADOWSEC_PHASE1_REPORT.md` | Relatório de execução da Fase 1 | N/A | N/A | N/A | **Documentation** | Registro da sanitização estrutural | Baixo |
| `docs/architecture.md` | Documento histórico de arquitetura do piloto | N/A | N/A | N/A | **Documentation** | Documentação herdada do piloto | Baixo |
| `docs/pilot-notes.md` | Notas operacionais da fase piloto | N/A | N/A | N/A | **Documentation** | Histórico operacional | Baixo |
| `docs/roadmap.md` | Roteiro de evolução futura | N/A | N/A | N/A | **Documentation** | Planejamento de versões | Baixo |

---
## 5. Grafo de Dependências

O mapeamento de chamadas e fluxos internos revela os relacionamentos e as direções de acoplamento vigentes no código:

```mermaid
graph TD
    subgraph HostApp [Camada de Aplicação / Consumidor]
        App[Host Application]
    end

    subgraph Entrypoints [Entrypoints & Aliases]
        Index[index.js]
        PkgAdapters[adapters/index.js]
        PkgMiddleware[middleware/index.js]
        PkgValidation[validation/index.js]
    end

    subgraph Adapters [Adapters]
        ExpInteg[integrations/express/index.js]
        ExpAuthMid[middleware/authMiddleware.js]
        ExpValMid[middleware/validationMiddleware.js]
        WAAdapter[adapters/whatsapp/index.js]
        FEAdapter[adapters/frontend/index.js]
        PGStore[observability/eventStore.js - PostgresEventStore]
    end

    subgraph RuntimeLayer [Runtime]
        RuntimeIdx[runtime/index.js]
        ObsIdx[observability/index.js]
        EvBus[observability/eventBus.js]
        MemStore[observability/eventStore.js - MemoryEventStore]
        RateLim[runtime/ratelimit/memoryRateLimit.js]
        EnvVal[config/envValidation.js]
    end

    subgraph CoreLayer [Core Primitivas Puras & Lógica]
        CoreIdx[core/index.js]
        CoreJWT[core/auth/jwt.js]
        CoreVal[core/validation/validator.js]
        CoreAES[core/encryption/aes256gcm.js]
        CoreAudit[core/audit/auditLogger.js]
        PGGuard[runtime/promptguard/promptGuard.js]
        Scorer[runtime/anomaly/simpleScorer.js]
        Redact[observability/redaction.js]
        Serial[observability/serializers.js]
        Sever[observability/severity.js]
        Policies[policies/default.json & strict.json]
    end

    subgraph QuarantineLayer [Legacy / Quarantine]
        Barber[legacy/barberSchemas.js]
        SessEnc[encryption/sessionEncryption.js]
    end

    App --> Index
    Index --> CoreIdx
    Index --> ExpInteg
    Index --> RuntimeIdx
    Index --> ObsIdx
    Index --> SessEnc

    ExpInteg --> CoreAudit
    ExpInteg --> CoreJWT
    ExpInteg --> PGGuard

    ExpAuthMid --> CoreJWT
    ExpValMid --> CoreVal
    WAAdapter --> PGGuard

    PGGuard --> EvBus
    PGGuard --> Sever
    EvBus --> Serial
    Serial --> Redact
    Serial --> Sever

    SessEnc --> CoreAES
    CoreIdx --> CoreJWT
    CoreIdx --> CoreVal
    CoreIdx --> CoreAES
    CoreIdx --> CoreAudit
```

### 5.1. Achados Específicos do Grafo
1. **Express dentro do Core:** `core/auth/jwt.js` e `core/validation/validator.js` exportam middlewares Express que dependem dos objetos `req`, `res` e do callback `next`.
2. **PostgreSQL dentro da Observabilidade:** `observability/eventStore.js` contém tanto a implementação em memória quanto a implementação relacional em PostgreSQL acoplada a queries SQL diretas.
3. **PromptGuard no Runtime chamando Observabilidade:** `runtime/promptguard/promptGuard.js` importa `../../observability/eventBus` diretamente, acoplando a lógica de detecção de injeção ao canal global de eventos.
4. **Isolamento de BarberSchemas:** A varredura confirmou que **nenhum módulo** do sistema importa `legacy/barberSchemas.js`. O isolamento efetuado na Fase 1 é estrito e absoluto.
5. **Caminhos Relativos Cruzados:** Há ocorrências de caminhos com subida dupla de diretório (`../../`), por exemplo em `adapters/express/index.js` importando `../../integrations/express`.

---
## 6. Classificação dos Módulos

Classificação de cada arquivo relevante segundo as 8 categorias oficiais do projeto:

| Categoria | Descrição Conceitual | Arquivos Classificados | Justificativa |
| :--- | :--- | :--- | :--- |
| **A — CORE** | Lógica de segurança pura, determinística, agnóstica de frameworks, transportes e bancos. | `core/encryption/aes256gcm.js`<br>`core/audit/auditLogger.js`<br>`observability/redaction.js`<br>`observability/severity.js`<br>`observability/serializers.js`<br>`runtime/anomaly/simpleScorer.js`<br>`policies/default.json`<br>`policies/strict.json`<br>*Parte pura de* `core/auth/jwt.js`<br>*Parte pura de* `core/validation/validator.js`<br>*Engine puro de* `runtime/promptguard/promptGuard.js` | Não realizam I/O com bancos ou protocolos HTTP externos. Executam cálculos, sanitizações, criptografia simétrica autenticada e validações determinísticas baseadas em parâmetros recebidos. |
| **B — CONTRACT** | Interfaces abstratas, contratos de tipos e definições de protocolos entre camadas. | *Nenhum arquivo físico atualmente.*<br>*(Documentados formalmente em `docs/CONTRACTS.md`)* | O código legado não possuía contratos físicos em JavaScript. Devem ser criados na Fase 2.2 (`src/contracts/`). |
| **C — ADAPTER** | Código dependente de tecnologias externas (frameworks web, bancos de dados, mensageria). | `integrations/express/index.js`<br>`adapters/express/index.js`<br>`adapters/whatsapp/index.js`<br>`adapters/frontend/index.js`<br>`middleware/authMiddleware.js`<br>`middleware/validationMiddleware.js`<br>*Métodos de middleware em* `core/auth/jwt.js`<br>*Métodos body/query/params em* `core/validation/validator.js`<br>*Função* `createPostgresEventStore` *em* `observability/eventStore.js` | Dependem da semântica de frameworks externos (Express `req/res/next`, WhatsApp bot `message.reply`, dialeto SQL de PostgreSQL). |
| **D — RUNTIME** | Composição, orquestração, barramento de eventos e gerenciamento de estado em tempo de execução. | `core/config/createShadowSec.js`<br>`config/index.js`<br>`config/envValidation.js`<br>`observability/index.js`<br>`observability/eventBus.js`<br>`observability/auditLogger.js`<br>`observability/eventStore.js` (*MemoryEventStore*)<br>`audit/index.js`<br>`runtime/ratelimit/memoryRateLimit.js`<br>`runtime/index.js` | Coordenam instâncias em memória, inicializam políticas globais, roteiam eventos e gerenciam variáveis de ambiente do processo. |
| **E — LEGACY / QUARANTINE** | Artefatos herdados do projeto original mantidos para retrocompatibilidade ou referência. | `legacy/barberSchemas.js`<br>`validation/schemas.js`<br>`encryption/sessionEncryption.js` (*métodos de disco fs.rmSync*) | Contêm modelos de domínio alheios à segurança genérica ou operações de I/O em disco com riscos colaterais. |
| **F — TOOLING / DEVSECOPS** | Automações de validação do repositório, integridade do pacote e checagem de postura. | `scripts/check-package.js`<br>`devsecops/env-check/checkEnv.js`<br>`package.json`<br>`package-lock.json`<br>`.gitignore` | Scripts e configurações de apoio ao ciclo de desenvolvimento seguro e CI/CD. |
| **G — TEST** | Baterias de testes autônomos executadas no pipeline. | `__tests__/shadowsec.test.js` | Validação das garantias de segurança contra regressões funcionais. |
| **H — DOCUMENTATION** | Especificações normativas, modelos de ameaças, relatórios de auditoria e guias. | Todos os 13 arquivos em `docs/`, `README.md`, `CHANGELOG.md` | Garantem a rastreabilidade arquitetural e a conformidade formal do sistema. |

### 6.1. Módulos com Classificação Ambígua (Requerem Decisão)

1. **`runtime/promptguard/promptGuard.js` (Core vs Runtime):**
   - *Conflito:* Está no diretório `runtime/`, mas a normalização de texto, o cálculo de score de risco e a sanitização de prompt são primitivas puras de segurança (**Core**). Ao mesmo tempo, instancia e usa o `eventBus` global para registrar auditorias (**Runtime**).
   - *Decisão Canônica:* **Bifurcar o módulo.** O motor matemático de análise e sanitização (`PromptGuardEngine`) pertencerá a `src/core/promptguard/`. O catálogo de regras pertencerá a `src/core/promptguard/rules/`. A conexão com o barramento de eventos será orquestrada no Runtime via um adapter/listener.

2. **`runtime/anomaly/simpleScorer.js` (Core vs Runtime):**
   - *Conflito:* Localizado fisicamente em `runtime/anomaly/`, porém é uma função pura (`scoreRequest`) com zero chamadas a I/O, zero estado persistente e dependência zero de ambiente.
   - *Decisão Canônica:* **Reclassificar para Core.** Deve migrar para `src/core/anomaly/simpleScorer.js`.

3. **`encryption/sessionEncryption.js` (Core vs Adapter vs Legacy):**
   - *Conflito:* Herda de `Aes256Gcm` (Core), mas implementa métodos síncronos de encriptação de disco (`encryptFile`, `encryptDirectory`) que executam `fs.rmSync` e dependem do sistema de arquivos local. Além disso, utiliza a chave legada `__encrypted` em vez de `__shadowsecEncrypted`.
   - *Decisão Canônica:* **Isolar as operações de filesystem em quarentena/adapter.** A decodificação de payloads em memória deve ser incorporada ao Core. As operações de disco destrutivas (`fs.rmSync`) devem ser mantidas em quarentena como `legacy/sessionEncryptionLegacy.js` ou convertidas em um adaptador específico de arquivos com confirmação explícita de segurança.

4. **`observability/eventStore.js` (Runtime vs Adapter):**
   - *Conflito:* Contém a classe `MemoryEventStore` (armazenamento em buffer volátil para desenvolvimento e ambientes locais) e a função `createPostgresEventStore` (driver de persistência em banco relacional de produção).
   - *Decisão Canônica:* **Separar fisicamente.** Definir o contrato formal `IEventStore` em `src/contracts/storage/IEventStore.js`. Manter `MemoryEventStore` em `src/runtime/storage/` e mover `createPostgresEventStore` para `src/adapters/storage/postgres/`.

---
## 7. Acoplamentos Encontrados

A análise minuciosa de código identificou os seguintes acoplamentos estruturais que precisam ser desfeitos nas próximas fases:

1. **Acoplamento de Framework Web (Express):**
   - Primitivas essenciais de segurança em `core/auth/jwt.js` e `core/validation/validator.js` recebem diretamente os parâmetros `req`, `res` e `next`.
   - Isso impede que o Core do ShadowSec seja utilizado em aplicações Fastify, Koa, NestJS, Nest/Fastify, Hono, servidores HTTP nativos do Node.js ou microsserviços baseados em gRPC/WebSockets.

2. **Acoplamento de Banco de Dados Relacional (PostgreSQL):**
   - `observability/eventStore.js` contém comandos SQL literais (`INSERT INTO security_events`, `NOW() - INTERVAL '24 hours'`, `COUNT(*)::int`) vinculados estritamente à sintaxe do PostgreSQL.
   - Aplicações que utilizem MySQL, SQLite, MongoDB, DynamoDB ou sistemas sem banco relacional ficam expostas a dependências conceituais e erros de inicialização.

3. **Acoplamento de Modelo de Dados de Usuário (Auth Claims):**
   - `middleware/authMiddleware.js` fixa as claims do token renovado em `{ username: decoded.username, role: decoded.role }`.
   - Isso corrompe tokens de sistemas que utilizam identificadores universais (`sub`, `userId`), segregação multi-tenant (`tenantId`, `orgId`) ou controle de acesso baseado em permissões/atributos (`permissions`, `scope`).

4. **Acoplamento de Canal de Mensageria e Idioma (WhatsApp):**
   - `adapters/whatsapp/index.js` embute mensagens de bloqueio em língua portuguesa e assume uma interface de mensagem com método assíncrono `message.reply()`.
   - Não há suporte nativo para customização de idioma (i18n), múltiplos canais de chat (Telegram, Discord, Slack) ou retorno desacoplado de decisões.

5. **Acoplamento no PromptGuard (Engine vs Regras vs Eventos):**
   - O construtor de `PromptGuard` declara em um array estático interno 6 expressões regulares combinando ataques em inglês, português, SQL e chamadas de ferramentas.
   - Não há como desabilitar um grupo específico de regras, adicionar regras empresariais customizadas ou alterar pesos de risco sem editar o código-fonte da classe.
   - O construtor instancia ou amarra diretamente o `globalEventBus`.

6. **Acoplamento no Rate Limiting (Falta de Evicção e Bounded Capacity):**
   - `runtime/ratelimit/memoryRateLimit.js` armazena contadores em uma instância de `Map` que nunca limpa chaves expiradas.
   - Cria uma vulnerabilidade de Negação de Serviço (DoS) por esgotamento de memória (Memory Leak) se atacantes enviarem requisições com chaves dinâmicas (ex.: IPs rotativos).

7. **Acoplamento no File System e Operações Destrutivas:**
   - `encryption/sessionEncryption.js` executa `fs.rmSync(resolvedPath)` após encriptar arquivos, o que representa um comportamento destrutivo incompatível com bibliotecas de segurança corporativas.

8. **Resíduo de Variáveis de Ambiente de Aplicações Legadas:**
   - `config/envValidation.js` ainda referencia `DB_PASSWORD`, `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PORT`, `PORT`, `FRONTEND_URL` e `OPENROUTER_API_KEY` como parte de `legacyHostEnvVars`.

---
## 8. Express Analysis

### 8.1. Detalhamento em `core/auth/jwt.js`
O módulo `core/auth/jwt.js` fornece a fábrica `createJwtAuth(options)`.
- **Lógica Pura de Segurança (Core):**
  - `sign(payload, signOptions)`: Gera token JWT assinado usando chave simétrica ou assimétrica.
  - `verify(token, verifyOptions)`: Valida a assinatura, integridade e tempo de expiração do token.
  - Carregamento seguro da dependência peer `jsonwebtoken`.
- **Middleware Acoplado (Adapter Express):**
  - `middleware(req, res, next)` (linhas 28-43): Lê diretamente `req.headers.authorization`, faz o parsing do prefixo `Bearer `, responde via `res.status(401).json(...)` ou `res.status(403).json(...)`, anexa o usuário em `req.user` e invoca `next()`.
- **Separação Necessária:**
  - Manter em `src/core/auth/jwt.js` exclusivamente as funções puras de manipulação de tokens.
  - Extrair o middleware para `src/adapters/express/authMiddleware.js`, consumindo um contrato abstrato de serviço de token (`ITokenService`).

### 8.2. Detalhamento em `core/validation/validator.js`
O módulo `core/validation/validator.js` fornece a fábrica `createValidator()`.
- **Lógica Pura de Segurança (Core):**
  - `parse(schema, payload)`: Executa a validação do esquema e sanitização dos dados.
  - `formatIssues(error)`: Mapeia a árvore de erros do Zod para um formato canônico `{ field, message, code }`.
- **Middlewares Acoplados (Adapter Express):**
  - `body(schema)`: Intercepta `req.body`, valida contra o esquema, reatribui `req.validatedBody = req.body` e retorna status 400 em caso de erro.
  - `query(schema)`: Idem para `req.query`.
  - `params(schema)`: Idem para `req.params`.
- **Separação Necessária:**
  - Manter em `src/core/validation/validator.js` apenas as funções puras de validação e formatação de erros.
  - Mover `body`, `query` e `params` para `src/adapters/express/validationMiddleware.js`.

### 8.3. Contratos Necessários
1. `src/contracts/auth/ITokenService.js`: Assinatura para `sign(payload, options)` e `verify(token, options)`.
2. `src/contracts/validation/IValidator.js`: Assinatura para `parse(schema, data)` e `formatIssues(error)`.
3. `src/contracts/adapters/IHttpAdapter.js`: Especificação de como adaptadores HTTP extraem cabeçalhos, corpo e parâmetros, e como escrevem respostas de segurança padronizadas.

---
## 9. Storage Analysis

### 9.1. Situação Atual em `observability/eventStore.js`
O arquivo atual abriga duas classes/funções distintas:
1. `MemoryEventStore` (linhas 1-23):
   - Mantém uma lista circular volátil em memória (`this.events`), com limite parametrizável (padrão 1000).
   - Métodos assíncronos: `append(event)`, `list(options)`, `summary()`.
   - Dependências externas: Nenhuma.
2. `createPostgresEventStore(pool)` (linhas 25-70):
   - Recebe um objeto `pool` de conexão (com interface estilo `pg`).
   - Executa consultas diretas via SQL:
     - `INSERT INTO security_events (id, type, severity, source, trace_id, created_at, metadata) VALUES ($1, ...)`
     - `SELECT id, type, severity, source, trace_id AS "traceId", created_at AS timestamp, metadata FROM security_events ORDER BY created_at DESC LIMIT $1`
     - Consultas analíticas para sumarização com agregação por severidade e janela de 24 horas (`NOW() - INTERVAL '24 hours'`).

### 9.2. Problemas Identificados
- **Falta de Contrato Abstrato:** Não existe uma interface formal que garanta que `MemoryEventStore` e `PostgresEventStore` tenham paridade de comportamento e retorno idêntico.
- **Vazamento de Implementação no Barrel Export:** `observability/index.js` reexporta `createPostgresEventStore`. Um consumidor que importa a suite de observabilidade herda a assinatura de banco de dados, mesmo em ambientes serverless ou de borda (edge computing) onde drivers de PostgreSQL não estão disponíveis.
- **Fragilidade de Schema:** A tabela `security_events` é assumida como pré-existente no banco de dados sem verificação de migração ou DDL declarativo.

### 9.3. Separação Canônica
- **Contrato:** Criar `src/contracts/storage/IEventStore.js` definindo:
  - `append(event: SecurityEvent): Promise<SecurityEvent>`
  - `list(options: ListOptions): Promise<SecurityEvent[]>`
  - `summary(): Promise<EventSummary>`
- **Runtime Local:** Manter `MemoryEventStore` em `src/runtime/storage/MemoryEventStore.js` como implementação padrão "zero config" e "zero dependency".
- **Adaptador:** Mover a implementação PostgreSQL para `src/adapters/storage/postgres/PostgresEventStore.js`, permitindo sua injeção sob demanda via injeção de dependência no runtime.

---
## 10. Auth / JWT Analysis

### 10.1. O Problema das Claims Estáticas no Refresh Token
Em `middleware/authMiddleware.js` (linhas 89-93), a renovação de tokens está implementada da seguinte forma:

```javascript
const newToken = jwt.sign(
  { username: decoded.username, role: decoded.role },
  secret,
  { expiresIn }
);
```

**Impacto Arquitetural Crítico:**
1. Se uma aplicação hospedeira emitir um token contendo `{ id: 'usr_123', email: 'user@corp.com', tenantId: 'tenant_abc', permissions: ['read', 'write'] }`, ao passar pelo `refreshToken`, o novo token gerado conterá apenas `{ username: undefined, role: undefined, iat: ..., exp: ... }`.
2. Ocorre a **perda silenciosa e destrutiva do contexto de identidade e autorização do usuário**, quebrando aplicações multi-tenant e sistemas com controle de acesso refinado (RBAC/ABAC).
3. O ShadowSec assume indevidamente a semântica do projeto original (onde todo usuário possuía apenas `username` e `role`).

### 10.2. Duplicação de Código entre Core e Middleware
- Tanto `core/auth/jwt.js` quanto `middleware/authMiddleware.js` implementam sua própria função `loadJwt()` para carregar a dependência peer `jsonwebtoken`.
- Ambas verificam se a chave secreta possui pelo menos 32 caracteres.
- Ambas implementam verificação de Bearer token com regex e slice.

### 10.3. Diretriz para a Futura Parametrização (Fase 2.5)
- O serviço de renovação de token não deve assumir a estrutura da carga útil.
- A função `refreshToken` deverá aceitar uma função extratora ou mapeadora de claims configurável:
  `options.mapRefreshClaims = (decoded) => ({ ...decoded })`
- Por padrão, deve preservar todas as propriedades customizadas do token anterior, removendo automaticamente apenas as claims reservadas da RFC 7519 (`iat`, `exp`, `nbf`, `jti`).
- A lógica pura de assinatura e verificação residirá em `src/core/auth/jwt.js`.
- O middleware Express residirá em `src/adapters/express/authMiddleware.js`.

---
## 11. WhatsApp Analysis

### 11.1. Anatomia de `adapters/whatsapp/index.js`
O arquivo implementa `createWhatsAppPromptGuard(options)`, um interceptor de mensagens:
```javascript
const blockedMessage = options.blockedMessage ||
  'Desculpe, sua mensagem foi bloqueada por padrões suspeitos. Por favor, tente novamente de forma diferente.';

async function handleMessageWithGuard(message, next) {
  const userText = message.body;
  const userId = message.from;
  const analysis = guard.isPromptInjection(userText);
  // ...
  await message.reply(blockedMessage);
}
```

### 11.2. Pontos que não pertencem ao ShadowSec Genérico
1. **Copywriting em Português Fixo:** A mensagem de recusa em português é típica de um chatbot de atendimento específico. Um pacote de segurança genérico deve operar com códigos de erro neutros ou mensagens parametrizáveis em arquivos de localização.
2. **Premissas de Transporte (Duck Typing de Bot):** O código assume a existência de propriedades `message.body`, `message.from` e do método `message.reply()`, característicos de bibliotecas como Baileys, WPPConnect ou whatsapp-web.js.
3. **Classificação:** O componente é classificado como **LEGACY / DOMAIN-SPECIFIC ADAPTER**.

### 11.3. Destino Arquitetural
- Não deve ser descartado abruptamente para não quebrar a aplicação original.
- Deve ser isolado em `src/adapters/whatsapp/whatsappGuard.js` (ou mantido temporariamente em `legacy/`).
- Todas as mensagens devem se tornar 100% parametrizáveis via opções de inicialização, tornando o adaptador um componente agnóstico de bots de mensageria.

---
## 12. PromptGuard Analysis

### 12.1. Arquitetura Atual
`runtime/promptguard/promptGuard.js` (204 linhas) centraliza em uma única classe:
1. **Motor de Normalização de Texto:** Remoção de caracteres invisíveis (`[\u200B-\u200D\ufeff\u202A-\u202E]`), normalização Unicode NFKD e achatamento de espaços.
2. **Catálogo Fixo de Expressões Regulares:**
   - `instruction_override`: Jailbreaks e evasões em inglês.
   - `instruction_override_pt`: Jailbreaks e evasões em português.
   - `encoding_or_exfiltration`: Tentativas de dump em base64/hex.
   - `tool_override`: Invocação indevida de funções (`process.env`, `eval`, etc.).
   - `context_escape`: Injeção de markdown e scripts.
   - `explicit_sql_or_command`: Comandos SQL e shell injection.
3. **Motor de Avaliação e Pontuação de Risco:** Pesos fixos (40 para crítico, 25 para alto, 10 para outros), cálculo heurístico de tokens (`length / 4`) e limiar de bloqueio (score >= 25).
4. **Sanitizador de Contexto:** Substituição de blocos de código, URLs, caminhos de arquivo e e-mails por tokens de mascaramento.
5. **Integração com Barramento de Eventos:** Emissão direta via `globalEventBus` e registro no console.

### 12.2. Separação Canônica Necessária
Para que o PromptGuard atinja maturidade corporativa, é indispensável desacoplar:
- **`PromptGuardEngine` (Core):** Responsável estritamente pela normalização de strings, execução de casamento de padrões, cálculo matemático do score de risco e mascaramento de contexto. Agnóstico de qualquer regra específica.
- **`RuleCatalog` (Core / Declarativo):** Estrutura de dados modular contendo as regras padrão e pacotes linguísticos (ex.: `defaultRules.js`, `portugueseRules.js`, `sqlInjectionRules.js`), permitindo aos consumidores adicionar, sobrescrever ou desabilitar regras dinamicamente.
- **`IPromptGuard` (Contract):** Contrato formal especificando os métodos `analyze(text)`, `isPromptInjection(text)` e `sanitize(text)`.
- **Desacoplamento do EventBus:** O motor do PromptGuard não deve importar o barramento global. Em vez disso, deve receber um listener/callback opcional `onSecurityEvent` ou deixar que a camada de Runtime/Middleware coordene a emissão de telemetria.

---
## 13. Rate Limit Analysis

### 13.1. Diagnóstico de `runtime/ratelimit/memoryRateLimit.js`
O limitador de taxa atual armazena contadores em um `Map` mantido no encerramento léxico da função. Quando uma chave expira (`now > current.resetAt`), seu contador é zerado, mas a chave **nunca é excluída do Map**.

### 13.2. Riscos de Negação de Serviço e Esgotamento de Memória
1. **Crescimento Indefinido (Unbounded Memory Growth):**
   - Se um atacante enviar requisições com chaves randômicas ou IPs rotativos, o `Map` acumulará milhões de entradas.
   - O processo Node.js fatalmente sofrerá **Crash por Out of Memory (OOM Killer)**.
2. **Ausência de Mecanismo de Limpeza:** Não existe rotina em background (`setInterval`), varredura periódica de TTL nem capacidade máxima de buckets estipulada.

### 13.3. Requisitos para a Futura Implementação (Fase 2.8)
- Definir o contrato `IRateLimiter` em `src/contracts/ratelimit/IRateLimiter.js`.
- Reformular a implementação em memória para utilizar uma estrutura de cache com **capacidade máxima limitada (ex.: 10.000 chaves)** e política de descarte **LRU (Least Recently Used)** aliada a expiração ativa por **TTL**.
- Garantir que se a capacidade máxima for atingida, as entradas mais antigas ou já expiradas sejam descartadas antes da alocação de novos nós.
- Preparar a interface para futuros adaptadores de armazenamento distribuído (ex.: Redis Rate Limiter via script Lua).

---
## 14. Legacy Analysis

### 14.1. Auditoria de `legacy/barberSchemas.js`
- **Origem:** Isolado na Fase 1 a partir dos arquivos legados de validação.
- **Conteúdo:** 321 linhas de código contendo 34 esquemas de validação do Zod específicos de uma aplicação de barbearia (ex.: `leadsQuerySchema`, `appointmentStatusSchema`, `commissionPercent`, `voucherGenerateSchema`, `cutDescription`).
- **Verificação de Acoplamento:** Varredura com busca literal e expressões regulares confirmou que **nenhum arquivo do núcleo, adaptadores ou testes importa `legacy/barberSchemas.js`**.
- **Regra Fundamental:** **O LEGACY NÃO CONTAMINA O CORE.**

### 14.2. Condições para Manutenção e Remoção Futura
- **Permanência Temporária:** O arquivo permanecerá isolado na pasta `legacy/` durante toda a Fase 2 para garantir que repositórios externos que dependiam da extração física possam utilizá-lo como histórico ou pacote auxiliar.
- **Condição de Remoção:** Na Fase 2.10 (ou quando o ShadowSec for publicado como pacote npm público independente), o diretório `legacy/` será completamente removido do repositório principal, sendo arquivado ou migrado para o repositório específico do Barber Bot.

---
## 15. Package Boundary Analysis

### 15.1. Situação Atual de `package.json` e `index.js`
Atualmente, o arquivo raiz `index.js` funciona como um acumulador sem fronteiras:
- Exporta primitivas de baixo nível.
- Exporta instâncias e classes misturadas.
- Exporta o adaptador de Express (`createExpressSecurity`).
- Exporta o componente legado `SessionEncryption`.
- Exporta coleções de módulos inteiros (`validation`, `middleware`, `runtime`, `adapters`, `config`, `observability`, etc.).

### 15.2. Riscos da Exposição Excessiva
- Consumidores passam a acoplar seus códigos em detalhes de implementação internos que deveriam ser privados.
- Qualquer refatoração interna pode quebrar consumidores que importaram propriedades aninhadas não documentadas.
- O pacote não aproveita a capacidade moderna do Node.js de isolamento via campo `exports` no `package.json`.

### 15.3. Superfície Pública Mínima Recomendada (Futura)
A fronteira pública do pacote `@shadowsec/core` deverá ser estritamente controlada via subpath exports no `package.json`:

1. **Importação Raiz (`@shadowsec/core`):**
   - `createShadowSec` (Fábrica orquestradora do runtime)
   - `PromptGuard` (Motor de segurança de prompts)
   - `createValidator` (Validação e sanitização agnóstica)
   - `createJwtAuth` (Serviço de autenticação e tokens)
   - `Aes256Gcm` (Primitiva criptográfica pura)
   - `AuditLogger` (Primitiva de auditoria)
2. **Subpath Adapters (`@shadowsec/core/adapters/express`):**
   - Disponível apenas se o consumidor explicitamente importar o adapter Express.
3. **Subpath Storage (`@shadowsec/core/adapters/postgres`):**
   - Disponível apenas se o consumidor utilizar persistência em PostgreSQL.
4. **Subpath Contracts (`@shadowsec/core/contracts`):**
   - Disponibilização de tipos e interfaces para extensibilidade.

---
## 16. Estrutura Canônica Proposta

Abaixo está o layout físico canônico planejado para o repositório ShadowSec. Esta estrutura materializa a separação estrita de responsabilidades definida na Fase 0:

```text
shadowsec/
├── package.json
├── package-lock.json
├── index.js                                (Façade raiz retrocompatível e estável)
├── .gitignore
├── README.md
├── CHANGELOG.md
│
├── src/
│   ├── index.js                            (Ponto de entrada oficial dos módulos canônicos)
│   │
│   ├── core/                               (Agnóstico de frameworks, bancos e transportes)
│   │   ├── index.js
│   │   ├── auth/
│   │   │   ├── index.js
│   │   │   └── jwt.js                      (Assinatura e verificação pura de tokens JWT)
│   │   ├── validation/
│   │   │   ├── index.js
│   │   │   └── validator.js                (Parsing Zod e formatação canônica de erros)
│   │   ├── encryption/
│   │   │   ├── index.js
│   │   │   └── aes256gcm.js                (Cifra autenticada AES-256-GCM pura)
│   │   ├── promptguard/
│   │   │   ├── index.js
│   │   │   ├── PromptGuardEngine.js        (Motor matemático de análise e normalização)
│   │   │   └── rules/
│   │   │       ├── index.js
│   │   │       ├── defaultRules.js         (Catálogo padrão de regex e heurísticas)
│   │   │       └── ptRules.js              (Regras de injeção em língua portuguesa)
│   │   ├── redaction/
│   │   │   ├── index.js
│   │   │   └── sanitizer.js                (Mascaramento determinístico de segredos)
│   │   ├── anomaly/
│   │   │   ├── index.js
│   │   │   └── simpleScorer.js             (Pontuador heurístico de risco de requisição)
│   │   ├── audit/
│   │   │   ├── index.js
│   │   │   └── AuditLogger.js              (Emissor primitivo de registros para sink)
│   │   ├── severity/
│   │   │   ├── index.js
│   │   │   └── severityRank.js             (Normalização e precedência de severidades)
│   │   └── policies/
│   │       ├── index.js
│   │       ├── defaultPolicy.json          (Política canônica padrão)
│   │       └── strictPolicy.json           (Política canônica restritiva)
│   │
│   ├── contracts/                          (Interfaces e tipos formais entre camadas)
│   │   ├── index.js
│   │   ├── storage/
│   │   │   └── IEventStore.js              (Contrato para stores de eventos)
│   │   ├── events/
│   │   │   ├── IEventBus.js                (Contrato para barramentos de eventos)
│   │   │   └── ISecurityEvent.js           (Definição da estrutura canônica de eventos)
│   │   ├── auth/
│   │   │   ├── ITokenService.js            (Contrato para serviços de tokens e auth)
│   │   │   └── IAuthProvider.js            (Contrato para provedores de autenticação)
│   │   ├── validation/
│   │   │   └── IValidator.js               (Contrato para motores de validação)
│   │   ├── promptguard/
│   │   │   └── IPromptGuard.js             (Contrato para analisadores de prompts)
│   │   ├── ratelimit/
│   │   │   └── IRateLimiter.js             (Contrato para limitadores de taxa)
│   │   └── adapters/
│   │       └── IHttpAdapter.js             (Contrato para interceptores HTTP)
│   │
│   ├── adapters/                           (Integrações com tecnologias externas)
│   │   ├── index.js
│   │   ├── express/
│   │   │   ├── index.js
│   │   │   ├── authMiddleware.js           (Middleware de validação de Bearer token)
│   │   │   ├── validationMiddleware.js     (Middlewares de validação body/query/params)
│   │   │   ├── auditMiddleware.js          (Middleware de auditoria de requisições HTTP)
│   │   │   ├── promptGuardMiddleware.js    (Middleware de interceptação de prompts)
│   │   │   └── expressSecurity.js          (Fábrica integradora de segurança Express)
│   │   ├── storage/
│   │   │   ├── index.js
│   │   │   └── postgres/
│   │   │       ├── index.js
│   │   │       └── PostgresEventStore.js   (Persistência relacional em PostgreSQL)
│   │   ├── whatsapp/
│   │   │   ├── index.js
│   │   │   └── whatsappGuard.js            (Interceptor para mensagens de WhatsApp bots)
│   │   └── frontend/
│   │       ├── index.js
│   │       └── frontendHooks.js            (Hooks e utilitários para navegadores)
│   │
│   └── runtime/                            (Composição, orquestração e lifecycle)
│       ├── index.js
│       ├── bootstrap/
│       │   ├── index.js
│       │   └── createShadowSec.js          (Inicializador e configurador do ecossistema)
│       ├── config/
│       │   ├── index.js
│       │   └── envValidation.js            (Validação de ambiente e postura de runtime)
│       ├── events/
│       │   ├── index.js
│       │   ├── EventBus.js                 (Instância e barramento de eventos pub/sub)
│       │   └── serializers.js              (Geração de IDs de rastreio e serialização)
│       ├── storage/
│       │   ├── index.js
│       │   └── MemoryEventStore.js         (Store em memória seguro para desenvolvimento)
│       ├── ratelimit/
│       │   ├── index.js
│       │   └── MemoryRateLimit.js          (Rate limiter em memória com LRU e TTL)
│       ├── observability/
│       │   ├── index.js
│       │   ├── ShadowSecAuditLogger.js     (Logger conectado ao barramento de eventos)
│       │   └── metrics.js                  (Métricas agregadas em memória)
│       └── audit/
│           ├── index.js
│           ├── incidentLogger.js           (Gerenciador de incidentes de segurança)
│           └── securityReport.js           (Gerador de relatórios e sumários)
│
├── legacy/                                 (Artefatos legados isolados em quarentena)
│   ├── barberSchemas.js                    (34 esquemas Zod de negócio do Barber Bot)
│   └── sessionEncryptionLegacy.js          (Operações destrutivas fs.rmSync isoladas)
│
├── devsecops/                              (Scripts de segurança de infra e CI/CD)
│   └── env-check/
│       └── checkEnv.js                     (Verificador estrito de variáveis de ambiente)
│
├── scripts/                                (Automações de compilação e verificação)
│   └── check-package.js                    (Validador de integridade da distribuição)
│
├── docs/                                   (Especificações normativas e auditorias)
└── __tests__/                              (Baterias de testes autônomos)
    ├── core/
    ├── adapters/
    └── runtime/
```

---
## 17. Matriz de Migração

A matriz abaixo estabelece o mapeamento físico de migração de cada componente existente para a nova arquitetura canônica:

| Arquivo Atual | Responsabilidade | Camada Atual | Camada Futura | Destino Futuro | Motivo da Movimentação / Refatoração | Risco |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `core/auth/jwt.js` | Token JWT + Middleware | Core | Core / Adapter | `src/core/auth/jwt.js` & `src/adapters/express/authMiddleware.js` | Separar lógica criptográfica pura do middleware acoplado ao Express. | Alto |
| `core/validation/validator.js` | Validação Zod + Middlewares | Core | Core / Adapter | `src/core/validation/validator.js` & `src/adapters/express/validationMiddleware.js` | Separar parsing puro de body/query/params acoplados ao Express. | Alto |
| `core/encryption/aes256gcm.js` | AES-256-GCM | Core | Core | `src/core/encryption/aes256gcm.js` | Mover para a estrutura `src/` sem alterações de API. | Baixo |
| `core/audit/auditLogger.js` | Emissão de logs para sink | Core | Core | `src/core/audit/AuditLogger.js` | Padronizar nomenclatura e mover para `src/core/`. | Baixo |
| `core/config/createShadowSec.js` | Orquestração de inicialização | Core | Runtime | `src/runtime/bootstrap/createShadowSec.js` | Composição e inicialização pertencem conceitualmente ao Runtime. | Baixo |
| `core/index.js` | Barrel export da pasta core | Core | Core | `src/core/index.js` | Atualizar caminhos para os novos módulos purificados. | Médio |
| `middleware/authMiddleware.js` | Middleware de autenticação | Middleware | Adapter | `src/adapters/express/authMiddleware.js` | Unificar implementação de autenticação Express e parametrizar claims. | Crítico |
| `middleware/validationMiddleware.js`| Middleware de validação | Middleware | Adapter | `src/adapters/express/validationMiddleware.js` | Unificar com as funções de middleware de `validator.js`. | Baixo |
| `middleware/index.js` | Barrel de middlewares | Middleware | Adapter | `src/adapters/express/index.js` | Incorporar na camada de adaptadores Express. | Baixo |
| `integrations/express/index.js`| Suite de segurança Express | Integrations | Adapter | `src/adapters/express/expressSecurity.js` | Eliminar pasta duplicada `integrations/` em favor de `adapters/express/`.| Médio |
| `adapters/express/index.js` | Re-exportador Express | Adapters | Adapter | `src/adapters/express/index.js` | Tornar-se o ponto de entrada oficial do adaptador Express. | Baixo |
| `adapters/whatsapp/index.js`| Proteção de prompt WhatsApp | Adapters | Adapter / Legacy | `src/adapters/whatsapp/whatsappGuard.js` | Desacoplar textos fixos em português e isolar premissas de mensageria. | Alto |
| `adapters/frontend/index.js`| Hooks de segurança web | Adapters | Adapter | `src/adapters/frontend/frontendHooks.js` | Mover para a estrutura canônica de adaptadores. | Baixo |
| `adapters/index.js` | Barrel export de adaptadores | Adapters | Adapter | `src/adapters/index.js` | Atualizar referências internas. | Baixo |
| `observability/eventStore.js` | Armazenamento de eventos | Observability | Runtime / Adapter / Contract | `src/runtime/storage/MemoryEventStore.js` & `src/adapters/storage/postgres/PostgresEventStore.js` | Desmembrar armazenamento volátil em memória de persistência relacional SQL.| Alto |
| `observability/eventBus.js` | Barramento de eventos | Observability | Runtime | `src/runtime/events/EventBus.js` | Centralizar gestão de eventos no Runtime. | Baixo |
| `observability/redaction.js` | Sanitização de dados | Observability | Core | `src/core/redaction/sanitizer.js` | Reclassificar como primitiva pura de Core. | Baixo |
| `observability/serializers.js` | Serialização de eventos | Observability | Runtime / Core | `src/runtime/events/serializers.js` | Mover para a camada de eventos do Runtime. | Baixo |
| `observability/severity.js` | Ranking de severidades | Observability | Core | `src/core/severity/severityRank.js` | Reclassificar como cálculo puro de Core. | Baixo |
| `observability/auditLogger.js`| Logger de eventos | Observability | Runtime | `src/runtime/observability/ShadowSecAuditLogger.js` | Renomear para evitar colisão com `core/audit/AuditLogger.js`. | Médio |
| `observability/index.js` | Barrel de observabilidade | Observability | Runtime | `src/runtime/observability/index.js` | Reorganizar exportações da camada de observabilidade. | Médio |
| `audit/index.js` | Relatórios e incidentes | Audit | Runtime | `src/runtime/audit/index.js` | Unificar no subsistema de auditoria do Runtime. | Baixo |
| `config/envValidation.js` | Validação de variáveis | Config | Runtime | `src/runtime/config/envValidation.js` | Mover para a configuração do Runtime e remover chaves de banco legadas. | Médio |
| `config/index.js` | Barrel de configuração | Config | Runtime | `src/runtime/config/index.js` | Atualizar referências locais. | Baixo |
| `runtime/promptguard/promptGuard.js`| Detector de prompt injection | Runtime | Core / Contract | `src/core/promptguard/PromptGuardEngine.js` & `src/core/promptguard/rules/` | Dissociar motor de avaliação e catálogo declarativo de regras. | Alto |
| `runtime/ratelimit/memoryRateLimit.js`| Limitador de taxa em memória | Runtime | Runtime | `src/runtime/ratelimit/MemoryRateLimit.js` | Implementar capacidade limitada e evicção segura por LRU/TTL. | Crítico |
| `runtime/anomaly/simpleScorer.js`| Pontuador de anomalias | Runtime | Core | `src/core/anomaly/simpleScorer.js` | Reclassificar como função pura de Core. | Baixo |
| `runtime/index.js` | Barrel de runtime | Runtime | Runtime | `src/runtime/index.js` | Reorganizar exportações do runtime canônico. | Médio |
| `encryption/sessionEncryption.js`| Criptografia de dados e disco | Encryption | Core / Legacy | `src/core/encryption/` & `legacy/sessionEncryptionLegacy.js` | Isolar operações destrutivas `fs.rmSync` e envelope `__encrypted`. | Alto |
| `encryption/index.js` | Barrel de criptografia | Encryption | Core | `src/core/encryption/index.js` | Atualizar para apontar apenas para criptografia segura. | Baixo |
| `policies/default.json` | Política de segurança padrão | Policies | Core | `src/core/policies/defaultPolicy.json` | Mover políticas declarativas para o Core. | Baixo |
| `policies/strict.json` | Política de segurança restrita | Policies | Core | `src/core/policies/strictPolicy.json` | Mover políticas declarativas para o Core. | Baixo |
| `policies/index.js` | Barrel de políticas | Policies | Core | `src/core/policies/index.js` | Atualizar caminhos dos arquivos JSON. | Baixo |
| `legacy/barberSchemas.js` | Esquemas Zod do Barber Bot | Legacy | Legacy | `legacy/barberSchemas.js` | Permanecer em quarentena até a conclusão da independência. | Baixo |
| `validation/schemas.js` | Stub vazio depreciado | Validation | Legacy | `validation/schemas.js` | Manter stub vazio para retrocompatibilidade no nível da raiz. | Baixo |
| `validation/index.js` | Barrel legado de validação | Validation | Backward Compat | `validation/index.js` | Manter fachada de compatibilidade reexportando de `src/core/validation`. | Baixo |
| `scripts/check-package.js` | Validador de integridade | Scripts | Tooling | `scripts/check-package.js` | Atualizar lista de caminhos canônicos na Fase 2.2. | Médio |
| `devsecops/env-check/checkEnv.js`| Checagem de ambiente | DevSecOps | Tooling | `devsecops/env-check/checkEnv.js` | Manter como ferramenta autônoma de linha de comando. | Baixo |
| `index.js` | Ponto de entrada raiz | Root | Façade | `index.js` | Transformar em fachada de reexportação estável para retrocompatibilidade. | Médio |

---
## 18. Análise de Riscos

| Nível de Risco | Risco Identificado | Impacto Técnico | Probabilidade | Estratégia de Mitigação | Fase Recomendada |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | **Quebra de claims de autenticação no `refreshToken`** | Perda de integridade da identidade do usuário, corrompendo sistemas RBAC e multi-tenant. | Alta | Parametrizar a renovação de tokens para preservar claims dinâmicas e aceitar extrator customizado de payload. | **Fase 2.5** |
| **CRITICAL** | **Esgotamento de memória (DoS) em `memoryRateLimit`** | Crash do processo Node.js por Out of Memory sob ataque volumétrico com chaves dinâmicas. | Alta | Substituir Map irrestrito por cache de capacidade delimitada com algoritmo de evicção LRU e expiração TTL. | **Fase 2.8** |
| **HIGH** | **Quebra de imports legados por movimentação de arquivos** | Aplicações consumidoras que importam caminhos internos diretos falham ao atualizar o pacote. | Alta | Manter stubs e fachadas de retrocompatibilidade na raiz apontando para os novos locais canônicos em `src/`. | **Fase 2.2** |
| **HIGH** | **Dependência acidental de drivers SQL de PostgreSQL** | Aplicações sem banco relacional falham ao importar módulos de observabilidade. | Média | Isolar `PostgresEventStore` em `src/adapters/storage/postgres/` exigindo injeção explícita de pool. | **Fase 2.4** |
| **HIGH** | **Perda de dados por operações destrutivas de filesystem** | Uso acidental de `encryptFile` com `fs.rmSync` causa exclusão não intencional de arquivos locais. | Baixa | Isolar métodos de arquivo em quarentena (`legacy/`) e descontinuar no núcleo. | **Fase 2.9** |
| **MEDIUM** | **Regressão na detecção de Prompt Injection ao separar regras** | Redução da eficácia ou alteração da precedência de regex ao migrar para catálogo modular. | Média | Garantir suite de testes exaustiva com payloads em inglês e português validando a paridade de detecção. | **Fase 2.7** |
| **MEDIUM** | **Falha no script `npm run check` durante a migração física** | CI/CD falha por incompatibilidade da lista estática em `scripts/check-package.js`. | Alta | Atualizar `check-package.js` na mesma transação atômica da criação da estrutura física. | **Fase 2.2** |
| **MEDIUM** | **Ambiguidade entre `AuditLogger` e `ShadowSecAuditLogger`** | Confusão no desenvolvimento entre o logger de sink puro e o logger conectado ao barramento. | Média | Renomear formalmente para `SinkAuditLogger` (Core) e `EventBusAuditLogger` (Runtime). | **Fase 2.10** |
| **LOW** | **Vazamento residual de documentação desatualizada** | Documentos da pasta `docs/` descrevendo caminhos legados que foram reorganizados. | Baixa | Atualizar a documentação normativa de forma coordenada ao término de cada fase. | **Fases 2.2 a 2.10** |

---
## 19. Invariantes da Migração

Para garantir que a modernização do ShadowSec não introduza falhas, os seguintes 15 invariantes normativos deverão ser preservados rigorosamente em cada uma das fases futuras:

1. **`npm test` continua PASS:** O conjunto de testes automatizados autônomos deve passar com 100% de sucesso após qualquer refatoração ou migração física.
2. **`npm run check` continua PASS:** A integridade estrutural e a presença dos módulos exigidos pelo pacote devem ser confirmadas pelo script de verificação.
3. **`npm run env:check` continua PASS:** A verificação de postura de variáveis de ambiente obrigatórias (`JWT_SECRET`, `SESSION_ENCRYPTION_KEY`) deve continuar operacional.
4. **Nenhuma credencial entra no Git:** Proibição irrestrita de inclusão de chaves secretas reais, senhas, tokens ou arquivos `.env` no histórico de commits.
5. **Nenhuma dependência de domínio entra no Core:** Nomes de tabelas de negócios, regras de barbearia, cálculos de comissões ou produtos nunca deverão residir em `src/core/`.
6. **Core não importa Express:** O núcleo não deve carregar a biblioteca Express nem depender da existência de objetos com formato `req`, `res` ou `next`.
7. **Core não importa PostgreSQL:** O núcleo não deve conter SQL, referências ao driver `pg` ou premissas de tabelas de banco de dados relacional.
8. **Core não depende de WhatsApp:** Nenhuma premissa de mensageria de bots ou textos em português específicos deve existir no motor do Core.
9. **Adapters não vazam para Contracts:** Os contratos abstratos em `src/contracts/` não devem conter tipos, imports ou semântica atrelada a tecnologias terceiras concretas.
10. **Contracts não dependem de implementações concretas:** As interfaces devem expressar necessidades abstratas de segurança, nunca particularidades de uma biblioteca.
11. **API pública não sofre alteração acidental:** As assinaturas públicas exportadas na raiz de `@shadowsec/core` devem manter retrocompatibilidade ou deprecation warnings claros.
12. **Comportamento de segurança permanece equivalente:** O nível de rigor criptográfico, sensibilidade do PromptGuard e controle de acesso não pode sofrer degradação.
13. **Nenhum force push (`git push --force`):** O histórico do repositório Git deve ser mantido de forma linear, rastreável e auditável.
14. **Nenhuma perda de histórico Git:** Movimentações de arquivos devem ser executadas preservando os logs de commit quando aplicável.
15. **Cada migração futura deve ser reversível:** Cada passo implementado deve ser atômico, verificável de forma isolada e facilmente revertível via Git em caso de regressão.

---
## 20. Ordem Recomendada da Fase 2

Com base nas análises de risco e nas dependências entre componentes, define-se a seguinte sequência técnica otimizada de execução para as fases subsequentes:

```text
Fase 2.1 (Mapeamento Arquitetural)  <--- [FASE ATUAL - CONCLUÍDA]
      │
      ▼
Fase 2.2 (Estrutura Física Canônica em src/ & Fachadas de Retrocompatibilidade)
      │
      ▼
Fase 2.3 (Extração dos Adapters Express & Purificação do Core)
      │
      ▼
Fase 2.4 (Separação de Storage: IEventStore, MemoryStore & PostgresAdapter)
      │
      ▼
Fase 2.5 (Parametrização do Serviço de Auth/JWT & Flexibilização de Claims)
      │
      ▼
Fase 2.6 (Isolamento de Integrações Externas: WhatsApp & Frontend)
      │
      ▼
Fase 2.7 (Modularização do PromptGuard: Engine Matemático + Catálogo de Regras)
      │
      ▼
Fase 2.8 (Hardening do Rate Limiter: Implementação Bounded LRU/TTL)
      │
      ▼
Fase 2.9 (Isolamento Seguro da Criptografia de Arquivos em Quarentena)
      │
      ▼
Fase 2.10 (Consolidação da Fronteira do Pacote, Testes de Arquitetura & Auditoria)
```

### Detalhamento das Etapas:
- **Fase 2.2 — Criação da Estrutura Canônica:** Criação dos diretórios sob `src/` e movimentação inicial com preservação de fachadas na raiz para não quebrar a baseline.
- **Fase 2.3 — Purificação do Core contra Express:** Remoção dos middlewares Express de dentro de `jwt.js` e `validator.js`, concentrando-os em `src/adapters/express/`.
- **Fase 2.4 — Desacoplamento de Storage:** Criação do contrato `IEventStore`, isolamento do `PostgresEventStore` em `adapters/` e consolidação de `MemoryEventStore` no Runtime.
- **Fase 2.5 — Desacoplamento de Auth:** Remoção do hardcode de `{ username, role }` no refresh token, permitindo preservação transparente de claims arbitrárias.
- **Fase 2.6 — Isolamento de Canais Externos:** Parametrização de mensagens em português do WhatsApp e isolamento de dependências de transporte.
- **Fase 2.7 — Modularização do PromptGuard:** Separação física entre o motor de casamento e o catálogo declarativo de expressões regulares.
- **Fase 2.8 — Mitigação de DoS no Rate Limiter:** Substituição do Map ilimitado por implementação com capacidade finita e descarte seguro por LRU/TTL.
- **Fase 2.9 — Sanitização de Criptografia:** Remoção definitiva de chamadas a `fs.rmSync` do fluxo padrão do pacote.
- **Fase 2.10 — Auditoria Final e Fechamento:** Configuração do campo `exports` no `package.json`, testes de regressão arquitetural e encerramento oficial da Fase 2.

---
## 21. Itens Explicitamente NÃO Executados

Em conformidade estrita com a **Regra Fundamental** da Fase 2.1:
1. **Nenhum arquivo foi movido** (a árvore física permanece idêntica à baseline da Fase 1).
2. **Nenhum arquivo foi renomeado ou excluído.**
3. **Nenhum código JavaScript de produto foi alterado** (zero refatorações funcionais realizadas).
4. **Nenhum diretório novo (`src/`, etc.) foi criado em disco.**
5. **Nenhuma dependência foi instalada ou alterada em `package.json` e `package-lock.json`.**
6. **Nenhuma lógica de LRU ou TTL foi codificada no rate limit.**
7. **Nenhum adapter foi reescrito ou desacoplado.**
8. **As claims de JWT continuam no estado original.**
9. **Nenhum commit Git foi criado.**
10. **Nenhum comando `git push` foi executado.**

---
## 22. Critérios de Aprovação da Fase 2.1

Verificação formal dos critérios de conclusão da Fase 2.1:

| Critério de Aceite | Status | Verificação Realizada |
| :--- | :---: | :--- |
| Árvore atual inspecionada profundamente | **SIM** | Varredura de todos os 58 arquivos rastreados via Git e comandos de busca. |
| Módulos relevantes inventariados | **SIM** | Detalhamento exaustivo de 38 arquivos JS, 4 JSONs e documentação de suporte. |
| Grafo de dependências mapeado | **SIM** | Análise de todas as chamadas `require()`, `process.env` e imports cruzados. |
| Acoplamentos residuais identificados | **SIM** | Identificados pontos de acoplamento de Express, PostgreSQL, WhatsApp e claims. |
| Análise de Express concluída | **SIM** | Detalhamento dos middlewares embutidos em `jwt.js` e `validator.js`. |
| Análise de Storage concluída | **SIM** | Detalhamento da coabitação de Memória e PostgreSQL em `eventStore.js`. |
| Análise de JWT/Auth concluída | **SIM** | Diagnóstico formal do problema de claims estáticas `{ username, role }`. |
| Análise de WhatsApp concluída | **SIM** | Identificação de mensagens fixas em PT-BR e premissas de interface de bot. |
| Análise de PromptGuard concluída | **SIM** | Planejamento da cisão entre motor de inferência e catálogo declarativo de regras. |
| Análise de memoryRateLimit concluída | **SIM** | Diagnóstico do risco de DoS/OOM devido a Map irrestrito sem TTL/LRU. |
| Análise de Legacy concluída | **SIM** | Confirmação de que `legacy/barberSchemas.js` está 100% isolado do Core. |
| Análise da fronteira do pacote concluída | **SIM** | Mapeamento de sobre-exposição em `index.js` e proposta de subpath exports. |
| Estrutura futura canônica proposta | **SIM** | Definição da hierarquia `src/core`, `src/contracts`, `src/adapters`, `src/runtime`. |
| Matriz de migração formalizada | **SIM** | Mapeamento origem -> destino, responsabilidade, motivo e nível de risco. |
| Riscos catalogados e classificados | **SIM** | Categorização em CRITICAL, HIGH, MEDIUM, LOW com mitigações correspondentes. |
| Invariantes da migração estabelecidos | **SIM** | Formalização dos 15 invariantes normativos. |
| Ordem de migração futura estabelecida | **SIM** | Sequenciamento das Fases 2.2 a 2.10 justificado tecnicamente. |
| `npm test` em estado PASS | **SIM** | 6 de 6 testes autônomos passando com sucesso. |
| `npm run check` em estado PASS | **SIM** | 26 arquivos canônicos validados com sucesso. |
| `npm run env:check` em estado PASS | **SIM** | Validação de variáveis obrigatórias operacional. |
| Git status limpo (exceto pelo relatório) | **SIM** | Nenhuma alteração fora de `docs/SHADOWSEC_PHASE2_1_ARCHITECTURAL_MAPPING.md`. |
| Zero código funcional alterado | **SIM** | 0 arquivos JS/JSON funcionais alterados. |
| Zero arquivos movidos/removidos | **SIM** | 0 movimentações físicas executadas. |
| Zero novas dependências adicionadas | **SIM** | `package.json` inalterado. |

---
## 23. Conclusão

A **Fase 2.1 — Mapeamento Arquitetural e Definição da Estrutura Física Canônica** foi executada com absoluto rigor analítico e adesão estrita ao princípio de não-intervenção física. 

O repositório do **ShadowSec** possui agora uma fotografia técnica cristalina do seu estado atual, dos seus pontos de acoplamento técnico residual e do caminho exato que deverá percorrer para consolidar sua autonomia. 

A fundação conceitual e a matriz física estabelecidas neste documento fornecem a segurança necessária para que a **Fase 2.2 (Extração Física Canônica)** seja iniciada de forma determinística, atômica e totalmente protegida contra quebras acidentais ou regressões funcionais.

**Recomendação:** Aprovar a Fase 2.1 e prosseguir para o planejamento da **Fase 2.2**.

# RELATÓRIO DE AUDITORIA INICIAL — SHADOWSEC
## De Submissão Piloto a Sistema de Segurança Reutilizável e Agnóstico de Domínio

**Data da Auditoria:** 2026-09-05  
**Escopo:** `/home/shadows/Dev-Project/shadowsec`  
**Modo de Execução:** READ-ONLY (Auditoria Estrutural, Funcional, Dependências e Segurança)  
**Status do Projeto:** Piloto Desacoplado Fisicamente / Pré-Refatoração

---

## 1. EXECUTIVE SUMMARY

O **ShadowSec** foi concebido e desenvolvido inicialmente como uma camada de segurança integrada ao projeto **Barber Bot** (sistema de agendamento e automação de barbearias via WhatsApp e API Express). Recentemente, o diretório foi fisicamente extraído para `/home/shadows/Dev-Project/shadowsec` como primeiro passo para transformá-lo em uma biblioteca/framework de segurança independente, modular e agnóstica de domínio.

A presente auditoria identificou que o ShadowSec possui uma **excelente base de primitivas de segurança** (como mascaramento de dados sensíveis com tratamento de referências circulares, barramento de eventos com rastreabilidade criptográfica, detecção heurística de injeção de prompt para LLMs e criptografia autenticada AES-256-GCM pura com biblioteca padrão Node.js). 

No entanto, o projeto encontra-se atualmente em um **estado híbrido e quebrado para uso independente**, apresentando:
1. **Acoplamento Físico e Estrutural Rígido com o Monorepo Original:** O módulo `core/dependencies.js` tenta resolver dependências navegando três níveis acima no diretório (`../../../api/node_modules`, `../../../bot/node_modules` e `/app/node_modules`).
2. **Incapacidade de Execução Autônoma:** Não há `node_modules` instalado e as dependências `jsonwebtoken` e `zod` estão declaradas apenas como `peerDependencies` opcionais no `package.json`, mas são importadas de forma ansiosa (*eager load*) no carregamento de `index.js`. Consequentemente, tentar dar `require('./index.js')` ou executar `npm test` falha imediatamente com erro fatal em tempo de importação.
3. **Presença Maciça de Domínio de Negócio (Barber Bot):** O arquivo `validation/schemas.js` contém mais de 300 linhas de esquemas Zod exclusivos de barbearia (cortes de cabelo, serviços, produtos, comissões, agendamentos, clientes, WhatsApp e controle de containers).
4. **Acoplamento Conceitual de Infraestrutura:** Validações de ambiente (`config/envValidation.js` e `devsecops/env-check/checkEnv.js`) forçam a existência de variáveis como `DB_PASSWORD`, `DB_USER`, `DB_HOST`, `DB_NAME` e `OPENROUTER_API_KEY`.
5. **Risco Crítico de Segurança em Operações de Disco:** O módulo `encryption/sessionEncryption.js` implementa um método `encryptFile` que executa `fs.rmSync(filePath)` (deleção destrutiva no disco rígido sem validação de limites de diretório ou links simbólicos).
6. **Scripts Quebrados por Arquivos Ausentes:** O script `scripts/check-package.js` falha ao buscar caminhos inexistentes da pasta `knowledge/` (`knowledge/sec/README.md` e `knowledge/agent/...`).

**Conclusão Executiva:** O código atual **não pode** ser publicado ou consumido diretamente como pacote npm sem uma fase prévia de saneamento e abstração. No entanto, com a remoção dos esquemas de negócio, a substituição do loader de dependências por um padrão de injeção/lazy-loading e a segregação entre primitivas de *Core* e *Adapters*, o ShadowSec tem potencial imediato para se tornar uma biblioteca de segurança de alto valor para o ecossistema Node.js.

---

## 2. CURRENT ARCHITECTURE

A estrutura física atual do projeto é organizada nos seguintes diretórios e arquivos:

```text
shadowsec/
├── __tests__/
│   └── shadowsec.test.js              # Suíte de testes piloto (6 testes; falha sem deps)
├── adapters/
│   ├── express/index.js               # Re-export de integrations/express
│   ├── frontend/index.js              # Stubs vazios de hooks de frontend
│   ├── index.js                       # Fachada de adaptadores
│   └── whatsapp/index.js              # Adaptador de PromptGuard para bot de WhatsApp
├── audit/
│   └── index.js                       # Fachada de auditoria e incident logger
├── config/
│   ├── envValidation.js               # Validador de variáveis de ambiente com acoplamento DB
│   └── index.js                       # Fachada de configuração
├── core/
│   ├── audit/auditLogger.js           # Logger de auditoria direto (sink/console)
│   ├── auth/jwt.js                    # Autenticação JWT com middleware Express acoplado
│   ├── config/createShadowSec.js      # Fábrica de contexto ShadowSec e mesclagem de policies
│   ├── dependencies.js                # Loader de dependências com caminhos relativos do monorepo
│   ├── encryption/aes256gcm.js        # Primitiva de criptografia AES-256-GCM
│   ├── index.js                       # Fachada do Core
│   └── validation/validator.js        # Validador Zod com middlewares Express embutidos
├── devsecops/
│   └── env-check/checkEnv.js          # CLI de checagem de variáveis de ambiente
├── docs/
│   ├── architecture.md                # Visão arquitetural preliminar
│   ├── pilot-notes.md                 # Notas de extração do Barber Bot
│   └── roadmap.md                     # Roadmap conceitual de 6 fases
├── encryption/
│   ├── index.js                       # Fachada de criptografia
│   └── sessionEncryption.js           # Criptografia de arquivos/sessões com deleção destrutiva
├── index.js                           # Fachada pública raiz do pacote
├── integrations/
│   └── express/index.js               # Integração de middlewares para Express
├── middleware/
│   ├── authMiddleware.js              # Middlewares verifyToken e refreshToken (com jsonwebtoken)
│   ├── index.js                       # Fachada de middlewares Express
│   └── validationMiddleware.js        # Middlewares validateBody/Query/Params
├── observability/
│   ├── auditLogger.js                 # Logger de auditoria conectado ao EventBus
│   ├── eventBus.js                    # Barramento de eventos de segurança em memória
│   ├── eventStore.js                  # Repositórios em memória e PostgreSQL
│   ├── index.js                       # Fachada de observabilidade
│   ├── redaction.js                   # Sanitização e mascaramento de campos sensíveis
│   ├── serializers.js                 # Serialização de eventos e gerador de traceId
│   └── severity.js                    # Normalização e ranqueamento de severidade
├── package.json                       # Manifesto do pacote (@shadowsec/core v0.1.0-pilot)
├── policies/
│   ├── default.json                   # Política de segurança padrão
│   ├── index.js                       # Fachada de políticas
│   └── strict.json                    # Política de segurança restrita
├── README.md                          # Documentação geral do pacote
├── runtime/
│   ├── anomaly/simpleScorer.js        # Pontuador de anomalias heurístico
│   ├── index.js                       # Fachada de runtime
│   ├── promptguard/promptGuard.js     # Detector de injeção de prompt e sanitizador
│   └── ratelimit/memoryRateLimit.js   # Rate limiter em memória (janela fixa)
├── scripts/
│   └── check-package.js               # Script de integridade estrutural (atualmente quebrado)
└── validation/
    ├── index.js                       # Fachada de validação
    └── schemas.js                     # 318 linhas de schemas Zod específicos do Barber Bot
```

### Problemas Arquiteturais Imediatos:
- **Dispersão de Responsabilidades:** O `core/` contém middlewares específicos do Express (`core/validation/validator.js` e `core/auth/jwt.js`).
- **Duplicação de Auditoria:** Existem dois `AuditLogger` distintos: um em `core/audit/auditLogger.js` (escreve em sink/console) e outro em `observability/auditLogger.js` (emite eventos no `eventBus`).
- **Inexistência de Injeção de Dependência:** Em vez de receber implementações de JWT ou validação por injeção, os módulos tentam importar pacotes de terceiros de forma estática através de um resolver frágil.

---

## 3. DIRECTORY INVENTORY

Classificação adotada:
- **A — CORE REUTILIZÁVEL:** Primitivas puras, agnósticas, sem efeitos colaterais externos ou acoplamento.
- **B — INFRAESTRUTURA REUTILIZÁVEL:** Componentes de suporte, barramentos, repositórios de dados genéricos.
- **C — ADAPTER / INTEGRAÇÃO:** Conectores específicos para frameworks web, bots ou bibliotecas externas.
- **D — APPLICATION-SPECIFIC:** Código contendo regras de negócio, tabelas ou variáveis do projeto original.
- **E — LEGACY / DEPRECATED:** Códigos de retrocompatibilidade com a estrutura antiga do monorepo.
- **F — EXPERIMENTAL:** Protótipos parciais ou stubs vazios.
- **G — FUTURE / PLANNED:** Módulos planejados em documentação sem implementação.
- **H — UNKNOWN / NEEDS INVESTIGATION:** Arquivos com dependências quebradas ou estado inconsistente.

| Arquivo | Diretório | Responsabilidade Aparente | Dependências | Consumidores | Acoplamento | Classificação |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `index.js` | `/` | Fachada principal do pacote | `core`, `middleware`, `runtime`, `encryption`, `observability`, `audit`, `adapters`, `config`, `policies`, `validation` | Aplicações consumidoras | Alto (importa módulos com domínio e deps faltantes) | B |
| `package.json` | `/` | Manifesto npm | Nenhuma | npm, Node.js | Médio (falta runtime deps, peerDeps quebradas) | B |
| `README.md` | `/` | Documentação pública inicial | Nenhuma | Desenvolvedores | Alto (referências ao Barber Bot) | D |
| `CHANGELOG.md` | `/` | Histórico de versões piloto | Nenhuma | Desenvolvedores | Alto (referências ao Barber Bot) | D |
| `adapters/express/index.js` | `adapters/` | Re-export da integração Express | `integrations/express` | `adapters/index.js` | Baixo | C |
| `adapters/frontend/index.js` | `adapters/` | Stubs de sanitização e headers | Nenhuma | `adapters/index.js` | Baixo (vazio) | F |
| `adapters/index.js` | `adapters/` | Fachada de adaptadores | `./express`, `./whatsapp`, `./frontend` | `index.js` | Médio | C |
| `adapters/whatsapp/index.js` | `adapters/` | Interceptador de mensagens WhatsApp | `runtime/promptguard` | `adapters/index.js` | Alto (mensagens em PT, formato WhatsApp bot) | C |
| `audit/index.js` | `audit/` | Fábrica de incident logger e relatórios | `core/audit/auditLogger` | `index.js` | Baixo | B |
| `config/envValidation.js` | `config/` | Validador de variáveis de ambiente | Nenhuma | `config/index.js` | Alto (DB_PASSWORD, OPENROUTER, etc.) | D |
| `config/index.js` | `config/` | Fachada de configuração | `core/config/createShadowSec`, `./envValidation` | `index.js` | Alto (re-exporta envValidation) | B |
| `core/audit/auditLogger.js` | `core/audit/` | Logger de auditoria JSON em sink | Nenhuma (JS puro) | `core/index.js`, `audit/index.js`, `integrations/express` | Baixo | A |
| `core/auth/jwt.js` | `core/auth/` | Geração/validação de JWT e middleware | `core/dependencies` (jsonwebtoken) | `core/index.js`, `integrations/express` | Médio (middleware Express embutido) | C |
| `core/config/createShadowSec.js`| `core/config/` | Fábrica de contexto e merge de policy | `policies/default.json` | `core/index.js`, `config/index.js`, `index.js` | Baixo | A |
| `core/dependencies.js` | `core/` | Resolução dinâmica de módulos | `path`, filesystem | `core/auth/jwt`, `middleware/authMiddleware`, `validation/schemas` | Crítico (caminhos de monorepo e /app) | E |
| `core/encryption/aes256gcm.js` | `core/encryption/` | Cifra autenticada AES-256-GCM | `crypto` (nativo) | `core/index.js`, `encryption/index.js`, `encryption/sessionEncryption` | Baixo | A |
| `core/index.js` | `core/` | Fachada do núcleo | `./config`, `./auth`, `./validation`, `./encryption`, `./audit` | `index.js` | Baixo | A |
| `core/validation/validator.js` | `core/validation/` | Wrapper Zod e middlewares Express | Nenhuma (duck typing) | `core/index.js`, `middleware/validationMiddleware`, `validation/index.js` | Médio (middlewares Express embutidos) | B |
| `devsecops/env-check/checkEnv.js`| `devsecops/` | CLI de verificação de env vars | Nenhuma (process.env) | CLI / npm run env:check | Alto (exige DB_PASSWORD) | D |
| `docs/architecture.md` | `docs/` | Documentação técnica da arquitetura | Nenhuma | Desenvolvedores | Médio (menções ao Barber Bot) | B |
| `docs/pilot-notes.md` | `docs/` | Registro histórico do piloto | Nenhuma | Desenvolvedores | Alto (específico do piloto) | E |
| `docs/roadmap.md` | `docs/` | Planejamento de fases futuras | Nenhuma | Desenvolvedores | Baixo | B |
| `encryption/index.js` | `encryption/` | Fachada de criptografia | `core/encryption/aes256gcm`, `./sessionEncryption` | `index.js` | Médio | B |
| `encryption/sessionEncryption.js`| `encryption/` | Criptografia de pastas/sessões | `fs`, `path`, `crypto`, `core/encryption` | `encryption/index.js`, `index.js` | Alto (operações destrutivas, marcador Barber Bot) | D |
| `integrations/express/index.js` | `integrations/` | Pacote de proteção para rotas Express | `core/audit`, `core/auth`, `runtime/promptguard` | `adapters/express/index.js`, `index.js` | Baixo | C |
| `middleware/authMiddleware.js` | `middleware/` | Middlewares Express para JWT | `core/dependencies` (jsonwebtoken) | `middleware/index.js` | Alto (formato de usuário Barber Bot {username, role}) | C |
| `middleware/index.js` | `middleware/` | Fachada de middlewares | `./authMiddleware`, `./validationMiddleware` | `index.js` | Médio | C |
| `middleware/validationMiddleware.js`| `middleware/`| Middlewares validateBody/Query/Params | `core/validation/validator` | `middleware/index.js`, `__tests__` | Baixo | C |
| `observability/auditLogger.js` | `observability/` | Logger que emite para o EventBus | `./eventBus` | `observability/index.js` | Baixo | B |
| `observability/eventBus.js` | `observability/` | Barramento de eventos de segurança | `events` (nativo), `./serializers` | `observability/index.js`, `runtime/promptguard` | Baixo | A |
| `observability/eventStore.js` | `observability/` | Armazenamento de eventos (Memory/PG) | Nenhuma direta (Postgres via pool) | `observability/index.js` | Médio (schema SQL fixo de PG) | B |
| `observability/index.js` | `observability/` | Fachada de observabilidade | Módulos internos de observability | `index.js` | Baixo | B |
| `observability/redaction.js` | `observability/` | Redação de dados sensíveis e circularidade | Nenhuma (JS puro) | `observability/index.js`, `observability/serializers` | Baixo | A |
| `observability/serializers.js` | `observability/` | Serializador de eventos e traceId | `crypto` (nativo), `./redaction`, `./severity`| `observability/index.js`, `observability/eventBus` | Baixo | A |
| `observability/severity.js` | `observability/` | Escala e normalização de severidade | Nenhuma (JS puro) | `observability/index.js`, `runtime/promptguard` | Baixo | A |
| `package.json` | `/` | Manifesto do pacote npm | Nenhuma | Node.js / npm | Médio | B |
| `policies/default.json` | `policies/` | Política de segurança padrão | Nenhuma (JSON) | `core/config/createShadowSec`, `policies/index.js` | Baixo | A |
| `policies/index.js` | `policies/` | Fachada de políticas | `./default.json`, `./strict.json` | `index.js` | Baixo | A |
| `policies/strict.json` | `policies/` | Política de segurança restrita | Nenhuma (JSON) | `policies/index.js` | Baixo | A |
| `runtime/anomaly/simpleScorer.js` | `runtime/anomaly/` | Pontuador heurístico de anomalias | Nenhuma (JS puro) | `runtime/index.js` | Baixo | A |
| `runtime/index.js` | `runtime/` | Fachada de runtime | `./promptguard`, `./ratelimit`, `./anomaly` | `index.js` | Baixo | B |
| `runtime/promptguard/promptGuard.js`| `runtime/promptguard/`| Proteção contra injeção de prompt LLM | `observability/eventBus`, `observability/severity` | `runtime/index.js`, `adapters/whatsapp`, `integrations/express` | Baixo | A |
| `runtime/ratelimit/memoryRateLimit.js`| `runtime/ratelimit/`| Rate limiter em memória | Nenhuma (JS puro) | `runtime/index.js` | Baixo | A |
| `scripts/check-package.js` | `scripts/` | Verificador de integridade de arquivos | `fs`, `path` | npm run check | Alto (procura arquivos inexistentes) | H |
| `validation/index.js` | `validation/` | Fachada de validação | `./schemas`, `core/validation/validator` | `index.js` | Alto (exporta schemas Barber Bot) | D |
| `validation/schemas.js` | `validation/` | Schemas Zod de negócio | `core/dependencies` (zod) | `validation/index.js` | Crítico (100% específico do Barber Bot) | D |
| `__tests__/shadowsec.test.js` | `__tests__/` | Testes integrados piloto | `node:test`, `node:assert`, `jsonwebtoken`, `zod` | npm test | Médio (falha por falta de deps) | B |

---

## 4. DEPENDENCY MAP

### 4.1 Arquitetura Alvo vs. Realidade Atual

```text
[ ARQUITETURA ALVO ]
Aplicação Consumidora (Domain-Specific)
       ↓
ShadowSec Public API Facade (Domain-Agnostic)
       ↓
ShadowSec Core Primitives (Zero-Dependency)
       ↓
Security Feature Engines (PromptGuard, Audit, RateLimit, Policies)
       ↓
Adapters / Plugins (Express, Fastify, Postgres, Redis, Host Validators)
       ↓
Host Infrastructure (HTTP Runtimes, Databases, LLMs)
```

```text
[ REALIDADE ATUAL DO SHADOWSEC ]
Aplicação Consumidora
       ↓ (require)
index.js ─────────────┬──────────────┬──────────────┬──────────────┐
  │                   │              │              │              │
  ▼                   ▼              ▼              ▼              ▼
validation/index.js  middleware/   core/          runtime/       adapters/
  │                   │              │              │              │
  ▼ (eager)           ▼ (eager)      ▼              ▼              ▼
validation/schemas.js authMiddleware createShadowSec PromptGuard  whatsapp/index.js
  │                   │              │              │              │
  └─────────┬─────────┘              │              ▼              │
            ▼                        │        observability/       │
  core/dependencies.js               │        eventBus             │
            │                        │                             │
            ├─► ../../../api/node_modules/jsonwebtoken             │
            ├─► ../../../bot/node_modules/zod                      │
            └─► /app/node_modules/                                 │
                                                                   ▼
                                                          message.reply() (PT-BR)
```

### 4.2 Tabela de Inconsistências de Dependências

| Origem | Destino | Motivo Atual | Tipo | Risco | Proposta de Desacoplamento |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `core/dependencies.js` | `../../../api/node_modules`, `../../../bot/node_modules`, `/app/node_modules` | Tenta carregar `jsonwebtoken` e `zod` sem tê-los instalados localmente | Caminho Relativo Hardcoded | **Crítico**: Falha imediata fora da árvore do monorepo original; não funciona em CI ou produção. | **Eliminar `core/dependencies.js`**. Se o ShadowSec precisa de Zod ou JWT, estes devem ser `dependencies` formais ou injetados pela aplicação via DI (*Dependency Injection*). |
| `validation/schemas.js` | `core/dependencies.js` (Zod) | Carrega Zod no top-level para compilar schemas de barbearia | Eager Peer Dependency | **Crítico**: Quebra o carregamento de `index.js` mesmo se o consumidor não for validar dados. | **Remover `validation/schemas.js` do ShadowSec**. Schemas de negócio pertencem exclusivamente à aplicação cliente. |
| `middleware/authMiddleware.js` | `core/dependencies.js` (jsonwebtoken) | Carrega `jsonwebtoken` no top-level | Eager Peer Dependency | **Crítico**: Impede o uso de qualquer função do pacote caso `jsonwebtoken` não esteja instalado no host. | Transformar em carregamento sob demanda (*lazy load*) ou receber instância configurada via fábrica `createAuthMiddleware({ jwtClient })`. |
| `core/auth/jwt.js` | Express (`req`, `res.status().json()`, `next()`) | O helper JWT do Core contém um middleware Express acoplado | Violação de Camada | **Médio**: O `core/` deixa de ser independente de transporte HTTP. | Manter no `core/auth/jwt.js` apenas funções criptográficas puras (`sign`, `verify`). Mover middlewares HTTP para `adapters/express/`. |
| `core/validation/validator.js` | Express (`req`, `res.status().json()`, `next()`) | Funções `body()`, `query()` e `params()` embutidas no core | Violação de Camada | **Médio**: O validador do core pressupõe requisições Express. | O core deve fornecer apenas `validate(schema, data)`. Os middlewares Express ficam em `adapters/express/validation.js`. |
| `observability/eventStore.js` | PostgreSQL (`pool.query`, sintaxe `$1`, tabela `security_events`) | Armazenamento de eventos diretamente em SQL | Acoplamento de Infraestrutura | **Médio**: Força esquema de tabela e driver PostgreSQL dentro do módulo de observabilidade. | Definir interface genérica `EventStoreInterface` e transformar a implementação PG em `adapters/storage/postgres.js`. |
| `adapters/whatsapp/index.js` | Wppconnect / Baileys (`message.body`, `message.from`, `message.reply`) | Interceptador de mensagens de bot | Acoplamento de Biblioteca de Terceiros | **Médio**: Mistura lógica do ShadowSec com contratos de bots WhatsApp específicos. | Extrair para pacote de integração dedicado ou disponibilizar como middleware de hook genérico de mensageria. |

---

## 5. COUPLING ANALYSIS

O acoplamento existente no ShadowSec divide-se em três vertentes:

### 5.1 Acoplamento Estrutural e de Sistema de Arquivos
- **Navegação no Monorepo Pai (`core/dependencies.js`):**
  ```javascript
  path.join(__dirname, '..', '..', '..', 'api', 'node_modules', name),
  path.join(__dirname, '..', '..', '..', 'bot', 'node_modules', name),
  path.join('/', 'app', 'node_modules', name),
  ```
  Este código é um artifício temporário (*workaround*) criado para permitir que o subdiretório `packages/shadowsec` utilizasse os pacotes instalados na raiz de outros serviços (`api` e `bot`). Em um repositório isolado ou instalado via `npm i`, esse caminho aponta para diretórios inexistentes do sistema operacional hospedeiro.

### 5.2 Acoplamento de Domínio e Negócio
- **Validação de Negócio em `validation/schemas.js`:**
  O arquivo concentra esquemas de dados de um aplicativo de agendamento de barbearia:
  - `appointmentStatusSchema`: estados `'scheduled'`, `'confirmed'`, `'cancelled'`, `'completed'`, `'no_show'`, `'waiting'`, `'calling'`, `'in_progress'`.
  - `galleryCortesSchema`: catálogo de cortes de cabelo (`cortes`).
  - `professionalSchema`: especialidades, horários de atendimento, comissão sobre serviço (`default_service_commission_percent`) e produto.
  - `leadsQuerySchema`, `createLeadSchema`: CRM de leads com campos `nome`, `whatsapp`.
  - `containerControlSchema`, `systemControlSchema`: comandos de infraestrutura do Barber Bot (`wipe`, `wipe_users`, `restart_all`).

- **Suposição de Modelo de Usuário em `middleware/authMiddleware.js`:**
  No método `refreshToken`:
  ```javascript
  const newToken = jwt.sign(
    { username: decoded.username, role: decoded.role },
    secret,
    { expiresIn }
  );
  ```
  O ShadowSec descarta qualquer outra propriedade do payload de autenticação (como `sub`, `id`, `tenantId`, `permissions`, `email`) e força a estrutura `{ username, role }` originária do Barber Bot.

### 5.3 Acoplamento de Configuração e Ambiente
- **Validações de Banco de Dados Relacional e IA:**
  Em `config/envValidation.js` e `devsecops/env-check/checkEnv.js`, as seguintes variáveis são declaradas como obrigatórias para o sistema:
  - `DB_PASSWORD`, `DB_USER`, `DB_HOST`, `DB_NAME`
  - `OPENROUTER_API_KEY`
  Se o ShadowSec for utilizado em uma API que usa MongoDB, DynamoDB, microserviços sem banco de dados direto ou um bot que utiliza Anthropic/OpenAI diretamente, a validação de ambiente padrão lançará um erro fatal.

---

## 6. PROJECT-SPECIFIC REFERENCES

Abaixo estão listadas as referências diretas ao projeto de origem encontradas no código-fonte, documentação e configurações:

1. **`README.md` (Linhas 3, 5, 29, 30, 81):**
   - *"ShadowSec is the reusable security subsystem extracted from Barber Bot."*
   - *"Barber Bot keeps its current behavior while security logic moves into a reusable package."*
   - *"SessionEncryption with the legacy Barber Bot encrypted-session marker."*
   - *"validation: centralizes the Barber Bot Zod schemas..."*
   - *"Existing Barber Bot imports remain valid: require('../security/promptGuard')..."*
2. **`CHANGELOG.md` (Linhas 7, 8):**
   - *"Centralized Barber Bot JWT, validation, PromptGuard, session encryption..."*
   - *"Kept legacy Barber Bot import paths as compatibility wrappers."*
3. **`docs/pilot-notes.md` (Linhas 3, 25, 26, 29):**
   - *"The Barber Bot is the first real system used to shape ShadowSec."*
   - *"Barber Bot business flows."*
   - *"Appointment rules."*
   - *"WhatsApp copywriting and menu behavior."*
4. **`docs/architecture.md` (Linha 67):**
   - *"This package does not replace the current Barber Bot security code yet."*
5. **`validation/schemas.js` (Linhas 54, 120, 151, 175, 189):**
   - `galleryCortesSchema`: campo `cortes`.
   - `serviceSchema`, `appointmentFinancialItemSchema`: comissão de serviços de barbearia.
   - `productSchema`: campo `show_in_bot`.
   - `userBaseSchema`: papéis restritos a `['superadmin', 'manager', 'professional']`.
6. **`encryption/sessionEncryption.js` (Linhas 20, 29, 35):**
   - Presença da flag de retrocompatibilidade `__encrypted: true` para sessões gravadas em disco pelo Barber Bot.
7. **`adapters/whatsapp/index.js` (Linhas 5-6):**
   - Mensagem hardcoded em português: *"Desculpe, sua mensagem foi bloqueada por padrões suspeitos. Por favor, tente novamente de forma diferente."*
8. **`scripts/check-package.js` (Linhas 32-33):**
   - Referências a `knowledge/sec/README.md` e `knowledge/agent/security-auditor-antigravity/scripts/security-audit.js`.

---

## 7. CORE CANDIDATES

Análise das 10 perguntas fundamentais para cada candidato a compor o núcleo (*Core*) do ShadowSec:

| Componente | 1. Reutilizável? | 2. Dep Externa? | 3. Tem Estado? | 4. Efeitos Colaterais? | 5. Depende da Aplicação? | 6. Funciona Isolado? | 7. Pertence ao Core? | 8. É Adapter? | 9. É Plugin? | 10. Fora do Pacote? | Decisão |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`core/encryption/aes256gcm.js`** | Sim | Não (`crypto`) | Apenas chave | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`observability/redaction.js`** | Sim | Não | WeakSet temporário | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`observability/serializers.js`** | Sim | Não (`crypto`) | Não | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`observability/severity.js`** | Sim | Não | Não | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`observability/eventBus.js`** | Sim | Não (`events`) | Histórico ring buffer | Dispara eventos | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`policies/default.json` / `strict.json`** | Sim | Não | Não | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`runtime/promptguard/promptGuard.js`** | Sim | Não | Regexes / Opções | Dispara eventos | Não | Sim | **SIM** | Não | Opcional | Não | **Preservar no Core/Runtime** |
| **`runtime/anomaly/simpleScorer.js`** | Sim | Não | Não | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core/Runtime** |
| **`runtime/ratelimit/memoryRateLimit.js`** | Sim | Não | Map em memória | Acúmulo de memória | Não | Sim | **SIM** | Não | Sim | Não | **Preservar no Core (corrigir leak)** |
| **`core/audit/auditLogger.js`** | Sim | Não | Sink configurável | I/O de log | Não | Sim | **SIM** | Não | Não | Não | **Unificar com Observability** |
| **`core/auth/jwt.js` (funções sign/verify)** | Sim | Sim (`jsonwebtoken`)| Chave / Opções | Não | Não | Sim (com lib) | **SIM** | Não | Sim | Não | **Manter Core agnóstico** |
| **`core/validation/validator.js` (parse puro)**| Sim | Não | Não | Não | Não | Sim | **SIM** | Não | Sim | Não | **Separar middlewares de HTTP** |
| **`observability/eventStore.js` (Memory)** | Sim | Não | Array de eventos | Não | Não | Sim | **SIM** | Não | Não | Não | **Preservar no Core** |
| **`observability/eventStore.js` (Postgres)** | Sim | Sim (pg pool) | Conexão pool | I/O de Banco | Médio (schema SQL) | Não | **NÃO** | **SIM** | Sim | Não | **Mover para Adapter Storage** |
| **`encryption/sessionEncryption.js`** | Não | Não | Chave | Deleta arquivos em disco | Alto (Barber Bot)| Sim | **NÃO** | Não | Não | **SIM** | **Remover ou isolar fora do Core** |
| **`validation/schemas.js`** | Não | Sim (`zod`) | Não | Não | Crítico (Barber Bot)| Sim (com zod) | **NÃO** | Não | Não | **SIM** | **Remover completamente** |
| **`adapters/whatsapp/index.js`** | Parcial | Não direta | Instância guard | Reply de bot | Alto | Não | **NÃO** | **SIM** | Sim | Opcional | **Mover para Adapter isolado** |

---

## 8. APPLICATION-SPECIFIC COMPONENTS

Os componentes abaixo **não possuem natureza de segurança genérica** e representam artefatos do sistema original:

1. **`validation/schemas.js` (318 linhas):**
   - Concentra todo o modelo de dados de barbearia (agendamentos, comissões, serviços, vouchers, controle de containers, parâmetros de leads).
   - **Ação:** Deve ser totalmente removido do repositório ShadowSec. A aplicação hospedeira (Barber Bot) deve manter seus próprios esquemas Zod e apenas passá-los para o middleware genérico do ShadowSec.
2. **`config/envValidation.js` (linhas 1 a 15, 37 a 39):**
   - Exige variáveis como `DB_PASSWORD`, `DB_USER`, `OPENROUTER_API_KEY` e checa comprimento de senha de banco de dados específico.
   - **Ação:** Substituir por um validador de variáveis declarativo, onde o consumidor define seu próprio contrato de ambiente via configuração.
3. **`devsecops/env-check/checkEnv.js` (linhas 4 a 7):**
   - Script CLI que falha e dá `exit(1)` caso `DB_PASSWORD` não exista.
   - **Ação:** Parametrizar a CLI para aceitar arquivo de política de ambiente (ex: `--schema .env.schema.json`).
4. **`encryption/sessionEncryption.js`:**
   - Possui rotinas para criptografar pastas inteiras de credenciais do WhatsApp e deletar arquivos originais (`fs.rmSync`).
   - Força o marcador de cabeçalho `__encrypted: true` em detrimento de `__shadowsecEncrypted`.
   - **Ação:** Não deve fazer parte da API pública do pacote principal. Se necessário, deve ser transformado em utilitário de migração de disco legado ou removido.
5. **`middleware/authMiddleware.js` (`refreshToken`):**
   - Reconstrói tokens JWT fixando `{ username: decoded.username, role: decoded.role }`.
   - **Ação:** Tornar o payload de refresh configurável através de uma função de callback (ex: `mapRefreshPayload(user)`).

---

## 9. SECURITY ASSESSMENT (DO PRÓPRIO SHADOWSEC)

Como software de segurança, o ShadowSec deve ser resistente a abusos. Foram identificados os seguintes riscos intrínsecos no código auditado:

### 9.1 Operações Destrutivas de Sistema de Arquivos (Risco Crítico)
No arquivo `encryption/sessionEncryption.js`:
```javascript
encryptFile(filePath) {
  const fileContent = fs.readFileSync(filePath);
  // ... gera cifra ...
  fs.writeFileSync(encryptedPath, result);
  fs.rmSync(filePath); // DELEÇÃO DE ARQUIVO SEM VALIDAÇÃO
}
```
- **Vulnerabilidade:** Não há validação de diretório base (*path traversal*), resolução de links simbólicos ou tratamento transacional. Se uma entrada externa ou parâmetro não confiável apontar para um arquivo do sistema (ex: `/etc/hosts` ou arquivo de código-fonte), o arquivo original é irrevogavelmente apagado.
- **Bloqueio de Event Loop:** Todas as operações (`readFileSync`, `writeFileSync`, `readdirSync`, `statSync`) são síncronas. Criptografar um diretório com centenas de arquivos travará a execução de todo o processo Node.js, causando DoS (*Denial of Service*).

### 9.2 Vazamento de Memória por Acúmulo Ilimitado (DoS em Runtime)
No arquivo `runtime/ratelimit/memoryRateLimit.js`:
```javascript
function createMemoryRateLimit(options = {}) {
  const buckets = new Map();
  return function rateLimit(key) {
    // ...
    buckets.set(key, current);
  };
}
```
- **Vulnerabilidade:** O `Map` armazena chaves (ex: endereços IP ou tokens) indefinidamente. Não há política de expiração, limpeza periódica (*TTL cleanup*) nem limite de tamanho (LRU). Sob um ataque volumétrico com IPs forjados (*IP spoofing*), a memória do processo Node.js crescerá de forma monotônica até o encerramento do processo por OOM (*Out Of Memory*).

### 9.3 Comportamento Fail-Open em Decodificação
No arquivo `core/encryption/aes256gcm.js`:
```javascript
decryptString(payload) {
  if (!payload?.__shadowsecEncrypted || payload.alg !== 'aes-256-gcm') {
    return payload;
  }
  // ... decifra ...
}
```
- **Vulnerabilidade:** Se um atacante injetar uma carga não criptografada ou alterar a propriedade `alg`, o método silenciosamente retorna o dado bruto em vez de lançar um erro ou rejeitar a operação. Esse comportamento *fail-open* compromete a garantia de integridade da camada de segurança.

### 9.4 Risco de ReDoS e Heurísticas Frágeis em PromptGuard
No arquivo `runtime/promptguard/promptGuard.js`:
- Expressões regulares com múltiplos operadores alternativos e quantificadores sem limite estrito (ex: ```` ```[\s\S]{0,1000}``` ```` e regexes de sanitização ````/[\w\-./]+/g````).
- Embora haja proteção parcial pelo comprimento da janela, cargas maliciosas com repetições patológicas de caracteres podem gerar *backtracking* catastrófico.
- Estimativa ingênua de tokens: `Math.ceil(length / 4)`. Não reflete tokenizadores modernos (BPE/cl100k) e pode ser facilmente contornada através de sequências de espaços ou caracteres multibyte.

### 9.5 Discrepância na Redação de Logs de Auditoria
- `observability/serializers.js` executa `sanitize()` (redige senhas, tokens e cookies com base em regex e lida com referências circulares).
- No entanto, `core/audit/auditLogger.js` serializa o payload recebido diretamente com `JSON.stringify(entry)` sem passar pelo sanitizador de redação! Se um desenvolvedor registrar um evento via `core.AuditLogger`, credenciais podem vazar para o stdout em texto puro.

---

## 10. DEPENDENCY ASSESSMENT

Auditoria detalhada do `package.json`:

```json
{
  "name": "@shadowsec/core",
  "version": "0.1.0-pilot",
  "private": true,
  "main": "index.js",
  "scripts": {
    "check": "node scripts/check-package.js",
    "test": "node --test __tests__/*.test.js",
    "env:check": "node devsecops/env-check/checkEnv.js"
  },
  "peerDependencies": {
    "express": ">=4",
    "jsonwebtoken": ">=9",
    "zod": ">=3"
  },
  "peerDependenciesMeta": {
    "express": { "optional": true },
    "jsonwebtoken": { "optional": true },
    "zod": { "optional": true }
  }
}
```

### Diagnóstico de Dependências:
1. **Inexistência de `dependencies` e `devDependencies`:**
   O pacote não declara nenhuma dependência direta de runtime ou de desenvolvimento.
2. **Falácia de `peerDependencies` Opcionais:**
   No `package.json`, `jsonwebtoken` e `zod` constam como opcionais. No entanto, na prática, o código quebra durante o carregamento de `index.js` caso essas bibliotecas não estejam instaladas. Elas agem como dependências obrigatórias e não declaradas.
3. **Módulos Nativos Utilizados:**
   O projeto utiliza exclusivamente os módulos nativos do Node.js: `crypto`, `events`, `fs`, `path`. Esta característica é excelente e deve ser preservada para que o núcleo do pacote mantenha zero dependências externas.
4. **Impacto na Portabilidade:**
   - O uso de `crypto.randomUUID()` exige Node.js >= 14.17 / 16+.
   - A suíte de testes usa `node:test` e `node:assert/strict`, exigindo Node.js >= 18.
   - O pacote é 100% dependente da resolução de módulos CommonJS (`require`).

---

## 11. CONFIGURATION ASSESSMENT

### 11.1 Estado Atual da Configuração
Atualmente, o modelo de configuração está fragmentado em quatro mecanismos descoordenados:
1. **Arquivos JSON Estáticos (`policies/default.json` e `policies/strict.json`):**
   Definem limites de tokens, expiração padrão de tokens e exigência de traceId.
2. **Leitura Direta de Variáveis de Ambiente Globais (`process.env`):**
   Vários módulos capturam variáveis diretamente sem passar pelo construtor:
   - `core/encryption/aes256gcm.js`: fallback para `process.env.SESSION_ENCRYPTION_KEY`.
   - `core/auth/jwt.js` e `middleware/authMiddleware.js`: fallback para `process.env.JWT_SECRET`.
3. **Validação Rígida e Hardcoded (`config/envValidation.js`):**
   Tenta validar variáveis pertencentes à aplicação hospedeira e aborta o processo.
4. **Fábrica `createShadowSec`:**
   Apenas mescla a policy padrão com overrides informados, sem instanciar os subsistemas ou conectar a configuração aos módulos.

### 11.2 Modelo de Configuração Proposto
A aplicação hospedeira deve configurar o ShadowSec explicitamente, sem que a biblioteca tente adivinhar ou ler diretamente o ambiente global da aplicação:

```text
[ Aplicação Consumidora ]
       │
       ▼ (Configuração Unificada)
createShadowSec({
  mode: 'strict', // ou 'default'
  secrets: {
    jwtSecret: process.env.MY_APP_JWT_SECRET,
    encryptionKey: process.env.MY_APP_KEY,
  },
  promptGuard: { maxTokens: 400 },
  rateLimit: { windowMs: 60000, max: 100 },
  observability: { sink: customLogger }
})
       │
       ▼
[ Inicialização Controlada dos Módulos Internos ]
```

---

## 12. SECRETS E CREDENCIAIS

### 12.1 Auditoria de Segredos e Chaves
- **Chaves de Produção ou Tokens Reais:** Nenhum segredo real foi identificado em código ou documentação.
- **Valores em Testes e Fixtures:**
  Em `__tests__/shadowsec.test.js`:
  - `process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters'`
  - `process.env.SESSION_ENCRYPTION_KEY = 'a'.repeat(64)`
  - `token: 'super-secret-token'`
  Estes valores são estritamente instrumentais para a execução de testes unitários.
- **Arquivos `.env`:** Nenhum arquivo `.env` foi encontrado no repositório.

### 12.2 Riscos Identificados
- Exposição inadvertida de nomes de variáveis proprietárias em mensagens de log e documentação (`OPENROUTER_API_KEY`, `SESSION_ENCRYPTION_KEY`).
- A biblioteca deve permitir a passagem direta de chaves como instâncias de `Buffer` ou funções resolvedoras de segredos (ex: AWS Secrets Manager, Vault) em vez de obrigar o uso de variáveis de ambiente.

---

## 13. TEST ASSESSMENT

### 13.1 Estado Atual dos Testes
- **Arquivo Único:** `__tests__/shadowsec.test.js` (112 linhas, 6 casos de teste).
- **Status de Execução:** **Quebrado.** O comando `npm test` encerra com erro porque `jsonwebtoken` e `zod` não podem ser carregados pelo `core/dependencies.js`.
- **Cobertura Funcional Existente:**
  - 1 teste de detecção de injeção de prompt básico.
  - 1 teste de validação de token JWT Bearer.
  - 1 teste de ciclo de criptografia/descriptografia JSON via SessionEncryption.
  - 1 teste de middleware de validação de corpo.
  - 1 teste de emissão e redação de evento no `globalEventBus`.
  - 1 teste unitário do sanitizador de redação de campos aninhados.

### 13.2 Módulos Sem Qualquer Teste
- `core/config/createShadowSec.js`
- `core/dependencies.js`
- `core/audit/auditLogger.js`
- `observability/eventStore.js` (`PostgresEventStore` e paginação de `MemoryEventStore`)
- `observability/serializers.js` (geração de traceId e fallbacks)
- `observability/severity.js` (ranqueamento e ordenação)
- `runtime/ratelimit/memoryRateLimit.js`
- `runtime/anomaly/simpleScorer.js`
- `config/envValidation.js`
- `devsecops/env-check/checkEnv.js`
- `integrations/express/index.js`
- `adapters/whatsapp/index.js`
- `adapters/frontend/index.js`
- `policies/default.json` e `policies/strict.json`

### 13.3 Ausência de Testes Adversariais e de Segurança
Como biblioteca de segurança, é indispensável a existência de:
- **Testes de Evasão de Prompt Injection:** Variações unicode, codificações múltiplas (URL + Hex + Base64), injeções fragmentadas, técnicas de *jailbreak* contemporâneas.
- **Testes de Confusão de Algoritmo JWT:** Tentativas de bypass com algoritmo `none`, verificação de assinatura vazia, tokens expirados com timestamps manipulados.
- **Testes de ReDoS:** Fuzzing de strings de entrada com tamanho variável nas expressões regulares de `promptGuard` e `redaction`.
- **Testes de Concorrência e Esgotamento de Memória:** Testes de estresse no `memoryRateLimit` e no `eventBus`.

---

## 14. PUBLIC API ASSESSMENT

### 14.1 APIs Exportadas Atualmente em `index.js`
O arquivo raiz expõe 18 símbolos em uma mistura desordenada de fábricas, classes e namespaces inteiros:
- `createShadowSec`
- `createJwtAuth`
- `createValidator`
- `Aes256Gcm`
- `SessionEncryption`
- `AuditLogger`
- `PromptGuard`
- `createExpressSecurity`
- `validation` (exporta schemas de barbearia!)
- `middleware` (quebra se jsonwebtoken não estiver instalado)
- `runtime`
- `encryption`
- `observability`
- `audit`
- `adapters`
- `config`
- `policies`

### 14.2 Proposta de Redesenho da API Pública
A futura API pública deve ser enxuta, coesa e disponibilizar tanto uma fachada de alto nível quanto submódulos isolados (*subpath exports* no `package.json`):

```javascript
// Exemplo Conceitual de Consumo da Futura API

// 1. Instanciação Centralizada (High-Level SDK)
const { createShadowSec } = require('@shadowsec/core');

const sec = createShadowSec({
  mode: 'strict',
  jwt: { secret: 'chave-super-segura-min-32-chars' }
});

// Acesso a subsistemas desacoplados
sec.protect.prompt('texto recebido');
sec.protect.rateLimit('user-ip');
sec.audit.logSecurityEvent('UNAUTHORIZED_ACCESS', { ip: '1.2.3.4' });
const encrypted = sec.encrypt.seal({ data: 'sensivel' });

// 2. Importação Direta de Primitivas Puras (Zero-Dependency)
const { PromptGuard } = require('@shadowsec/core/runtime');
const { Aes256Gcm } = require('@shadowsec/core/crypto');
const { sanitize } = require('@shadowsec/core/observability');

// 3. Adaptadores de Framework (Carregados Sob Demanda)
const { expressSecurity } = require('@shadowsec/core/adapters/express');
app.use(expressSecurity.audit());
app.post('/api/data', expressSecurity.protect());
```

---

## 15. CLI ASSESSMENT & DEVSECOPS

### 15.1 Situação Atual dos Scripts
- **`scripts/check-package.js`:**
  Possui uma lista estática de arquivos obrigatórios. Está **quebrado** porque lista `knowledge/sec/README.md` e `knowledge/agent/security-auditor-antigravity/scripts/security-audit.js`, que não existem no repositório.
- **`devsecops/env-check/checkEnv.js`:**
  Contém lógica útil de validação de força de segredos (tamanho mínimo de JWT secret, entropia de chave de criptografia de 64 caracteres hexadecimais), mas falha ao impor a presença de `DB_PASSWORD`.

### 15.2 Potencial para a `shadowsec CLI`
O diretório `devsecops/` e os scripts podem convergir para uma ferramenta CLI independente:
- `shadowsec env:check [--policy <path>]`: Checa variáveis obrigatórias e qualidade de segredos sem forçar banco específico.
- `shadowsec keygen [--type hex|base64|jwt]`: Gera chaves criptográficas seguras de alta entropia para uso imediato em `.env`.
- `shadowsec policy:verify`: Valida a sintaxe e coerência de arquivos de política (`default.json`, `strict.json`).
- `shadowsec audit`: Executa verificações locais de segurança (permissões de arquivos de configuração, ausência de `.env` rastreado pelo git).

---

## 16. PROPOSED FUTURE ARCHITECTURE

Propõe-se a seguinte reestruturação física e conceitual para o ShadowSec:

```text
shadowsec/
├── bin/
│   └── shadowsec.js                   # CLI executável
├── docs/
│   ├── ARCHITECTURE.md                # Documentação técnica consolidada
│   ├── MIGRATION_GUIDE.md             # Guia de migração para o Barber Bot
│   └── POLICIES.md                    # Catálogo de políticas de segurança
├── examples/
│   ├── basic-express/                 # Exemplo de integração Express mínima
│   └── standalone-promptguard/        # Exemplo de uso do PromptGuard em IA
├── src/
│   ├── adapters/                      # Adaptadores externos (isolados e lazy)
│   │   ├── express/
│   │   │   ├── authMiddleware.js
│   │   │   ├── guardMiddleware.js
│   │   │   └── validationMiddleware.js
│   │   └── storage/
│   │       ├── memoryStore.js
│   │       └── postgresStore.js
│   ├── core/                          # Primitivas fundamentais (ZERO DEPENDÊNCIAS)
│   │   ├── config/
│   │   │   ├── defaults.js
│   │   │   └── shadowSecConfig.js
│   │   ├── crypto/
│   │   │   ├── aes256gcm.js
│   │   │   └── keygen.js
│   │   ├── errors/
│   │   │   └── ShadowSecError.js
│   │   └── index.js
│   ├── observability/                 # Auditoria, sanitização e eventos
│   │   ├── eventBus.js
│   │   ├── redaction.js
│   │   ├── serializers.js
│   │   └── severity.js
│   ├── policies/                      # Pacotes de políticas versionadas
│   │   ├── default.json
│   │   ├── index.js
│   │   └── strict.json
│   ├── runtime/                       # Mecanismos de proteção em tempo real
│   │   ├── anomaly/
│   │   │   └── simpleScorer.js
│   │   ├── promptguard/
│   │   │   ├── patterns.js            # Regras e regexes desacopladas
│   │   │   └── promptGuard.js
│   │   └── ratelimit/
│   │       └── memoryRateLimit.js     # Com limpeza periódica / TTL
│   └── index.js                       # Fachada raiz enxuta
├── tests/
│   ├── adversarial/                   # Testes de bypass e ataques reais
│   ├── integration/                   # Testes com Express e PostgreSQL mock
│   └── unit/                          # Testes unitários puros das primitivas
├── package.json
└── README.md
```

### Vantagens do Novo Desenho:
1. **Core Zero-Dependency:** O `src/core/`, `src/observability/` e `src/runtime/` rodam em qualquer ambiente Node.js sem necessidade de pacotes externos.
2. **Isolamento de Erros:** O carregamento do pacote raiz nunca quebra se o usuário não instalou Express ou Zod.
3. **Subpath Exports:** Permite importações granulares sem carregar código não utilizado (ex: `require('@shadowsec/core/adapters/express')`).

---

## 17. PROPOSED PACKAGE STRATEGY & COMPATIBILITY

### 17.1 Estratégia de Pacote
- **Nome do Pacote:** `@shadowsec/core` (ou `shadowsec`).
- **Padrão de Distribuição:** Pacote npm único com suporte a sub-caminhos (*Subpath Exports*).
- **Tratamento de Dependências:**
  - Dependências nativas: zero dependências externas no core.
  - Dependências opcionais: `express`, `jsonwebtoken`, `zod` devem ser verdadeiras `peerDependencies` com lazy loading real via `try/catch` dinâmico apenas no momento em que os adaptadores específicos forem invocados.
- **Manifesto de Exportação Recomendado no `package.json`:**
  ```json
  "exports": {
    ".": "./src/index.js",
    "./crypto": "./src/core/crypto/index.js",
    "./runtime": "./src/runtime/index.js",
    "./observability": "./src/observability/index.js",
    "./adapters/express": "./src/adapters/express/index.js"
  }
  ```

### 17.2 Matriz de Compatibilidade
- **Versão Mínima do Node.js:** Node.js >= 18.0.0 (LTS).
- **Módulos:** Suporte inicial a CommonJS (CJS) garantido, estruturado para permitir empacotamento híbrido (Dual CJS/ESM) no futuro.
- **Ambientes Alvo:**
  - Servidores HTTP (Express, Fastify, NestJS, HTTP nativo).
  - Bots e Workers de Mensageria (WhatsApp, Telegram, Discord).
  - Background Workers e Filas (BullMQ, Celery, Lambda).
  - Containers Docker e VPS Linux sem dependência de layouts de pastas específicos.

---

## 18. COMPONENT CLASSIFICATION TABLE

Tabela consolidada com o diagnóstico de cada componente do ShadowSec e a ação recomendada:

| Componente / Arquivo | Categoria Atual | Reutilizável | Acoplamento | Ação Futura | Racional Técnico |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `core/encryption/aes256gcm.js` | Core | **Sim** | Baixo | **Preservar** | Criptografia pura com módulo nativo `crypto`. Impecável. |
| `observability/redaction.js` | Core | **Sim** | Baixo | **Preservar** | Algoritmo recursivo puro com proteção a referências circulares. |
| `observability/serializers.js` | Core | **Sim** | Baixo | **Preservar** | Padronização de eventos e traceId com UUID v4. |
| `observability/severity.js` | Core | **Sim** | Baixo | **Preservar** | Normalização e escala de criticidade em JS puro. |
| `observability/eventBus.js` | Core | **Sim** | Baixo | **Preservar** | Barramento em memória extensível via EventEmitter. |
| `policies/default.json` & `strict.json`| Core | **Sim** | Baixo | **Preservar** | Políticas declarativas agnósticas de domínio. |
| `runtime/anomaly/simpleScorer.js` | Core | **Sim** | Baixo | **Preservar** | Algoritmo simples de pontuação de risco. |
| `runtime/promptguard/promptGuard.js` | Runtime | **Sim** | Baixo | **Preservar & Modularizar** | Extrair padrões regex para catálogo configurável. |
| `runtime/ratelimit/memoryRateLimit.js`| Runtime | **Sim** | Baixo | **Refatorar** | Implementar expiração/limpeza de chaves para evitar vazamento de memória. |
| `core/audit/auditLogger.js` | Core | **Sim** | Baixo | **Unificar** | Mesclar com `observability/auditLogger.js` para evitar duplicidade. |
| `observability/auditLogger.js` | Observability | **Sim** | Baixo | **Preservar** | Excelente integração com o EventBus. |
| `core/config/createShadowSec.js` | Core | **Sim** | Baixo | **Evoluir** | Transformar em fábrica unificada de inicialização do sistema. |
| `core/dependencies.js` | Core | **Não** | Crítico | **Remover** | Caminhos de monorepo obsoletos e quebrados fora da árvore original. |
| `validation/schemas.js` | Validation | **Não** | Crítico | **Remover** | Contém modelos de dados e regras de negócio específicas de barbearia. |
| `config/envValidation.js` | Config | **Não** | Alto | **Redesenhar** | Substituir por checagem orientada a esquemas definidos pelo usuário. |
| `devsecops/env-check/checkEnv.js` | DevSecOps | **Parcial** | Alto | **Generalizar (CLI)** | Transformar em comando de CLI parametrizável. |
| `encryption/sessionEncryption.js` | Encryption | **Não** | Alto | **Remover do Core** | Contém deleção de disco destrutiva e marcador Barber Bot legado. |
| `core/auth/jwt.js` | Core / Auth | **Parcial** | Médio | **Desacoplar** | Manter funções de assinatura/verificação; mover middleware para Express. |
| `core/validation/validator.js` | Core / Validation | **Parcial** | Médio | **Desacoplar** | Manter parse/format; mover middlewares `body/query/params` para Express. |
| `integrations/express/index.js` | Adapter | **Sim** | Médio | **Mover para Adapter** | Mover para `src/adapters/express/` com carregamento lazy. |
| `adapters/express/index.js` | Adapter | **Sim** | Baixo | **Consolidar** | Consolidar na pasta oficial de adaptadores. |
| `adapters/whatsapp/index.js` | Adapter | **Parcial** | Alto | **Desacoplar** | Remover copywriting fixo em PT e transformar em conector genérico. |
| `adapters/frontend/index.js` | Adapter | **Não** | Baixo | **Remover / Stub** | Código vazio sem funcionalidade real. |
| `observability/eventStore.js` (Memory) | Observability | **Sim** | Baixo | **Preservar** | Repositório em memória útil para testes e dashboards locais. |
| `observability/eventStore.js` (PG) | Adapter / Storage | **Parcial** | Médio | **Mover para Adapter** | Requer PostgreSQL; deve ficar isolado em `adapters/storage/`. |
| `scripts/check-package.js` | Scripts | **Não** | Alto | **Corrigir / Remover** | Referencia arquivos inexistentes da pasta `knowledge/`. |
| `__tests__/shadowsec.test.js` | Tests | **Sim** | Médio | **Reestruturar** | Tornar autossuficiente e expandir para testes adversariais. |

---

## 19. RISKS & OPEN QUESTIONS

### 19.1 Riscos Mapeados
1. **Risco de Quebra de Contrato com o Barber Bot:**
   Se o Barber Bot for atualizado antes que o ShadowSec ofereça uma camada de transição ou fachada estável, as rotas de agendamento e login do bot deixarão de funcionar.
2. **Falsos Positivos no PromptGuard:**
   As expressões regulares de injeção contêm termos comuns (ex: `"reveal"`, `"mostrar"`, `"bypass"`, `"update"`). Mensagens legítimas de usuários podem ser indevidamente bloqueadas caso o limiar de risco (*riskLevel threshold*) esteja muito rigoroso.
3. **Desempenho de Criptografia em Arquivos Grandes:**
   O método atual carrega arquivos inteiros em memória (`readFileSync`). Para arquivos de grande volume ou logs, deve-se adotar *Streams* criptográficas (`crypto.createCipheriv` via stream).
4. **Instabilidade por Falta de Testes Automatizados em CI:**
   Sem suíte de testes passando localmente, qualquer alteração arquitetural corre risco de regressão silenciosa.

### 19.2 Perguntas em Aberto (Open Questions)
1. **Política de Dependências do Core:**
   O ShadowSec deverá exigir Zod como dependência fixa para validação interna de políticas, ou deverá permanecer 100% livre de dependências externas?
2. **Escopo do PromptGuard:**
   O PromptGuard deverá permanecer como parte do pacote principal `@shadowsec/core` ou ser distribuído como submódulo opcional (ex: `@shadowsec/promptguard`) para evitar sobrecarga em APIs que não utilizam IA?
3. **Substituição das Sessões em Disco:**
   O Barber Bot ainda depende da criptografia de arquivos físicos em disco realizada pelo `SessionEncryption`, ou as sessões de WhatsApp foram migradas para Redis/Postgres?
4. **Destino dos Arquivos Ausentes de `knowledge/`:**
   Os arquivos `.sec` e `.agent` citados nos scripts de checagem devem ser recuperados do repositório original do Barber Bot ou foram substituídos pela nova documentação em `docs/`?

---

## 20. RECOMMENDED NEXT PHASE (PLANO DE TRANSIÇÃO)

Para evoluir o ShadowSec sem riscos e com rigor arquitetural, recomenda-se a divisão do trabalho nas seguintes fases subsequentes:

### Fase 1: Saneamento e Isolamento (Sem Alteração de Contrato Externo)
1. **Configurar Ambiente de Testes Isolado:**
   Adicionar dependências de desenvolvimento necessárias (`zod`, `jsonwebtoken`) e garantir que a suíte `node --test` execute e passe com 100% de sucesso.
2. **Extirpar `validation/schemas.js`:**
   Retirar os esquemas de barbearia do ShadowSec e disponibilizá-los em um pacote ou pasta de domínio da aplicação consumidora.
3. **Eliminar `core/dependencies.js`:**
   Substituir a busca no sistema de arquivos por importações padrão ou injeção de dependência com tratamento de erro amigável.
4. **Corrigir `scripts/check-package.js`:**
   Remover as referências aos arquivos inexistentes da pasta `knowledge/`.

### Fase 2: Modularização e Refatoração do Core
1. **Isolar o Core Zero-Dependency:**
   Garantir que `core/crypto`, `observability` e `runtime/anomaly` funcionem de maneira pura sem nenhuma biblioteca externa instalada.
2. **Corrigir Vazamentos de Memória e Riscos de Segurança:**
   - Implementar expiração/limpeza automática no `memoryRateLimit`.
   - Modificar `Aes256Gcm.decryptString` para modo *fail-closed*.
   - Unificar a redação de logs em todos os pontos de auditoria.
3. **Segregar Adaptadores HTTP:**
   Mover middlewares Express de dentro do `core/` para `adapters/express/`.

### Fase 3: Modernização de Empacotamento e Documentação
1. **Estruturar Subpath Exports no `package.json`:**
   Permitir importações granulares (`@shadowsec/core/runtime`, `@shadowsec/core/adapters/express`).
2. **Criar Guia de Migração:**
   Documentar a transição passo a passo para que o Barber Bot e novos projetos (ex: Nexus, Lotofácil) possam consumir o ShadowSec como pacote limpo e confiável.

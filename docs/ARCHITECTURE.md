# SHADOWSEC — ARQUITETURA OFICIAL DO SISTEMA
## Fundação Arquitetural, Camadas, Contratos e Modelo Operacional

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Aprovado para Planejamento Arquitetural  
**Data:** 2026-09-05  
**Classificação:** Arquitetura Conceitual / Agnóstica de Domínio

---

## 1. VISÃO GERAL E FILOSOFIA DE DESIGN

O **ShadowSec** é uma plataforma e framework de segurança modular, desacoplada e agnóstica de domínio para o ecossistema Node.js e ambientes de infraestrutura servidora (VPS/Containers).

Ele atua em duas dimensões complementares de proteção:
1. **Application Security (Segurança de Aplicação):** Primitivas criptográficas, validação rigorosa de entradas, autenticação e autorização agnósticas, defesa de tempo de execução (*PromptGuard* para modelos de IA, controle de taxa com proteção a esgotamento de memória, pontuação de anomalias) e observabilidade de segurança com redação obrigatória de dados sensíveis.
2. **Infrastructure Security (Segurança de Infraestrutura & VPS):** Auditoria de postura de segurança de sistemas operacionais Linux/Ubuntu/Debian, SSH, Firewall, Docker, Kernel/sysctl, serviços e logs, geração de planos de correção (*Remediation Plans*) idempotentes e aplicação estritamente controlada sob portão de aprovação (*Approval Gate*).

### Princípios Fundamentais:

> **Princípio 1 — Inversão do Conhecimento:**  
> *A aplicação conhece o ShadowSec. O ShadowSec NUNCA conhece a aplicação.*

> **Princípio 2 — Não-Interferência sem Contrato:**  
> *O ShadowSec pode avaliar e proteger a infraestrutura, mas não assume que conhece ou controla o ambiente sem contratos e políticas explícitas.*

> **Princípio 3 — Autoproteção Fundamental:**  
> *Um sistema de segurança não pode se tornar ele próprio o maior risco do ambiente.*

---

## 2. DIAGRAMA DA ARQUITETURA GLOBAL

```text
                               ┌─────────────────────────────────────────┐
                               │           CONSUMER APPLICATION          │
                               │   (APIs, Web Apps, Bots, Workers, CLI)  │
                               └────────────────────┬────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │          SHADOWSEC PUBLIC API           │
                               │           (@shadowsec/core)             │
                               └────────────────────┬────────────────────┘
                                                    │
                   ┌────────────────────────────────┼────────────────────────────────┐
                   │                                │                                │
                   ▼                                ▼                                ▼
         ┌───────────────────┐            ┌───────────────────┐            ┌───────────────────┐
         │      PROTECT      │            │       AUDIT       │            │      DETECT       │
         │  (Runtime Guards) │            │ (Event & Logging) │            │ (Threat Scoring)  │
         └─────────┬─────────┘            └─────────┬─────────┘            └─────────┬─────────┘
                   │                                │                                │
                   └────────────────────────────────┼────────────────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │              SECURITY CORE              │
                               │     (Zero External Dependencies)        │
                               │                                         │
                               │  ┌──────────┐  ┌──────────┐  ┌───────┐  │
                               │  │  Crypto  │  │  Policy  │  │Events │  │
                               │  │(AES-GCM) │  │ (Packs)  │  │ (Bus) │  │
                               │  └──────────┘  └──────────┘  └───────┘  │
                               └────────────────────┬────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │            SECURITY RUNTIME             │
                               │                                         │
                               │  ┌──────────┐  ┌──────────┐  ┌───────┐  │
                               │  │Prompt-   │  │RateLimit │  │Anomaly│  │
                               │  │ Guard    │  │(Bounded) │  │Scorer │  │
                               │  └──────────┘  └──────────┘  └───────┘  │
                               └────────────────────┬────────────────────┘
                                                    │
                      ┌─────────────────────────────┴─────────────────────────────┐
                      │                                                           │
                      ▼                                                           ▼
       ┌─────────────────────────────┐                             ┌─────────────────────────────┐
       │    APPLICATION SECURITY     │                             │   INFRASTRUCTURE SECURITY   │
       │                             │                             │                             │
       │  • Auth / JWT Agnostic      │                             │  • VPS Posture Audit        │
       │  • Input Validation Pipeline│                             │  • OS & Package Hardening   │
       │  • Session State Protection │                             │  • Network & Firewall Rules │
       │  • Sensitive Data Redaction │                             │  • SSH Configuration        │
       │  • Transport Middleware     │                             │  • Docker Daemon & Workload │
       │                             │                             │  • Kernel / sysctl Params   │
       │                             │                             │  • Auditd & Log Analysis    │
       └──────────────┬──────────────┘                             └──────────────┬──────────────┘
                      │                                                           │
                      └─────────────────────────────┬─────────────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │                CONTRACTS                │
                               │  (SecurityEvent, Finding, Plan, Store)  │
                               └────────────────────┬────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │                ADAPTERS                 │
                               │                                         │
                               │  ┌──────────┐  ┌──────────┐  ┌───────┐  │
                               │  │ Express  │  │ Storage  │  │ Host  │  │
                               │  │ Fastify  │  │(PG/Redis)│  │(Linux)│  │
                               │  └──────────┘  └──────────┘  └───────┘  │
                               └────────────────────┬────────────────────┘
                                                    │
                                                    ▼
                               ┌─────────────────────────────────────────┐
                               │           REMEDIATION ENGINE            │
                               │                                         │
                               │     AUDIT   ───►   PLAN   ───►  APPLY   │
                               │   (Default)      (Inspect)    (Approval)│
                               │                                         │
                               │  Safety Check ──► Snapshot ──► Verify   │
                               └─────────────────────────────────────────┘
```

---

## 3. DEFINIÇÃO FORMAL DAS CAMADAS

### 3.1 Public API Facade
- Ponto único de entrada da biblioteca.
- Exporta métodos de alto nível para inicialização (`createShadowSec`), políticas (`definePolicy`) e serviços agregados (`protect`, `audit`, `detect`, `encrypt`).
- Fornece pontos de montagem para adaptadores sob demanda (*subpath exports* como `@shadowsec/core/express`, `@shadowsec/core/runtime`).

### 3.2 Security Core
- **Responsabilidade:** Primitivas fundamentais de criptografia simétrica (AES-256-GCM com vetores de inicialização e tags de autenticação íntegros), barramento de eventos, normalização de severidade, estruturas de erros padronizadas e resolução de políticas de segurança.
- **Invariante Crítica:** **ZERO dependências externas.** Utiliza exclusivamente as APIs nativas do Node.js (`crypto`, `events`, `path`, etc.).
- **Isolamento:** O Core não tem conhecimento de protocolos HTTP, bancos de dados, containers, comandos de shell ou frameworks.

### 3.3 Security Runtime
- **Responsabilidade:** Mecanismos de proteção ativa em tempo de execução:
  - `PromptGuard`: Inspeção de entradas textuais contra injeção de prompt, jailbreaks e exfiltração de contexto em aplicações com IA.
  - `RateLimit`: Controle de taxa de requisições com armazenamento limitado (*bounded memory*) e expiração periódica.
  - `AnomalyScorer`: Motor heurístico de pontuação de comportamentos suspeitos em requisições e sessões.

### 3.4 Application Security
- **Responsabilidade:** Abstrações de segurança focadas na proteção da aplicação consumidora:
  - Autenticação desacoplada: Geração e validação de tokens JWT operando sobre dados genéricos sem pressupor estrutura de usuário proprietária.
  - Validação de entrada: Integração com bibliotecas de esquema (ex: Zod) via contratos de validação puros, separando a lógica de validação do transporte HTTP.
  - Sanitização e Redação: Remoção de dados sensíveis (senhas, tokens, cookies, chaves de API) de cargas de log com tratamento de referências circulares.

### 3.5 Infrastructure Security
- **Responsabilidade:** Módulo especializado na avaliação de postura de segurança e hardening do ambiente hospedeiro:
  - Avaliação de conformidade com a `SecurityBaseline` (SSH, UFW/Iptables, Kernel `sysctl`, Pacotes vulneráveis, Docker daemon, Serviços systemd).
  - Emissão de `InfrastructureFinding` com classificação de severidade, evidência e recomendação.
  - Operação padrão em modo estritamente **READ-ONLY** (`AUDIT`).

### 3.6 Contracts Layer
- **Responsabilidade:** Conjunto formal de interfaces tipadas que desacoplam os consumidores e o Core das implementações concretas de adaptadores.
- Não contém lógica executável; apenas validação de formato e garantias contratuais.

### 3.7 Adapters Layer
- **Responsabilidade:** Conectores com o mundo externo:
  - HTTP Adapters: Express, Fastify, middlewares de rota.
  - Storage Adapters: PostgreSQL, Redis, Memory Stores.
  - Host Adapters: Coletores Linux (Ubuntu, Debian), inspetores de systemd, Docker CLI/Socket.

### 3.8 Remediation Engine
- **Responsabilidade:** Planejamento e execução controlada de medidas corretivas de infraestrutura.
- Opera em três estágios explícitos: `AUDIT` (somente leitura), `PLAN` (geração de diff e plano detalhado) e `APPLY` (aplicação mediante token de aprovação explícito, com verificação de segurança, backup e capacidade de reversão).

---

## 4. FLUXO DE EXECUÇÃO: APLICAÇÃO VS. INFRAESTRUTURA

### 4.1 Fluxo de Aplicação (Application Security Flow)
```text
Requisição Externa
       │
       ▼
[Transport Adapter: Express Middleware]
       │  (Extrai payload genérico: body, headers, ip)
       ▼
[Core Validation / Runtime Guard]
       │  (PromptGuard / RateLimiter / Schema Parse)
       ├───► Se Violação: Emite SecurityEvent ──► Redaction ──► AuditSink
       │                  Retorna SecurityResult(blocked: true, code)
       ▼
Se Aprovado:
Enriquece contexto (traceId) ──► Executa Handler da Aplicação
```

### 4.2 Fluxo de Infraestrutura (Infrastructure Remediation Flow)
```text
Comando CLI / Disparador Administrativo
       │
       ▼
[ShadowSec Host Adapter (Read-Only Collectors)]
       │  (Coleta estado real: SSH, Firewall, Docker, Sysctl)
       ▼
[Baseline Evaluator]
       │  (Compara Actual State vs. SecurityBaseline)
       ▼
[Findings Aggregator & Risk Assessor]
       │  (Gera lista de InfrastructureFindings)
       ▼
[Modo Operacional]
       ├───► MODO AUDIT (Default): Emite Relatório de Auditoria (stdout / JSON)
       │
       ├───► MODO PLAN: Gera RemediationPlan (Ações, Riscos, Rollback, Diff)
       │
       └───► MODO APPLY (Exige Aprovação Explícita):
                 │
                 ▼
             [Pre-Remediation Safety Check] (Ex: conectividade SSH garantida)
                 │
                 ▼
             [Snapshot & Backup] (Arquivos originais e tabelas salvas)
                 │
                 ▼
             [Idempotent Action Execution] (Executa ação via Allowlist estrita)
                 │
                 ▼
             [Post-Remediation Verification] (Audita se o estado desejado foi alcançado)
                 │
                 ▼
             Se Falha: [Rollback Strategy Triggered]
```

---

## 5. REGRAS DE ISOLAMENTO E LIMITES ARQUITETURAIS

1. **O Core nunca importa Adapters:** Uma classe ou utilitário do `src/core` jamais deve conter `require('../adapters/...')` ou `require('express')`.
2. **O Core nunca emite comandos de shell:** Funções como `child_process.exec` ou `child_process.spawn` são estritamente proibidas no Core. A execução de comandos do sistema operacional é prerrogativa exclusiva e vigiada de `HostAdapters` regulados por `CommandPolicy`.
3. **Erros são sempre tipados e estruturados:** Qualquer falha na camada de segurança produz uma instância de `SecurityError` contendo código padronizado, severidade e rastreabilidade, sem expor stack traces sensíveis a clientes externos.
4. **Comportamento Fail-Closed:** Em caso de falha catastrófica interna em validadores, chaves corrompidas ou barramentos inoperantes, o sistema bloqueia o acesso sensível em vez de permitir a passagem irrestrita (*never fail-open on authorization or encryption*).

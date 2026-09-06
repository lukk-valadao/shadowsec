# SHADOWSEC — ESPECIFICAÇÃO FORMAL DE CONTRATOS
## Camada de Contratos Abstratos, Tipos Fundamentais e Invariantes de Interface

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Especificação Contratual / Normativa  
**Data:** 2026-09-05  

---

## 1. VISÃO GERAL DA CAMADA DE CONTRATOS (`contracts/`)

A camada `contracts/` estabelece os tipos de dados, interfaces e garantias operacionais que desacoplam o **Core** do ShadowSec de qualquer implementação de transporte, persistência, infraestrutura ou aplicação hospedeira.

### Regras Gerais dos Contratos:
- **Zero Lógica Concreta:** Contratos contêm apenas definições de esquemas de dados, validação de tipos de dados estruturados e classes base de erro.
- **Imutabilidade Estrutural:** Objetos que trafegam entre fronteiras de subsistemas (eventos, findings, planos) devem ser tratados como imutáveis (*read-only payloads*).
- **Agnósticos de Protocolo:** Nenhum contrato depende de objetos de runtime como `http.IncomingMessage`, `express.Request`, `pg.Pool` ou `dockerode.Container`.

---

## 2. ESPECIFICAÇÃO DETALHADA DOS CONTRATOS

---

### 2.1 `SecurityEvent`

1. **Finalidade:** Representar um fato atômico e imutável de relevância de segurança ocorrido no sistema (aplicação ou infraestrutura).
2. **Responsabilidade:** Garantir rastreabilidade, padronização temporal, correlação por traceId e categorização de severidade.
3. **Entradas (Schema dos Campos):**
   - `id`: `string` (UUID v4 obrigatório gerado no momento da emissão).
   - `type`: `string` (identificador em caixa alta, ex: `'PROMPT_BLOCKED'`, `'AUTH_FAILED'`, `'SSH_ROOT_DETECTED'`).
   - `severity`: `'info' | 'low' | 'medium' | 'high' | 'critical'`.
   - `source`: `string` (subsistema emissor, ex: `'PromptGuard'`, `'JwtAuth'`, `'SshAudit'`).
   - `traceId`: `string` (identificador único para correlação de requisição/operação).
   - `timestamp`: `string` (ISO-8601 UTC).
   - `metadata`: `Record<string, unknown>` (informações contextuais já redigidas).
4. **Saídas:** Instância imutável ou payload JSON validado.
5. **Invariantes:**
   - O campo `id` nunca é nulo e não pode ser alterado após a emissão.
   - O campo `metadata` **nunca deve conter dados em texto puro que violem a política de redaction**.
   - O `timestamp` deve ser gerado pelo emissor ou pelo barramento no instante exato da serialização.
6. **Dependências Permitidas:** Zero dependências externas (apenas módulo `crypto` nativo para UUID).
7. **Quem pode implementá-lo / gerá-lo:** Security Core, Security Runtime, Infrastructure Collectors, Adapters.
8. **Quem NÃO pode conhecê-lo:** Clientes HTTP externos finais (dados internos de telemetria não devem ser vazados para clientes não autenticados).

---

### 2.2 `SecurityContext`

1. **Finalidade:** Encapsular a identidade de segurança, autorizações e limites de uma operação em andamento.
2. **Responsabilidade:** Fornecer aos interceptadores e módulos acesso seguro às credenciais validadas e tenant context.
3. **Entradas:**
   - `subjectId`: `string | null` (identificador do ator/usuário ou serviço).
   - `roles`: `string[]` (perfis de acesso).
   - `permissions`: `string[]` (ações granulares permitidas).
   - `tenantId`: `string | null` (isolamento multi-inquilino, se aplicável).
   - `traceId`: `string` (identificador de correlação).
   - `authenticated`: `boolean`.
   - `attributes`: `Record<string, unknown>` (atributos adicionais validados).
4. **Saídas:** Estrutura legível por middlewares e regras de autorização.
5. **Invariantes:**
   - Se `authenticated === false`, `subjectId` deve ser nulo ou explicitamente marcado como `'anonymous'`.
   - Modificações de contexto devem gerar uma nova instância ou cópia congelada (`Object.freeze`).
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Auth Modules, Context Factory, Adapters HTTP.
8. **Quem NÃO pode conhecê-lo:** Coletores de baixo nível de infraestrutura (VPS Checkers não dependem de contexto de sessão de usuário).

---

### 2.3 `SecurityResult`

1. **Finalidade:** Padronizar o resultado de qualquer operação de avaliação ou proteção de segurança.
2. **Responsabilidade:** Indicar categoricamente se uma ação foi permitida, bloqueada ou sinalizada para revisão, detalhando os motivos.
3. **Entradas:**
   - `allowed`: `boolean`.
   - `riskLevel`: `number` (escala inteira de 0 a 100).
   - `reasons`: `string[]` (códigos padronizados, ex: `['EXCEEDS_TOKEN_LIMIT', 'SQLI_PATTERN']`).
   - `code`: `string | null` (código primário de erro ou status).
   - `details`: `Record<string, unknown>`.
   - `sanitized`: `unknown` (dado de saída limpo e sanitizado, se aplicável).
4. **Saídas:** Resposta estruturada para a camada de aplicação ou middleware.
5. **Invariantes:**
   - Se `allowed === false`, `reasons` não pode ser um array vazio.
   - `riskLevel` deve estar rigidamente no intervalo `[0, 100]`.
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Runtime Guards (PromptGuard, RateLimit, AnomalyScorer), Validators.
8. **Quem NÃO pode conhecê-lo:** Mecanismos de armazenamento físico de banco de dados.

---

### 2.4 `SecurityError`

1. **Finalidade:** Representar falhas na camada de segurança com diferenciação semântica de erros operacionais comuns.
2. **Responsabilidade:** Padronizar mensagens, códigos de erro internos e garantir que informações de infraestrutura sensível não vazem na mensagem exposta.
3. **Entradas:**
   - `message`: `string` (descrição segura e amigável).
   - `code`: `string` (código alfanumérico padronizado, ex: `'SHS_TOKEN_EXPIRED'`, `'SHS_POLICY_VIOLATION'`).
   - `statusCode`: `number` (sugestão de status HTTP, default `400` ou `403`).
   - `severity`: `'low' | 'medium' | 'high' | 'critical'`.
   - `details`: `Record<string, unknown>`.
   - `cause`: `Error | null` (erro original envelopado, mantido estritamente privado).
4. **Saídas:** Instância extensora de `Error`.
5. **Invariantes:**
   - O `cause` original **nunca deve ser serializado diretamente para a resposta da API**.
   - O código `code` deve ser prefixado por `SHS_` para identificação inequívoca na telemetria.
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Todos os módulos do ShadowSec.
8. **Quem NÃO pode conhecê-lo:** Não há restrição (é o tipo base de exceção do sistema).

---

### 2.5 `Policy`

1. **Finalidade:** Definir a postura de segurança desejada e as regras ativas do sistema.
2. **Responsabilidade:** Servir como fonte de verdade (*Source of Truth*) para limites de execução, algoritmos aceitos e modos operacionais.
3. **Entradas:**
   - `mode`: `'default' | 'strict' | 'custom'`.
   - `auth`: `{ jwtExpiresIn: string, minimumSecretLength: number, requireRbac: boolean }`.
   - `validation`: `{ rejectUnknownCriticalFields: boolean, maxBodySize: string }`.
   - `promptguard`: `{ enabled: boolean, blockRiskLevel: number, maxTokens: number }`.
   - `audit`: `{ enabled: boolean, logSecurityEvents: boolean, requireTraceId: boolean }`.
   - `infrastructure`: `{ allowRootSsh: boolean, requireFirewall: boolean, allowedOpenPorts: number[] }`.
4. **Saídas:** Objeto imutável de política compilado e validado.
5. **Invariantes:**
   - Uma vez instanciada, a política é imutável em tempo de execução.
   - Políticas restritas (`strict`) não podem permitir regras menos seguras do que a política padrão (`default`).
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Policy Engine, Config Module.
8. **Quem NÃO pode conhecê-lo:** Dados de entrada externos não confiáveis.

---

### 2.6 `AuditSink`

1. **Finalidade:** Interface para envio de eventos de auditoria e segurança para destinos físicos de persistência ou telemetria.
2. **Responsabilidade:** Gravar ou encaminhar eventos redigidos sem bloquear o fluxo principal da aplicação de forma destrutiva.
3. **Entradas:**
   - `write(event: SecurityEvent): Promise<void> | void`.
4. **Saídas:** Confirmação de gravação ou tratamento de erro assíncrono.
5. **Invariantes:**
   - O sink só aceita instâncias válidas de `SecurityEvent` previamente serializadas e redigidas.
   - Falhas no sink de auditoria devem acionar fallback local sem travar o processamento da aplicação, a menos que configurado em modo estrito de não-repúdio.
6. **Dependências Permitidas:** Zero no contrato. A implementação concreta pode depender de streams, drivers de banco, sockets, etc.
7. **Quem pode implementá-lo:** Adapters (ConsoleSink, FileStreamSink, SyslogSink, ElasticSink).
8. **Quem NÃO pode conhecê-lo:** Regras de negócio da aplicação consumidora.

---

### 2.7 `EventStore`

1. **Finalidade:** Armazenar, paginar e sumarizar o histórico de eventos de segurança.
2. **Responsabilidade:** Fornecer consultas analíticas sobre incidentes, alertas recentes e métricas por severidade.
3. **Entradas:**
   - `append(event: SecurityEvent): Promise<SecurityEvent>`.
   - `list(options: { limit?: number, offset?: number, severity?: string }): Promise<SecurityEvent[]>`.
   - `summary(): Promise<{ total: number, last24h: number, bySeverity: Record<string, number> }>`.
4. **Saídas:** Dados históricos padronizados.
5. **Invariantes:**
   - Operações de leitura respeitam rigorosamente limites máximos de paginação (ex: máximo 500 registros por query) para prevenir esgotamento de memória.
6. **Dependências Permitidas:** Contrato agnóstico.
7. **Quem pode implementá-lo:** Adapters de persistência (MemoryEventStore, PostgresEventStore, SQLiteEventStore).
8. **Quem NÃO pode conhecê-lo:** Security Core (o Core apenas emite para o barramento; persistência pertence aos Adapters).

---

### 2.8 `RateLimitStore`

1. **Finalidade:** Abstrair o armazenamento de contadores de taxa para controle de frequência de chamadas.
2. **Responsabilidade:** Incrementar contadores, checar limites e expirar registros de forma atômica.
3. **Entradas:**
   - `increment(key: string, windowMs: number): Promise<{ count: number, resetAt: number }>`.
   - `reset(key: string): Promise<void>`.
4. **Saídas:** Estado numérico atômico para decisão de rate limiting.
5. **Invariantes:**
   - **Toda chave armazenada DEVE possuir TTL (Time To Live).**
   - Implementações em memória devem possuir limite de capacidade (LRU / Max Size) com desalocação automática sob pressão para mitigar DoS por OOM.
6. **Dependências Permitidas:** Nenhuma no contrato.
7. **Quem pode implementá-lo:** Adapters (MemoryRateLimitStore com LRU, RedisRateLimitStore).
8. **Quem NÃO pode conhecê-lo:** O consumidor final da API.

---

### 2.9 `SecretProvider`

1. **Finalidade:** Fornecer segredos criptográficos (chaves simétricas, segredos JWT) sem acoplamento a arquivos de ambiente específicos.
2. **Responsabilidade:** Entregar segredos em memória sob demanda a partir de fontes seguras.
3. **Entradas:**
   - `getSecret(name: string): Promise<string | Buffer> | (string | Buffer)`.
4. **Saídas:** Chave ou segredo validado com tamanho mínimo obrigatório.
5. **Invariantes:**
   - Chaves simétricas para AES-256 devem possuir rigorosamente 32 bytes (256 bits).
   - Segredos não devem ser mantidos em variáveis globais inspecionáveis em dumps de memória não controlados.
6. **Dependências Permitidas:** Nenhuma no contrato. Implementações podem usar `process.env`, AWS Secrets Manager, HashiCorp Vault.
7. **Quem pode implementá-lo:** Adapters de Segredos, Config Layer.
8. **Quem NÃO pode conhecê-lo:** Audit Logs, Serializers, Telemetria pública.

---

### 2.10 `RequestContext`

1. **Finalidade:** Abstração agnóstica de requisições recebidas (HTTP, Webhooks, Mensagens de Chat).
2. **Responsabilidade:** Uniformizar o acesso a cabeçalhos, corpo, parâmetros e endereço de origem.
3. **Entradas:**
   - `method`: `string` (ex: `'POST'`, `'GET'`, `'MESSAGE'`).
   - `path`: `string`.
   - `headers`: `Record<string, string | string[]>`.
   - `ip`: `string`.
   - `body`: `unknown`.
   - `query`: `Record<string, unknown>`.
   - `params`: `Record<string, unknown>`.
4. **Saídas:** Dados puros desacoplados de qualquer framework HTTP.
5. **Invariantes:**
   - Os dados contidos são tratados como **não confiáveis (*untrusted*)** até passarem pelos validadores e sanitizadores do ShadowSec.
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Adapters (ExpressAdapter, FastifyAdapter, WhatsAppAdapter).
8. **Quem NÃO pode conhecê-lo:** Security Core interno (o Core valida primitivas extraídas; não consome RequestContext integral).

---

### 2.11 `InfrastructureCheck`

1. **Finalidade:** Definir uma inspeção atômica e declarativa sobre a postura de segurança da infraestrutura.
2. **Responsabilidade:** Executar leitura estritamente **READ-ONLY** de uma configuração de sistema e reportar conformidade.
3. **Entradas:**
   - `id`: `string` (ex: `'ssh-root-login-disabled'`).
   - `category`: `'os' | 'ssh' | 'firewall' | 'docker' | 'kernel' | 'services' | 'logs'`.
   - `severity`: `'info' | 'low' | 'medium' | 'high' | 'critical'`.
   - `execute(context: HostInspectionContext): Promise<InfrastructureFinding | null>`.
4. **Saídas:** `InfrastructureFinding` caso haja não-conformidade, ou `null` se aprovado.
5. **Invariantes:**
   - A execução de um `InfrastructureCheck` **NUNCA deve alterar o estado do sistema**.
   - Qualquer erro inesperado durante a checagem deve gerar um finding de categoria `'internal_check_error'` sem quebrar o ciclo de auditoria.
6. **Dependências Permitidas:** Host Collector Interfaces.
7. **Quem pode implementá-lo:** Módulos de checagem do subsistema `infrastructure/checks/`.
8. **Quem NÃO pode conhecê-lo:** Aplicações consumidoras de alto nível (APIs de negócio).

---

### 2.12 `InfrastructureFinding`

1. **Finalidade:** Estrutura de dados formal representando uma vulnerabilidade, desvio de baseline ou fraqueza detectada no ambiente.
2. **Responsabilidade:** Fornecer relatório completo e acionável com evidências, impactos e remediação recomendada.
3. **Entradas (Campos Obrigatórios):**
   - `id`: `string` (identificador único da descoberta).
   - `checkId`: `string` (identificador da regra avaliada).
   - `category`: `'os' | 'ssh' | 'firewall' | 'docker' | 'kernel' | 'services' | 'logs'`.
   - `severity`: `'info' | 'low' | 'medium' | 'high' | 'critical'`.
   - `confidence`: `'low' | 'medium' | 'high'`.
   - `title`: `string`.
   - `description`: `string`.
   - `evidence`: `string` (trecho do arquivo de configuração, porta aberta ou saída de comando auditada).
   - `expected`: `string` (estado esperado pela baseline).
   - `actual`: `string` (estado observado no host).
   - `impact`: `string` (risco operacional ou de segurança).
   - `recommendation`: `string` (passos conceituais de resolução).
   - `remediationActionId`: `string | null` (ação de correção associada, se houver).
   - `reversible`: `boolean`.
   - `requiresApproval`: `boolean` (sempre `true` para correções com impacto de serviço).
4. **Saídas:** Payload padronizado para relatórios, dashboards e planejamento de remediação.
5. **Invariantes:**
   - O campo `evidence` não pode conter credenciais de usuários em texto puro (deve passar por redaction).
   - Se `severity === 'critical'`, `requiresApproval` deve ser categoricamente `true`.
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Infrastructure Checks, Anomaly Analyzers.
8. **Quem NÃO pode conhecê-lo:** Clientes externos sem privilégio administrativo.

---

### 2.13 `RemediationPlan`

1. **Finalidade:** Conjunto ordenado de ações propostas para mitigar um conjunto de `InfrastructureFindings`.
2. **Responsabilidade:** Apresentar formalmente o "diff" do sistema antes de qualquer execução, permitindo auditoria prévia por humanos.
3. **Entradas:**
   - `planId`: `string` (UUID v4).
   - `generatedAt`: `string` (ISO-8601).
   - `baselineVersion`: `string`.
   - `actions`: `RemediationAction[]`.
   - `estimatedRisk`: `'low' | 'medium' | 'high'`.
   - `approvalRequired`: `boolean` (sempre `true`).
   - `approvedBy`: `string | null`.
   - `approvedAt`: `string | null`.
   - `diffPreview`: `string` (exibição textual das alterações planejadas).
4. **Saídas:** Plano estruturado e serializável para revisão.
5. **Invariantes:**
   - Nenhum plano pode ser executado sem que `approvedBy` e `approvedAt` estejam explicitamente preenchidos por um mecanismo de aprovação autorizado.
   - A ordem das `actions` no array deve respeitar grafo de dependências (ex: validar conectividade antes de fechar firewall).
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Remediation Engine.
8. **Quem NÃO pode conhecê-lo:** Agentes não administrativos.

---

### 2.14 `RemediationAction`

1. **Finalidade:** Uma operação atômica de correção em um item de configuração específico do host.
2. **Responsabilidade:** Definir o comando ou alteração, a estratégia de rollback e o teste de verificação.
3. **Entradas:**
   - `actionId`: `string`.
   - `findingId`: `string`.
   - `title`: `string`.
   - `command`: `CommandRequest`.
   - `reversible`: `boolean`.
   - `rollbackStrategy`: `{ command: CommandRequest, type: 'restore_snapshot' | 'reverse_command' } | null`.
   - `backupRequired`: `boolean`.
   - `verifyCheck`: `InfrastructureCheck`.
   - `riskLevel`: `'low' | 'medium' | 'high'`.
4. **Saídas:** Ação validada pronta para agendamento.
5. **Invariantes:**
   - **Toda ação DEVE ser estritamente idempotente.** Executá-la uma ou dez vezes deve resultar exatamente no mesmo estado final.
   - Se `reversible === true`, `rollbackStrategy` é obrigatório.
6. **Dependências Permitidas:** `CommandRequest`.
7. **Quem pode implementá-lo:** Remediation Action Factories.
8. **Quem NÃO pode conhecê-lo:** Clientes externos não autenticados.

---

### 2.15 `InfrastructureSnapshot`

1. **Finalidade:** Ponto de restauração de segurança antes da aplicação de remediações.
2. **Responsabilidade:** Salvar estado de arquivos críticos de configuração (`/etc/ssh/sshd_config`, `/etc/sysctl.d/`, etc.) antes de qualquer alteração.
3. **Entradas:**
   - `snapshotId`: `string`.
   - `createdAt`: `string`.
   - `targetFiles`: `{ path: string, contentHash: string, backupPath: string, permissions: number }[]`.
4. **Saídas:** Ponto de restauração assinado e versionado em diretório de segurança isolado.
5. **Invariantes:**
   - Snapshots devem ser criados em diretório seguro com permissões `0700` restritas ao usuário administrativo.
   - Não grava chaves privadas ou senhas desprotegidas no backup.
6. **Dependências Permitidas:** File System Seguro.
7. **Quem pode implementá-lo:** Snapshot Service do Host Adapter.
8. **Quem NÃO pode conhecê-lo:** Processos de aplicação sem privilégio de root/administrador.

---

### 2.16 `SecurityBaseline`

1. **Finalidade:** Especificação formal do estado seguro esperado para cada subsistema do host.
2. **Responsabilidade:** Parâmetro comparativo para detecção de deriva de configuração (*configuration drift*).
3. **Entradas:**
   - `name`: `string` (ex: `'shadowsec-vps-baseline'`).
   - `version`: `string`.
   - `rules`: `{ checkId: string, expectedValue: unknown, severity: string }[]`.
4. **Saídas:** Especificação estruturada de conformidade.
5. **Invariantes:**
   - Arquivo versionado e imutável durante o ciclo de inspeção.
6. **Dependências Permitidas:** Nenhuma.
7. **Quem pode implementá-lo:** Security Baseline Registry.
8. **Quem NÃO pode conhecê-lo:** Código de aplicação web.

---

### 2.17 `CommandRequest`, `CommandPolicy`, `CommandResult`, `CommandExecutor`

1. **Finalidade:** Delimitar rigidamente a fronteira de execução de comandos do sistema operacional no host.
2. **Responsabilidade:** Impedir injeção de comandos de shell, limitar binários permitidos e auditar cada execução.
3. **Definições de Contrato:**
   - **`CommandRequest`:**
     - `binary`: `string` (caminho absoluto do binário, ex: `'/usr/sbin/ufw'`).
     - `args`: `string[]` (argumentos separados, nunca string de shell concatenada).
     - `timeoutMs`: `number` (padrão máximo de 10.000 ms).
     - `env`: `Record<string, string>` (ambiente limpo e explícito).
   - **`CommandPolicy`:**
     - `allowedBinaries`: `string[]` (lista estrita de binários permitidos).
     - `allowShell`: `false` (invariante: **nunca invocar através de `/bin/sh -c`**).
     - `maxExecutionTimeMs`: `number`.
   - **`CommandResult`:**
     - `exitCode`: `number`.
     - `stdout`: `string`.
     - `stderr`: `string`.
     - `executionTimeMs`: `number`.
     - `timedOut`: `boolean`.
   - **`CommandExecutor`:**
     - Interface: `execute(request: CommandRequest, policy: CommandPolicy): Promise<CommandResult>`.
4. **Invariantes:**
   - Argumentos são passados diretamente para chamadas do tipo `execFile` sem interpolação de shell.
   - Qualquer binário fora da allowlist da `CommandPolicy` resulta em rejeição imediata com `SecurityError('SHS_COMMAND_REJECTED')`.
5. **Dependências Permitidas:** Nativas do Node.js (`child_process.execFile`).
6. **Quem pode implementá-lo:** Host Adapter Executor.
7. **Quem NÃO pode conhecê-lo:** Security Core, Application Logic, Web Middlewares.

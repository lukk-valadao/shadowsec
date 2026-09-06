# SHADOWSEC — MODELO DE SEGURANÇA E CONFIANÇA
## Princípios de Autoproteção, Fronteiras de Confiança, Portão de Aprovação e Garantias Operacionais

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Normativo / Arquitetura de Defesa  
**Data:** 2026-09-05  

---

## 1. REGRA FUNDAMENTAL DE AUTOPROTEÇÃO

> **"Um sistema de segurança não pode se tornar ele próprio o maior risco do ambiente."**

Qualquer automação de segurança que possua privilégios administrativos para alterar configurações de sistema pode causar indisponibilidade em massa, bloqueio de acessos legítimos ou introduzir vetores de execução remota de código caso seja mal desenhada.

Por essa razão, o ShadowSec estabelece limites arquiteturais invioláveis para sua própria operação:
- Não executa comandos de shell arbitrários.
- Não aceita argumentos de remediação originados de requisições de clientes externos sem validação e assinatura criptográfica.
- Não altera regras de acesso administrativo sem testes prévios de sobrevivência da conexão.
- Não opera como agente destrutivo de dados.

---

## 2. FRONTEIRAS DE CONFIANÇA (TRUST BOUNDARIES)

```text
[ EXTERNAL WORLD / UNTRUSTED CLIENTS ]
     │ (HTTP Requests, Webhooks, Chat Messages)
     ▼  [FRONTEIRA 1: Validação, Sanitização e Rate Limiting]
[ APPLICATION RUNTIME ]
     │ (Código de negócio da aplicação consumidora)
     ▼  [FRONTEIRA 2: Contratos Agnósticos do ShadowSec Core]
[ SHADOWSEC CORE ]
     │ (Primitivas Puras, Avaliação de Políticas, Emissão de Eventos)
     ▼  [FRONTEIRA 3: Portão de Aprovação e Políticas de Comando]
[ SHADOWSEC HOST ADAPTERS ]
     │ (Coletores Read-Only e Executores Auditados com Allowlist)
     ▼  [FRONTEIRA 4: Sistema Operacional e Kernel]
[ HOST / VPS / HARDWARE / DOCKER DAEMON ]
```

### 2.1 Fronteira 1: Entrada Externa -> Aplicação
- **Nível de Confiança:** Zero (Completamente Não Confiável).
- **Mecanismos de Defesa:** `PromptGuard` (análise de injeção em LLMs), `RateLimiter` (bloqueio de abusos com buckets em memória protegida), `InputValidator` (validação estrita de esquemas).
- **Invariante:** Cargas não validadas nunca atingem a lógica de negócios da aplicação.

### 2.2 Fronteira 2: Aplicação -> ShadowSec Core
- **Nível de Confiança:** Semi-confiável (a aplicação pode conter erros de programação ou dependências vulneráveis).
- **Mecanismos de Defesa:** Isolamento de estado, validação de argumentos nos construtores do ShadowSec, redação obrigatória de segredos antes do envio para qualquer sink.
- **Invariante:** A aplicação não pode corromper as primitivas de criptografia ou desativar políticas internas sem instanciar nova configuração explícita.

### 2.3 Fronteira 3: ShadowSec Core -> Host Adapters
- **Nível de Confiança:** Confiável, porém rigorosamente restrito por políticas.
- **Mecanismos de Defesa:** Separação entre inspeção (read-only) e remediação (write-enabled). Exigência do **Approval Gate** para qualquer operação de escrita.
- **Invariante:** O Core nunca chama `exec` ou invoca binários diretamente. O controle passa pelo `CommandExecutor` com allowlist estrita.

### 2.4 Fronteira 4: Host Adapters -> Sistema Operacional
- **Nível de Confiança:** Ambiente de execução com privilégios limitados ou controlados via `sudo` restrito.
- **Mecanismos de Defesa:** Execução sem interpolação de shell (`execFile` com array de argumentos), timeouts obrigatórios e criação prévia de `InfrastructureSnapshot`.

---

## 3. O PRINCÍPIO DO FAIL-SAFE E FAIL-CLOSED

> **"É preferível não corrigir uma configuração do que aplicar automaticamente uma correção potencialmente destrutiva."**

### 3.1 Tratamento em Aplicação (Application Fail-Closed)
- Se a validação de token JWT falhar por qualquer motivo (chave ausente, corrupção, expiração): o acesso é categoricamente **rejeitado** (HTTP 401/403).
- Se a rotina de descriptografia simétrica (`Aes256Gcm.decryptString`) receber um dado adulterado ou com tag inválida: o sistema lança `SecurityError` e interrompe o fluxo. **Nunca passa dado em texto puro (*fail-open*)**.
- Se o validador de esquema encontrar falhas: a requisição é barrada imediatamente (HTTP 400).

### 3.2 Tratamento em Infraestrutura (Infrastructure Fail-Safe)
- Nenhuma remediação é aplicada se qualquer um dos passos preliminares (*pre-checks*) falhar.
- Se a verificação pós-remediação (*verify-check*) não confirmar o estado seguro esperado: o sistema executa o `rollback` automático para o `InfrastructureSnapshot` gravado.
- Se a checagem de regras de firewall detectar risco de bloqueio da porta do SSH ativo da sessão atual: a operação é cancelada e o administrador é notificado.

---

## 4. O PORTÃO DE APROVAÇÃO (APPROVAL GATE)

Para garantir segurança operacional e previsibilidade, todas as capacidades de infraestrutura do ShadowSec operam sob uma máquina de estados com três modos rigorosos:

```text
       ┌───────────┐
       │   AUDIT   │  (Modo Padrão — Estritamente Read-Only)
       └─────┬─────┘
             │  Gera findings e discrepâncias com a Baseline
             ▼
       ┌───────────┐
       │   PLAN    │  (Modo de Planejamento — Simulação e Geração de Diff)
       └─────┬─────┘
             │  Requer Autorização Explícita Humana / Chave Administrativa
             ▼
       ┌───────────┐
       │   APPLY   │  (Modo de Execução — Snapshots, Allowlist, Verificação e Audit)
       └───────────┘
```

1. **Modo `AUDIT` (Default):**
   - Executa exclusivamente coletores de leitura (`read-only`).
   - Avalia a conformidade dos subsistemas contra a `SecurityBaseline`.
   - Gera e exibe a lista de `InfrastructureFindings`.
   - **Garantia:** Zero alterações em arquivos, portas ou processos.

2. **Modo `PLAN`:**
   - Analisa as findings detectadas e compila um `RemediationPlan`.
   - Gera um preview legível por humanos das alterações propostas (*diff preview*).
   - Avalia o nível de risco de cada ação e mapeia sua reversibilidade.
   - **Garantia:** O plano é gerado em memória/arquivo para revisão; nenhum comando de modificação é disparado.

3. **Modo `APPLY`:**
   - **Exclusivamente executado mediante aprovação explícita** (ex: flag `--approve <plan-id>` ou token assinado).
   - Executa o checklist de segurança prévia (*Safety Check*).
   - Registra o ponto de restauração (*Snapshot*).
   - Executa a remediação através da allowlist do `CommandExecutor`.
   - Executa verificação pós-aplicação e registra auditoria detalhada.

---

## 5. REVERSIBILIDADE E IDEMPOTÊNCIA

### 5.1 Idempotência Operacional
Toda ação de remediação deve satisfazer formalmente a propriedade:
$$f(f(x)) = f(x)$$
Executar uma remediação uma vez ou repetidas vezes em sequência deve produzir exatamente o mesmo estado final no host, sem introduzir efeitos cumulativos, duplicação de linhas em arquivos de configuração ou falhas de execução.

### 5.2 Estratégia de Reversão (Rollback)
Toda ação de remediação que modifique o estado do sistema deve definir formalmente:
- Se é reversível (`reversible: true | false`).
- Estratégia de restauração (`rollbackStrategy`):
  - `restore_snapshot`: Substituição atômica do arquivo de configuração pelo arquivo de backup salvo no snapshot.
  - `reverse_command`: Comando simétrico inverso auditado (ex: fechar porta -> reabrir porta).
- Ações classificadas como irreversíveis requerem confirmação administrativa em duplo fator no modo `APPLY`.

---

## 6. CANALIZAÇÃO DE AUDITORIA E REDACTION OBRIGATÓRIA

```text
[ Qualquer Evento de Segurança / Finding ]
                   │
                   ▼
       [ Pipeline de Redaction ]
   (Identificação de Chaves Sensíveis por Regex)
   (Detecção de Ciclos com WeakSet)
   (Truncamento de Strings Gigantes)
                   │
                   ▼
         [ Serializer Seguro ]
   (Normalização de Severidade, Atribuição de TraceId)
                   │
                   ▼
           [ Audit Sink ]
(Console, Arquivo Local, EventStore, SIEM Externo)
```

### Regras de Redaction:
- Expressões de busca cobrem variações de: `authorization`, `cookie`, `token`, `secret`, `password`, `passwd`, `session`, `jwt`, `api_key`, `credential`, `private_key`.
- Valores mapeados são substituídos irreversivelmente pelo marcador `[REDACTED]`.
- Nenhuma exceção técnica ou modo de depuração (*debug mode*) tem permissão para ignorar a redação em eventos de auditoria emitidos para sinks.

---

## 7. GESTÃO E ISOLAMENTO DE SEGREDOS

1. **Agnosticismo de Provedor:** O ShadowSec não assume que variáveis de ambiente como `process.env.JWT_SECRET` estão presentes por padrão. A resolução de credenciais é delegada ao contrato `SecretProvider`.
2. **Ciclo de Vida em Memória:** Segredos fornecidos devem ser descartados ou minimizados após a inicialização das cifras.
3. **Impedimento de Dump:** O Core do ShadowSec não implementa métodos que serializem ou exponham os segredos ativos através de endpoints de telemetria ou healthcheck.

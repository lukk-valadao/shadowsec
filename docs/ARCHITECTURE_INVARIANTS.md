# SHADOWSEC — INVARIANTES ARQUITETURAIS OFICIAIS
## Regras Invioláveis, Restrições Estruturais e Leis de Engenharia do Sistema

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Lei Arquitetural / Normativo Mandatório  
**Data:** 2026-09-05  

---

## 1. NATUREZA DOS INVARIANTES

Os invariantes aqui listados representam **restrições arquiteturais absolutas**. Qualquer refatoração, módulo, adapter, contribuição de código ou integração que viole qualquer um desses invariantes será sumariamente rejeitada durante a revisão de código ou auditoria técnica.

---

## 2. LISTA FORMAL DOS 20 INVARIANTES DO SHADOWSEC

### Invariante 1 — Agnosticismo de Domínio da Aplicação
> **O Core e os módulos fundamentais do ShadowSec jamais conterão conceitos, tabelas, termos, rotas ou regras de negócio pertencentes a aplicações consumidoras específicas.**  
*(Proibido conter referências a cortes, agendamentos, clientes, leads, barbearias, loterias ou fluxos de bots).*

### Invariante 2 — Inversão do Conhecimento
> **A aplicação consumidora conhece e invoca o ShadowSec. O ShadowSec NUNCA conhece, depende ou importa a aplicação consumidora.**

### Invariante 3 — Proibição de Execução de Comandos pelo Core
> **O Core do ShadowSec nunca executa comandos de shell ou subprocessos do sistema operacional.**  
*(Chamadas como `child_process.exec` ou `child_process.spawn` são categoricamente proibidas em `src/core/`).*

### Invariante 4 — Execução de Comandos Restrita a Allowlist
> **Qualquer execução de comando no host deve passar por um `CommandExecutor` com allowlist estrita de binários, sem interpolação de shell (`allowShell: false`) e com argumentos em array tipado.**

### Invariante 5 — Isolamento de Variáveis de Ambiente
> **O Core do ShadowSec não depende diretamente de `process.env`.**  
*(Segredos, modos operacionais e chaves devem ser injetados explicitamente via configuração ou através de um `SecretProvider`).*

### Invariante 6 — Redaction Obrigatória em Toda Auditoria
> **Nenhum evento de segurança, finding ou log pode atingir um `AuditSink` sem passar previamente pela política de redaction e mascaramento de segredos.**

### Invariante 7 — Auditoria Read-Only por Padrão
> **Todas as operações de inspeção e auditoria de infraestrutura operam em modo estritamente de leitura (`read-only`) por padrão.**

### Invariante 8 — Portão de Aprovação Obrigatório para Remediação
> **Nenhuma modificação de infraestrutura ou sistema operacional pode ser aplicada automaticamente sem aprovação explícita e rastreável de um operador humano ou chave administrativa (`Approval Gate`).**

### Invariante 9 — Auditabilidade Integral de Remediações
> **Toda ação de remediação aplicada gera obrigatoriamente um `SecurityEvent` de severidade alta/crítica registrado com autor, timestamp, plano associado, saída do comando e resultado.**

### Invariante 10 — Verificação Pós-Remediação Obrigatória
> **Toda ação de remediação deve executar uma checagem de verificação (`verifyCheck`) imediatamente após a sua aplicação para comprovar que o estado seguro foi efetivamente alcançado.**

### Invariante 11 — Idempotência Absoluta em Hardening
> **Qualquer operação de hardening ou remediação deve ser idempotente:**  
> $$f(f(x)) = f(x)$$  
*(Executar a ação repetidas vezes sobre o sistema deve produzir rigorosamente o mesmo estado final sem efeitos colaterais acumulados).*

### Invariante 12 — Estratégia Obrigatória de Reversão (Rollback)
> **Nenhuma ação de modificação em arquivo crítico de sistema (ex: SSH, Firewall, sysctl) pode ser iniciada sem a geração prévia de um `InfrastructureSnapshot` e uma estratégia documentada de rollback.**

### Invariante 13 — Imutabilidade dos Contratos pelos Adapters
> **Os adaptadores (HTTP, Storage, Host) adaptam o mundo exterior aos contratos do Core; eles nunca alteram, relaxam ou redefinem as garantias e contratos fundamentais.**

### Invariante 14 — Proibição de Execução Arbitrária a Partir de Entrada Externa
> **Dados recebidos de usuários ou clientes de rede jamais podem ser utilizados para construir caminhos de binários ou argumentos de execução em remediações.**

### Invariante 15 — Comportamento Fail-Closed em Falhas Críticas
> **Em caso de erro na validação de integridade criptográfica, expiração de credenciais ou corrupção de estado interno, o ShadowSec adota comportamento estritamente `fail-closed`, bloqueando o acesso sensível em vez de permitir o fluxo.**

### Invariante 16 — Dependência Zero no Core
> **O diretório `src/core/` deve manter rigorosamente ZERO dependências externas de pacotes do ecossistema npm, utilizando apenas módulos nativos da plataforma Node.js.**

### Invariante 17 — Rate Limiting com Memória Limitada (Anti-OOM)
> **Qualquer mecanismo de rate limiting em memória deve possuir um limite máximo estrito de alocação de chaves (LRU Cache) e política de expiração ativa (TTL) para impedir esgotamento de memória e negação de serviço.**

### Invariante 18 — Proibição de Deleção Destrutiva Irrestrita
> **Nenhum utilitário do ShadowSec pode realizar chamadas destrutivas no sistema de arquivos (`fs.rmSync`, `rmdir`) fora de diretórios de sandbox explicitamente autorizados e validados contra path traversal.**

### Invariante 19 — Limites Rigorosos de Leitura de Carga (Anti-ReDoS)
> **Todos os mecanismos heurísticos baseados em expressões regulares (incluindo o `PromptGuard`) devem impor limites máximos de comprimento na entrada textual antes da avaliação para mitigar riscos de ReDoS.**

### Invariante 20 — Não-Persistência de Segredos em Texto Puro
> **Chaves criptográficas, segredos de tokens e senhas nunca devem ser persistidos em texto puro em arquivos de cache, snapshots, fixtures ou logs do sistema.**

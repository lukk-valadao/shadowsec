# SHADOWSEC — MOTOR DE REMEDIAÇÃO E HARDENING (REMEDIATION ENGINE)
## Ciclo de Vida de Correções, Portão de Aprovação, Verificações de Segurança, Idempotência e Reversibilidade

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Especificação Técnica / Normativo de Operações Críticas  
**Data:** 2026-09-05  

---

## 1. VISÃO GERAL DO MOTOR DE REMEDIAÇÃO

O **Remediation Engine** é o subsistema responsável por converter descobertas de segurança (`InfrastructureFindings`) em ações corretivas planejadas, auditáveis, seguras e reversíveis.

O ShadowSec rejeita categoricamente o modelo de "correções mágicas automáticas" executadas sem supervisão em servidores de produção. Toda remediação de infraestrutura é concebida como uma **transação de estado auditável com garantias estritas de segurança e capacidade de reversão**.

---

## 2. O PIPELINE DE 11 ETAPAS DA REMEDIAÇÃO

```text
 1. DETECT         ──► Identifica desvio em relação à SecurityBaseline (Read-Only)
       │
 2. CLASSIFY       ──► Atribui categoria técnica (SSH, Firewall, Kernel, Docker, OS)
       │
 3. ASSESS RISK    ──► Calcula severidade (INFO a CRITICAL) e impacto no serviço
       │
 4. RECOMMEND      ──► Mapeia a melhor prática e a alteração técnica necessária
       │
 5. GENERATE PLAN  ──► Compila o RemediationPlan com diff preview legível por humanos
       │
 6. APPROVAL       ──► Portão de Aprovação: Valida autorização explícita do operador
       │
 7. SAFETY CHECK   ──► Valida pré-condições (ex: garante que o SSH ativo continuará acessível)
       │
 8. BACKUP / SNAP  ──► Cria InfrastructureSnapshot com permissões 0700 dos arquivos originais
       │
 9. APPLY          ──► Executa a ação idempotente via CommandExecutor com Allowlist
       │
10. VERIFY         ──► Executa a checagem pós-remediação. Se falhar, dispara ROLLBACK imediato
       │
11. AUDIT          ──► Emite SecurityEvent contendo autor, plano, comandos e resultado
```

---

## 3. OS TRÊS MODOS OPERACIONAIS (APPROVAL GATE)

O ShadowSec implementa uma separação categórica entre inspeção e alteração:

```text
                                [ COMANDO INICIAL ]
                                         │
                 ┌───────────────────────┼───────────────────────┐
                 ▼                       ▼                       ▼
            MODO: AUDIT              MODO: PLAN             MODO: APPLY
           (Modo Padrão)          (Geração de Diff)      (Exige Aprovação)
                 │                       │                       │
                 ▼                       ▼                       ▼
          Executa passos          Executa passos          Executa passos
              1 a 4                   1 a 5                   6 a 11
                 │                       │                       │
                 ▼                       ▼                       ▼
        Exibe Relatório         Gera Plano com          Aplica no Host
         de Descobertas         Prévia das Ações         com Snapshots
        (Zero Alteração)        (Zero Alteração)         e Verificação
```

### 3.1 Modo `AUDIT` (Default)
- Ativado por padrão em qualquer invocação (`shadowsec audit` ou `shadowsec baseline`).
- Executa apenas leituras do sistema de arquivos e comandos declarados de inspeção.
- Não requer privilégios elevados de escrita.
- **Resultado:** Relatório estruturado de vulnerabilidades e desvios.

### 3.2 Modo `PLAN`
- Ativado explicitamente com o comando `shadowsec harden --plan`.
- Inspeciona o host, seleciona as ações recomendadas e compila um arquivo formal `RemediationPlan` (em formato JSON assinado ou exibição textual com diff unificado).
- Mapeia explicitamente o nível de risco e a reversibilidade de cada ação proposta.
- **Resultado:** Plano de remediação pronto para revisão humana; nenhuma modificação é feita no sistema operacional.

### 3.3 Modo `APPLY`
- Ativado **exclusivamente mediante confirmação explícita** do operador através de chave administrativa ou flag com o identificador do plano:
  ```bash
  shadowsec harden --apply --plan-id <UUID-DO-PLANO>
  ```
- Exige execução interativa com confirmação ou token de autorização criptográfico para pipelines automatizados.
- **Resultado:** Aplicação das ações, criação de snapshots de restauração e emissão de eventos de auditoria.

---

## 4. O CHECKLIST DE SEGURANÇA PRÉVIA (SAFETY CHECKS)

Antes de autorizar a execução física de qualquer alteração no host, o motor dispara verificações automatizadas de integridade para impedir indisponibilidade catastrófica:

### 4.1 Teste de Sobrevivência da Sessão SSH
- **Risco Mitigado:** Modificar `/etc/ssh/sshd_config` ou regras de firewall que resultem na desconexão imediata do administrador sem possibilidade de retorno (*Admin Lockout*).
- **Verificação Obrigatória:**
  1. Identifica o IP e a porta da conexão SSH ativa do operador (`SSH_CONNECTION` ou socket local).
  2. Valida se a porta permanecerá explicitamente permitida nas regras do firewall.
  3. Testa a sintaxe do novo arquivo de configuração antes de reiniciar o serviço (`sshd -t`). Se houver qualquer erro de sintaxe, o arquivo é rejeitado imediatamente.

### 4.2 Teste de Dependências de Serviços Críticos
- **Risco Mitigado:** Desabilitar um serviço auxiliar necessário para a operação de bancos de dados ou rotas de rede essenciais da aplicação consumidora.
- **Verificação Obrigatória:** O motor consulta a árvore de dependências (`systemctl list-dependencies`) para garantir que nenhum serviço declarado como crítico pela aplicação seja impactado.

---

## 5. PONTOS DE RESTAURAÇÃO (INFRASTRUCTURE SNAPSHOTS)

Nenhuma ação de remediação de arquivo é executada no modo `APPLY` sem a criação de um ponto de restauração atômico:

```text
/var/lib/shadowsec/snapshots/
└── snap-20260905-220000-ssh/
    ├── metadata.json          (Hash SHA-256 dos arquivos, permissões originais)
    ├── etc-ssh-sshd_config    (Cópia idêntica do arquivo antes da alteração)
    └── signature.sig          (Assinatura de integridade do snapshot)
```

- Permissões do diretório de snapshot são fixadas em `0700` restritas ao usuário root.
- O snapshot registra os hashes de integridade SHA-256 e as permissões POSIX (`chmod`, `chown`) originais.

---

## 6. PROVA DE IDEMPOTÊNCIA

Toda `RemediationAction` fornecida pelo ShadowSec deve conter comprovação de idempotência em sua implementação:
$$f(f(x)) = f(x)$$

### Diretrizes de Implementação Idempotente:
1. **Manipulação de Arquivos de Configuração:**
   - **Proibido:** Fazer append cego com `echo "config" >> /etc/arquivo`.
   - **Obrigatório:** Verificar se a linha ou diretiva exata já existe e está comentada/descomentada antes de alterar; se já estiver no estado esperado, a ação retorna imediatamente com status `'NOOP_ALREADY_COMPLIANT'`.
2. **Regras de Firewall:**
   - Adicionar uma regra de porta que já existe não deve duplicar entradas na tabela de regras (`ufw allow` nativamente gerencia regras duplicadas).
3. **Parâmetros de Sysctl:**
   - Gravar arquivos atômicos em `/etc/sysctl.d/99-shadowsec.conf` contendo as chaves consolidadas, em vez de comandos pontuais voláteis de runtime.

---

## 7. ESTRATÉGIA DE ROLLBACK E AUTORRECUPERAÇÃO

Se durante a execução da etapa 10 (**VERIFY**) a checagem comprobatória falhar, o motor de remediação aciona automaticamente a reversão:

```text
[ Execução da Ação no Modo APPLY ]
                │
                ▼
      [ Verificação Pós-Remediação ]
                │
        ┌───────┴───────┐
        ▼               ▼
     Passou          Falhou
        │               │
        │               ▼
        │     [ ROLLBACK AUTOMÁTICO ]
        │     1. Restaura arquivos do Snapshot
        │     2. Reinicia serviço se necessário
        │     3. Emite SecurityEvent de Severidade CRITICAL
        ▼
[ Sucesso: Finaliza e Registra Auditoria ]
```

### Garantia de Resgate (Failsafe Timer):
Para operações de alto risco que tocam o subsistema de rede e firewall, o ShadowSec planeja a inclusão de um temporizador de resgate (*Watchdog Timer*):
1. O firewall é aplicado com um temporizador de 60 segundos.
2. O operador precisa confirmar a continuidade da sessão antes que o timer expire.
3. Se o operador for desconectado e não confirmar, o timer reverte as regras originais automaticamente sem intervenção manual.

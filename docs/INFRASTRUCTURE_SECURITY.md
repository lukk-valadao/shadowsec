# SHADOWSEC — SEGURANÇA E AUDITORIA DE INFRAESTRUTURA & VPS
## Modelo de Inspeção de Host, Subsistemas Auditados, Baseline de Segurança e Detecção de Desvios

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Especificação Técnica / Normativo de Infraestrutura  
**Data:** 2026-09-05  

---

## 1. VISÃO GERAL E CAPACIDADE ARQUITETURAL

O subsistema de **Infrastructure Security** do ShadowSec confere à plataforma a capacidade de avaliar, auditar e planejar o endurecimento (*hardening*) do ambiente hospedeiro onde suas aplicações e serviços são executados (servidores dedicados, VPS Linux, instâncias cloud ou nós de container).

### Objetivos do Subsistema:
O ShadowSec foi projetado para responder com precisão e fundamentação técnica a cinco perguntas fundamentais do operador de infraestrutura:
1. *"Qual é o estado de segurança desta VPS?"* (Visão holística e pontuação de postura)
2. *"O que está inseguro ou vulnerável?"* (Detecção precisa de desvios da baseline)
3. *"Qual é o risco e o impacto real?"* (Classificação de severidade e evidência técnica)
4. *"Como corrigir o problema com segurança?"* (Geração de plano de remediação transparente e reversível)
5. *"Como aplicar a correção sem quebrar o ambiente?"* (Execução estritamente autorizada, validada e idempotente)

---

## 2. O CICLO DE AVALIAÇÃO CONTÍNUA DA BASELINE

O ShadowSec não atua como um script cego de comandos; ele opera sobre um modelo declarativo de **Estado Desejado vs. Estado Observado**:

```text
       ┌────────────────────────┐
       │   SECURITY BASELINE    │ (Estado Desejado — Políticas Declarativas)
       └───────────┬────────────┘
                   │
                   │               ┌────────────────────────┐
                   │               │   ACTUAL HOST STATE    │ (Estado Observado — Coletores Read-Only)
                   │               └───────────┬────────────┘
                   ▼                           ▼
       ┌────────────────────────────────────────────────────┐
       │             DIFF & EVALUATION ENGINE               │
       └────────────────────────┬───────────────────────────┘
                                │
                                ▼
       ┌────────────────────────────────────────────────────┐
       │              INFRASTRUCTURE FINDINGS               │
       │ (Evidências, Severidade, Impacto e Recomendações)  │
       └────────────────────────────────────────────────────┘
```

---

## 3. SUBSISTEMAS AUDITADOS NO HOST

A auditoria de infraestrutura é particionada em 7 domínios técnicos especializados:

### 3.1 Sistema Operacional, Pacotes e Usuários (`os`)
- **Versão e Suporte:** Verificação da versão do SO (Ubuntu LTS / Debian) e identificação de fim de ciclo de vida (*End of Life*).
- **Gerenciamento de Pacotes:** Inspeção de repositórios oficiais e detecção de atualizações pendentes de segurança via `apt-get --just-print upgrade` ou equivalente sem alteração no disco.
- **Contas de Usuários e Grupos:**
  - Identificação de contas com senhas em branco ou senhas fracas.
  - Verificação de usuários não administrativos com UID 0.
  - Varredura de arquivos sensíveis com permissões mundiais de escrita ou leitura (`/etc/passwd`, `/etc/shadow`, `/etc/sudoers`).
- **Arquivos SUID/SGID:** Mapeamento de binários anômalos com permissão de elevação de privilégios.

### 3.2 SSH Daemon (`ssh`)
- **Arquivo de Configuração Auditado:** `/etc/ssh/sshd_config` e `/etc/ssh/sshd_config.d/*.conf`.
- **Regras Inspecionadas:**
  - `PermitRootLogin`: Bloqueio estrito de login direto do usuário root (`no` ou `prohibit-password`).
  - `PasswordAuthentication`: Desativação de login por senha em prol de chaves criptográficas (`no`).
  - `PubkeyAuthentication`: Garantia de ativação (`yes`).
  - `X11Forwarding`: Desativação de encaminhamento gráfico em servidores headless (`no`).
  - `MaxAuthTries`: Limitação de tentativas de autenticação antes de desconexão (máximo 3 ou 4).
  - `AllowUsers` / `AllowGroups`: Restrição explícita de quais grupos podem acessar o host.
  - **Algoritmos Criptográficos:** Desativação de cifras obsoletas (ex: 3DES, RC4, CBC ciphers) e trocas de chaves inseguras.

### 3.3 Firewall e Rede (`firewall` e `network`)
- **Status do Firewall do Host:** Verificação da ativação de regras de firewall de borda do host (`ufw status` ou `nftables`/`iptables -L`).
- **Políticas Padrão:** Garantia de que a política de tráfego de entrada (*incoming*) seja de negação por padrão (`DEFAULT_INPUT_POLICY="DROP"`).
- **Mapeamento de Binds e Portas:**
  - Inspeção de sockets abertos via `/proc/net/tcp` ou `ss -tulpn`.
  - Verificação de **Bind Address**: detecção de serviços críticos vinculados a `0.0.0.0` (ex: Redis na 6379 ou PostgreSQL na 5432 expostos para toda a internet em vez de `127.0.0.1` ou rede Docker isolada).
- **Regras de Exposição:** Comparação entre portas abertas na máquina e portas explicitamente autorizadas pela `SecurityBaseline`.

### 3.4 Kernel e Parâmetros de Rede (`kernel`)
- **Inspeção via `sysctl`:** Leitura em `/proc/sys/` de parâmetros de proteção do kernel Linux:
  - `net.ipv4.ip_forward = 0` (impedir que o host atue como roteador de pacotes, exceto se configurado explicitamente para roteamento de containers).
  - `net.ipv4.conf.all.accept_source_route = 0` (bloqueio de roteamento de origem).
  - `net.ipv4.conf.all.accept_redirects = 0` (prevenção contra ataques de redirecionamento de rota ICMP).
  - `net.ipv4.tcp_syncookies = 1` (defesa ativa contra ataques de inundação SYN / SYN Flood DoS).
  - `net.ipv4.conf.all.rp_filter = 1` (ativação de validação de rota reversa contra IP spoofing).
  - `kernel.randomize_va_space = 2` (garantia de ASLR completo para proteção de memória contra buffer overflow).

### 3.5 Docker e Containers (`docker`)
- **Daemon Configuration:** Inspeção do arquivo `/etc/docker/daemon.json`:
  - Uso de User Namespaces (`userns-remap`) para isolamento de root dentro do container.
  - Desativação de tráfego inter-container irrestrito (`icc: false`).
  - Ativação de live-restore e limitação de logs padrão para prevenir DoS por preenchimento de disco.
- **Inspeção de Containers em Execução (via socket local isolado):**
  - Identificação de containers rodando com `--privileged`.
  - Montagem perigosa de volumes do host (ex: montagem de `/`, `/etc`, `/var/run/docker.sock`).
  - Containers rodando nativamente como usuário `root` (UID 0) sem usuário explícito no Dockerfile.
  - Verificação de Capabilities Linux excessivas concedidas ao container (`CAP_SYS_ADMIN`, `CAP_NET_ADMIN`).

### 3.6 Serviços e Systemd (`services`)
- **Serviços Ativos:** Mapeamento de unidades ativas via `systemctl list-units --type=service`.
- **Serviços Legados / Inseguros:** Detecção de daemons legados desnecessários ativos (ex: `telnet`, `rsh`, `xinetd`, `vsftpd`).
- **Serviços Habilitados no Boot:** Verificação de unidades configuradas para inicializar automaticamente e auditoria do usuário executor de cada serviço.

### 3.7 Logs e Observabilidade do Sistema (`logs`)
- **Existência de Daemons de Auditoria:** Verificação da operação do `auditd`, `systemd-journald` ou `rsyslog`.
- **Permissões de Arquivos de Log:** Auditoria de permissões em `/var/log/` (garantir que logs de autenticação `/var/log/auth.log` não sejam legíveis por usuários comuns).
- **Retenção e Rotação:** Verificação de configuração do `logrotate` para evitar que o crescimento descontrolado de logs esgote a partição raiz (`/`).
- **Sinais de Alerta:** Varredura não intrusiva de logs de autenticação para identificação de padrões maciços de ataques de força bruta ou falhas repetitivas de elevação de privilégios.

---

## 4. ESTRUTURA DO `InfrastructureFinding`

Toda anomalia ou desvio detectado é convertido em um objeto formal:

```text
{
  "id": "shs-find-2026-ssh-root-001",
  "checkId": "ssh-permit-root-login",
  "category": "ssh",
  "severity": "high",
  "confidence": "high",
  "title": "Login direto como Root habilitado via SSH",
  "description": "O daemon SSH está configurado para permitir que o usuário root realize login diretamente, aumentando a vulnerabilidade a ataques de força bruta.",
  "evidence": "/etc/ssh/sshd_config: PermitRootLogin yes",
  "expected": "PermitRootLogin no OU PermitRootLogin prohibit-password",
  "actual": "PermitRootLogin yes",
  "impact": "Se a senha ou chave do root for comprometida, o invasor obtém controle imediato e irrestrito da máquina sem necessidade de elevação de privilégios.",
  "recommendation": "Alterar a diretiva PermitRootLogin para 'no' e criar um usuário de sistema dedicado com permissões via sudo.",
  "remediationActionId": "act-ssh-disable-root-login",
  "reversible": true,
  "requiresApproval": true
}
```

### Escala Padronizada de Severidade:
- **`CRITICAL`:** Vulnerabilidade explorável que permite acesso total, execução remota de código ou vazamento massivo de chaves (ex: SSH exposto com senha vazia, socket Docker acessível publicamente).
- **`HIGH`:** Desvio grave de configuração que facilita invasão direta ou elevação de privilégios (ex: Root login habilitado no SSH, banco exposto em 0.0.0.0).
- **`MEDIUM`:** Falta de controles de defesa em profundidade (ex: Parâmetros sysctl sem proteção a SYN Flood, ausência de rate limiting, firewall desabilitado).
- **`LOW`:** Boas práticas de hardening ausentes com baixo impacto imediato (ex: Headers gráficos X11 ativos no SSH de servidor).
- **`INFO`:** Alerta informativo de conformidade ou métrica de saúde operacional.

---

## 5. ARQUITETURA DE ADAPTADORES DE INFRAESTRUTURA

O subsistema de infraestrutura utiliza o padrão de **Coletores e Adaptadores Desacoplados**:

```text
                     INFRASTRUCTURE CORE
                              │
                    [HostCollector Interface]
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
    [LinuxCollector]   [SystemdCollector]  [DockerCollector]
    (Ubuntu/Debian)    (Serviços e Boot)   (Daemon & Workloads)
          │                   │                   │
          ▼                   ▼                   ▼
    Leitura /proc,      `systemctl`         Leitura segura
    /etc/ssh, sysctl    (read-only)         do Socket local
```

- O **Core de Infraestrutura** orquestra as regras da baseline e calcula os desvios.
- Os **Coletores** realizam a inspeção física no sistema hospedeiro, encapsulando peculiaridades de distribuições Linux (ex: caminhos de arquivos do Ubuntu vs. Debian vs. Alpine).
- **Garantia de Não-Interferência:** Todos os coletores utilizam chamadas de leitura puras (`fs.promises.readFile`, `/proc/net`, `/proc/sys`). Nenhuma operação de escrita ocorre durante a fase de auditoria.

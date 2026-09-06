# SHADOWSEC — POLÍTICA DE DEPENDÊNCIAS E DIRECIONAMENTO ARQUITETURAL
## Princípio de Dependência Zero no Core, Regras de Direção, Gestão de PeerDependencies e Estratégia de Empacotamento

**Versão:** 1.0.0-foundation (Fase 0)  
**Status:** Normativo / Governança Técnica  
**Data:** 2026-09-05  

---

## 1. POLÍTICA FUNDAMENTAL DE DEPENDÊNCIAS

A robustez de um framework de segurança é diretamente proporcional à sua capacidade de operar sem introduzir vulnerabilidades de cadeia de suprimentos (*supply-chain attacks*), sobrecarga desnecessária de pacotes (*dependency bloat*) ou conflitos de versão com as aplicações consumidoras.

Por este motivo, o ShadowSec adota uma separação estrita de dependências baseada em duas regras:

### Regra 1: O Core possui ZERO dependências externas
O núcleo de segurança (`src/core/`, `src/observability/`, `src/runtime/`) deve utilizar **exclusivamente APIs nativas da plataforma Node.js** (`node:crypto`, `node:events`, `node:path`, `node:fs`).
- Não depende de bibliotecas externas de criptografia.
- Não depende de bibliotecas de validação externas para operar suas próprias garantias.
- Não depende de drivers de banco ou clientes HTTP.

### Regra 2: Adapters isolam suas próprias dependências
Os adaptadores (`src/adapters/`) podem requerer bibliotecas de terceiros necessárias para integração com frameworks ou serviços específicos (ex: `express`, `jsonwebtoken`, `zod`, `pg`, `redis`, `dockerode`).
- Essas dependências são **estritamente opcionais** para quem consome o Core.
- Elas devem ser configuradas como `peerDependencies` com carregamento sob demanda (*lazy-loading*).
- A ausência de um pacote não utilizado por um adaptador jamais deve quebrar o funcionamento dos demais subsistemas do ShadowSec.

---

## 2. DIRECIONAMENTO DE DEPENDÊNCIAS (DEPENDENCY INVERSION)

A arquitetura do ShadowSec segue o princípio de inversão de dependências (Clean Architecture / Hexagonal Architecture):

```text
       [ APLICAÇÃO CONSUMIDORA ]
                  │
                  ▼
       [ SHADOWSEC PUBLIC API ]
                  │
                  ▼
             [ CONTRACTS ]
                  │
                  ▼
           [ SECURITY CORE ]
                  ▲
                  │  (Implementa interfaces)
     [ ADAPTERS / IMPLEMENTAÇÕES ]
  (Express, Fastify, Postgres, Linux Host)
```

### Regras Estritas de Direção:
1. **O Core define o Contrato; o Adapter implementa o Contrato.**
2. O Core nunca aponta para um Adapter.
3. O Core nunca aponta para a Aplicação.
4. Os Adapters apontam para os Contratos do Core.

### 🚫 Direções Categoricamente Proibidas:
```text
CORE  ──────►  APPLICATION        (PROIBIDO: Core não conhece a aplicação)
CORE  ──────►  BARBABOT           (PROIBIDO: Violação de agnóstica de domínio)
CORE  ──────►  LOTOFACIL          (PROIBIDO: Violação de agnóstica de domínio)
CORE  ──────►  EXPRESS            (PROIBIDO: Core não depende de HTTP/Express)
CORE  ──────►  POSTGRESQL         (PROIBIDO: Core não depende de banco de dados)
CORE  ──────►  DOCKER             (PROIBIDO: Core não conhece Docker diretamente)
CORE  ──────►  VPS / SHELL        (PROIBIDO: Core não executa comandos de host)
CORE  ──────►  PROCESS.ENV        (PROIBIDO: Core recebe configuração via DI)
```

---

## 3. SANEAMENTO DOS COMPONENTES LEGADOS DE DEPENDÊNCIA

A auditoria inicial revelou um mecanismo frágil em `core/dependencies.js`:
```javascript
// CÓDIGO LEGADO AUDITADO:
function loadDependency(name) {
  const candidates = [
    name,
    path.join(__dirname, '..', '..', '..', 'api', 'node_modules', name),
    path.join(__dirname, '..', '..', '..', 'bot', 'node_modules', name),
    path.join('/', 'app', 'node_modules', name),
  ];
  // ...
}
```

### Problemas do Mecanismo Legado:
1. **Acoplamento Físico ao Monorepo de Origem:** Assume que o pacote está aninhado em `packages/shadowsec` e busca diretórios `api` e `bot` no sistema de arquivos.
2. **Incompatibilidade com Instalação npm Padrão:** Falha silenciosa ou com erro confuso quando instalado como pacote de terceiros dentro de `node_modules` de outra aplicação.
3. **Eager Loading Fatal:** O arquivo `index.js` importa arquivos que chamam `loadDependency('zod')` e `loadDependency('jsonwebtoken')` no nível raiz, quebrando o `require('@shadowsec/core')` caso o projeto cliente não tenha ambos os pacotes instalados.

### Plano de Substituição:
1. **Eliminação de `core/dependencies.js`:** O arquivo será completamente extirpado.
2. **Adoção de Resolução Padrão do Node.js:** Todo adapter resolverá suas dependências através do `require` nativo padrão do Node.js ou por Injeção de Dependência (DI) passada na fábrica de inicialização.
3. **Padrão de Lazy-Loading Protegido:**
   ```javascript
   // Exemplo do padrão seguro adotado nos adaptadores:
   function getJsonWebToken() {
     try {
       return require('jsonwebtoken');
     } catch (err) {
       throw new SecurityError(
         'O adaptador JWT do ShadowSec requer o pacote opcional "jsonwebtoken". Instale-o com: npm install jsonwebtoken',
         'SHS_MISSING_PEER_DEPENDENCY'
       );
     }
   }
   ```

---

## 4. ESTRATÉGIA DE DISTRIBUIÇÃO E SUBPATH EXPORTS

Para garantir modularidade extrema, o pacote `@shadowsec/core` utilizará o recurso nativo de **Subpath Exports** no `package.json`.

Isso permite que aplicações importem apenas o subsistema desejado, sem carregar código ou checagens de adaptadores que não utilizam:

```json
{
  "name": "@shadowsec/core",
  "version": "1.0.0",
  "description": "Domain-Agnostic Security Framework and Infrastructure Hardening Engine",
  "main": "./src/index.js",
  "exports": {
    ".": {
      "require": "./src/index.js",
      "import": "./src/index.mjs"
    },
    "./core": "./src/core/index.js",
    "./crypto": "./src/core/crypto/index.js",
    "./runtime": "./src/runtime/index.js",
    "./runtime/promptguard": "./src/runtime/promptguard/index.js",
    "./observability": "./src/observability/index.js",
    "./policies": "./src/policies/index.js",
    "./infrastructure": "./src/infrastructure/index.js",
    "./adapters/express": "./src/adapters/express/index.js",
    "./adapters/storage/postgres": "./src/adapters/storage/postgres.js",
    "./adapters/host/linux": "./src/adapters/host/linux.js"
  }
}
```

### Benefícios Deste Modelo:
- Um projeto que deseja apenas utilizar o **PromptGuard** em uma aplicação serverless pode importar `@shadowsec/core/runtime/promptguard` sem carregar middlewares Express ou validadores.
- Uma API Express pode importar `@shadowsec/core/adapters/express` e usufruir de middlewares tipados sem poluir seu grafo de dependências com ferramentas de auditoria de VPS.
- Um script de CI/CD pode importar `@shadowsec/core/infrastructure` para validar a postura de uma máquina sem carregar bibliotecas web.

---

## 5. GOVERNANÇA DE COMPATIBILIDADE DA PLATAFORMA

- **Versão Mínima da Plataforma:** Node.js `>= 18.0.0` (LTS ativo/manutenção).
- **Justificativas Técnicas:**
  - Suporte nativo à biblioteca embutida de testes (`node:test` e `node:assert/strict`).
  - Disponibilidade universal de `crypto.randomUUID()`.
  - Suporte completo a `WeakSet` e `WeakMap` estáveis para tratamento de ciclos de objetos.
  - Implementação de `fetch` nativo no ambiente global caso seja necessário emitir webhooks assíncronos.
- **Formato de Módulos:** CommonJS nativo suportado inicialmente, estruturado com interfaces limpas para compilação/distribuição dual (CJS + ESM) transparente.

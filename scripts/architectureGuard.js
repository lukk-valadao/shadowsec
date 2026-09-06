const fs = require('fs');
const path = require('path');

/**
 * Strips single-line and multi-line comments from JavaScript source code
 * to prevent false positives when searching for dependencies.
 */
function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

/**
 * Extracts module specifiers from require(...) and import statements.
 */
function extractImports(code) {
  const cleanCode = stripComments(code);
  const imports = [];

  // Match require('...') or require("...")
  const requireRegex = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let match;
  while ((match = requireRegex.exec(cleanCode)) !== null) {
    imports.push(match[1]);
  }

  // Match import ... from '...' or import '...'
  const importRegex = /\bimport\s+(?:[\w\s{},*]+from\s+)?['"]([^'"]+)['"]/g;
  while ((match = importRegex.exec(cleanCode)) !== null) {
    imports.push(match[1]);
  }

  // Match dynamic import('...')
  const dynamicImportRegex = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicImportRegex.exec(cleanCode)) !== null) {
    imports.push(match[1]);
  }

  return [...new Set(imports)];
}

/**
 * Normalizes relative paths to forward slashes relative to rootDir.
 */
function normalizeToRoot(filePath, rootDir) {
  const rel = path.relative(rootDir, filePath).replace(/\\/g, '/');
  return rel.startsWith('/') ? rel.slice(1) : rel;
}

/**
 * Validates the dependencies of a single file content against architectural boundaries.
 */
function validateFileDependencies(relPath, content, rootDir = process.cwd()) {
  const violations = [];
  const normalizedFile = relPath.replace(/\\/g, '/');
  const fileDir = path.dirname(path.resolve(rootDir, relPath));
  const importedModules = extractImports(content);

  const isCore = normalizedFile.startsWith('src/core/');
  const isContracts = normalizedFile.startsWith('src/contracts/');
  const isRuntime = normalizedFile.startsWith('src/runtime/');
  const isAdapters = normalizedFile.startsWith('src/adapters/');

  for (const rawDep of importedModules) {
    let resolvedTarget = null;

    if (rawDep.startsWith('.')) {
      const absTarget = path.resolve(fileDir, rawDep);
      resolvedTarget = normalizeToRoot(absTarget, rootDir);
    }

    // Rule 1: CORE must not import ADAPTERS
    if (isCore && resolvedTarget && (resolvedTarget.startsWith('src/adapters') || resolvedTarget.startsWith('adapters'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Core',
        rule: 'Core must not depend on Adapters.',
        expected: 'Move adapter logic or inject dependency via interfaces.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Core\nRule: Core must not depend on Adapters.\nExpected: Move adapter logic to src/adapters/ or inject dependency.`,
      });
    }

    // Rule 2: CORE must not import RUNTIME
    if (isCore && resolvedTarget && (resolvedTarget.startsWith('src/runtime') || resolvedTarget.startsWith('runtime'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Core',
        rule: 'Core must not depend on Runtime.',
        expected: 'Runtime should depend on Core, not vice-versa.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Core\nRule: Core must not depend on Runtime.\nExpected: Runtime should depend on Core, not vice-versa.`,
      });
    }

    // Rule 3: CORE must not import LEGACY
    if (isCore && resolvedTarget && (resolvedTarget.startsWith('legacy') || resolvedTarget.startsWith('src/legacy'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Core',
        rule: 'Core must not depend on legacy domain modules.',
        expected: 'Legacy components must remain in quarantine outside Core.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Core\nRule: Core must not depend on legacy domain modules.\nExpected: Legacy components must remain in quarantine outside Core.`,
      });
    }

    // Rule 4: CORE must not import Express
    if (isCore && (rawDep === 'express' || rawDep.startsWith('express/'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        layer: 'Core',
        rule: 'Core must not depend on Express.',
        expected: 'Express dependencies belong to src/adapters/express/.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep}.\nLayer: Core\nRule: Core must not depend on Express.\nExpected: Express dependencies belong to src/adapters/express/.`,
      });
    }

    // Rule 5: CORE must not import PostgreSQL
    if (isCore && (rawDep === 'pg' || rawDep === 'postgres' || rawDep.startsWith('pg/') || rawDep.startsWith('postgres/'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        layer: 'Core',
        rule: 'Core must not depend on PostgreSQL.',
        expected: 'Database persistence belongs to src/adapters/storage/postgres/.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep}.\nLayer: Core\nRule: Core must not depend on PostgreSQL.\nExpected: Database persistence belongs to src/adapters/storage/postgres/.`,
      });
    }

    // Rule 6: CORE must not import WhatsApp bot libraries
    if (isCore && (rawDep === 'whatsapp-web.js' || rawDep === 'baileys' || rawDep === '@whiskeysockets/baileys')) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        layer: 'Core',
        rule: 'Core must not depend on WhatsApp bot libraries.',
        expected: 'WhatsApp integration belongs to src/adapters/whatsapp/.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep}.\nLayer: Core\nRule: Core must not depend on WhatsApp bot libraries.\nExpected: WhatsApp integration belongs to src/adapters/whatsapp/.`,
      });
    }

    // Rule 7: CONTRACTS must not import CORE
    if (isContracts && resolvedTarget && (resolvedTarget.startsWith('src/core') || resolvedTarget.startsWith('core'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Contracts',
        rule: 'Contracts must not depend on Core implementations.',
        expected: 'Contracts are pure abstract interfaces and types.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Contracts\nRule: Contracts must not depend on Core implementations.\nExpected: Contracts are pure abstract interfaces.`,
      });
    }

    // Rule 8: CONTRACTS must not import RUNTIME
    if (isContracts && resolvedTarget && (resolvedTarget.startsWith('src/runtime') || resolvedTarget.startsWith('runtime'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Contracts',
        rule: 'Contracts must not depend on Runtime.',
        expected: 'Runtime implements contracts, contracts must not depend on runtime.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Contracts\nRule: Contracts must not depend on Runtime.\nExpected: Runtime implements contracts, contracts must not depend on runtime.`,
      });
    }

    // Rule 9: CONTRACTS must not import ADAPTERS
    if (isContracts && resolvedTarget && (resolvedTarget.startsWith('src/adapters') || resolvedTarget.startsWith('adapters'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Contracts',
        rule: 'Contracts must not depend on Adapters.',
        expected: 'Adapters implement contracts, contracts must not depend on adapters.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Contracts\nRule: Contracts must not depend on Adapters.\nExpected: Adapters implement contracts, contracts must not depend on adapters.`,
      });
    }

    // Rule 10: CONTRACTS must not import LEGACY
    if (isContracts && resolvedTarget && (resolvedTarget.startsWith('legacy') || resolvedTarget.startsWith('src/legacy'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Contracts',
        rule: 'Contracts must not depend on legacy domain modules.',
        expected: 'Contracts are pure abstract interfaces.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Contracts\nRule: Contracts must not depend on legacy domain modules.\nExpected: Contracts are pure abstract interfaces.`,
      });
    }

    // Rule 11: CONTRACTS must not import external concrete technologies
    if (isContracts && ['express', 'pg', 'postgres', 'whatsapp-web.js', 'baileys'].includes(rawDep)) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        layer: 'Contracts',
        rule: 'Contracts must not depend on concrete external technologies.',
        expected: 'Contracts must remain technology-agnostic.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep}.\nLayer: Contracts\nRule: Contracts must not depend on concrete external technologies.\nExpected: Contracts must remain technology-agnostic.`,
      });
    }

    // Rule 12: RUNTIME must not import ADAPTERS
    if (isRuntime && resolvedTarget && (resolvedTarget.startsWith('src/adapters') || resolvedTarget.startsWith('adapters'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Runtime',
        rule: 'Runtime must not depend on Adapters.',
        expected: 'Adapters integrate runtime, runtime must not depend on adapters.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Runtime\nRule: Runtime must not depend on Adapters.\nExpected: Adapters integrate runtime, runtime must not depend on adapters.`,
      });
    }

    // Rule 13: RUNTIME must not import LEGACY
    if (isRuntime && resolvedTarget && (resolvedTarget.startsWith('legacy') || resolvedTarget.startsWith('src/legacy'))) {
      violations.push({
        file: normalizedFile,
        dependency: rawDep,
        resolvedTarget,
        layer: 'Runtime',
        rule: 'Runtime must not depend on legacy domain modules.',
        expected: 'Legacy domain modules must remain in quarantine.',
        message: `ARCHITECTURE VIOLATION:\n${normalizedFile} imports ${rawDep} (${resolvedTarget}).\nLayer: Runtime\nRule: Runtime must not depend on legacy domain modules.\nExpected: Legacy domain modules must remain in quarantine.`,
      });
    }
  }

  return violations;
}

/**
 * Recursively scans directory for JS files.
 */
function scanDirectory(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scanDirectory(fullPath, fileList);
    } else if (file.endsWith('.js') || file.endsWith('.json')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

/**
 * Checks circular dependencies in a set of source files.
 */
function detectDependencyCycles(srcFiles, rootDir) {
  const graph = new Map();
  const fileDirMap = new Map();

  for (const file of srcFiles) {
    if (!file.endsWith('.js')) continue;
    const rel = normalizeToRoot(file, rootDir);
    const content = fs.readFileSync(file, 'utf8');
    const imports = extractImports(content);
    const edges = [];
    const dir = path.dirname(file);

    for (const rawDep of imports) {
      if (rawDep.startsWith('.')) {
        let abs = path.resolve(dir, rawDep);
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
          abs = path.join(abs, 'index.js');
        } else if (!fs.existsSync(abs) && fs.existsSync(`${abs}.js`)) {
          abs = `${abs}.js`;
        }
        if (fs.existsSync(abs)) {
          edges.push(normalizeToRoot(abs, rootDir));
        }
      }
    }
    graph.set(rel, edges);
  }

  const cycles = [];
  const visited = new Set();
  const recursionStack = new Set();

  function dfs(node, pathStack = []) {
    visited.add(node);
    recursionStack.add(node);
    pathStack.push(node);

    const neighbors = graph.get(node) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        dfs(neighbor, [...pathStack]);
      } else if (recursionStack.has(neighbor)) {
        const cyclePath = pathStack.slice(pathStack.indexOf(neighbor)).concat(neighbor);
        cycles.push(cyclePath.join(' -> '));
      }
    }

    recursionStack.delete(node);
  }

  for (const node of graph.keys()) {
    if (!visited.has(node)) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Comprehensive architecture check for the entire repository.
 */
function checkArchitecture(rootDir = path.join(__dirname, '..')) {
  const srcDir = path.join(rootDir, 'src');
  const allFiles = scanDirectory(srcDir);
  const violations = [];

  for (const file of allFiles) {
    if (!file.endsWith('.js')) continue;
    const rel = normalizeToRoot(file, rootDir);
    const content = fs.readFileSync(file, 'utf8');
    const fileViolations = validateFileDependencies(rel, content, rootDir);
    violations.push(...fileViolations);
  }

  const cycles = detectDependencyCycles(allFiles, rootDir);
  for (const cycle of cycles) {
    violations.push({
      file: cycle.split(' -> ')[0],
      dependency: 'circular',
      layer: 'Architecture',
      rule: 'No circular dependencies allowed.',
      expected: 'Unidirectional dependency flow.',
      message: `ARCHITECTURE VIOLATION:\nCircular dependency detected: ${cycle}`,
    });
  }

  return {
    ok: violations.length === 0,
    totalFilesScanned: allFiles.length,
    violations,
    cycles,
  };
}

module.exports = {
  checkArchitecture,
  validateFileDependencies,
  extractImports,
  stripComments,
  detectDependencyCycles,
};

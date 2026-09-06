const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const {
  checkArchitecture,
  validateFileDependencies,
  extractImports,
  stripComments,
} = require('../scripts/architectureGuard');

const rootDir = path.join(__dirname, '..');

function getFilesFromDir(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getFilesFromDir(fullPath, fileList);
    } else if (file.endsWith('.js')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

test('Architecture Guard: full repository verification passes with 0 violations', () => {
  const result = checkArchitecture(rootDir);
  assert.equal(result.ok, true, `Found violations: ${JSON.stringify(result.violations)}`);
  assert.equal(result.violations.length, 0);
  assert.equal(result.cycles.length, 0);
});

test('Teste 1: Core não importa adapters', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Adapters'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 2: Core não importa runtime', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Runtime'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 3: Contracts não importam implementações', () => {
  const contractFiles = getFilesFromDir(path.join(rootDir, 'src/contracts'));
  for (const file of contractFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir);
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 4: Core não importa Express', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Express'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 5: Core não importa PostgreSQL', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('PostgreSQL'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 6: Core não importa WhatsApp', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('WhatsApp'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 7: Core não importa Legacy', () => {
  const coreFiles = getFilesFromDir(path.join(rootDir, 'src/core'));
  for (const file of coreFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('legacy'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 8: Contracts não importam Core', () => {
  const contractFiles = getFilesFromDir(path.join(rootDir, 'src/contracts'));
  for (const file of contractFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Core'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 9: Contracts não importam Runtime', () => {
  const contractFiles = getFilesFromDir(path.join(rootDir, 'src/contracts'));
  for (const file of contractFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Runtime'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

test('Teste 10: Contracts não importam Adapters', () => {
  const contractFiles = getFilesFromDir(path.join(rootDir, 'src/contracts'));
  for (const file of contractFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const violations = validateFileDependencies(rel, content, rootDir)
      .filter(v => v.rule.includes('Adapters'));
    assert.equal(violations.length, 0, `Violation in ${rel}: ${JSON.stringify(violations)}`);
  }
});

// ===== TESTES NEGATIVOS OBRIGATÓRIOS (VIOLAÇÕES ARTIFICIAIS) =====

test('Teste Negativo: se Core importar Express -> FAIL detectado', () => {
  const fakeContent = `
    const express = require('express');
    function handler() {}
  `;
  const violations = validateFileDependencies('src/core/auth/jwt.js', fakeContent, rootDir);

  assert.ok(violations.length > 0, 'Should detect Express import in Core');
  assert.equal(violations[0].layer, 'Core');
  assert.equal(violations[0].dependency, 'express');
  assert.equal(violations[0].rule, 'Core must not depend on Express.');
  assert.ok(violations[0].message.includes('ARCHITECTURE VIOLATION'));
});

test('Teste Negativo: se Core importar Adapter -> FAIL detectado', () => {
  const fakeContent = `
    const { expressSecurity } = require('../../adapters/express/expressSecurity');
  `;
  const violations = validateFileDependencies('src/core/auth/jwt.js', fakeContent, rootDir);

  assert.ok(violations.length > 0, 'Should detect Adapter import in Core');
  assert.equal(violations[0].layer, 'Core');
  assert.equal(violations[0].rule, 'Core must not depend on Adapters.');
  assert.ok(violations[0].message.includes('ARCHITECTURE VIOLATION'));
});

test('Teste Negativo: se Contract importar Runtime -> FAIL detectado', () => {
  const fakeContent = `
    const { MemoryEventStore } = require('../../runtime/storage/MemoryEventStore');
  `;
  const violations = validateFileDependencies('src/contracts/storage/IEventStore.js', fakeContent, rootDir);

  assert.ok(violations.length > 0, 'Should detect Runtime import in Contracts');
  assert.equal(violations[0].layer, 'Contracts');
  assert.equal(violations[0].rule, 'Contracts must not depend on Runtime.');
  assert.ok(violations[0].message.includes('ARCHITECTURE VIOLATION'));
});

test('Teste Negativo: se Core importar Legacy -> FAIL detectado', () => {
  const fakeContent = `
    const barber = require('../../../legacy/barberSchemas');
  `;
  const violations = validateFileDependencies('src/core/validation/validator.js', fakeContent, rootDir);

  assert.ok(violations.length > 0, 'Should detect Legacy import in Core');
  assert.equal(violations[0].layer, 'Core');
  assert.equal(violations[0].rule, 'Core must not depend on legacy domain modules.');
  assert.ok(violations[0].message.includes('ARCHITECTURE VIOLATION'));
});

test('Teste Negativo: se Contract importar Core -> FAIL detectado', () => {
  const fakeContent = `
    const { Aes256Gcm } = require('../../core/encryption/aes256gcm');
  `;
  const violations = validateFileDependencies('src/contracts/auth/ITokenService.js', fakeContent, rootDir);

  assert.ok(violations.length > 0, 'Should detect Core import in Contracts');
  assert.equal(violations[0].layer, 'Contracts');
  assert.equal(violations[0].rule, 'Contracts must not depend on Core implementations.');
  assert.ok(violations[0].message.includes('ARCHITECTURE VIOLATION'));
});

test('Teste de Falsos Positivos: comentários com menções a express ou pg não geram violações', () => {
  const codeWithComments = `
    // This function can be used with express or fastify
    /*
     * Compatible with postgres and mysql databases
     * import('express') in documentation
     */
    const crypto = require('crypto');
    module.exports = { hash: () => crypto.randomBytes(16) };
  `;
  const violations = validateFileDependencies('src/core/auth/jwt.js', codeWithComments, rootDir);
  assert.equal(violations.length, 0, 'Comments should not trigger violations');
});

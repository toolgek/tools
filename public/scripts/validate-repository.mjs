#!/usr/bin/env node

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scripts, '../..');
const targets = ['manifest', 'tool', 'content', 'messages', 'metadata'];
const usage = `Usage: node public/scripts/validate-repository.mjs [domain | package | domain/package]

Without an argument, validate every package. A domain selects all packages in
that directory; a package name selects a single package. Use domain/package to
disambiguate duplicate package names.

The npm equivalents are: npm run validate -- [domain | package | domain/package]
and npm run validate:repository -- [domain | package | domain/package]`;

function runValidator(target, args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(scripts, `validate-${target}.mjs`), ...args], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let startError;
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (data) => { stdout += data; });
    child.stderr.on('data', (data) => { stderr += data; });
    child.on('error', (error) => { startError = error; });
    child.on('close', (code, signal) => resolve({ target, stdout, stderr, code, signal, startError }));
  });
}

function describe(result) {
  const summary = /^Results: (\d+) passed(?:, (\d+) warned)?, (\d+) failed\.\r?$/m.exec(result.stdout);
  if (result.startError) return { ...result, status: 'ERROR', reason: result.startError.message };
  if (result.signal) return { ...result, status: 'ERROR', reason: `Process terminated by ${result.signal}.` };
  if (typeof result.code !== 'number') return { ...result, status: 'ERROR', reason: 'Process exited without a status code.' };
  if (!summary) return { ...result, status: 'ERROR', reason: `No validator summary (exit code ${result.code}).` };
  const passed = Number(summary[1]);
  const warned = Number(summary[2] || 0);
  const failed = Number(summary[3]);
  if ((result.code === 0 && failed > 0) || (result.code !== 0 && failed === 0)) {
    return { ...result, status: 'ERROR', reason: `Exit code ${result.code} contradicts the validator summary.` };
  }
  const status = result.code !== 0 ? 'FAIL' : warned ? 'WARN' : 'PASS';
  return { ...result, status, passed, warned, failed };
}

function printOutput(label, text) {
  if (!text.trim()) return;
  console.log(`  ${label}:`);
  for (const line of text.trimEnd().split(/\r?\n/)) console.log(`    ${line}`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(usage);
    return;
  }
  if (args.length > 1 || (args.length === 1 && (!args[0] || args[0].startsWith('-')))) {
    throw new Error(`Invalid arguments.\n${usage}`);
  }

  console.log(`Repository validation\nSelection: ${args[0] || 'all packages'}`);
  const results = [];
  for (const target of targets) {
    const result = describe(await runValidator(target, args));
    results.push(result);
    console.log(`\n--- ${target.toUpperCase()}: ${result.status} ---`);
    printOutput('Output', result.stdout);
    printOutput('Diagnostics', result.stderr);
    if (result.reason) console.log(`  Error: ${result.reason}`);
  }

  console.log('\n=== Validator summary ===');
  for (const result of results) {
    const details = result.reason
      ? result.reason
      : `${result.passed} passed, ${result.warned} warned, ${result.failed} failed`;
    console.log(`  ${result.status.padEnd(5)} ${result.target.padEnd(8)} ${details}`);
  }
  const counts = { PASS: 0, WARN: 0, FAIL: 0, ERROR: 0 };
  for (const result of results) counts[result.status]++;
  console.log(`\nValidators: ${counts.PASS} passed, ${counts.WARN} warned, ${counts.FAIL} failed, ${counts.ERROR} errors.`);
  if (counts.FAIL || counts.ERROR) {
    console.log('Overall: FAIL');
    process.exitCode = 1;
  } else {
    console.log(counts.WARN ? 'Overall: PASS WITH WARNINGS' : 'Overall: PASS');
  }
}

main().catch((error) => {
  console.error(`Repository validation failed: ${error.message}`);
  process.exitCode = 1;
});

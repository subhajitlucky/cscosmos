#!/usr/bin/env node
/* global console, process */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CHUNKS_DIR = path.resolve(process.cwd(), '.next/static/chunks');
const DEFAULT_MAX_CHUNK_GZIP_KB = 1800;
const DEFAULT_MAX_TOTAL_GZIP_KB = 20000;

function parseBudget(envName, fallbackKb) {
  const raw = process.env[envName];
  if (raw === undefined || raw.trim() === '') return fallbackKb;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    console.error(
      `Bundle check failed: ${envName}=${JSON.stringify(raw)} is invalid; expected a positive number of KB.`,
    );
    process.exit(1);
  }
  return value;
}

async function collectJsFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectJsFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

async function main() {
  const maxChunkKb = parseBudget('MAX_CHUNK_GZIP_KB', DEFAULT_MAX_CHUNK_GZIP_KB);
  const maxTotalKb = parseBudget('MAX_TOTAL_GZIP_KB', DEFAULT_MAX_TOTAL_GZIP_KB);
  const relativeChunksDir = path.relative(process.cwd(), CHUNKS_DIR) || '.next/static/chunks';

  let files;
  try {
    const stat = await fs.stat(CHUNKS_DIR);
    if (!stat.isDirectory()) throw new Error('not a directory');
    files = await collectJsFiles(CHUNKS_DIR);
  } catch (error) {
    const reason = error && typeof error === 'object' && 'code' in error ? error.code : error.message;
    console.error(
      `Bundle check failed: could not read ${relativeChunksDir} (${reason}). Run "npm run build" first.`,
    );
    process.exit(1);
  }

  if (files.length === 0) {
    console.error(
      `Bundle check failed: no .js chunks found under ${relativeChunksDir}. Run "npm run build" first.`,
    );
    process.exit(1);
  }

  const sizes = [];
  for (const file of files) {
    const contents = await fs.readFile(file);
    sizes.push({
      file: path.relative(process.cwd(), file),
      gzipBytes: zlib.gzipSync(contents, { level: 9 }).length,
    });
  }

  sizes.sort((a, b) => b.gzipBytes - a.gzipBytes || a.file.localeCompare(b.file));
  const totalBytes = sizes.reduce((sum, item) => sum + item.gzipBytes, 0);
  const largest = sizes[0];
  const toKb = (bytes) => bytes / 1024;

  console.log(`Bundle budget check: measured ${sizes.length} JS chunks in ${relativeChunksDir}`);
  console.log(
    `  Largest chunk: ${toKb(largest.gzipBytes).toFixed(1)} KB gzip (budget ${maxChunkKb} KB) — ${largest.file}`,
  );
  console.log(
    `  Total JS:      ${toKb(totalBytes).toFixed(1)} KB gzip (budget ${maxTotalKb} KB)`,
  );
  console.log('  Largest 5 chunks:');
  for (const item of sizes.slice(0, 5)) {
    console.log(`    ${toKb(item.gzipBytes).toFixed(1).padStart(8)} KB  ${item.file}`);
  }

  const failures = [];
  if (toKb(largest.gzipBytes) > maxChunkKb) {
    failures.push(
      `Largest chunk ${largest.file} is ${toKb(largest.gzipBytes).toFixed(1)} KB gzip, ` +
        `over MAX_CHUNK_GZIP_KB=${maxChunkKb} by ${(toKb(largest.gzipBytes) - maxChunkKb).toFixed(1)} KB.`,
    );
  }
  if (toKb(totalBytes) > maxTotalKb) {
    failures.push(
      `Total JS is ${toKb(totalBytes).toFixed(1)} KB gzip, ` +
        `over MAX_TOTAL_GZIP_KB=${maxTotalKb} by ${(toKb(totalBytes) - maxTotalKb).toFixed(1)} KB.`,
    );
  }

  if (failures.length > 0) {
    console.error('\nBundle size budget exceeded:');
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    console.error(
      'Split or lazy-load the offending chunk(s), or raise the budget intentionally via MAX_CHUNK_GZIP_KB / MAX_TOTAL_GZIP_KB.',
    );
    process.exit(1);
  }

  console.log('Bundle size budget passed.');
}

main().catch((error) => {
  console.error('Bundle check failed unexpectedly:', error);
  process.exit(1);
});

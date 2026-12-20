#!/usr/bin/env node
// Usage: node scripts/check-content.mjs [content.json]
// Prints problems and open owner questions. Exit 1 on problems, 2 on open questions with --live.
import { readFileSync } from 'node:fs';
import { checkContent } from '../lib/content-check.mjs';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--')) ?? new URL('../content/site.json', import.meta.url);
const { errors, asks } = checkContent(JSON.parse(readFileSync(file, 'utf8')));
for (const e of errors) console.log(`problem: ${e}`);
for (const a of asks) console.log(`owner question: ${a.question}  (${a.path})`);
if (!errors.length && !asks.length) console.log('Content OK, no open owner questions.');
process.exit(errors.length ? 1 : args.includes('--live') && asks.length ? 2 : 0);

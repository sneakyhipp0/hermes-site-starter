#!/usr/bin/env node
// Assemble a new site from this starter.
//   node scripts/assemble.mjs <site-spec.json> <new-folder>
// The spec is a complete content/site.json for the new business (see examples/).
// Blocks the spec does not list are removed completely: their pages, menu links and
// sitemap entries. Starter-only files (this script, examples, demo images) are left out.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BLOCKS } from '../lib/blocks.mjs';
import { describe } from '../lib/looks.mjs';
import { customFontFile, fontsIndexFile } from '../lib/google-fonts.mjs';
import { activeContent, checkContent, imagePaths } from '../lib/content-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Never copied into a new site.
const SKIP_DIRS = new Set(['node_modules', '.next', '.git', '.vercel', 'examples', 'out']);
const SKIP_FILES = new Set([
  'scripts/assemble.mjs', 'tests/assemble.test.mjs', 'scripts/new-site.mjs', 'lib/intake.mjs', 'lib/trades.mjs', 'tests/intake.test.mjs', 'lib/redirects.mjs', 'tests/redirects.test.mjs', 'lib/photos.mjs', 'tests/photos.test.mjs', 'scripts/drafts.mjs', 'tests/drafts.test.mjs', 'content/site.json', 'README.md', 'AGENTS.md',
  'next-env.d.ts', 'tsconfig.tsbuildinfo', '.remix-undo.json',
]);
// Demo images ship only when the spec actually uses them.
const skipFile = (rel, keep) => SKIP_FILES.has(rel) || /^\.env/.test(rel.split('/').pop())
  || (/^public\/images\/demo-/.test(rel) && !keep.has(`/${rel.slice('public/'.length)}`));

// Windows paths are case-insensitive: compare them that way, after resolving links.
const norm = p => (process.platform === 'win32' ? p.toLowerCase() : p);
const inside = (child, parent) => norm(child) === norm(parent) || norm(child).startsWith(norm(parent.endsWith(sep) ? parent : parent + sep));
const real = p => { try { return realpathSync.native(p); } catch { return p; } };

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'site';
}

export function assemble(fullSpec, outDir, { root = ROOT, log = () => {} } = {}) {
  // Data of switched-off blocks is dropped: it never reaches the new site, its images or its owner questions.
  const spec = activeContent(fullSpec);
  const { errors, asks } = checkContent(spec);
  if (errors.length) throw new Error(`The site spec has problems:\n- ${errors.join('\n- ')}`);
  const out = resolve(outDir);
  if (existsSync(out) && readdirSync(out).length) throw new Error(`${out} already exists and is not empty.`);
  // The nearest existing parent, resolved through links, must not be inside the starter.
  let probe = out;
  while (!existsSync(probe) && dirname(probe) !== probe) probe = dirname(probe);
  const realRoot = real(root);
  if (inside(out, root) || inside(real(probe), realRoot)) throw new Error('Assemble into a folder outside the starter.');
  // Created here and only here: if something else makes the folder meanwhile, stop.
  mkdirSync(dirname(out), { recursive: true });
  try { mkdirSync(out); } catch (e) {
    if (e.code !== 'EEXIST' || readdirSync(out).length) throw new Error(`${out} already exists and is not empty.`);
  }
  const keep = new Set(imagePaths(spec));

  // 1. Copy the starter.
  const walk = dir => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, e.name);
      const rel = relative(root, abs).split(sep).join('/');
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(abs); continue; }
      if (skipFile(rel, keep)) continue;
      mkdirSync(dirname(join(out, rel)), { recursive: true });
      cpSync(abs, join(out, rel));
    }
  };
  walk(root);

  // 2. The new site's content.
  mkdirSync(join(out, 'content'), { recursive: true });
  writeFileSync(join(out, 'content/site.json'), JSON.stringify(spec, null, 2) + '\n');

  // 3. Remove the blocks this site does not use.
  const removed = [];
  for (const [id, block] of Object.entries(BLOCKS)) {
    if (spec.blocks.includes(id)) continue;
    for (const route of block.routes) { rmSync(join(out, route), { recursive: true, force: true }); removed.push(route); }
  }

  // 4. Point lib/fonts.ts at the chosen pair. All pairs stay so a remix can switch later
  //    (only the imported pair is downloaded at build time).
  //    A site can also use any Google fonts (theme.fonts 'custom'): their file is written here.
  if (spec.theme.fonts === 'custom') writeFileSync(join(out, 'lib/fonts/custom.ts'), customFontFile(spec.theme.customFonts));
  writeFileSync(join(out, 'lib/fonts.ts'), fontsIndexFile(spec.theme));

  // 5. Package name, scripts and a README for this site.
  const pkgPath = join(out, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  pkg.name = slugify(spec.business.name);
  pkg.description = `${spec.business.name} website (assembled from the Site Studio site starter).`;
  delete pkg.scripts.assemble;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  const lockPath = join(out, 'package-lock.json');
  if (existsSync(lockPath)) {
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
    lock.name = pkg.name;
    if (lock.packages?.['']) lock.packages[''].name = pkg.name;
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
  }
  writeFileSync(join(out, 'README.md'), readme(spec, asks));

  // 6. Every image the content uses must exist in the new site.
  const missing = checkContent(spec, { publicDir: pathToFileURL(join(out, 'public') + sep) }).errors.filter(e => e.startsWith('Image'));
  if (missing.length) log(`Add these images before going live:\n- ${missing.join('\n- ')}`);

  log(`Assembled ${spec.business.name} in ${out}`);
  log(`Blocks: ${spec.blocks.length ? spec.blocks.join(', ') : 'base only'}`);
  if (removed.length) log(`Removed: ${removed.join(', ')}`);
  if (asks.length) log(`Owner questions still open (${asks.length}):\n- ${asks.map(a => a.question).join('\n- ')}`);
  return { out, removed, asks };
}

function readme(spec, asks) {
  const b = spec.business;
  return `# ${b.name} website

Assembled from the Site Studio site starter. Next.js 16, React 19, Tailwind 3.

- **All business facts live in \`content/site.json\`.** Edit that file, not the pages.
- Blocks on this site: ${spec.blocks.length ? spec.blocks.join(', ') : 'none (base pages only)'}.
- Design: ${describe(spec.theme)}. Change it with Site Studio's **Remix Design** button or \`npm run remix -- --looks\` (see scripts/remix.mjs).
- \`npm run dev\` to preview, \`npm test\`, \`npm run typecheck\`, \`npm run build\`.
- \`npm run check-content\` lists problems and open owner questions.

## Going live

Search engines are kept out until \`SITE_LIVE=1\` is set for Production in Vercel.
With \`SITE_LIVE=1\` the build refuses to run while any \`[[ASK: ...]]\` owner question is left in the content.
${asks.length ? `\nOpen owner questions right now:\n${asks.map(a => `- ${a.question}`).join('\n')}\n` : ''}
## Contact form email

Set these in Vercel > Project > Settings > Environment Variables:

- Resend (recommended): \`RESEND_API_KEY\` and \`FORM_FROM\` (for example \`Website forms <forms@your-domain>\`).
- Or SMTP: \`SMTP_USER\`, \`SMTP_PASS\` (and \`SMTP_HOST\`, \`SMTP_PORT\` if not Gmail).
- Optional \`FORM_TO\` to send somewhere other than \`contact.formInbox\`.

Until one is set, the form prepares an email or text in the visitor's own app instead.
`;
}

// CLI
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [specPath, outDir] = process.argv.slice(2);
  if (!specPath || !outDir) {
    console.error('Usage: node scripts/assemble.mjs <site-spec.json> <new-folder>');
    process.exit(64);
  }
  try {
    assemble(JSON.parse(readFileSync(specPath, 'utf8')), outDir, { log: m => console.log(m) });
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

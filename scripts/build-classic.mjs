// Builds the classic UI (classic/) for /classic/ and copies it into dist/classic. Runs after the pop build and its budget check.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const classic = join(root, 'classic');
const env = { ...process.env, CLASSIC_BASE: '/classic/' };
const run = (cmd) => execSync(cmd, { cwd: classic, env, stdio: 'inherit' });

if (!existsSync(join(classic, 'node_modules'))) run('npm ci --include=dev');
// The classic byte budgets assume its own root deploy, so they are not part of this build.
for (const s of ['media', 'build:client', 'build:server']) run(`npm run ${s}`);
for (const s of ['prerender', 'gen-seo-files', 'gen-og']) run(`node scripts/${s}.mjs`);
rmSync(join(root, 'dist/classic'), { recursive: true, force: true });
cpSync(join(classic, 'dist'), join(root, 'dist/classic'), { recursive: true, filter: (f) => !f.endsWith('.vite') });
console.log('classic UI copied to dist/classic');

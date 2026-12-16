// Builds the static, server-less demo of the web app for publishing as an artifact.
// Same React components; Next's router/link are replaced by a hash router, and the API client by an
// in-browser mock over the labelled dev fixtures. Output: apps/web/demo/dist/{index.html,app.js,app.css}
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '..');
const out = path.join(here, 'dist');
mkdirSync(out, { recursive: true });

const swap = {
  name: 'demo-swaps',
  setup(b) {
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: path.join(here, 'shims/next-link.tsx') }));
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: path.join(here, 'shims/next-navigation.ts') }));
    b.onResolve({ filter: /^@\/lib\/api$/ }, () => ({ path: path.join(here, 'mock-api.ts') }));
    b.onResolve({ filter: /^\.\/api$/ }, (a) => (a.importer.endsWith(path.join('lib', 'queries.ts')) ? { path: path.join(here, 'mock-api.ts') } : undefined));
  },
};

await build({
  entryPoints: [path.join(here, 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  jsx: 'automatic',
  outfile: path.join(out, 'app.js'),
  tsconfig: path.join(web, 'tsconfig.json'),
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [swap],
  logLevel: 'warning',
  logOverride: { 'unsupported-directive': 'silent' },
});

execSync(`npx @tailwindcss/cli -i ${path.join(here, 'demo.css')} -o ${path.join(out, 'app.css')} --minify`, { cwd: web, stdio: 'inherit' });
copyFileSync(path.join(here, 'index.html'), path.join(out, 'index.html'));
console.log('Demo built in', out);

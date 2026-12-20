// Builds the static, server-less demo of the mobile app for publishing as an artifact.
// Same React Native screens (web build via react-native-web); src/api.ts is swapped for the web demo's
// in-browser mock API over the labelled sample tenders (see apps/mobile/metro.config.js, TD_DEMO=1).
// Output: apps/mobile/demo/artifact/{index.html (phone frame), app.html, app.js, fonts/*.ttf}
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mobile = path.join(root, 'apps/mobile');
const exp = path.join(mobile, 'demo/dist');
const out = path.join(mobile, 'demo/artifact');

rmSync(exp, { recursive: true, force: true });
execSync('npx expo export --platform web --output-dir demo/dist --clear', {
  cwd: mobile, stdio: 'inherit', env: { ...process.env, TD_DEMO: '1', CI: '1', EXPO_NO_TELEMETRY: '1' },
});

rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, 'fonts'), { recursive: true });

const jsDir = path.join(exp, '_expo/static/js/web');
const bundles = readdirSync(jsDir).filter((f) => f.endsWith('.js'));
if (bundles.length !== 1) throw new Error(`Expected one web bundle, found ${bundles.length}`);
let js = readFileSync(path.join(jsDir, bundles[0]), 'utf8');

// Asset URLs are absolute ("/assets/..."). Fonts become files beside the page, addressed from the page's
// original location (TD_BASE, captured before the router rewrites the URL); the few small PNGs are inlined.
js = js.replace(/"(\/assets\/[^"]+)"/g, (_, url) => {
  const file = path.join(exp, decodeURIComponent(url));
  const name = path.basename(url);
  if (name.endsWith('.ttf')) {
    const short = name.replace(/\.[0-9a-f]{32}\.ttf$/, '.ttf');
    copyFileSync(file, path.join(out, 'fonts', short));
    return `(window.TD_BASE+"fonts/${short}")`;
  }
  if (name.endsWith('.png')) return JSON.stringify(`data:image/png;base64,${readFileSync(file).toString('base64')}`);
  throw new Error(`Unhandled asset ${url}`);
});
if (js.includes('"/assets/')) throw new Error('Unrewritten asset URL left in bundle');
writeFileSync(path.join(out, 'app.js'), js);

const html = readFileSync(path.join(exp, 'index.html'), 'utf8')
  .replace(/<script src="[^"]+" defer><\/script>/, `<script src="app.js" defer></script>
  <script>
    // The page is served from an artifact path; expo-router routes from "/". Remember where the page's files
    // live, then start the router at "/". (app.js above was already requested from the original location.)
    window.TD_BASE = new URL('./', location.href).href;
    try { history.replaceState(null, '', '/'); } catch (e) { /* router shows its not-found screen */ }
  </script>`)
  .replace('<title>TenderDekho</title>', '<title>TenderDekho app</title>');
writeFileSync(path.join(out, 'app.html'), html);
copyFileSync(path.join(mobile, 'demo/index.html'), path.join(out, 'index.html'));
console.log('Mobile demo built in', out);

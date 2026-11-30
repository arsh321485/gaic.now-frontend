// Builds public/prototype.html: a clickable Slack/Teams prototype that runs the real
// gaic.now engine in the browser (bundled with esbuild). Run: npm run build:prototype
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const shims = { 'node:fs': 'fs.js', 'node:path': 'path.js', 'node:crypto': 'crypto.js' };
const out = await build({
  entryPoints: [path.join(root, 'src/prototype/sim.js')],
  bundle: true, format: 'iife', globalName: 'GAICSIM', platform: 'browser', target: 'es2020', minify: true, write: false,
  plugins: [{ name: 'node-shims', setup(b) { b.onResolve({ filter: /^node:(fs|path|crypto)$/ }, (a) => ({ path: path.join(root, 'src/prototype/shims', shims[a.path]) })); } }],
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const tpl = fs.readFileSync(path.join(root, 'public/prototype.template.html'), 'utf8');
fs.writeFileSync(path.join(root, 'public/prototype.html'), tpl.replace('/*@@SIM@@*/', () => js));
console.log(`public/prototype.html written (${Math.round(fs.statSync(path.join(root, 'public/prototype.html')).size / 1024)} KB)`);

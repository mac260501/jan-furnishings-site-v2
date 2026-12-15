// Runs at the end of `npm run build`. The Content-Security-Policy in netlify.toml allows inline scripts by hash, and
// an Astro update can change them; a page would then ship with its forms dead. So the build fails instead.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const allowed = new Set(readFileSync('netlify.toml', 'utf8').match(/sha256-[A-Za-z0-9+/=]+/g) ?? []);
const found = new Map();
for (const file of readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html'))) {
  for (const [, attrs, body] of readFileSync(`dist/${file}`, 'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attrs) || /application\/ld\+json/.test(attrs) || !body) continue;
    found.set(`sha256-${createHash('sha256').update(body).digest('base64')}`, `${file}: ${body.trim().slice(0, 60)}`);
  }
}
const missing = [...found].filter(([hash]) => !allowed.has(hash));
const unused = [...allowed].filter((hash) => !found.has(hash));
if (missing.length || unused.length) {
  missing.forEach(([hash, where]) => console.error(`Not allowed by the policy: '${hash}'  (${where})`));
  unused.forEach((hash) => console.error(`In the policy but on no page: '${hash}'`));
  console.error('Update script-src in netlify.toml.');
  process.exit(1);
}
console.log(`Content-Security-Policy: ${found.size} inline scripts, all allowed.`);

import { readFileSync } from 'node:fs';
const [A, B] = process.argv.slice(2).map(f => JSON.parse(readFileSync(f, 'utf8')));
const skip = new Set((process.env.SKIP || '').split(',').filter(Boolean));
let total = 0; const lines = [];
const n = Math.max(A.length, B.length);
if (A.length !== B.length) lines.push(`section count ${A.length} vs ${B.length}`);
for (let i = 0; i < Math.min(A.length, B.length); i++) {
  const a = A[i], b = B[i], tag = `#${i} ${a._cls.split(' ').slice(0, 2).join('.')}`;
  if (Math.abs(a._[0] - b._[0]) > 1 || Math.abs(a._[1] - b._[1]) > 1) lines.push(`${tag} size ${a._} vs ${b._}`), total++;
  for (const c of Object.keys(a)) {
    if (c[0] === '_' || !b[c] || skip.has(c)) continue;
    if (a[c].length !== b[c].length) { lines.push(`${tag} .${c} count ${a[c].length} vs ${b[c].length}`); total++; continue; }
    a[c].forEach((ra, k) => { const rb = b[c][k]; const d = [0, 1, 2, 3].filter(j => Math.abs(ra[j] - rb[j]) > 1); const st = [4, 5].filter(j => ra[j] !== rb[j]);
      if (d.length || st.length) { lines.push(`${tag} .${c}[${k}] ${d.map(j => 'xywh'[j] + ' ' + ra[j] + '→' + rb[j]).join(', ')} ${st.map(j => ra[j] + '→' + rb[j]).join(', ')}`); total++; } });
  }
}
console.log(lines.slice(0, 40).join('\n')); console.log(`${A.length} sections compared, ${total} differences over 1px`);

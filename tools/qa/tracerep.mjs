// node tools/qa/tracerep.mjs trace.json: paints and raster work between the user-timing marks "m0" and "m1" (set by
// the eval script), with the elements painted most. Written by cdp.mjs --trace. Test tool only.
import { readFileSync } from 'node:fs';
const ev = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const mark = (n) => ev.find((e) => e.name === n && e.cat?.includes('blink.user_timing'))?.ts;
const a = mark('m0'), b = mark('m1'), inWin = (e) => e.ph === 'X' && e.ts >= a && e.ts <= b;
const paints = ev.filter((e) => e.name === 'Paint' && inWin(e)), raster = ev.filter((e) => e.name === 'RasterTask' && inWin(e));
const ms = (l) => l.reduce((s, e) => s + (e.dur || 0), 0) / 1000;
const by = {};
for (const p of paints) { const k = p.args?.data?.nodeName ?? '?'; (by[k] ||= { n: 0, ms: 0 }); by[k].n++; by[k].ms += (p.dur || 0) / 1000; }
console.log(`${((b - a) / 1e6).toFixed(2)} s: ${paints.length} paints (${ms(paints).toFixed(1)} ms), ${raster.length} raster tasks (${ms(raster).toFixed(1)} ms)`);
for (const [k, v] of Object.entries(by).sort((x, y) => y[1].n - x[1].n).slice(0, 5)) console.log(`  ${v.n}× ${k.slice(0, 70)} (${v.ms.toFixed(1)} ms)`);

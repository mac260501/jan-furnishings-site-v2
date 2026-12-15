// node cdp.mjs <url> <w> <h> <evalFile|-> [--shot out.png] [--wait ms] [--reduce] [--full] [--mobile] [--trace out.json] [--print]
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const a = process.argv.slice(2); const [url, W, H, evalFile] = a;
const opt = (k) => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
const shot = opt('--shot'), wait = +(opt('--wait') ?? 1500), reduce = a.includes('--reduce'), full = a.includes('--full'), noGl = a.includes('--nogl');
const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'cdp-'));
const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--hide-scrollbars', '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];
if (noGl) args.push('--disable-webgl', '--disable-3d-apis');
if (a.includes('--swiftshader')) { const i = args.indexOf('--use-angle=metal'); args[i] = '--use-angle=swiftshader'; args.push('--enable-unsafe-swiftshader'); }
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [...args, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let port; for (let i = 0; i < 100 && !port; i++) { await sleep(100); const f = join(dir, 'DevToolsActivePort'); if (existsSync(f)) { const t = readFileSync(f, 'utf8').split('\n'); if (t[1]) port = t; } }
const ws = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const wait4 = new Map(); const evs = [];
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && wait4.has(d.id)) { wait4.get(d.id)(d); wait4.delete(d.id); } else evs.push(d); });
const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; wait4.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const s = (m, p) => send(m, p, sessionId);
await s('Page.enable'); await s('Runtime.enable');
await s('Runtime.addBinding', { name: 'cdpResize' });
await s('Runtime.addBinding', { name: 'cdpKey' });
await s('Runtime.addBinding', { name: 'cdpShot' });
ws.addEventListener('message', async (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.bindingCalled' && d.params.name === 'cdpShot') { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }, sessionId); writeFileSync(d.params.payload, Buffer.from(r.result.data, 'base64')); } });
const KEYS = { Enter: [13, '\r'], Tab: [9, ''], Escape: [27, ''], ArrowRight: [39, ''], ArrowLeft: [37, ''], ' ': [32, ' '] };
ws.addEventListener('message', async (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.bindingCalled' && d.params.name === 'cdpKey') { const [key, shift] = JSON.parse(d.params.payload); const [code, text] = KEYS[key]; const mod = shift ? 8 : 0;
  await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code, text: text || undefined, modifiers: mod }, sessionId);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code, modifiers: mod }, sessionId); } });
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.bindingCalled' && d.params.name === 'cdpResize') { const [w, h] = JSON.parse(d.params.payload); send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 }, sessionId); } });
await s('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: +(opt('--dpr') ?? 1), mobile: +W < 768 });
if (opt('--cpu')) await s('Emulation.setCPUThrottlingRate', { rate: +opt('--cpu') });
if (+W < 768) await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
if (reduce) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
if (a.includes('--print')) await s('Emulation.setEmulatedMedia', { media: 'print' });
const pre = opt('--pre'); if (pre) await s('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(pre, 'utf8') });
if (a.includes('--slow')) { await s('Network.enable'); await s('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 188743, uploadThroughput: 86400 }); }
if (a.includes('--nojs')) await s('Emulation.setScriptExecutionDisabled', { value: true });
const trace = opt('--trace');
if (trace) await s('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] } });
await s('Page.navigate', { url });
for (let i = 0; i < 300 && !evs.some((e) => e.method === 'Page.loadEventFired'); i++) await sleep(50);
await sleep(wait);
let out = null;
if (evalFile && evalFile !== '-') {
  const r = await s('Runtime.evaluate', { expression: readFileSync(evalFile, 'utf8'), awaitPromise: true, returnByValue: true });
  out = r.result.exceptionDetails ? { error: r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text } : r.result.result.value;
}
if (trace) {
  await s('Tracing.end');
  for (let i = 0; i < 200 && !evs.some((e) => e.method === 'Tracing.tracingComplete'); i++) await sleep(50);
  writeFileSync(trace, JSON.stringify(evs.filter((e) => e.method === 'Tracing.dataCollected').flatMap((e) => e.params.value)));
}
if (shot) { const r = await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full }); writeFileSync(shot, Buffer.from(r.result.data, 'base64')); }
const logs = evs.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')).map((e) => e.params.exceptionDetails?.exception?.description ?? e.params.args?.map((x) => x.value ?? x.description).join(' '));
console.log(JSON.stringify(logs.length ? { out, errors: logs } : out, null, 1));
ws.close(); chrome.kill();

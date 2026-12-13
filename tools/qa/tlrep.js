(async () => { await new Promise(r => setTimeout(r, window.__ms || 6000)); const R = window.__tl;
 const firstLit = R.find(r => r.lit), firstSet = R.find(r => r.set), f = R.find(r => r.first)?.first;
 const at = (dt) => R.find(r => f && r.t >= f + dt) || R[R.length - 1];
 const pick = (r) => `close ${r.close ?? '-'} d0 ${r.d0 ?? '-'} d1 ${r.d1 ?? '-'} scrim ${r.scrim} tone ${r.tone} e ${r.e || '-'} r ${r.r || '-'} copy ${r.copy}`;
 const out = { start: 'scrim ' + R[0].scrim + ' tone ' + R[0].tone + ' e ' + (R[0].e || '-') + ' copy ' + R[0].copy, litAt: firstLit && firstLit.t, setAt: firstSet && firstSet.t, firstFrameAt: f && Math.round(f), setAfterFirstFrame: firstSet && f ? firstSet.t - Math.round(f) : null };
 for (const dt of [0, 300, 600, 900, 1200, 1500, 1800, 2100, 2500, 3000]) out['+' + dt] = pick(at(dt));
 return out; })()

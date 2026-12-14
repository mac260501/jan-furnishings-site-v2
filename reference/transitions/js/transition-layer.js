/* Page transitions: the cloth you are heading to closes over the page you are leaving, then opens on the new one.
   Every frame is a pure function of time, so draw(T) can be called with any T.
   The cloth is drawn by one small fragment shader (JF_TRANSITION_FRAG). Without WebGL 2 it falls back to plain CSS strips. */
function jfBezier(x1, y1, x2, y2) {
  function c(a, b, t) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; }
  return function (x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var lo = 0, hi = 1, t = x, i;
    for (i = 0; i < 22; i++) { t = (lo + hi) / 2; if (c(x1, x2, t) < x) lo = t; else hi = t; }
    return c(y1, y2, t);
  };
}
function jfTransitionLayer(layer) {
  var CLOSE = jfBezier(0.5, 0, 0.25, 1);    /* drawn by hand: a short pull, a long glide */
  var PART = jfBezier(0.5, 0, 0.22, 1);
  var BLOW = jfBezier(0.45, 0, 0.3, 1);
  var LAND = jfBezier(0.5, 0, 0.18, 1);     /* picks up speed, lands softly */
  var LIFT = jfBezier(0.6, 0, 0.2, 1);
  /* cover, hold, reveal, in ms. The page swaps halfway through the hold. */
  var TIME = { curtains: [520, 120, 640], blinds: [560, 90, 620], sheer: [540, 0, 680], house: [360, 70, 460] };
  var TRAIL = { curtains: 60, sheer: 80 };   /* how far the hem runs behind the rail, in ms */
  var CLOTH = { curtains: [0.435, 0.415, 0.39], sheer: [0.955, 0.925, 0.86], blinds: [0.70, 0.675, 0.635], house: [0.955, 0.94, 0.905] };
  var METAL = { blinds: [0.60, 0.585, 0.555], house: [0.72, 0.53, 0.19] };
  var W = 0, H = 0, kind = '', parts = null, gl = null;
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function el(cls, parent) { var d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; }

  /* A length of cloth hung from one edge, as fold edges measured from that edge.
     The leading fold opens first and the rest follow, so the cloth unfolds instead of sliding in as a board.
     at(X) puts the leading edge at X, from -24 (put away) to `width` (drawn), and solves the folds from it,
     so the edge follows the easing exactly however many folds there are. */
  function hanging(width, n, pitch, seed, flip) {
    var full = [], sum = 0, i, r;
    for (i = 0; i < n; i++) { r = Math.sin((i + 1) * 12.9898 + seed) * 43758.5453; r -= Math.floor(r); full.push(0.84 + 0.32 * r); sum += full[i]; }
    for (i = 0; i < n; i++) full[i] *= width / sum;
    if (flip) full.reverse();
    function lay(q, out) {
      var span = 0.56, x = -(n * pitch + 24) * (1 - ss(0, 0.26, q)), a, e;
      for (i = 0; i < n; i++) {
        if (out) out[i] = x;
        a = (n - 1 - i) / Math.max(1, n - 1) * (1 - span); e = ss(a, a + span, q);
        x += pitch + (full[i] - pitch) * e;
      }
      if (out) out[n] = x;
      return x;
    }
    return { n: n, full: full, width: width,
      at: function (X, out) {
        var lo = 0, hi = 1, q = 0, k;
        for (k = 0; k < 20; k++) { q = (lo + hi) / 2; if (lay(q, null) < X) lo = q; else hi = q; }
        if (X >= width) q = 1;
        lay(q, out); return q;
      } };
  }
  /* Where the leading edge is at time T. */
  function lead(k, T, span) {
    var t = TIME[k];
    if (k === 'curtains') return T < t[0] ? -24 + (span + 24) * CLOSE(T / t[0]) : (T < t[0] + t[1] ? span : span - (span + 24) * PART((T - t[0] - t[1]) / t[2]));
    return T < t[0] ? -24 + (span + 24) * BLOW(T / t[0]) : span - (span + 24) * PART((T - t[0]) / t[2]);
  }
  function rollers(T, t, n, out) {
    var gap = 80, i, y, tau, down = t[0] - gap * (n - 1), up = t[2] - gap * (n - 1);
    for (i = 0; i < n; i++) {
      if (T < t[0] + t[1]) {
        tau = T - i * gap; y = H * LAND(tau / down);
        if (tau > down) y -= 5 * Math.sin(Math.PI * Math.min(1, (tau - down) / 160)) * (1 - Math.min(1, (tau - down) / 160));
      } else y = H * (1 - LIFT((T - t[0] - t[1] - i * gap) / up));
      out[i] = y;
    }
  }

  /* ---- the shader ---- */
  function stage() {
    if (typeof JF_TRANSITION_FRAG !== 'string') return null;
    var c = document.createElement('canvas'), g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!g) return null;
    function sh(type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn('transition shader', g.getShaderInfoLog(s)); return null; } return s; }
    var vs = sh(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'), fs = sh(g.FRAGMENT_SHADER, JF_TRANSITION_FRAG);
    if (!vs || !fs) return null;
    var prog = g.createProgram(); g.attachShader(prog, vs); g.attachShader(prog, fs); g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn('transition shader', g.getProgramInfoLog(prog)); return null; }
    g.useProgram(prog);
    var buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    var loc = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    var U = {}, dead = false;
    ['uRes', 'uPx', 'uKind', 'uN', 'uTop', 'uBot', 'uFull', 'uY', 'uGlow', 'uShade', 'uCloth', 'uMetal'].forEach(function (n) { U[n] = g.getUniformLocation(prog, n); });
    c.className = 'pt-gl'; c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; });
    return { canvas: c, g: g, U: U, px: 1, ok: function () { return !dead && !g.isContextLost(); },
      size: function () {
        var px = Math.min(window.devicePixelRatio || 1, 2); if (W * H * px * px > 3.4e6) px = Math.sqrt(3.4e6 / (W * H));
        this.px = px; c.width = Math.round(W * px); c.height = Math.round(H * px); g.viewport(0, 0, c.width, c.height);
        g.uniform2f(U.uRes, c.width, c.height); g.uniform1f(U.uPx, c.width / W);
      },
      clear: function () { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } };
  }
  /* Compile ahead of the first click (on idle, or when the pointer first comes near a link), so nothing waits for it. */
  function warm() { if (gl === null) gl = stage() || false; }

  var KINDS = { curtains: 0, sheer: 1, blinds: 2, house: 3 };
  var GL = {
    build: function () {
      var g = gl.g, U = gl.U, half = W / 2 + 6, n, a, b, i, p = { top: new Float32Array(40), bot: new Float32Array(40), full: new Float32Array(40), y: new Float32Array(3), tmp: [] };
      layer.appendChild(gl.canvas); gl.size();
      g.uniform1i(U.uKind, KINDS[kind]); g.uniform3fv(U.uCloth, CLOTH[kind]); g.uniform3fv(U.uMetal, METAL[kind] || [0, 0, 0]); g.uniform1f(U.uGlow, 0); g.uniform1f(U.uShade, 1);
      if (kind === 'curtains') {
        n = clamp(Math.round(half / 84), 4, 11); a = hanging(half, n, W < 600 ? 7 : 9, 3.1, false); b = hanging(half, n, W < 600 ? 7 : 9, 17.7, false);
        for (i = 0; i < n; i++) { p.full[i] = a.full[i]; p.full[20 + i] = b.full[n - 1 - i]; }
        p.a = a; p.b = b; p.n = n;
      } else if (kind === 'sheer') {
        n = clamp(Math.round(W / 88), 5, 18); b = hanging(W + 2, n, W < 600 ? 8 : 10, 5.3, false); a = hanging(W + 2, n, W < 600 ? 8 : 10, 5.3, true);
        for (i = 0; i < n; i++) p.full[i] = b.full[i];
        p.inn = a; p.out = b; p.n = n; p.blur = layer.insertBefore(el('pt-veil-blur', layer), gl.canvas);
      } else p.n = kind === 'house' ? 1 : (W < 600 ? 2 : 3);
      g.uniform1i(U.uN, p.n); g.uniform1fv(U.uFull, p.full);
      return p;
    },
    /* fold edges across the screen, left to right, for a panel hung from the left or from the right */
    edges: function (h, X, fromRight, out, at) {
      var t = parts.tmp, n = h.n, i; h.at(X, t);
      for (i = 0; i <= n; i++) out[at + i] = fromRight ? W - t[n - i] : t[i];
    },
    draw: function (T, t) {
      var g = gl.g, U = gl.U, p = parts, half = W / 2 + 6, n = p.n, lag = TRAIL[kind] || 0, Tb = Math.max(0, T - lag), i, pts;
      if (kind === 'curtains') {
        this.edges(p.a, lead(kind, T, half), false, p.top, 0); this.edges(p.b, lead(kind, T, half), true, p.top, 20);
        this.edges(p.a, lead(kind, Tb, half), false, p.bot, 0); this.edges(p.b, lead(kind, Tb, half), true, p.bot, 20);
        g.uniform1f(U.uShade, ss(-24, 30, lead(kind, T, half)));
      } else if (kind === 'sheer') {
        /* it arrives hung from the right and leaves gathered to the left; the folds keep their places across the screen */
        this.edges(T < t[0] ? p.inn : p.out, lead(kind, T, W + 2), T < t[0], p.top, 0);
        this.edges(Tb < t[0] ? p.inn : p.out, lead(kind, Tb, W + 2), Tb < t[0], p.bot, 0);
        g.uniform1f(U.uGlow, ss(t[0] - 240, t[0] - 20, T) * (1 - ss(t[0] + 60, t[0] + 320, T)));
        g.uniform1f(U.uShade, ss(-24, 30, lead(kind, T, W + 2)));
        /* the page behind the sheer goes soft; the blurred area follows the cloth, hem included */
        pts = []; for (i = 0; i <= 8; i++) pts.push((p.top[0] + (p.bot[0] - p.top[0]) * Math.pow(i / 8, 1.5)).toFixed(1) + 'px ' + (i * 12.5) + '%');
        for (i = 8; i >= 0; i--) pts.push((p.top[n] + (p.bot[n] - p.top[n]) * Math.pow(i / 8, 1.5)).toFixed(1) + 'px ' + (i * 12.5) + '%');
        p.blur.style.clipPath = 'polygon(' + pts.join(',') + ')';
      } else rollers(T, t, n, p.y);
      g.uniform1fv(U.uTop, p.top); g.uniform1fv(U.uBot, p.bot); g.uniform1fv(U.uY, p.y);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
  };

  /* ---- the same cloth as CSS strips, for browsers without WebGL 2 ---- */
  function strips(parent, cls, width, n, pitch, lap) {
    var h = hanging(width, n, pitch, n * 4.1, false), list = [], edges = [], i, s;
    for (i = 0; i < n; i++) { s = el(cls, parent); s.style.width = (h.full[i] + lap) + 'px'; list.push({ el: s, deep: el(cls + '__deep', s), d: 0.04 + 0.2 * ((i * 0.618) % 1) }); }
    var shade = el(cls + '-shade', parent);
    return function (X) {
      var q = h.at(X, edges), e;
      for (i = 0; i < n; i++) {
        e = clamp((edges[i + 1] - edges[i] - pitch) / (h.full[i] - pitch), 0, 1);
        list[i].el.style.transform = 'translate3d(' + edges[i].toFixed(2) + 'px,0,0) scaleX(' + ((edges[i + 1] - edges[i] + lap) / (h.full[i] + lap)).toFixed(4) + ')';
        list[i].deep.style.opacity = (1 - e * (1 - list[i].d)).toFixed(3);
      }
      shade.style.transform = 'translate3d(' + edges[n].toFixed(2) + 'px,0,0)';
      shade.style.opacity = (ss(0, 0.12, q) * (1 - ss(0.86, 1, q))).toFixed(3);
      return edges[n];
    };
  }
  var DOM = {
    build: function () {
      var half = W / 2 + 6, n, i, p, list = [];
      if (kind === 'curtains') { n = clamp(Math.round(half / 80), 4, 11); return { l: strips(el('pt-cur', layer), 'pt-fold', half, n, W < 600 ? 7 : 9, 1), r: strips(el('pt-cur pt-cur--r', layer), 'pt-fold', half, n, W < 600 ? 7 : 9, 1) }; }
      if (kind === 'sheer') { p = { blur: el('pt-veil-blur', layer), wrap: el('pt-veil-wrap', layer) }; p.c = strips(p.wrap, 'pt-veil', W + 2, clamp(Math.round(W / 84), 5, 18), W < 600 ? 8 : 10, 0); p.glow = el('pt-veil-glow', layer); return p; }
      if (kind === 'house') { p = el('pt-house', layer); el('pt-house__shade', p); el('pt-house__cord', p); return { list: [p], y: [] }; }
      n = W < 600 ? 2 : 3;
      for (i = 0; i < n; i++) { p = el('pt-roll', layer); p.style.left = (i * W / n) + 'px'; p.style.width = (W / n + (i < n - 1 ? 1 : 0)) + 'px'; el('pt-roll__bar', p); el('pt-roll__shade', p); list.push(p); }
      return { list: list, y: [] };
    },
    draw: function (T, t) {
      var p = parts, half = W / 2 + 6, x, i;
      if (kind === 'curtains') { x = lead(kind, T, half); p.l(x); p.r(x); return; }
      if (kind === 'sheer') {
        x = p.c(lead(kind, T, W + 2)); p.wrap.style.transform = T < t[0] ? 'scaleX(-1)' : 'none';
        p.blur.style.clipPath = T < t[0] ? 'inset(0 0 0 ' + Math.max(0, W - x).toFixed(1) + 'px)' : 'inset(0 ' + Math.max(0, W - x).toFixed(1) + 'px 0 0)';
        p.glow.style.opacity = (ss(t[0] - 240, t[0] - 20, T) * (1 - ss(t[0] + 40, t[0] + 300, T))).toFixed(3); return;
      }
      rollers(T, t, p.list.length, p.y);
      for (i = 0; i < p.list.length; i++) p.list[i].style.transform = 'translate3d(0,' + (p.y[i] - H).toFixed(2) + 'px,0)';
    }
  };
  var via = null;

  return {
    warm: warm,
    shader: function () { return !!(gl && gl.ok()); },
    time: function (k) { var t = TIME[k]; return { total: t[0] + t[1] + t[2], swap: t[0] + t[1] / 2 }; },
    open: function (k) {
      layer.textContent = ''; kind = k; W = layer.clientWidth; H = layer.clientHeight; warm();
      via = gl && gl.ok() && !layer.hasAttribute('data-plain') ? GL : DOM;
      layer.setAttribute('data-kind', k); layer.classList.add('is-on'); parts = via.build();
    },
    draw: function (T) { via.draw(clamp(T, 0, TIME[kind][0] + TIME[kind][1] + TIME[kind][2]), TIME[kind]); },
    close: function () { layer.classList.remove('is-on'); if (via === GL) gl.clear(); layer.textContent = ''; parts = null; kind = ''; }
  };
}

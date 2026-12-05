// One window, seen close and a little from the side, with a blind part-way down. Three kinds of blind:
// roller (uA), roman (uB) and zebra (uC). The weights add up to 1; between two kinds the picture cross-fades.
uniform float uTime;
uniform vec2 uResolution;
uniform float uA;
uniform float uB;
uniform float uC;
uniform vec3 uWall;
uniform vec3 uCurtain;   // cloth colour
uniform vec3 uMetal;
//COMMON
const float PI = 3.14159265;
const float WW = 1.20;        // opening
const float SILL = 0.80;
const float WY1 = 2.44;
const float RD = 0.19;        // reveal depth
const float GAP = 0.016;
const float YB = 1.70;        // how far down the blind is drawn
vec3 Lk, keyC, skyC, wallA, clothA, metalA;
float pxm;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }

// what is outside the glass, out of focus
vec3 skyBack(vec3 rd) {
  float up = rd.y / length(rd.xz), ang = atan(rd.x, -rd.z);
  vec3 haze = vec3(1.0, 0.975, 0.93) * 0.84;
  vec3 c = mix(haze, vec3(0.24, 0.47, 1.0) * 0.84, pow(smoothstep(-0.02, 0.50, up), 0.70));
  { float g = ang * 22.0 + 0.13, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.26 + 0.60 * hash(vec2(id, 12.0)), h = 0.02 + 0.06 * hash(vec2(id, 3.0)) + 0.20 * pow(hash(vec2(id, 17.0)), 5.0);
    float m = smoothstep(h + 0.022, h - 0.022, up) * smoothstep(w * 0.5 + 0.10, w * 0.5 - 0.10, abs(fx));
    c = mix(c, mix(vec3(0.46, 0.57, 0.76) * 0.84, haze, 0.40 * exp(-max(up, 0.0) * 12.0)), m * 0.75); }
  c = mix(c, mix(haze * 0.92, vec3(0.34, 0.50, 0.74) * 0.84, smoothstep(0.0, -0.30, up)), smoothstep(0.02, -0.03, up));
  return c;
}
float frameAt(float x, float y, float soft) {
  float b = max(smoothstep(WW * 0.5 - 0.050 - soft, WW * 0.5 - 0.050 + soft, abs(x)), max(smoothstep(WY1 - 0.050 - soft, WY1 - 0.050 + soft, y), smoothstep(SILL + 0.050 + soft, SILL + 0.050 - soft, y)));
  return max(b, smoothstep(0.022 + soft, 0.022 - soft, abs(x)));
}
// cloth lit from the room: a soft key from the upper left, and the grey light of the room
vec3 clothLight(vec3 n, float ao) {
  float w = sat((dot(n, Lk) + 0.35) / 1.35);
  return keyC * w * w + skyC * (0.45 + 0.55 * sat(n.z)) * ao;
}
// bead chain at the right-hand side
void chain(vec3 ro, vec3 rd, float top, inout vec3 col) {
  float tz = (-0.020 - ro.z) / rd.z; vec3 q = ro + rd * tz;
  float bot = 1.48, x1 = WW * 0.5 - 0.032, x2 = x1 - 0.024, rad = max(0.0023, 0.55 * pxm);
  float dsx = min(abs(q.x - x1), abs(q.x - x2));
  float dl = q.y > bot ? dsx : abs(length(vec2(q.x - 0.5 * (x1 + x2), q.y - bot)) - 0.012);
  float bead = 0.50 + 0.50 * smoothstep(0.15, 0.5, abs(fract(q.y / 0.0064) - 0.5) * 2.0);
  float m = smoothstep(rad + pxm * 0.6, rad - pxm * 0.2, dl) * step(q.y, top) * step(bot - 0.02, q.y) * bead;
  col = mix(col, vec3(0.74, 0.73, 0.71) * (keyC * 0.5 + skyC * 1.2), m * 0.95);
}

// ---------- roller ----------
vec3 roller(vec3 ro, vec3 rd, vec3 bg, float tBg) {
  vec3 col = bg; float t = tBg;
  const float TY = 2.395, TZ = -0.060, RR = 0.031, BARH = 0.028;
  float zf = TZ - RR;
  { float tc = (zf - ro.z) / rd.z; vec3 q = ro + rd * tc;
    if (tc < t && abs(q.x) < WW * 0.5 - GAP && q.y > YB + BARH && q.y < TY) { t = tc;
      float weave = noise(vec2(q.x * 700.0, q.y * 80.0)) * 0.5 + noise(vec2(q.x * 80.0, q.y * 700.0)) * 0.5;
      vec3 alb = clothA * (0.92 + 0.16 * weave) * (1.0 + 0.014 * sin(q.y * 46.0) * smoothstep(0.8, 0.1, TY - q.y));
      vec3 E = clothLight(vec3(0.0, 0.0, 1.0), 1.0);
      E *= 0.72 + 0.28 * smoothstep(0.0, 0.12, TY - RR - q.y);                                // under the roll
      E *= 1.0 - 0.10 * smoothstep(0.03, 0.0, WW * 0.5 - GAP - abs(q.x));
      E += skyC * 0.9 * exp(-max(q.y - YB - BARH, 0.0) / 0.20);                                // light coming up off the sill
      col = alb * E; } }
  { float tf = (zf + 0.011 - ro.z) / rd.z; vec3 q = ro + rd * tf;                              // bottom bar
    if (tf < t && abs(q.x) < WW * 0.5 - GAP + 0.003 && q.y > YB && q.y < YB + BARH) { t = tf;
      float g = (q.y - YB) / BARH;
      vec3 alb = mix(clothA, vec3(0.70, 0.69, 0.68), 0.6);
      col = alb * clothLight(vec3(0.0, 0.0, 1.0), 1.0) * (0.78 + 0.60 * smoothstep(0.55, 0.95, g) * smoothstep(1.0, 0.92, g) - 0.25 * smoothstep(0.25, 0.0, g)); } }
  if (rd.y > 0.0) { float tt = (YB - ro.y) / rd.y; vec3 q = ro + rd * tt;                      // its underside, seen from below
    if (tt < t && abs(q.x) < WW * 0.5 - GAP + 0.003 && q.z > zf - 0.004 && q.z < zf + 0.011) { t = tt; col = vec3(0.55) * (skyC * 1.6 + vec3(0.25)); } }
  { vec2 o = vec2(ro.y - TY, ro.z - TZ), dd = vec2(rd.y, rd.z);                                // the roll
    float a = dot(dd, dd), b = dot(o, dd), c = dot(o, o) - RR * RR, hh = b * b - a * c;
    if (hh > 0.0) { float tr = (-b - sqrt(hh)) / a; vec3 q = ro + rd * tr;
      if (tr < t && abs(q.x) < WW * 0.5 - 0.004) { t = tr; vec3 n = vec3(0.0, q.y - TY, q.z - TZ) / RR;
        float cap = step(WW * 0.5 - GAP, abs(q.x));
        vec3 alb = mix(clothA * (0.95 + 0.10 * noise(vec2(q.x * 400.0, atan(n.y, n.z) * 40.0))), vec3(0.84, 0.83, 0.81), cap);
        col = alb * clothLight(n, 0.9) * (0.62 + 0.38 * sat(0.6 - n.y)); } } }
  chain(ro, rd, TY + 0.02, col);
  return col;
}

// ---------- roman ----------
float romanH(vec2 q) {
  float edge = YB - 0.010 * (1.0 - pow(2.0 * q.x / WW, 2.0));       // the folds hang a little lower in the middle
  float s = q.y - edge, S = 0.285;
  if (s < S) {
    float k = s / 0.095, f = fract(k), i = floor(k);
    float bulge = pow(max(1.0 - pow(2.0 * f - 1.0, 2.0), 0.0), 0.42);
    return (0.008 + 0.036 * bulge * (1.0 - 0.08 * i) + 0.007 * (2.0 - i)) * smoothstep(S + 0.004, S - 0.03, s) + 0.002;
  }
  float r = (s - S) / 0.215;
  return 0.002 + 0.0045 * pow(sin(PI * fract(r)), 2.0) * (1.0 - 0.3 * noise(vec2(q.x * 3.0, floor(r))));
}
vec3 roman(vec3 ro, vec3 rd, vec3 bg, float tBg) {
  vec3 col = bg; float t = tBg;
  const float ZR = -0.085, HT = 2.395;
  float tA = (ZR + 0.060 - ro.z) / rd.z, tB = (ZR - 0.002 - ro.z) / rd.z, tC = -1.0, tPrev = tA;
  float hw2 = WW * 0.5 - 0.012;
  for (int i = 1; i <= 34; i++) {
    float tt = tA + (tB - tA) * float(i) / 34.0; vec3 q = ro + rd * tt;
    float edge = YB - 0.010 * (1.0 - pow(2.0 * q.x / WW, 2.0));
    if (abs(q.x) < hw2 && q.y > edge && q.y < HT && q.z - (ZR + romanH(q.xy)) < 0.0) {
      float a = tPrev, b = tt;
      for (int k = 0; k < 6; k++) { float m = 0.5 * (a + b); vec3 pm = ro + rd * m; float e2 = YB - 0.010 * (1.0 - pow(2.0 * pm.x / WW, 2.0));
        if (abs(pm.x) < hw2 && pm.y > e2 && pm.y < HT && pm.z - (ZR + romanH(pm.xy)) < 0.0) b = m; else a = m; }
      tC = b; break; }
    tPrev = tt;
  }
  if (tC > 0.0 && tC < t) { t = tC; vec3 q = ro + rd * tC;
    float e = 0.0016;
    float dy = (romanH(q.xy + vec2(0.0, e)) - romanH(q.xy - vec2(0.0, e))) / (2.0 * e);
    float dx = (romanH(q.xy + vec2(e * 4.0, 0.0)) - romanH(q.xy - vec2(e * 4.0, 0.0))) / (8.0 * e);
    vec3 n = normalize(vec3(-dx, -dy, 1.0));
    float edge = YB - 0.010 * (1.0 - pow(2.0 * q.x / WW, 2.0)), s = q.y - edge, S = 0.285;
    // a linen-like weave, with slubs
    float weave = noise(vec2(q.x * 420.0, q.y * 60.0)) * 0.5 + noise(vec2(q.x * 60.0, q.y * 420.0)) * 0.5;
    float slub = noise(vec2(q.x * 9.0, q.y * 330.0));
    vec3 alb = clothA * vec3(1.04, 1.0, 0.95) * (0.88 + 0.20 * weave + 0.10 * (slub - 0.5));
    float ao = 1.0;
    if (s < S) { float f = fract(s / 0.095); ao = 0.26 + 0.74 * smoothstep(0.0, 0.34, f) * (0.72 + 0.28 * smoothstep(1.0, 0.70, f)); }
    else { float r = fract((s - S) / 0.215); alb *= 1.0 - 0.16 * smoothstep(0.012, 0.0, min(r, 1.0 - r) * 0.215); ao = 0.92 + 0.08 * smoothstep(0.0, 0.1, min(r, 1.0 - r)); }
    vec3 E = clothLight(n, ao);
    E += skyC * 0.8 * exp(-max(s, 0.0) / 0.16) * sat(-n.y + 0.3);                              // sill light under the lowest fold
    E *= 0.80 + 0.20 * smoothstep(0.0, 0.10, HT - q.y);
    E *= 1.0 - 0.10 * smoothstep(0.025, 0.0, hw2 - abs(q.x));
    col = alb * E;
  }
  // headrail
  { float tf = (-0.028 - ro.z) / rd.z; vec3 q = ro + rd * tf;
    if (tf < t && abs(q.x) < WW * 0.5 - 0.006 && q.y > HT - 0.004 && q.y < WY1) { t = tf;
      float g = (q.y - HT) / (WY1 - HT);
      col = vec3(0.86, 0.85, 0.83) * (keyC * 0.55 + skyC * 1.2) * (0.78 + 0.22 * g) * (1.0 - 0.3 * smoothstep(0.85, 1.0, g)); } }
  if (rd.y > 0.0) { float tt = (HT - 0.004 - ro.y) / rd.y; vec3 q = ro + rd * tt;
    if (tt < t && abs(q.x) < WW * 0.5 - 0.006 && q.z > -0.095 && q.z < -0.028) { t = tt; col = vec3(0.60) * (skyC * 1.3 + vec3(0.15)); } }
  chain(ro, rd, HT + 0.03, col);
  return col;
}

// ---------- zebra ----------
float band(float y, float off) { float P = 0.130, f = fract((y - off) / P), w = max(pxm * 0.9 / P, 0.004); return smoothstep(0.0, w, f) * smoothstep(0.60 + w, 0.60, f); }   // 1 on a solid stripe
vec3 zebra(vec3 ro, vec3 rd, vec3 bg, float tBg) {
  vec3 col = bg; float t = tBg;
  const float Z1 = -0.058, Z2 = -0.088, CT = 2.365, BARH = 0.036;
  float hw2 = WW * 0.5 - GAP;
  float t2 = (Z2 - ro.z) / rd.z, t1 = (Z1 - ro.z) / rd.z;
  vec3 q2 = ro + rd * t2, q1 = ro + rd * t1;
  vec3 mesh = clothA * 1.5;
  // back layer
  if (t2 < t && abs(q2.x) < hw2 && q2.y > YB + BARH * 0.5 && q2.y < CT) {
    float o = band(q2.y, 0.018);
    float w = noise(vec2(q2.x * 500.0, q2.y * 70.0));
    vec3 solid = clothA * (0.90 + 0.14 * w) * (skyC * 0.9 + keyC * 0.10);
    float grid = 0.85 + 0.30 * (0.5 * step(0.5, fract(q2.x / 0.0030)) + 0.5 * step(0.5, fract(q2.y / 0.0030)));
    col = mix(mix(col, mesh * skyC * 1.5, 0.26 * grid), solid, o); t = t2;
  }
  // front layer
  if (t1 < t + 1.0 && abs(q1.x) < hw2 && q1.y > YB + BARH * 0.5 && q1.y < CT) {
    float o = band(q1.y, 0.0);
    float w = noise(vec2(q1.x * 500.0, q1.y * 70.0)) * 0.5 + noise(vec2(q1.x * 70.0, q1.y * 500.0)) * 0.5;
    vec3 E = clothLight(vec3(0.0, 0.0, 1.0), 1.0);
    E *= 0.78 + 0.22 * smoothstep(0.0, 0.10, CT - q1.y);
    E *= 1.0 - 0.10 * smoothstep(0.03, 0.0, hw2 - abs(q1.x));
    vec3 solid = clothA * (0.92 + 0.14 * w) * E;
    float grid = 0.85 + 0.30 * (0.5 * step(0.5, fract(q1.x / 0.0030)) + 0.5 * step(0.5, fract(q1.y / 0.0030)));
    col = mix(mix(col, mesh * (skyC * 1.3 + keyC * 0.25), 0.36 * grid), solid, o); t = min(t, t1);
  }
  // the round bar the cloth loops under
  { vec2 o = vec2(ro.y - (YB + BARH * 0.5), ro.z - (0.5 * (Z1 + Z2))), dd = vec2(rd.y, rd.z); float RR = BARH * 0.5 + 0.004;
    float a = dot(dd, dd), b = dot(o, dd), c = dot(o, o) - RR * RR, hh = b * b - a * c;
    if (hh > 0.0) { float tr = (-b - sqrt(hh)) / a; vec3 q = ro + rd * tr;
      if (abs(q.x) < hw2 + 0.004) { vec3 n = vec3(0.0, q.y - (YB + BARH * 0.5), q.z - 0.5 * (Z1 + Z2)) / RR;
        float cap = step(hw2 - 0.006, abs(q.x));
        vec3 alb = mix(clothA * 1.05, vec3(0.86, 0.85, 0.83), cap);
        col = alb * clothLight(n, 1.0) * (0.70 + 0.30 * sat(0.5 + n.y)); t = tr; } } }
  // cassette
  { float tf = (-0.020 - ro.z) / rd.z; vec3 q = ro + rd * tf;
    if (abs(q.x) < WW * 0.5 - 0.004 && q.y > CT && q.y < WY1) {
      float g = (q.y - CT) / (WY1 - CT);
      col = vec3(0.86, 0.85, 0.83) * (keyC * 0.55 + skyC * 1.2) * (0.70 + 0.34 * sin(PI * pow(g, 0.8))) ; t = tf; } }
  if (rd.y > 0.0) { float tt = (CT - ro.y) / rd.y; vec3 q = ro + rd * tt;
    if (abs(q.x) < WW * 0.5 - 0.004 && q.z > -0.105 && q.z < -0.020 && (q.z > Z1 + 0.004 || q.z < Z2 - 0.004 || abs(q.x) > hw2)) { col = vec3(0.60) * (skyC * 1.3 + vec3(0.12)); t = tt; } }
  chain(ro, rd, CT + 0.03, col);
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float vExt = asp < 1.4 ? 1.24 : 1.10;
  pxm = vExt / uResolution.y;
  vec3 ro = vec3(-0.66, 1.56, 2.75), ta = vec3(0.03, 1.965, -0.06);
  vec3 f = normalize(ta - ro), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f);
  float th = 0.5 * vExt / length(ta - ro);
  vec3 rd = normalize(f + rt * (uv.x - 0.5) * 2.0 * th * asp + up * (uv.y - 0.5) * 2.0 * th);

  Lk = normalize(vec3(-0.50, 0.55, 0.67));
  keyC = vec3(1.0, 0.965, 0.90) * 0.74;
  skyC = vec3(0.94, 0.97, 1.0) * 0.27;
  wallA = lin(uWall); clothA = lin(uCurtain); metalA = lin(uMetal);
  // how much light the blind lets past: a zebra leaves stripes of it
  float pass = uC * 0.30;

  // ---- the wall and the opening ----
  float tW = -ro.z / rd.z; vec3 p = ro + rd * tW; vec3 col;
  bool inside = abs(p.x) < WW * 0.5 && p.y > SILL && p.y < WY1;
  float tBg = tW;
  if (!inside) {
    vec3 E = (keyC * Lk.z + skyC * 1.5) * (0.90 + 0.10 * smoothstep(1.2, 0.0, abs(p.x)));
    // light spilling out of the opening onto the wall round it, and a little shade under the head
    float dx = abs(p.x) - WW * 0.5, dyb = SILL - p.y, dyt = p.y - WY1;
    float dout = length(max(vec3(dx, dyb, dyt), 0.0));
    E += vec3(0.95, 0.97, 1.0) * 0.30 * exp(-dout / 0.20) * smoothstep(YB + 0.2, YB - 0.3, p.y);
    col = wallA * (0.985 + 0.03 * noise(p.xy * 70.0)) * E;
    // sill board
    float ts = (0.034 - ro.z) / rd.z; vec3 q = ro + rd * ts;
    if (q.y > SILL - 0.032 && q.y < SILL && abs(q.x) < WW * 0.5 + 0.035) col = vec3(0.90, 0.89, 0.87) * (keyC * 0.7 + skyC * 1.6);
    else { float lxs = abs(p.x) - WW * 0.5 - 0.035; col *= 1.0 - 0.28 * smoothstep(0.02, -0.02, lxs) * smoothstep(0.09, 0.0, SILL - 0.032 - p.y) * step(p.y, SILL - 0.032); }
    if (rd.y < 0.0) { float tt = (SILL - ro.y) / rd.y; vec3 q2 = ro + rd * tt; if (q2.z > 0.0 && q2.z < 0.034 && abs(q2.x) < WW * 0.5 + 0.035) col = vec3(0.92, 0.91, 0.89) * (keyC * 0.8 + skyC * 2.6); }
    outColor = vec4(0.0);
  } else {
    float t = (-RD - ro.z) / rd.z; int what = 0;
    float sx = rd.x > 0.0 ? WW * 0.5 : -WW * 0.5;
    { float ts = (sx - ro.x) / rd.x; if (abs(rd.x) > 1e-5 && ts > tW && ts < t) { t = ts; what = 1; } }
    if (rd.y > 0.0) { float ts = (WY1 - ro.y) / rd.y; if (ts > tW && ts < t) { t = ts; what = 2; } }
    if (rd.y < 0.0) { float ts = (SILL - ro.y) / rd.y; if (ts > tW && ts < t) { t = ts; what = 3; } }
    vec3 q = ro + rd * t; tBg = t;
    float front = step(-0.09, q.z);
    float open = mix(1.0, max(smoothstep(YB + 0.06, YB - 0.24, q.y), pass), front);
    float leak = front * exp(-max(q.z + 0.09, 0.0) / 0.035) * smoothstep(0.10, 0.0, WW * 0.5 - abs(q.x)) * step(YB, q.y);
    vec3 skyE = vec3(0.95, 0.97, 1.0) * (1.05 * open + 0.55 * leak);
    if (what == 0) {
      float b = frameAt(q.x, q.y, 0.002);
      col = mix(skyBack(rd), vec3(0.80, 0.79, 0.77) * (skyC * 1.3 + keyC * 0.25 + skyE * 0.10), b);
    } else if (what == 1) {
      col = wallA * (skyE * 0.85 + skyC + keyC * 0.10) * (0.88 + 0.12 * smoothstep(0.0, 0.05, min(q.y - SILL, WY1 - q.y)));
    } else if (what == 2) {
      col = wallA * (skyE * 0.20 * smoothstep(0.0, -0.10, q.z + 0.09) + skyC * 0.9 + keyC * 0.05) * (0.78 + 0.22 * smoothstep(-0.03, 0.0, q.z));
    } else {
      col = vec3(0.92, 0.91, 0.89) * (skyE * 1.35 + skyC + keyC * 0.3 * step(0.0, q.z));
    }
  }
  vec3 bg = col;
  if (inside) {
    vec3 acc = vec3(0.0);
    if (uA > 0.002) acc += uA * roller(ro, rd, bg, tBg);
    if (uB > 0.002) acc += uB * roman(ro, rd, bg, tBg);
    if (uC > 0.002) acc += uC * zebra(ro, rd, bg, tBg);
    col = acc / max(uA + uB + uC, 1e-3);
  }

  col *= 0.86;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  vec2 vq = uv - 0.5; col *= 1.0 - 0.10 * dot(vq, vq);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.010;
  outColor = vec4(col, 1.0);
}

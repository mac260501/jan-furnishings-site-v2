// Blackout roller blinds coming down over a row of windows on a clear morning. Each window sits in a deep
// reveal; each blind has its own roll, bottom bar and chain. As they close the room darkens, until all that is
// left of the day is a thin line of light down each side of each blind.
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uD0;       // how far each blind is down, 0 to 1 (left to right)
uniform float uD1;
uniform float uD2;
uniform float uLook;     // sideways camera drift, -1 to 1
uniform float uMove;     // 0 to 1 while the blinds are travelling: the chains swing
uniform float uGlass;
uniform float uLive;
uniform vec3 uCloth;
uniform vec3 uWall;
uniform vec3 uFloor;
uniform vec3 uDay;
//COMMON
const float PI = 3.14159265;
const float CEIL = 2.92;
const float SILL = 0.50;
const float WY1 = 2.52;       // top of each opening
const float RD = 0.20;        // depth of the reveal
const float TY = 2.482;       // axis of the roll
const float TZ = -0.062;
const float GAP = 0.016;      // light gap down each side of the cloth
const float BARH = 0.030;     // bottom bar
float WW, PITCH, NW, gOpen;
vec3 L, sunC, sky, amb;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 sat3(vec3 x) { return clamp(x, 0.0, 1.0); }

float winIndex(float x) { return clamp(floor(x / PITCH + NW * 0.5), 0.0, NW - 1.0); }
float winCentre(float i) { return (i - (NW - 1.0) * 0.5) * PITCH; }
float dropOf(float i) { return i < 0.5 ? uD0 : (i < 1.5 ? uD1 : uD2); }
float rollR(float i) { return 0.019 + 0.015 * (1.0 - dropOf(i)); }
float barY(float i) { return mix(WY1 - 0.105, SILL + 0.0006, dropOf(i)); }     // underside of the bottom bar
float clothZ(float i) { return TZ - rollR(i); }

float inOpening(float lx, float y, float soft) {
  return smoothstep(WW * 0.5 + soft, WW * 0.5 - soft, abs(lx)) * smoothstep(SILL - soft, SILL + soft, y) * smoothstep(WY1 + soft, WY1 - soft, y);
}
// window frame and the bar between its two leaves, at the glass
float frameAt(float lx, float y, float soft) {
  float b = max(smoothstep(WW * 0.5 - 0.050 - soft, WW * 0.5 - 0.050 + soft, abs(lx)), max(smoothstep(WY1 - 0.050 - soft, WY1 - 0.050 + soft, y), smoothstep(SILL + 0.050 + soft, SILL + 0.050 - soft, y)));
  return max(b, smoothstep(0.024 + soft, 0.024 - soft, abs(lx)));
}
// direct sun reaching a point on the room side of the glass
float sunAt(vec3 p) {
  vec3 b = p + L * ((-RD - p.z) / L.z);
  float i = winIndex(b.x), cx = winCentre(i), lx = b.x - cx;
  float pen = 0.004 + 0.010 * length(b - p);
  float v = inOpening(lx, b.y, pen) * (1.0 - frameAt(lx, b.y, pen * 0.8));
  if (v < 0.001) return 0.0;
  if (p.z > 0.0) { vec3 a = p + L * (-p.z / L.z); v *= inOpening(a.x - cx, a.y, pen); }
  float zf = clothZ(i);
  if (p.z > zf) {
    vec3 c = p + L * ((zf - p.z) / L.z);
    float pc = 0.003 + 0.010 * length(c - p), yb = barY(i);
    float under = smoothstep(yb + pc, yb - pc, c.y);
    float side = smoothstep(WW * 0.5 - GAP - pc * 0.5, WW * 0.5 - GAP + pc * 0.5, abs(c.x - cx));
    v *= max(under, side * 0.9);
  }
  return v;
}
// soft daylight from whatever part of each window is still uncovered
vec3 skyFill(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float i = float(k); if (i > NW - 0.5) break;
    float yb = barY(i), h = max(yb - SILL, 0.0);
    vec3 s = vec3(winCentre(i), SILL + 0.5 * h, 0.0);
    vec3 l = s - p; float r2 = dot(l, l); l /= sqrt(r2);
    sum += sky * uGlass * WW * h * max(dot(n, l), 0.0) * abs(l.z) / (r2 + 0.35);
  }
  return sum * 0.36;
}
// light thrown back up by the sunlit patches on the floor
vec3 bounce(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float i = float(k); if (i > NW - 0.5) break;
    float yb = barY(i), h = max(yb - SILL, 0.0), yc = SILL + 0.5 * h;
    float t = yc / L.y; vec3 s = vec3(winCentre(i) - L.x * t, 0.0, -L.z * t - 0.1);
    vec3 l = s - p; float r2 = dot(l, l); l /= sqrt(r2);
    sum += sunC * lin(uFloor) * WW * h * (0.25 + 0.75 * max(dot(n, l), 0.0)) * max(-l.y + 0.15, 0.0) / (r2 + 0.9);
  }
  return sum * 0.085;
}
// the little daylight that still gets in down the two sides of a lowered blind
vec3 leak(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float i = float(k); if (i > NW - 0.5) break;
    float yb = max(barY(i), SILL), h = WY1 - yb, cx = winCentre(i);
    for (int e = 0; e < 2; e++) {
      vec3 s = vec3(cx + (e == 0 ? -1.0 : 1.0) * (WW * 0.5 - 0.01), yb + 0.5 * h, 0.02);
      vec3 l = s - p; l.y *= 0.45; float r2 = dot(l, l); l = normalize(s - p);
      sum += sky * uGlass * GAP * h * (0.3 + 0.7 * max(dot(n, l), 0.0)) / (r2 + 0.06);
    }
  }
  return sum * 0.11;
}
// the view: a clear morning over the same skyline
vec3 outside(vec3 ro, vec3 rd) {
  float up = rd.y / length(rd.xz);
  vec3 haze = vec3(1.0, 0.975, 0.93) * sky;
  vec3 c = mix(haze, vec3(0.28, 0.50, 0.98) * sky, pow(smoothstep(-0.02, 0.46, up), 0.66));
  float ang = atan(rd.x, -rd.z);
  { float g = ang * 52.0 + 0.4, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.30 + 0.55 * hash(vec2(id, 2.0)), h = 0.012 + 0.075 * pow(hash(vec2(id, 7.0)), 2.2);
    float m = smoothstep(h + 0.003, h - 0.003, up) * smoothstep(w * 0.5 + 0.03, w * 0.5 - 0.03, abs(fx));
    c = mix(c, mix(vec3(0.62, 0.71, 0.86) * sky, haze, 0.40 * exp(-max(up, 0.0) * 28.0)), m * 0.62); }
  { float g = ang * 25.0 + 0.13, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.22 + 0.70 * hash(vec2(id, 12.0)), h = 0.014 + 0.05 * hash(vec2(id, 3.0)) + 0.16 * pow(hash(vec2(id, 17.0)), 9.0);
    float sb = hash(vec2(id, 23.0));
    h *= 1.0 - 0.16 * sb * step(w * (0.18 + 0.2 * sb), abs(fx)) - 0.12 * step(0.5, sb) * step(w * 0.40, abs(fx));
    float m = smoothstep(h + 0.003, h - 0.003, up) * smoothstep(w * 0.5 + 0.02, w * 0.5 - 0.02, abs(fx));
    // sunlit on one face, glass catching the sky on the other
    vec3 bc = mix(vec3(0.40, 0.51, 0.70), vec3(0.78, 0.79, 0.80), step(0.0, fx)) * sky;
    c = mix(c, mix(bc, haze, 0.42 * exp(-max(up, 0.0) * 14.0)), m * 0.80); }
  { float a = ang + 0.062, h = 0.34, k = sat(1.0 - up / h);
    float w = 0.0009 + 0.0125 * pow(k, 1.25) + 0.004 * step(0.62, k) + 0.004 * step(0.86, k);
    float m = smoothstep(w + 0.0012, w - 0.0012, abs(a)) * step(up, h);
    c = mix(c, mix(vec3(0.50, 0.60, 0.76) * sky, haze, 0.42 * exp(-max(up, 0.0) * 10.0)), m * 0.80); }
  float low = smoothstep(0.004, -0.02, up);
  vec3 ground = mix(haze * 0.90, vec3(0.30, 0.46, 0.72) * sky, smoothstep(0.0, -0.30, up));
  ground *= 0.95 + 0.10 * noise(vec2(ang * 40.0, 2.2 / max(-up, 0.004)));
  return mix(c, ground, low);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float vExt = asp >= 1.0 ? 3.62 : mix(3.62, 4.7, sat((1.0 - asp) / 0.55));
  float halfW = 0.5 * vExt * asp;
  NW = halfW > 2.55 ? 3.0 : (halfW > 1.75 ? 2.0 : 1.0);
  WW = NW < 1.5 ? min(1.40, 2.0 * halfW - 0.60) : 1.28;
  PITCH = WW + 0.54;
  gOpen = (1.0 - uD0 + (NW > 1.5 ? 1.0 - uD1 : 0.0) + (NW > 2.5 ? 1.0 - uD2 : 0.0)) / NW;
  float pxm = vExt / uResolution.y;

  float D = 5.3;
  vec3 ro = vec3(0.22 * uLook, 1.31, D), ta = vec3(0.05 * uLook, 1.31, 0.0);
  vec3 f = normalize(ta - ro), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f);
  float th = 0.5 * vExt / D;
  vec3 rd = normalize(f + rt * (uv.x - 0.5) * 2.0 * th * asp + up * (uv.y - 0.5) * 2.0 * th);

  L = normalize(vec3(-0.40, 0.66, -0.64));
  vec3 day = lin(uDay);
  sky = day * 2.5;
  sunC = vec3(1.0, 0.95, 0.86) * 7.5;
  amb = sky * (vec3(0.90, 0.95, 1.0) * 0.0042 + vec3(1.0, 0.985, 0.96) * 0.27 * gOpen * gOpen);
  vec3 clothA = lin(uCloth), wallA = lin(uWall);

  // ---- room surfaces ----
  float tBest = 1e9; int what = 0;
  if (rd.y < 0.0) { float t = -ro.y / rd.y; if (t < tBest) { tBest = t; what = 1; } }
  if (rd.y > 0.0) { float t = (CEIL - ro.y) / rd.y; if (t < tBest) { tBest = t; what = 2; } }
  { float t = -ro.z / rd.z; if (t < tBest) { tBest = t; what = 3; } }
  // the sill board stands a little proud of the wall
  { float t = (0.036 - ro.z) / rd.z; vec3 q = ro + rd * t; float i = winIndex(q.x);
    if (t < tBest && q.y > SILL - 0.034 && q.y < SILL && abs(q.x - winCentre(i)) < WW * 0.5 + 0.035) { tBest = t; what = 4; } }
  if (rd.y < 0.0) { float t = (SILL - ro.y) / rd.y; vec3 q = ro + rd * t; float i = winIndex(q.x);
    if (t < tBest && q.z > 0.0 && q.z < 0.036 && abs(q.x - winCentre(i)) < WW * 0.5 + 0.035) { tBest = t; what = 5; } }

  vec3 p = ro + rd * tBest, n = vec3(0.0, 0.0, 1.0), col = vec3(0.0);
  float wi = winIndex(p.x), cx = winCentre(wi);

  // ---- inside a window opening: reveal, blind, glass ----
  if (what == 3 && abs(p.x - cx) < WW * 0.5 && p.y > SILL && p.y < WY1) {
    float d = dropOf(wi), yb = barY(wi), zf = clothZ(wi), rr = rollR(wi);
    float t = (-RD - ro.z) / rd.z; what = 10;                          // glass
    float sx = rd.x > 0.0 ? cx + WW * 0.5 : cx - WW * 0.5;
    { float ts = (sx - ro.x) / rd.x; if (abs(rd.x) > 1e-5 && ts > tBest && ts < t) { t = ts; what = 11; } }          // reveal side
    if (rd.y > 0.0) { float ts = (WY1 - ro.y) / rd.y; if (ts > tBest && ts < t) { t = ts; what = 12; } }              // reveal top
    if (rd.y < 0.0) { float ts = (SILL - ro.y) / rd.y; if (ts > tBest && ts < t) { t = ts; what = 13; } }             // sill
    // cloth
    { float tc = (zf - ro.z) / rd.z; vec3 q = ro + rd * tc;
      if (tc < t && abs(q.x - cx) < WW * 0.5 - GAP && q.y > yb + BARH && q.y < TY) { t = tc; what = 14; } }
    // bottom bar: front, top and underside
    { float tf = (zf + 0.011 - ro.z) / rd.z; vec3 q = ro + rd * tf;
      if (tf < t && abs(q.x - cx) < WW * 0.5 - GAP + 0.003 && q.y > yb && q.y < yb + BARH) { t = tf; what = 15; } }
    if (rd.y < 0.0) { float tt = (yb + BARH - ro.y) / rd.y; vec3 q = ro + rd * tt;
      if (tt < t && abs(q.x - cx) < WW * 0.5 - GAP + 0.003 && q.z > zf - 0.004 && q.z < zf + 0.011) { t = tt; what = 16; } }
    if (rd.y > 0.0) { float tt = (yb - ro.y) / rd.y; vec3 q = ro + rd * tt;
      if (tt < t && abs(q.x - cx) < WW * 0.5 - GAP + 0.003 && q.z > zf - 0.004 && q.z < zf + 0.011) { t = tt; what = 17; } }
    // the roll
    vec3 tn = vec3(0.0);
    { vec2 o = vec2(ro.y - TY, ro.z - TZ), dd = vec2(rd.y, rd.z);
      float a = dot(dd, dd), b = dot(o, dd), c = dot(o, o) - rr * rr, hh = b * b - a * c;
      if (hh > 0.0) { float tr = (-b - sqrt(hh)) / a; vec3 q = ro + rd * tr;
        if (tr < t && abs(q.x - cx) < WW * 0.5 - 0.004) { t = tr; what = 18; tn = vec3(0.0, q.y - TY, q.z - TZ) / rr; } } }
    tBest = t; p = ro + rd * t;
    float lx = p.x - cx;
    // how much sky a point in the reveal can see: all of it below the bar, a sliver beside the cloth above it
    float front = step(zf, p.z);
    float open = mix(1.0, smoothstep(yb + 0.05, yb - 0.22, p.y) * sat((yb - SILL) / 0.04), front);
    float leak = front * exp(-max(p.z - zf, 0.0) / 0.030) * smoothstep(0.10, 0.0, WW * 0.5 - abs(lx)) * step(yb, p.y);
    vec3 skyE = sky * uGlass * (0.50 * open + 0.34 * leak * vec3(0.86, 0.93, 1.0));
    if (what == 10) {
      float b = frameAt(lx, p.y, 0.002);
      vec3 glass = outside(ro, rd) * uGlass * 0.74;
      vec3 frame = vec3(0.62, 0.61, 0.59) * (amb * 2.4 + skyE * 0.16) + vec3(0.002);
      col = mix(glass, frame, b);
    } else if (what == 11) {
      n = vec3(-sign(rd.x), 0.0, 0.0);
      vec3 E = skyE * 0.9 + sunC * max(dot(n, L), 0.0) * sunAt(p) + amb + bounce(p, n) * 0.5;
      E *= 0.86 + 0.14 * smoothstep(0.0, 0.05, min(p.y - SILL, WY1 - p.y));
      col = wallA * E;
    } else if (what == 12) {
      n = vec3(0.0, -1.0, 0.0);
      col = wallA * (skyE * 0.14 * smoothstep(0.0, -0.12, p.z - zf) + amb + bounce(p, n) * 0.6) * (0.75 + 0.25 * smoothstep(-0.02, 0.0, p.z));
    } else if (what == 13) {
      n = vec3(0.0, 1.0, 0.0);
      vec3 E = skyE * 1.5 + sunC * L.y * sunAt(p) + amb;
      // the bar sits on the sill at the end: a soft contact shadow under it
      E *= 1.0 - 0.6 * exp(-abs(p.z - zf) / 0.02) * smoothstep(0.08, 0.0, yb - SILL);
      col = vec3(0.86, 0.85, 0.83) * E;
    } else if (what == 14) {
      // blackout cloth: nothing comes through it; it only shows what light is left in the room
      float edge = WW * 0.5 - GAP - abs(lx);
      float weave = noise(vec2(p.x * 520.0, p.y * 60.0)) * 0.5 + noise(vec2(p.x * 60.0, p.y * 520.0)) * 0.5;
      vec3 alb = clothA * (0.93 + 0.14 * weave) * (1.0 + 0.016 * sin(p.y * 46.0) * smoothstep(0.9, 0.2, TY - p.y));
      vec3 E = amb * 1.25 + bounce(p, n);
      E += sky * uGlass * 0.060 * exp(-max(p.y - yb - BARH, 0.0) / 0.22) * smoothstep(0.02, 0.30, yb - SILL);     // sill light on the lower cloth
      E *= 1.0 - 0.10 * smoothstep(0.035, 0.0, edge);                                                          // the edges curl a hair toward the glass
      E *= 0.78 + 0.22 * smoothstep(0.0, 0.10, TY - rr - p.y);                                                   // shade under the roll
      col = alb * E;
    } else if (what == 15 || what == 16 || what == 17) {
      vec3 alb = mix(clothA, vec3(0.62, 0.61, 0.60), 0.55);
      vec3 E = amb * 1.3 + bounce(p, n);
      if (what == 16) E = amb * 2.0 + bounce(p, vec3(0.0, 1.0, 0.0)) * 0.3 + skyE * 0.5;
      if (what == 17) E = amb * 0.6 + sky * uGlass * 0.25 * smoothstep(0.02, 0.2, yb - SILL);
      float g = (p.y - yb) / BARH;
      if (what == 15) E *= 0.80 + 0.55 * smoothstep(0.55, 0.95, g) * smoothstep(1.0, 0.92, g) - 0.26 * smoothstep(0.22, 0.0, g);
      col = alb * E;
    } else {
      // the roll: cloth wound on a tube, with a white cap at each end
      float cap = step(WW * 0.5 - GAP, abs(lx));
      vec3 alb = mix(clothA * (0.96 + 0.08 * noise(vec2(p.x * 300.0, atan(tn.y, tn.z) * 40.0))), vec3(0.80, 0.79, 0.77), cap);
      vec3 E = (amb * 1.3 + bounce(p, tn)) * (0.45 + 0.55 * sat(tn.z * 0.8 + 0.4 - tn.y * 0.5));
      col = alb * E;
    }
    // bead chain on the right: two strands and a loop, in front of the cloth
    {
      float tz = (-0.022 - ro.z) / rd.z; vec3 q = ro + rd * tz;
      if (tz < t + 0.3) {
        float bot = 1.12, swing = uMove * uLive * 0.010 * sin(uTime * 5.2 + wi * 1.7) * sat((TY - q.y) / 1.2);
        float x1 = cx + WW * 0.5 - 0.034 + swing, x2 = x1 - 0.024;
        float rad = max(0.0022, 0.55 * pxm);
        float dsx = min(abs(q.x - x1), abs(q.x - x2));
        float dl = q.y > bot ? dsx : abs(length(vec2(q.x - 0.5 * (x1 + x2), q.y - bot)) - 0.012);
        float bead = 0.55 + 0.45 * smoothstep(0.2, 0.5, abs(fract(q.y / 0.0062) - 0.5) * 2.0);
        float m = smoothstep(rad + pxm * 0.6, rad - pxm * 0.2, dl) * step(q.y, TY + 0.02) * step(bot - 0.02, q.y) * mix(1.0, bead, sat(0.003 / pxm - 0.3));
        vec3 cc = vec3(0.70, 0.69, 0.67) * (amb * 2.2 + bounce(q, n) + skyE * 0.10);
        col = mix(col, cc, m * 0.92);
      }
    }
  } else if (what == 1) {
    // ---- floor: oiled oak boards running toward the windows ----
    float bw = 0.165, bx = p.x / bw, id = floor(bx);
    float len = 1.7 + 0.9 * hash(vec2(id, 1.0)), bz = (p.z + hash(vec2(id, 5.0)) * 3.0) / len, jd = floor(bz);
    float tone = hash(vec2(id, jd));
    vec3 alb = lin(uFloor) * (0.80 + 0.36 * tone);
    alb *= 0.90 + 0.20 * noise(vec2(p.x * 95.0 + tone * 40.0, p.z * 3.2));
    alb *= 0.94 + 0.10 * noise(vec2(p.x * 14.0 + tone * 9.0, p.z * 0.9));
    float seam = max(smoothstep(0.0022, 0.0, 0.5 * bw - abs(fract(bx) - 0.5) * bw), smoothstep(0.0022, 0.0, 0.5 * len - abs(fract(bz) - 0.5) * len));
    alb *= 1.0 - 0.45 * seam;
    n = vec3(0.0, 1.0, 0.0);
    vec3 E = sunC * L.y * sunAt(p) + skyFill(p, n) + amb + bounce(p, n) * 0.4 + leak(p, n);
    E *= 1.0 - 0.25 * exp(-p.z / 0.10);                                   // where floor meets wall
    col = alb * E;
    // the finish mirrors the windows, softly
    vec3 r = reflect(rd, n); vec3 acc = vec3(0.0);
    for (int k = 0; k < 4; k++) {
      float kk = float(k) / 3.0;
      vec3 q = normalize(r + vec3((kk - 0.5) * 0.02, (kk * kk - 0.10) * 0.22, 0.0));
      float tw = -p.z / q.z; vec3 w = p + q * tw; float i = winIndex(w.x), lx = w.x - winCentre(i);
      float sf = 0.02 + 0.035 * tw * kk;
      float win = inOpening(lx, w.y, sf);
      float openPart = smoothstep(barY(i) + sf, barY(i) - sf, w.y);
      vec3 seen = mix(clothA * amb * 1.3, outside(p, q) * uGlass, openPart);
      float gw = 0.010 + sf * 0.45;
      seen += sky * uGlass * 0.55 * exp(-pow((abs(lx) - (WW * 0.5 - GAP * 0.5)) / gw, 2.0)) * (1.0 - openPart) * GAP / (GAP + gw);
      acc += mix(wallA * (amb + bounce(w, vec3(0.0, 0.0, 1.0))), seen, win) * (1.0 - 0.55 * kk);
    }
    float fr = 0.030 + 0.52 * pow(1.0 - sat(-rd.y), 5.0);
    col += acc / 2.9 * fr;
  } else if (what == 2) {
    // ---- ceiling ----
    n = vec3(0.0, -1.0, 0.0);
    vec3 E = amb * 1.05 + bounce(p, n) * 1.25 + skyFill(p, n) * 0.5 + leak(p, n) * 0.6;
    E *= 1.0 - 0.22 * exp(-p.z / 0.35);
    col = wallA * 1.03 * E;
  } else if (what == 4 || what == 5) {
    // ---- sill board ----
    float yb = barY(wi);
    vec3 E = amb * 1.2 + bounce(p, n);
    if (what == 5) { n = vec3(0.0, 1.0, 0.0); E = amb + sky * uGlass * 0.55 * smoothstep(0.0, 0.25, yb - SILL) + sunC * L.y * sunAt(p); }
    col = vec3(0.86, 0.85, 0.83) * E;
  } else {
    // ---- the wall between and around the windows ----
    vec3 E = amb + bounce(p, n) + leak(p, n) * 0.8;
    E *= 0.74 + 0.26 * smoothstep(CEIL, CEIL - 0.35, p.y);
    E *= 0.80 + 0.20 * smoothstep(0.0, 0.30, p.y);
    vec3 alb = wallA * (0.985 + 0.03 * noise(p.xy * 60.0));
    float skirt = smoothstep(0.092, 0.088, p.y);
    alb = mix(alb, vec3(0.80), skirt);
    E *= 1.0 - 0.30 * smoothstep(0.012, 0.0, abs(p.y - 0.098));
    // shadow under each sill board
    float lxs = abs(p.x - cx) - WW * 0.5 - 0.035;
    E *= 1.0 - 0.30 * smoothstep(0.02, -0.02, lxs) * smoothstep(0.10, 0.0, SILL - 0.034 - p.y) * step(p.y, SILL - 0.034);
    col = alb * E;
  }

  // ---- air: sunbeams, and the dust in them ----
  {
    float tMax = min(tBest, 9.0), acc = 0.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int k = 0; k < 14; k++) { vec3 q = ro + rd * tMax * (float(k) + j) / 14.0; if (q.z > 0.04 && q.y > 0.0 && q.y < CEIL) acc += sunAt(q); }
    col += sunC * acc / 14.0 * tMax * 0.0030 * (0.10 + 0.90 * pow(1.0 - gOpen, 1.5));
  }
  for (int k = 0; k < 3; k++) {
    float zi = 0.7 + 1.2 * float(k);
    float t = (zi - ro.z) / rd.z; if (t > tBest) continue;
    vec3 q = ro + rd * t; vec2 g = q.xy / 0.11 + vec2(float(k) * 3.3, uLive * uTime * 0.035 * (1.0 + 0.3 * float(k)));
    vec2 id = floor(g); vec2 o = vec2(hash(id + 1.7), hash(id + 9.1));
    o += 0.18 * uLive * vec2(sin(uTime * 0.31 + o.y * 20.0), cos(uTime * 0.23 + o.x * 20.0));
    float r = length(fract(g) - 0.5 - (o - 0.5) * 0.6) * 0.11;
    float size = 0.0016 + 0.0016 * hash(id + 4.4);
    col += sunC * 0.16 * sunAt(q) * smoothstep(size, size * 0.3, r) * (0.4 + 0.6 * hash(id + 2.2)) * smoothstep(0.30, 0.05, gOpen) * smoothstep(2.3, 1.5, q.y);
  }
  // ---- light bleeding round the bright openings, as it does in a lens ----
  {
    float tw = -ro.z / rd.z; vec2 w = (ro + rd * tw).xy;
    for (int k = 0; k < 3; k++) {
      float i = float(k); if (i > NW - 0.5) break;
      float c0 = winCentre(i), yb = barY(i), d = dropOf(i);
      float h = max(yb - SILL, 0.0);
      vec2 dd = max(abs(w - vec2(c0, SILL + 0.5 * h)) - vec2(WW * 0.5, 0.5 * h), 0.0);
      float dist = length(dd);
      col += sky * (0.022 * exp(-dist * 2.4) + 0.050 * exp(-dist * 10.0)) * mix(0.3, 1.0, sat(dist * 30.0)) * sat(h / 0.05) * (0.25 + 0.75 * (1.0 - d));
      // the two side gaps
      float ys = clamp(w.y, max(yb, SILL), WY1 - 0.06);
      float dg = length(vec2(abs(w.x - c0) - (WW * 0.5 - GAP * 0.5), w.y - ys));
      col += sky * vec3(0.86, 0.93, 1.0) * (0.010 * exp(-dg * 11.0) + 0.045 * exp(-dg * 70.0)) * d * (1.0 - 0.6 * gOpen);
    }
  }

  // the eye adjusts as the room darkens
  float level = 0.026 + 0.974 * pow(gOpen, 0.85);
  float expo = 0.60 / (0.20 + level);
  col *= expo;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(sat3(col), vec3(1.0 / 2.2));
  vec2 vq = uv - 0.5; col *= 1.0 - 0.22 * dot(vq, vq) * 1.6;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) * 0.012;
  outColor = vec4(col, 1.0);
}

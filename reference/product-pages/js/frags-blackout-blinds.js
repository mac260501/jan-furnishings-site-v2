// Built from ../shaders/blind.frag and ../shaders/blindtypes.frag with common.glsl pasted in at //COMMON.
var HERO_FRAG = `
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
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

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
`;
var HEADING_FRAG = `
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
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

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
`;

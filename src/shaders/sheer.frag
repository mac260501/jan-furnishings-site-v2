// Sheer curtains drawn across a tall window late in the day. Same room as the blackout page, but here the cloth
// lets light through: the low sun glows in the weave, the folds stripe the floor, and a breeze moves the panels.
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uClose;    // 0 open, 1 drawn
uniform float uLag;      // how far the hems trail behind the tops, in metres
uniform float uLook;     // sideways camera drift, -1 to 1
uniform float uWind;     // 0 still air, 1 a proper gust
uniform float uGlass;
uniform float uLive;     // 0 holds everything still
uniform vec3 uSheer;     // cloth colour
uniform vec3 uWall;
uniform vec3 uFloor;
uniform vec3 uDay;
//COMMON
const float PI = 3.14159265;
const float ZC = 0.26;        // the sheers hang this far in front of the glass
const float AMP = 0.048;      // fold depth
const float CEIL = 2.92;
const float WY0 = 0.03;       // glass from the floor almost to the ceiling
const float WY1 = 2.88;
const float TAU0 = 0.20;      // how much one flat layer of the weave stops
float WH, XO, NF, gLead, gCover, gThick, gBil, gA, gS, gPitch;
vec3 SUN, sunC, sky, roomE;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 sat3(vec3 x) { return clamp(x, 0.0, 1.0); }

// where the leading edge of each panel is at height y
float lead(float y) { return gLead + uLag * pow(sat(1.0 - y / CEIL), 1.7); }

// cloth: depth of the surface in front of (+) or behind (-) the hanging plane. mask is 1 on cloth.
// Also leaves behind how much weave a ray meets there (gThick) and how far the breeze has pushed it (gBil).
float cloth(vec2 q, out float mask) {
  float seed = q.x < 0.0 ? 3.7 : 11.3, t = uTime * uLive;
  float hang = pow(sat(1.0 - q.y / CEIL), 1.6);
  float sway = uWind * hang * (0.050 * sin(t * 0.55 + q.y * 0.8) + 0.022 * sin(t * 1.13 + q.y * 2.1 + 1.7));
  float ax = abs(q.x - sway), ld = lead(q.y) + uWind * hang * hang * (0.05 + 0.07 * sin(t * 0.63 + seed));
  // slow gusts that travel along the window, and smaller eddies inside them
  float g1 = noise(vec2(q.x * 0.50 - t * 0.15, t * 0.10 + 3.0));
  float g2 = noise(vec2(q.x * 1.25 + t * 0.30, q.y * 0.85 - t * 0.38));
  float gust = uWind * (0.34 * g1 * g1 + 0.012);
  float bil = hang * (gust + uWind * 0.07 * (g2 - 0.5)) + uWind * hang * 0.014 * sin(q.y * 6.5 - t * 2.4 + q.x * 1.8);
  float hem = 0.014 + 0.50 * gust + uWind * 0.02 * (noise(vec2(q.x * 2.2 + t * 0.5, 7.0)) - 0.3);
  mask = step(ld, ax) * step(ax, XO) * step(hem, q.y) * step(q.y, CEIL + 0.01);
  float width = XO - ld, pitch = width / NF;
  float u = (XO - ax) / width * NF;
  float loose = 0.34 + 0.66 * smoothstep(CEIL - 0.1, 1.0, q.y);
  float uu = u + loose * (0.62 * (noise(vec2(u * 0.45 + seed, q.y * 0.38)) - 0.5) + 0.07 * sin(u * 1.9 + q.y * 1.4 + seed)) + 0.20 * (noise(vec2(u * 0.9 + seed * 1.7, 9.0)) - 0.5);
  uu += uWind * hang * 0.26 * sin(t * 1.2 - q.y * 2.0 + u * 0.6 + seed);
  float a = AMP * (0.97 + 0.27 * sin(uu * 1.37 + seed * 3.0) * cos(uu * 0.61 + q.y * 0.3));
  a *= min(1.0, pitch / (AMP * 2.3));
  float flat_ = 1.0 - 0.38 * sat(bil / 0.2);         // a billowing sheet pulls its folds flatter
  a *= flat_;
  // how much cloth a ray meets: more on the flanks of a fold, much more where the panel is gathered
  float F = XO * 2.4 / width * flat_, s = sin(uu * 2.0 * PI);
  float th = sqrt(1.0 + max(F * F - 1.0, 0.0) * 2.0 * s * s);
  th *= 1.0 + 1.1 * smoothstep(0.102, 0.098, q.y - hem);                 // doubled hem
  th *= 1.0 + 0.9 * smoothstep(0.030, 0.026, ax - ld);                   // side hem
  th *= 1.0 + 2.4 * smoothstep(CEIL - 0.088, CEIL - 0.084, q.y);         // heading tape
  gThick = th; gBil = bil; gA = a; gPitch = pitch; gS = s * (q.x < 0.0 ? 1.0 : -1.0);
  return a * cos(uu * 2.0 * PI) + bil;
}
float clothAt(vec2 q) { float m; return cloth(q, m); }
// the part of direct sunlight that passes straight through the sheers at a point on their plane
float sheerT(vec2 c) { float m; cloth(c, m); return mix(1.0, exp(-TAU0 * gThick), m); }

float sheerTfast(vec2 c) { float ax = abs(c.x); float m = step(lead(c.y), ax) * step(0.03, c.y); return mix(1.0, 0.58, m); }
// glazing bars
float bars(vec2 w, float soft) {
  float np = floor(WH * 2.0 / 1.6 + 0.5); np += 1.0 - mod(np, 2.0); float sp = WH * 2.0 / np;
  float dx = abs(fract((w.x + WH) / sp + 0.5) - 0.5) * sp;
  float v = smoothstep(0.022 + soft, 0.022 - soft, dx);
  float fr = max(smoothstep(WH - 0.035 - soft, WH - 0.035 + soft, abs(w.x)), max(smoothstep(WY1 - 0.035 - soft, WY1 - 0.035 + soft, w.y), smoothstep(WY0 + 0.035 + soft, WY0 + 0.035 - soft, w.y)));
  return max(v, fr);
}
float inWindow(vec2 w, float soft) {
  return smoothstep(WH + soft, WH - soft, abs(w.x)) * smoothstep(WY0 - soft, WY0 + soft, w.y) * smoothstep(WY1 + soft, WY1 - soft, w.y);
}
// direct sun that has come through the glass to a point (the sheers are not counted here)
float glassSun(vec3 p) {
  float tw = -p.z / SUN.z; vec3 w = p + SUN * tw;
  float soft = 0.004 + 0.008 * tw;
  return inWindow(w.xy, soft) * (1.0 - bars(w.xy, soft * 0.7));
}
float sunAir(vec3 p) { float v = glassSun(p); if (p.z > ZC + 0.03) { vec3 c = p + SUN * ((ZC - p.z) / SUN.z); v *= sheerTfast(c.xy); } return v; }
// direct sun reaching a point inside the room
float sunAt(vec3 p) {
  float v = glassSun(p);
  if (v > 0.001 && p.z > ZC + 0.03) { vec3 c = p + SUN * ((ZC - p.z) / SUN.z); float far = min(0.012 * length(c - p), 0.05); v *= 0.5 * (sheerT(c.xy + vec2(far, far * 1.4)) + sheerT(c.xy - vec2(far, far * 1.4))); }
  return v;
}
// soft light from the window as a whole: the sky, plus the glow of sunlit cloth
vec3 windowLight(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  vec3 Lw = sky * uGlass * vec3(1.0, 0.90, 0.78) * (1.0 - 0.30 * gCover) + sunC * 0.040 * gCover;
  for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) {
    vec3 s = vec3(WH * (float(i) - 0.5) * 1.1, WY0 + (WY1 - WY0) * (float(j) + 0.5) / 3.0, ZC * gCover);
    vec3 l = s - p; float r2 = dot(l, l); l /= sqrt(r2);
    sum += Lw * max(dot(n, l), 0.0) * abs(l.z) / (r2 + 0.15);
  }
  return sum * (2.0 * WH) * (WY1 - WY0) / 6.0;
}
// the view: a low sun over water, with the city in silhouette
vec3 outside(vec3 ro, vec3 rd, float veil) {
  float up = rd.y / length(rd.xz);
  float toSun = max(dot(rd, SUN), 0.0);
  vec3 warm = vec3(1.0, 0.74, 0.46) * 1.30, cool = vec3(0.44, 0.60, 0.92);
  vec3 haze = warm * sky;
  vec3 c = mix(haze, cool * sky, pow(smoothstep(-0.02, 0.42, up), 0.70));
  c += sky * vec3(1.0, 0.72, 0.40) * (0.8 * pow(toSun, 10.0) + 1.6 * pow(toSun, 40.0));
  float ang = atan(rd.x, -rd.z);
  float back = 1.0 - 0.45 * pow(toSun, 3.0);          // towers near the sun are lost in the glare
  float e = 0.003 + 0.004 * veil;
  { float g = ang * 52.0 + 0.4, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.30 + 0.55 * hash(vec2(id, 2.0)), h = 0.012 + 0.075 * pow(hash(vec2(id, 7.0)), 2.2);
    float m = smoothstep(h + e, h - e, up) * smoothstep(w * 0.5 + 0.03, w * 0.5 - 0.03, abs(fx));
    c = mix(c, mix(vec3(0.66, 0.60, 0.62) * sky, haze, 0.55 * exp(-max(up, 0.0) * 26.0)), m * 0.46 * back); }
  { float g = ang * 25.0 + 0.13, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.22 + 0.70 * hash(vec2(id, 12.0)), h = 0.014 + 0.05 * hash(vec2(id, 3.0)) + 0.16 * pow(hash(vec2(id, 17.0)), 9.0);
    float sb = hash(vec2(id, 23.0));
    h *= 1.0 - 0.16 * sb * step(w * (0.18 + 0.2 * sb), abs(fx)) - 0.12 * step(0.5, sb) * step(w * 0.40, abs(fx));
    float m = smoothstep(h + e, h - e, up) * smoothstep(w * 0.5 + 0.02, w * 0.5 - 0.02, abs(fx));
    c = mix(c, mix(vec3(0.48, 0.44, 0.50) * sky, haze, 0.50 * exp(-max(up, 0.0) * 13.0)), m * 0.74 * back); }
  { float a = ang - 0.105, h = 0.34, k = sat(1.0 - up / h);
    float w = 0.0009 + 0.0125 * pow(k, 1.25) + 0.004 * step(0.62, k) + 0.004 * step(0.86, k);
    float m = smoothstep(w + 0.0012 + e * 0.3, w - 0.0012, abs(a)) * step(up, h);
    c = mix(c, mix(vec3(0.50, 0.46, 0.52) * sky, haze, 0.45 * exp(-max(up, 0.0) * 9.0)), m * 0.72 * back); }
  // the sun itself
  c += sunC * (2.2 * smoothstep(0.99990, 0.99996, toSun) + 0.25 * pow(toSun, 900.0));
  // water below the horizon, with the sun's path across it
  float low = smoothstep(0.004, -0.014, up);
  vec3 sea = mix(haze * 0.90, vec3(0.50, 0.56, 0.66) * sky, smoothstep(0.0, -0.36, up));
  float daz = ang - atan(SUN.x, -SUN.z);
  float path = exp(-daz * daz * 90.0) * exp(up * 3.2);
  float rip = 0.55 + 0.45 * noise(vec2(ang * 240.0, 3.0 / max(-up, 0.004) + uTime * uLive * 0.35));
  sea += sunC * 0.11 * path * rip * rip;
  c = mix(c, sea, low);
  // balcony: a tiled floor and a glass rail
  if (rd.y < 0.0) { float t = -ro.y / rd.y; vec3 b = ro + rd * t; if (b.z > -1.35 && b.z < 0.0) {
    vec2 tl = abs(fract(b.xz / 0.60) - 0.5);
    c = (sky * vec3(0.52, 0.47, 0.42) + sunC * 0.045) * (0.86 + 0.14 * noise(b.xz * 9.0)) * (1.0 - 0.22 * smoothstep(0.492, 0.498, max(tl.x, tl.y))); } }
  float tr = (-1.35 - ro.z) / rd.z; vec3 r = ro + rd * tr;
  if (r.y > 0.0 && r.y < 1.08) c = mix(c, sky * vec3(0.92, 0.88, 0.80), 0.14);
  c = mix(c, sky * vec3(0.20, 0.18, 0.17), smoothstep(0.018, 0.010, abs(r.y - 1.09)));
  return c;
}
// how brightly sunlit weave glows when you look through it toward the sun
float phase(vec3 rd) {
  float c = sat(dot(rd, SUN));
  return 0.075 + 0.13 * pow(c, 8.0) + 0.38 * pow(c, 60.0) + 5.0 * pow(c, 600.0);
}
// what the sheer itself sends toward the eye from a point on it
vec3 glow(vec3 p, vec3 rd, float front) {
  float W = 0.80 * inWindow(p.xy, 0.14) + 0.20 * inWindow(p.xy, 0.55);
  vec3 skyB = sky * uGlass * mix(vec3(1.0, 0.86, 0.68), vec3(0.78, 0.86, 1.0), sat(smoothstep(0.6, 2.6, p.y) * 0.7 + 0.5 * smoothstep(0.2, 1.6, (p.x - SUN.x * 5.0) / WH)));
  return lin(uSheer) * (skyB * W * 0.66 + sunC * (glassSun(p) * phase(rd) + 0.03 * inWindow(p.xy, 0.45)) + roomE * front);
}
// what a ray sees when it looks back at the window wall from inside the room (used for reflections)
vec3 lookBack(vec3 o, vec3 d, float soft) {
  float tw = -o.z / d.z; vec3 w = o + d * tw;
  float win = inWindow(w.xy, soft) * (1.0 - bars(w.xy, soft));
  vec3 c = mix(lin(uWall) * roomE * 0.8, outside(o, d, 1.0) * uGlass, win);
  vec3 q = o + d * ((ZC - o.z) / d.z); float m; cloth(q.xy, m);
  float a = (1.0 - exp(-TAU0 * gThick)) * m;
  return c * (1.0 - a) + glow(q, d, 0.8) * a;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float vExt = asp >= 1.0 ? mix(4.15, 4.4, sat((asp - 1.0) / 0.2)) - 0.25 * sat((asp - 1.6) / 0.6) : mix(4.15, 4.7, sat((1.0 - asp) / 0.55));
  XO = 0.5 * vExt * asp;
  WH = min(3.6, XO - 0.10);
  NF = floor(XO * 2.4 / 0.34 + 0.5);
  float stack = NF * 0.026 + 0.05;
  float c01 = sat(uClose);
  gLead = mix(XO - stack, -0.02, c01);
  gCover = sat(1.0 - max(min(gLead, WH), 0.0) / WH);

  // camera
  float D = 5.3;
  vec3 ro = vec3(0.22 * uLook, 1.40, D), ta = vec3(0.05 * uLook, 1.26, 0.0);
  vec3 f = normalize(ta - ro), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f);
  float th = 0.5 * vExt / D;
  vec3 rd = normalize(f + rt * (uv.x - 0.5) * 2.0 * th * asp + up * (uv.y - 0.5) * 2.0 * th);

  // the sun sits low in the left of the window
  SUN = normalize(vec3(-0.40 * WH, 2.12 - 1.40, -D));
  vec3 day = lin(uDay);
  sky = day * 2.4;
  sunC = vec3(1.0, 0.78, 0.52) * 15.0;
  // light that has bounced round the room: more of it when more sun gets in
  float Tm = mix(1.0, 0.62, gCover);
  roomE = sunC * 0.036 * Tm + sky * vec3(1.0, 0.95, 0.9) * 0.030;

  // what does this ray hit?
  float tBest = 1e9; int what = 0;
  if (rd.y < 0.0) { float t = -ro.y / rd.y; if (t < tBest) { tBest = t; what = 1; } }
  if (rd.y > 0.0) { float t = (CEIL - ro.y) / rd.y; if (t < tBest) { tBest = t; what = 2; } }
  { float t = -ro.z / rd.z; if (t < tBest) { tBest = t; what = 3; } }
  float zf = ZC + AMP * 1.5 + 0.42 * uWind, zb = ZC - AMP * 1.5 - 0.07 * uWind;
  float tA = (zf - ro.z) / rd.z, tB = (zb - ro.z) / rd.z, tC = -1.0;
  if (tA < tBest) {
    float tPrev = tA;
    for (int i = 1; i <= 46; i++) {
      float t = tA + (tB - tA) * float(i) / 46.0;
      if (t > tBest) break;
      vec3 p = ro + rd * t; float m; float d = cloth(p.xy, m);
      if (m > 0.5 && p.z - (ZC + d) < 0.0) {
        float a = tPrev, b = t;
        for (int k = 0; k < 7; k++) { float mid = 0.5 * (a + b); vec3 pm = ro + rd * mid; float mm; float dm = cloth(pm.xy, mm); if (mm > 0.5 && pm.z - (ZC + dm) < 0.0) b = mid; else a = mid; }
        tC = b; break;
      }
      tPrev = t;
    }
  }

  vec3 p = ro + rd * tBest;
  vec3 col = vec3(0.0);

  if (what == 1) {
    // ---- floor: oiled oak boards running toward the window ----
    float bw = 0.165, bx = p.x / bw, id = floor(bx);
    float len = 1.7 + 0.9 * hash(vec2(id, 1.0)), bz = (p.z + hash(vec2(id, 5.0)) * 3.0) / len, jd = floor(bz);
    float tone = hash(vec2(id, jd));
    vec3 alb = lin(uFloor) * (0.80 + 0.36 * tone);
    alb *= 0.90 + 0.20 * noise(vec2(p.x * 95.0 + tone * 40.0, p.z * 3.2));
    alb *= 0.94 + 0.10 * noise(vec2(p.x * 14.0 + tone * 9.0, p.z * 0.9));
    float seam = max(smoothstep(0.0022, 0.0, 0.5 * bw - abs(fract(bx) - 0.5) * bw), smoothstep(0.0022, 0.0, 0.5 * len - abs(fract(bz) - 0.5) * len));
    alb *= 1.0 - 0.45 * seam;
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec3 E = sunC * SUN.y * sunAt(p) + windowLight(p, n) + roomE;
    // right under the sheers: a soft contact shadow
    float m; float dq = cloth(vec2(p.x, 0.05), m);
    float dzc = p.z - (ZC + dq);
    E *= 1.0 - 0.30 * m * exp(-abs(dzc) / 0.05);
    col = alb * E;
    // the finish mirrors the window: brightest where you look along the floor toward the sun
    vec3 r = reflect(rd, n); vec3 acc = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      float k = float(i) / 3.0;
      vec3 rr = normalize(r + vec3((k - 0.5) * 0.02, (k * k - 0.10) * 0.20, 0.0));
      acc += lookBack(p, rr, 0.02 + 0.05 * k) * (1.0 - 0.55 * k);
    }
    float fr = 0.030 + 0.55 * pow(1.0 - sat(-rd.y), 5.0);
    col += acc / 2.9 * fr * (0.85 + 0.3 * tone);
  } else if (what == 2) {
    // ---- ceiling, with the recess the track sits in ----
    vec3 n = vec3(0.0, -1.0, 0.0);
    // the sunlit floor throws warm light back up
    vec3 E = roomE * 1.15 + sunC * SUN.y * lin(uFloor) * 0.42 * Tm * smoothstep(-0.5, 2.5, p.z) + windowLight(p, n) * 0.5;
    float slot = smoothstep(ZC + 0.13, ZC + 0.115, p.z) * smoothstep(ZC - 0.13, ZC - 0.115, p.z);
    E *= 1.0 - 0.22 * exp(-abs(p.z - ZC) / 0.30);
    col = lin(uWall) * 1.04 * E * (1.0 - 0.90 * slot);
  } else {
    // ---- the window wall ----
    float win = inWindow(p.xy, 0.002);
    vec3 wallE = roomE * (0.95 + 0.25 * smoothstep(2.9, 0.0, p.y)) + sunC * SUN.y * lin(uFloor) * 0.20 * Tm * smoothstep(1.4, 0.0, p.y);
    wallE *= 0.74 + 0.26 * smoothstep(CEIL, CEIL - 0.35, p.y);
    wallE *= 0.80 + 0.20 * smoothstep(0.0, 0.30, p.y);
    vec3 alb = lin(uWall) * (0.985 + 0.03 * noise(p.xy * 60.0));
    float skirt = smoothstep(0.112, 0.108, p.y);
    alb = mix(alb, vec3(0.80), skirt);
    wallE *= 1.0 - 0.30 * smoothstep(0.012, 0.0, abs(p.y - 0.118));
    col = alb * wallE;
    if (win > 0.0) {
      float b = bars(p.xy, 0.0025);
      vec3 glass = outside(ro, rd, tC > 0.0 ? 1.0 : 0.0) * uGlass;
      vec3 frame = vec3(0.060, 0.052, 0.045) * roomE * 1.6 + vec3(0.003);
      col = mix(col, mix(glass, frame, b), win);
    }
  }

  // ---- the sheers, laid over whatever is behind them ----
  if (tC > 0.0 && tC < tBest) {
    vec3 q = ro + rd * tC; float m; float d = cloth(q.xy, m);
    float thick = gThick, bil = gBil, amp = max(gA, 1e-4), tight = sat((0.075 - gPitch) / 0.04), sFold = gS * (1.0 - tight);
    float e = 0.004;
    float dx = (clothAt(q.xy + vec2(e, 0.0)) - clothAt(q.xy - vec2(e, 0.0))) / (2.0 * e);
    float dy = (clothAt(q.xy + vec2(0.0, e * 3.0)) - clothAt(q.xy - vec2(0.0, e * 3.0))) / (6.0 * e);
    vec3 n = normalize(vec3(-dx, -dy, 1.0));
    // weave: fine vertical threads, with the odd thicker one
    float slub = noise(vec2(q.x * 210.0, q.y * 5.0)) * 0.6 + noise(vec2(q.x * 26.0, q.y * 230.0)) * 0.4;
    float tau = TAU0 * thick * (0.84 + 0.32 * slub) * (0.90 + 0.22 * noise(vec2(q.x * 1.6 + 2.0, q.y * 1.1)));
    float alpha = 1.0 - exp(-tau);
    float depth = sat(((d - bil) / amp + 1.0) * 0.5);
    float front = mix((0.50 + 0.50 * sat(n.z)) * (0.62 + 0.38 * depth), 0.74, tight);
    // warm light coming up off the floor reaches the lower cloth
    vec3 g = glow(q, rd, front) + lin(uSheer) * sunC * SUN.y * lin(uFloor) * 0.10 * Tm * smoothstep(1.6, 0.0, q.y) * front;
    // each fold shades the next a little where the sun rakes across them
    g *= 0.95 + 0.14 * sFold;
    col = col * (1.0 - alpha) + g * alpha;
  }

  // ---- air ----
  {
    // a little dust in the beams
    float tMax = min(tBest, 9.0), acc = 0.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 8; i++) { vec3 s = ro + rd * tMax * (float(i) + j) / 8.0; if (s.z > ZC + 0.10 && s.y > 0.0 && s.y < CEIL) acc += sunAir(s); }
    col += sunC * acc / 8.0 * tMax * 0.0011 * (0.4 + 1.6 * pow(sat(dot(rd, SUN)), 3.0));
  }
  for (int i = 0; i < 3; i++) {
    float zi = 0.9 + 1.25 * float(i);
    float t = (zi - ro.z) / rd.z; if (t > tBest) continue;
    vec3 s = ro + rd * t; vec2 gq = s.xy / 0.11 + vec2(float(i) * 3.3, uLive * uTime * 0.030 * (1.0 + 0.3 * float(i)));
    vec2 id = floor(gq); vec2 o = vec2(hash(id + 1.7), hash(id + 9.1));
    o += 0.18 * uLive * vec2(sin(uTime * 0.31 + o.y * 20.0), cos(uTime * 0.23 + o.x * 20.0));
    float r = length(fract(gq) - 0.5 - (o - 0.5) * 0.6) * 0.11;
    float size = 0.0015 + 0.0015 * hash(id + 4.4);
    col += sunC * 0.035 * sunAir(s) * smoothstep(size, size * 0.3, r) * (0.4 + 0.6 * hash(id + 2.2)) * smoothstep(2.3, 1.5, s.y);
  }
  // glare: raw sun in a lens, calmed once the sheers are across it
  {
    float tw = -ro.z / SUN.z; vec3 w = ro + SUN * tw;
    float seen = inWindow(w.xy, 0.05) * (1.0 - bars(w.xy, 0.03));
    vec3 c = ro + SUN * ((ZC - ro.z) / SUN.z); float m; cloth(c.xy, m);
    float cs = sat(dot(rd, SUN));
    vec3 raw = sunC * (0.012 * pow(cs, 4.0) + 0.09 * pow(cs, 30.0) + 0.9 * pow(cs, 400.0));
    vec3 soft = sunC * (0.004 * pow(cs, 4.0) + 0.018 * pow(cs, 24.0));
    col += seen * mix(raw, soft, m);
  }

  // the eye settles as the light softens
  float expo = mix(0.25, 0.30, gCover);
  col *= expo;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(sat3(col), vec3(1.0 / 2.2));
  float lum = dot(col, vec3(0.30, 0.59, 0.11));
  col = mix(vec3(lum), col, 1.16);
  col = sat3(col + vec3(0.012, 0.004, -0.010) * (1.0 - lum));
  vec2 vq = uv - 0.5; col *= 1.0 - 0.16 * dot(vq, vq) * 1.6;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) * 0.010;
  outColor = vec4(col, 1.0);
}

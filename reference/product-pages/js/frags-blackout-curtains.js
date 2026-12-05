// Built from ../shaders/room.frag and ../shaders/heading3d.frag with common.glsl pasted in at //COMMON.
var HERO_FRAG = `
// Blackout curtains closing over a tall window, drawn as a real room: a perspective camera,
// cloth with depth, sun and sky coming through the gap, a lamp inside, and an exposure that adapts.
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uClose;    // 0 open, 1 closed
uniform float uLag;      // how far the hems trail behind the tops, in metres
uniform float uLook;     // sideways camera drift, -1 to 1
uniform vec3 uCurtain;   // cloth colour
uniform vec3 uWall;
uniform vec3 uFloor;
uniform vec3 uDay;
uniform float uLamp;
uniform float uGlass;
uniform float uLive;     // 0 holds the cloth and the dust still
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

const float PI = 3.14159265;
const float ZC = 0.26;        // the curtains hang this far in front of the glass
const float AMP = 0.058;      // fold depth
const float CEIL = 2.92;
const float HEM = 0.0;
const float WY0 = 0.10;       // window bottom and top
const float WY1 = 2.58;
const vec3 SUN = vec3(-0.330, 0.720, -0.610);   // toward the sun (normalised below)
float WH, XO, NF, gLead, gOpen, gA;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 sat3(vec3 x) { return clamp(x, 0.0, 1.0); }

// where the leading edge of each panel is at height y
float lead(float y) { return gLead + uLag * pow(sat(1.0 - y / CEIL), 1.7); }

// cloth: depth of the surface in front of (+) or behind (-) the hanging plane. mask is 1 on cloth.
float cloth(vec2 q, out float mask, out float u) {
  float ax = abs(q.x), ld = lead(q.y), seed = q.x < 0.0 ? 3.7 : 11.3;
  mask = step(ld, ax) * step(ax, XO) * step(HEM, q.y) * step(q.y, CEIL + 0.01);
  float width = XO - ld;
  u = (XO - ax) / width * NF;
  float loose = 0.30 + 0.70 * smoothstep(CEIL, 0.2, q.y);
  float uu = u + loose * (0.50 * (noise(vec2(u * 0.50 + seed, q.y * 0.40)) - 0.5) + 0.13 * (noise(vec2(u * 1.7 + seed, q.y * 1.3 + 4.0)) - 0.5)) + 0.16 * (noise(vec2(u * 0.9 + seed * 1.7, 9.0)) - 0.5);
  uu += 0.07 * sin(q.y * 1.7 + seed) * loose + 0.05 * sin(q.y * 4.1 + u * 0.8) * loose * loose;
  uu += 0.022 * uLive * sin(uTime * 0.42 + q.y * 1.3 + seed + u * 0.35) * loose * loose;
  float a = AMP * (0.72 + 0.52 * noise(vec2(uu * 0.5 + seed * 2.0, 0.3 + q.y * 0.15)));
  a *= 1.0 + 0.16 * smoothstep(0.9, 0.0, q.y);
  a *= min(1.0, (width / NF) / (AMP * 2.1));
  gA = a;
  float cs = abs(cos(uu * PI));
  float round = 2.0 * pow(cs, 1.55) - 1.0;
  float d = a * (mix(cos(uu * 2.0 * PI), round, 0.62) + 0.08 * sin(uu * 4.0 * PI + 1.1));
  d += 0.010 * sin(q.x * 1.9 + seed + q.y * 0.6) * loose;
  // the leading edge turns back toward the glass
  d = mix(d, -a * 0.55, smoothstep(NF - 0.42, NF, u));
  return d;
}
float clothAt(vec2 q) { float m, u; return cloth(q, m, u); }

// daylight that gets past the curtains at a point on their plane
float gapVis(vec2 q, float soft) {
  float ld = lead(q.y);
  float side = smoothstep(ld + soft, ld - soft, abs(q.x));
  return side;
}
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
// direct sun reaching a point inside the room
float sunAt(vec3 p) {
  vec3 L = normalize(SUN);
  float tw = -p.z / L.z;
  vec3 w = p + L * tw;
  float soft = 0.006 + 0.018 * tw;
  float v = inWindow(w.xy, soft) * (1.0 - bars(w.xy, soft * 0.7));
  if (p.z > ZC - 0.10) { vec3 c = p + L * ((ZC - p.z) / L.z); v *= gapVis(c.xy, 0.004 + 0.016 * (tw - (ZC - p.z) / L.z) * 0.0 + 0.012 * length(c - p)); }
  return v;
}
// soft light from the sky, arriving through whatever part of the window is uncovered
vec3 skyAt(vec3 p, vec3 n, vec3 sky) {
  vec3 sum = vec3(0.0);
  float hw = min(gLead, WH);
  for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) {
    vec3 s = vec3(hw * (float(i) - 0.5) * 1.1, WY0 + (WY1 - WY0) * (float(j) + 0.5) / 3.0, 0.0);
    vec3 l = s - p; float r2 = dot(l, l); l /= sqrt(r2);
    float vis = 1.0;
    if (p.z > ZC - 0.10) { vec3 c = p + l * ((ZC - p.z) / l.z); vis = gapVis(c.xy, 0.03); }
    sum += sky * max(dot(n, l), 0.0) * abs(l.z) * vis / (r2 + 0.15);
  }
  return sum * (2.0 * hw) * (WY1 - WY0) / 6.0;
}
vec3 outside(vec3 ro, vec3 rd, vec3 sky) {
  float up = rd.y / length(rd.xz);
  vec3 haze = vec3(1.0, 0.955, 0.875) * sky;
  vec3 c = mix(haze, vec3(0.40, 0.63, 1.0) * sky, pow(smoothstep(-0.02, 0.46, up), 0.75));
  c += sky * vec3(1.0, 0.93, 0.80) * 0.5 * pow(max(dot(rd, normalize(SUN)), 0.0), 5.0);
  float ang = atan(rd.x, -rd.z);
  // far rank of towers, almost lost in the haze
  { float g = ang * 52.0 + 0.4, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.30 + 0.55 * hash(vec2(id, 2.0)), h = 0.012 + 0.075 * pow(hash(vec2(id, 7.0)), 2.2);
    float m = smoothstep(h + 0.003, h - 0.003, up) * smoothstep(w * 0.5 + 0.03, w * 0.5 - 0.03, abs(fx));
    c = mix(c, mix(vec3(0.74, 0.79, 0.86) * sky, haze, 0.45 * exp(-max(up, 0.0) * 28.0)), m * 0.42); }
  // nearer rank, with setbacks near the top
  { float g = ang * 25.0 + 0.13, id = floor(g), fx = fract(g) - 0.5;
    float w = 0.22 + 0.70 * hash(vec2(id, 12.0)), h = 0.014 + 0.05 * hash(vec2(id, 3.0)) + 0.16 * pow(hash(vec2(id, 17.0)), 9.0);
    h *= 1.0 - 0.14 * step(w * 0.26, abs(fx)) - 0.10 * step(w * 0.40, abs(fx));
    float m = smoothstep(h + 0.003, h - 0.003, up) * smoothstep(w * 0.5 + 0.02, w * 0.5 - 0.02, abs(fx));
    c = mix(c, mix(vec3(0.58, 0.66, 0.77) * sky, haze, 0.60 * exp(-max(up, 0.0) * 14.0)), m * 0.48); }
  // one very tall, slender tower
  { float a = ang + 0.062, h = 0.34, k = sat(1.0 - up / h);
    float w = 0.0009 + 0.0125 * pow(k, 1.25) + 0.004 * step(0.62, k) + 0.004 * step(0.86, k);
    float m = smoothstep(w + 0.0012, w - 0.0012, abs(a)) * step(up, h);
    c = mix(c, mix(vec3(0.63, 0.70, 0.79) * sky, haze, 0.5 * exp(-max(up, 0.0) * 10.0)), m * 0.55); }
  // below the horizon the city falls away into haze
  float low = smoothstep(0.004, -0.02, up);
  vec3 ground = mix(haze * 0.97, vec3(0.66, 0.72, 0.80) * sky, smoothstep(0.0, -0.40, up));
  ground *= 0.965 + 0.07 * noise(vec2(ang * 60.0, up * 420.0));
  c = mix(c, ground, low);
  // balcony: a tiled floor and a glass rail
  if (rd.y < 0.0) { float t = -ro.y / rd.y; vec3 b = ro + rd * t; if (b.z > -1.35 && b.z < 0.0) {
    vec2 tl = abs(fract(b.xz / 0.60) - 0.5);
    c = sky * vec3(0.70, 0.68, 0.64) * (0.86 + 0.14 * noise(b.xz * 9.0)) * (1.0 - 0.22 * smoothstep(0.492, 0.498, max(tl.x, tl.y))); } }
  float tr = (-1.35 - ro.z) / rd.z; vec3 r = ro + rd * tr;
  if (r.y > 0.0 && r.y < 1.08) c = mix(c, sky * vec3(0.86, 0.93, 0.96), 0.20);
  c = mix(c, sky * vec3(0.22, 0.23, 0.24), smoothstep(0.018, 0.010, abs(r.y - 1.09)));
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float vExt = asp >= 1.0 ? 3.62 : mix(3.62, 4.7, sat((1.0 - asp) / 0.55));
  XO = 0.5 * vExt * asp;
  WH = min(3.4, XO - max(0.26, 0.2 * XO));
  NF = floor(XO * 2.25 / 0.37 + 0.5);
  float stack = NF * 0.031 + 0.06;
  float c01 = sat(uClose);
  gLead = mix(XO - stack, 0.010, c01);
  gOpen = sat(min(gLead, WH) / WH);

  // camera
  float D = 5.3;
  vec3 ro = vec3(0.22 * uLook, 1.31, D), ta = vec3(0.05 * uLook, 1.31, 0.0);
  vec3 f = normalize(ta - ro), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f);
  float th = 0.5 * vExt / D;
  vec3 rd = normalize(f + rt * (uv.x - 0.5) * 2.0 * th * asp + up * (uv.y - 0.5) * 2.0 * th);

  // light levels (linear)
  vec3 day = lin(uDay);
  vec3 sky = day * 2.5;
  vec3 sunC = vec3(1.0, 0.92, 0.78) * 7.0;
  vec3 lampC = vec3(1.0, 0.86, 0.72) * uLamp * mix(0.50, 1.0, sat((asp - 0.5) / 0.9));
  vec3 lampP = vec3(min(3.5, 0.5 * vExt * asp + 0.9), 1.30, 1.55);
  vec3 L = normalize(SUN);
  // sunlight landing on the floor bounces back up into the room
  float patchW = 2.0 * min(gLead, WH);
  vec3 bounceP = vec3(0.60, 0.02, 1.15);
  vec3 bounceC = sunC * lin(uFloor) * patchW * 1.6 / PI * 1.5;
  vec3 amb = sky * (0.006 + 0.14 * gOpen * gOpen) + lampC * 0.010;

  // what does this ray hit?
  float tBest = 1e9; int what = 0;
  if (rd.y < 0.0) { float t = -ro.y / rd.y; if (t < tBest) { tBest = t; what = 1; } }
  if (rd.y > 0.0) { float t = (CEIL - ro.y) / rd.y; if (t < tBest) { tBest = t; what = 2; } }
  { float t = -ro.z / rd.z; if (t < tBest) { tBest = t; what = 3; } }
  float mx = AMP * 1.45;
  float tA = (ZC + mx - ro.z) / rd.z, tB = (ZC - mx - ro.z) / rd.z;
  float tC = -1.0, dC = 0.0, uC = 0.0;
  if (tA < tBest) {
    float tPrev = tA, hPrev = 1.0;
    for (int i = 1; i <= 44; i++) {
      float t = tA + (tB - tA) * float(i) / 44.0;
      if (t > tBest) break;
      vec3 p = ro + rd * t; float m, u; float d = cloth(p.xy, m, u);
      float h = m > 0.5 ? p.z - (ZC + d) : 1.0;
      if (h < 0.0) {
        float a = tPrev, b = t;
        for (int k = 0; k < 7; k++) { float mid = 0.5 * (a + b); vec3 pm = ro + rd * mid; float mm, um; float dm = cloth(pm.xy, mm, um); if (mm > 0.5 && pm.z - (ZC + dm) < 0.0) b = mid; else a = mid; }
        tC = b; break;
      }
      tPrev = t; hPrev = h;
    }
  }
  if (tC > 0.0) { tBest = tC; what = 4; }

  vec3 p = ro + rd * tBest;
  vec3 col = vec3(0.0);
  vec3 lv = lampP - p; float lr2 = dot(lv, lv); lv /= sqrt(lr2); lr2 += 3.5;
  vec3 bv = bounceP - p; float br2 = dot(bv, bv) + 0.25; bv /= sqrt(br2);

  if (what == 4) {
    // ---- cloth ----
    float m, u; float d = cloth(p.xy, m, u);
    float e = 0.0035;
    float dx = (clothAt(p.xy + vec2(e, 0.0)) - clothAt(p.xy - vec2(e, 0.0))) / (2.0 * e);
    float dy = (clothAt(p.xy + vec2(0.0, e * 3.0)) - clothAt(p.xy - vec2(0.0, e * 3.0))) / (6.0 * e);
    vec3 n = normalize(vec3(-dx, -dy, 1.0));
    // weave: fine threads and the occasional slub
    float slub = noise(vec2(u * 5.0, p.y * 190.0)) * 0.6 + noise(vec2(u * 260.0, p.y * 7.0)) * 0.4;
    n = normalize(n + 0.05 * vec3(noise(vec2(u * 330.0, p.y * 40.0)) - 0.5, noise(vec2(u * 40.0, p.y * 420.0)) - 0.5, 0.0));
    vec3 alb = lin(uCurtain) * (0.90 + 0.20 * slub);
    // hems: a doubled band along the bottom and down the leading edge
    float hemB = smoothstep(0.105, 0.100, p.y - HEM);
    float hemS = smoothstep(0.36, 0.42, u - (NF - 0.9));
    alb *= 1.0 - 0.07 * max(hemB, hemS * 0.7);
    alb *= 1.0 - 0.25 * smoothstep(0.0035, 0.0010, abs(p.y - HEM - 0.100));
    vec3 v = -rd;
    // how deep in a fold are we: valleys see less of the room
    float depth = sat((d / gA + 1.0) * 0.5);
    float pitch = (XO - gLead) / NF;
    float tight = sat(0.16 / max(pitch, 0.02) - 0.9);
    float ao = mix(0.46 + 0.54 * smoothstep(0.0, 1.0, depth), 0.16 + 0.84 * depth * depth, tight);
    ao *= 0.80 + 0.20 * smoothstep(CEIL, CEIL - 0.25, p.y);
    ao *= 0.72 + 0.28 * smoothstep(0.0, 0.25, p.y);
    // lamp, with the folds shadowing each other
    float ndl = dot(n, lv), sh = 1.0;
    if (ndl > 0.0) {
      float tEnd = (ZC + mx - p.z) / lv.z;
      for (int i = 1; i <= 16; i++) { float t = tEnd * float(i) / 16.0; vec3 s = p + lv * t; float mm, um; float ds = cloth(s.xy, mm, um); if (mm > 0.5) sh = min(sh, sat((s.z - ZC - ds) / (0.34 * t) + 0.62)); }
    }
    n = normalize(mix(n, vec3(0.0, 0.0, 1.0), 0.55 * tight));
    sh = mix(mix(0.35, 1.0, sh), 0.62, tight);
    float wrap = sat((ndl + 0.35) / 1.35);
    vec3 E = lampC * wrap * wrap * sh / lr2 * 1.9;
    // the room itself is a big soft light: surfaces facing into it are brighter
    float kd = sat(dot(n, normalize(vec3(0.38, 0.30, 1.0))) * 0.62 + 0.38);
    E += (lampC * 1.7 / lr2 + amb * 2.4) * kd * kd * ao;
    E += bounceC * (0.25 + 0.75 * max(dot(n, bv), 0.0)) * max(-bv.y, 0.0) / br2 * ao;
    // daylight wraps round the leading edges from behind
    float ld = lead(p.y);
    float nearEdge = exp(-(abs(p.x) - ld) / 0.030);
    float facing = sat(0.30 - n.x * sign(p.x) * 0.9);
    E += sky * vec3(1.0, 0.95, 0.86) * 0.17 * nearEdge * facing * sat(gOpen * 6.0) * inWindow(vec2(min(ld, WH - 0.1), p.y), 0.2) * (0.3 + 0.7 * depth);
    col = alb / PI * E * PI;
    // sheen: blackout cloth catches light at grazing angles
    float fres = pow(1.0 - sat(dot(n, v)), 4.0);
    col += alb * 0.9 * (1.0 - 0.7 * tight) * fres * (lampC * 2.0 * sat(ndl + 0.3) * sh / lr2 + amb * 2.0) * ao;
    vec3 hv = normalize(lv + v);
    col += lampC * 0.07 * pow(sat(dot(n, hv)), 14.0) * sh / lr2 * ao * (1.0 - tight);
  } else if (what == 1) {
    // ---- floor: oiled oak boards running toward the window ----
    float bw = 0.165, bx = p.x / bw, id = floor(bx);
    float len = 1.7 + 0.9 * hash(vec2(id, 1.0)), bz = (p.z + hash(vec2(id, 5.0)) * 3.0) / len, jd = floor(bz);
    float tone = hash(vec2(id, jd));
    vec3 alb = lin(uFloor) * (0.80 + 0.36 * tone);
    alb *= 0.90 + 0.20 * noise(vec2(p.x * 95.0 + tone * 40.0, p.z * 3.2));
    alb *= 0.94 + 0.10 * noise(vec2(p.x * 14.0 + tone * 9.0, p.z * 0.9));
    float seam = min(abs(fract(bx) - 0.5) * bw, abs(fract(bz) - 0.5) * len);
    seam = max(smoothstep(0.0022, 0.0, 0.5 * bw - abs(fract(bx) - 0.5) * bw), smoothstep(0.0022, 0.0, 0.5 * len - abs(fract(bz) - 0.5) * len));
    alb *= 1.0 - 0.45 * seam;
    vec3 n = vec3(0.0, 1.0, 0.0);
    float sun = sunAt(p);
    vec3 E = sunC * L.y * sun + skyAt(p, n, sky) + lampC * 1.25 * (0.25 + 0.75 * max(lv.y, 0.0)) / lr2 + amb;
    // under the hems: contact shadow, and the thin line of light that escapes beneath them
    float covered = step(lead(0.05), abs(p.x)) * step(abs(p.x), XO);
    float dz = p.z - ZC;
    E *= 1.0 - 0.55 * covered * exp(-abs(dz) / 0.06);
    float dzc = p.z - (ZC + clothAt(vec2(p.x, 0.02)));
    E *= 1.0 - 0.75 * covered * smoothstep(0.05, -0.01, dzc);
    E += sky * 0.020 * covered * inWindow(vec2(p.x, 1.0), 0.05) * exp(-max(dzc, 0.0) / 0.030) * step(0.0, dzc);
    col = alb * E;
    // soft reflection of the bright window in the finish
    vec3 r = reflect(rd, n); vec3 acc = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      float k = float(i) / 4.0;
      vec3 rr = normalize(r + vec3((k - 0.5) * 0.012, (k * k - 0.12) * 0.26, 0.0));
      float tw = -p.z / rr.z; vec3 w = p + rr * tw; vec3 cq = p + rr * ((ZC - p.z) / rr.z);
      float sf = 0.02 + 0.03 * tw * k;
      float vis = p.z > ZC ? gapVis(cq.xy, 0.012 + sf * 0.5) : 1.0;
      acc += outside(p, rr, sky) * inWindow(w.xy, sf) * (1.0 - bars(w.xy, sf)) * vis * (1.0 - 0.6 * k) / 3.5 * 4.0;
    }
    float fr = 0.035 + 0.5 * pow(1.0 - sat(-rd.y), 5.0);
    col += acc * 0.25 * fr;
    { vec3 cq = p + r * ((ZC - p.z) / r.z); float mm, um; float dq = cloth(cq.xy, mm, um);
      if (p.z > ZC && mm > 0.5) col = mix(col, lin(uCurtain) * (lampC * 0.05 + amb * 2.0) * (0.45 + 0.55 * sat(dq / AMP * 0.5 + 0.5)), fr * 1.6 * exp(-cq.y / 0.9)); }
  } else if (what == 2) {
    // ---- ceiling, with the recess the track sits in ----
    vec3 alb = lin(uWall) * 1.04;
    vec3 n = vec3(0.0, -1.0, 0.0);
    vec3 E = bounceC * max(-bv.y, 0.0) * max(-bv.y, 0.0) / br2 * 1.5 + skyAt(p, n, sky) * 0.6 + amb + lampC * 1.3 / lr2;
    float slot = smoothstep(ZC + 0.13, ZC + 0.115, p.z) * smoothstep(ZC - 0.13, ZC - 0.115, p.z);
    E *= 1.0 - 0.30 * exp(-abs(p.z - ZC) / 0.30);
    col = alb * E * (1.0 - 0.93 * slot);
  } else {
    // ---- the window wall ----
    float win = inWindow(p.xy, 0.002);
    vec3 n = vec3(0.0, 0.0, 1.0);
    vec3 wallE = lampC * 2.0 * (0.3 + 0.7 * max(lv.z, 0.0)) / lr2 + bounceC * max(bv.z, 0.0) * max(-bv.y, 0.0) / br2 * 1.2 + amb;
    wallE *= 0.70 + 0.30 * smoothstep(CEIL, CEIL - 0.35, p.y);
    wallE *= 0.78 + 0.22 * smoothstep(0.0, 0.30, p.y);
    vec3 alb = lin(uWall) * (0.985 + 0.03 * noise(p.xy * 60.0));
    // skirting board
    float skirt = smoothstep(0.112, 0.108, p.y);
    alb = mix(alb, vec3(0.80), skirt);
    wallE *= 1.0 - 0.30 * smoothstep(0.012, 0.0, abs(p.y - 0.118)) ;
    col = alb * wallE;
    if (win > 0.0) {
      float b = bars(p.xy, 0.0025);
      vec3 glass = outside(ro, rd, sky) * uGlass;
      vec3 frame = vec3(0.018) * (sky * 0.02 + amb * 6.0 + lampC * 0.2 / lr2) + vec3(0.004);
      col = mix(col, mix(glass, frame, b), win);
    }
  }

  {
    float tMax = min(tBest, 9.0), acc = 0.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 18; i++) { vec3 q = ro + rd * tMax * (float(i) + j) / 18.0; if (q.z > ZC + 0.08 && q.y > 0.0 && q.y < CEIL) acc += sunAt(q); }
    col += sunC * acc / 18.0 * tMax * 0.0034 * (0.06 + 0.94 * pow(1.0 - gOpen, 1.5));
  }
  for (int i = 0; i < 3; i++) {
    float zi = 0.9 + 1.25 * float(i);
    float t = (zi - ro.z) / rd.z; if (t > tBest) continue;
    vec3 q = ro + rd * t; vec2 g = q.xy / 0.11 + vec2(float(i) * 3.3, uLive * uTime * 0.035 * (1.0 + 0.3 * float(i)));
    vec2 id = floor(g); vec2 o = vec2(hash(id + 1.7), hash(id + 9.1));
    o += 0.18 * uLive * vec2(sin(uTime * 0.31 + o.y * 20.0), cos(uTime * 0.23 + o.x * 20.0));
    float r = length(fract(g) - 0.5 - (o - 0.5) * 0.6) * 0.11;
    float size = 0.0016 + 0.0016 * hash(id + 4.4);
    col += sunC * 0.16 * sunAt(q) * smoothstep(size, size * 0.3, r) * (0.4 + 0.6 * hash(id + 2.2)) * smoothstep(0.22, 0.04, gOpen);
  }
  // light bleeding round the bright opening, as it does in a lens
  float tw = -ro.z / rd.z; vec2 w = (ro + rd * tw).xy;
  float hw = min(gLead, WH);
  vec2 dd = max(abs(w - vec2(0.0, 0.5 * (WY0 + WY1))) - vec2(hw, 0.5 * (WY1 - WY0)), 0.0);
  float dist = length(dd);
  float open = sat(hw / 0.25);
  col += sky * mix(0.3, 1.0, sat(dist * 30.0)) * (0.040 * exp(-dist * 2.2) * gOpen + 0.10 * exp(-dist * 9.0) * (0.25 + 0.75 * gOpen) + (0.022 * exp(-dist * 9.0) + 0.05 * exp(-dist * 60.0)) * (1.0 - gOpen)) * sat(hw / 0.008);

  // the eye adjusts as the room darkens
  float level = 0.030 + 0.97 * pow(gOpen, 0.85);
  float expo = 0.60 / (0.20 + level);
  col *= expo;
  // filmic curve
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(sat3(col), vec3(1.0 / 2.2));
  vec2 vq = uv - 0.5; col *= 1.0 - 0.22 * dot(vq, vq) * 1.6;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) * 0.012;
  outColor = vec4(col, 1.0);
}
`;
var HEADING_FRAG = `
// The top of a curtain, seen close and slightly from one side, with one of three headings:
// American pleat, wave, or eyelet. The three weights add up to 1 and can be blended.
uniform float uTime;
uniform vec2 uResolution;
uniform float uPleat;
uniform float uWave;
uniform float uEyelet;
uniform vec3 uWall;
uniform vec3 uCurtain;
uniform vec3 uMetal;
uniform float uSheer;    // 1 draws the cloth as a sheer in front of a bright window
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

const float PI = 3.14159265;
const float ZC = 0.115;      // the cloth hangs this far off the wall
const float CEIL = 2.80;
const float YP = 2.668;      // centre of the eyelet pole
const float RP = 0.0145;     // its radius
const float TRK = 2.774;     // underside of the ceiling track
const float PP = 0.205;      // pleat spacing
const float PW = 0.118;      // wave length
const float PE = 0.172;      // eyelet fold length (two rings)
const float MX = 0.064;
const float WT = 2.81;       // behind a sheer the glass runs up to the ceiling
float gTop;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }

float hPleat(float x, float yd) {
  float u = (fract(x / PP + 0.5) - 0.5) * PP;
  // the three fingers: gathered tight at the tack, fanning above it and opening out below
  float zone = mix(0.036, 0.0185, smoothstep(0.0, 0.082, yd));
  zone = mix(zone, 0.080, smoothstep(0.094, 0.58, yd));
  float t = clamp(u / zone, -1.0, 1.0);
  float f = 0.5 + 0.5 * cos(3.0 * PI * t);
  float fing = pow(f, 0.75) * (0.86 + 0.14 * cos(PI * t));
  float top = -0.016 + 0.050 * fing;
  float big = 0.042 * cos(2.0 * PI * u / PP + 0.35 * sin(yd * 3.1 + x * 1.3) * smoothstep(0.25, 0.9, yd));
  float low = big + 0.016 * (f - 0.5) * (1.0 - abs(t)) * exp(-max(yd - 0.09, 0.0) / 0.26);
  return mix(top, low, smoothstep(0.070, 0.46, yd));
}
float hWave(float x, float yd) {
  float ph = 2.0 * PI * x / PW + 0.30 * sin(yd * 4.2 + x * 2.3) * smoothstep(0.12, 0.9, yd);
  return 0.035 * cos(ph);
}
float hEyelet(float x, float yd) {
  float ph = 2.0 * PI * x / PE + 0.24 * sin(yd * 3.6 + 1.0 + x * 1.7) * smoothstep(0.14, 0.9, yd);
  return 0.041 * cos(ph) * (0.93 + 0.07 * smoothstep(0.0, 0.2, yd));
}
float cloth(vec2 q) {
  float yd = max(gTop - q.y, 0.0);
  float d = uPleat * hPleat(q.x, yd) + uWave * hWave(q.x, yd) + uEyelet * hEyelet(q.x, yd);
  // cloth is never perfectly regular
  d += 0.0035 * (noise(vec2(q.x * 9.0, q.y * 2.2)) - 0.5) * smoothstep(0.08, 0.5, yd);
  return d;
}
// distance from a ray to the pole's axis, in the plane across it; x of the hit comes back in tHit
float poleHit(vec3 ro, vec3 rd, out vec3 n) {
  vec2 o = vec2(ro.y - YP, ro.z - ZC), d = vec2(rd.y, rd.z);
  float a = dot(d, d), b = dot(o, d), c = dot(o, o) - RP * RP, h = b * b - a * c;
  n = vec3(0.0);
  if (h < 0.0) return -1.0;
  float t = (-b - sqrt(h)) / a;
  vec3 p = ro + rd * t; n = vec3(0.0, p.y - YP, p.z - ZC) / RP;
  return t;
}

// what is outside the glass, out of focus: warm sky on the sunny side, and the tops of a few towers
vec3 skyBack(vec2 w) {
  vec3 c = mix(vec3(1.0, 0.88, 0.70), vec3(0.80, 0.87, 1.0), smoothstep(1.7, 3.1, w.y + 0.55 * w.x)) * (1.0 - 0.14 * w.x);
  c *= 0.88 + 0.75 * exp(-length(w - vec2(-0.80, 2.50)) * 1.7);
  float h = 2.16 + 0.30 * pow(noise(vec2(w.x * 2.6 + 4.0, 1.0)), 2.0) + 0.10 * step(0.62, noise(vec2(floor(w.x * 7.0), 3.0)));
  float tow = smoothstep(h + 0.05, h - 0.05, w.y);
  c = mix(c, c * vec3(0.60, 0.62, 0.70), 0.62 * tow);
  return c * 1.08;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  gTop = (uPleat + uWave) * 2.763 + uEyelet * (YP + 0.050);
  float hw = uPleat + uWave;

  vec3 ro = vec3(-0.56, 2.37, 2.35), ta = vec3(0.02, 2.468, ZC);
  vec3 f = normalize(ta - ro), rt = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(rt, f);
  float th = 0.152 * (asp < 1.3 ? 1.10 : 1.0);
  vec3 rd = normalize(f + rt * (uv.x - 0.5) * 2.0 * th * asp + up * (uv.y - 0.5) * 2.0 * th);

  vec3 L = normalize(vec3(-0.52, 0.60, 0.61));
  vec3 keyC = vec3(1.0, 0.965, 0.90) * 3.1;
  vec3 skyC = vec3(0.93, 0.96, 1.0) * 0.50;
  vec3 wallA = lin(uWall), clothA = lin(uCurtain), metalA = lin(uMetal);

  if (uSheer > 0.5) { keyC *= 0.20; skyC *= 0.62; }
  vec3 v = -rd;
  vec3 pn; float tP = poleHit(ro, rd, pn);
  vec3 hvK = normalize(L + v);

  // ---- what is behind everything: wall (or window) and ceiling ----
  float tBack = -ro.z / rd.z; int whatB = 0;
  if (rd.y > 0.0) { float t = (CEIL - ro.y) / rd.y; if (t < tBack) { tBack = t; whatB = 1; } }
  vec3 pb = ro + rd * tBack, bg;
  if (whatB == 1) {
    float corner = exp(-pb.z / 0.10);
    vec3 E = skyC * 0.95 + wallA * 0.25 + keyC * 0.05;
    E *= 1.0 - 0.34 * corner;
    E *= 1.0 - hw * 0.40 * exp(-abs(pb.z - ZC) / 0.040);
    bg = wallA * 1.03 * E;
  } else {
    vec3 E = keyC * L.z + skyC * 0.8;
    E *= 1.0 - 0.36 * exp(-(CEIL - pb.y) / 0.075);
    vec3 q = pb + L * (ZC / L.z);
    float cs = smoothstep(gTop + 0.016, gTop - 0.016, q.y);
    float ps = uEyelet * smoothstep(RP * 2.2, RP * 0.5, abs(q.y - YP));
    E *= 1.0 - 0.62 * max(cs, ps) * (1.0 - 0.6 * uSheer);
    E *= 1.0 - 0.20 * exp(-max(pb.y - gTop, 0.0) / 0.035);
    bg = wallA * (0.99 + 0.02 * noise(pb.xy * 70.0)) * E;
    if (uSheer > 0.5) {
      // daylight: a soft sky, the head of the frame and one upright
      vec3 skyc = skyBack(pb.xy);
      float fr = smoothstep(0.024, 0.021, abs(pb.x - 0.36));
      vec3 glass = mix(skyc, vec3(0.20, 0.18, 0.16) * (skyC + keyC * 0.3), fr);
      bg = mix(glass, bg, smoothstep(WT - 0.001, WT + 0.001, pb.y));
    }
  }
  // ---- cloth ----
  float tA = (ZC + MX - ro.z) / rd.z, tB = (ZC - MX - ro.z) / rd.z, tC = -1.0;
  {
    float tPrev = tA;
    for (int i = 1; i <= 72; i++) {
      float t = tA + (tB - tA) * float(i) / 72.0;
      vec3 p = ro + rd * t;
      if (p.y <= gTop && p.z - (ZC + cloth(p.xy)) < 0.0) {
        float a = tPrev, b = t;
        for (int k = 0; k < 7; k++) { float m = 0.5 * (a + b); vec3 pm = ro + rd * m; if (pm.y <= gTop && pm.z - (ZC + cloth(pm.xy)) < 0.0) b = m; else a = m; }
        tC = b; break;
      }
      tPrev = t;
    }
  }
  if (tC > tBack) tC = -1.0;
  // a pole behind a sheer still shows through it
  vec3 poleC = vec3(0.0);
  if (uEyelet > 0.001 && tP > 0.0) {
    vec3 q = ro + rd * tP;
    float brushed = 0.94 + 0.10 * noise(vec2(q.x * 6.0, atan(pn.y, pn.z) * 30.0));
    float roll = 0.22 + 0.95 * smoothstep(-0.25, 0.75, pn.y) - 0.55 * smoothstep(0.80, 1.0, pn.y) + 0.30 * smoothstep(-0.55, -0.95, pn.y);
    poleC = metalA * brushed * (keyC * sat(dot(pn, L)) * 0.30 + skyC * 1.5 * roll);
    poleC += mix(vec3(1.0), metalA * 3.0, 0.5) * keyC * 0.36 * pow(sat(dot(pn, hvK)), 90.0) + skyC * 0.5 * pow(1.0 - sat(dot(pn, v)), 3.0);
    float cl = cloth(vec2(q.x, YP));
    poleC *= 0.55 + 0.45 * smoothstep(0.004, -0.022, cl) * (1.0 - uSheer) + 0.45 * uSheer;
    if (uSheer > 0.5 && tP < tBack && tC > 0.0 && tP > tC) bg = mix(bg, poleC, uEyelet);
  }

  float tBest = tBack;
  vec3 p = pb, col = bg;

  if (tC > 0.0) {
    tBest = tC; p = ro + rd * tC;
    float yd = gTop - p.y;
    float d = cloth(p.xy), e = 0.0022;
    float dx = (cloth(p.xy + vec2(e, 0.0)) - cloth(p.xy - vec2(e, 0.0))) / (2.0 * e);
    float dy = (cloth(p.xy + vec2(0.0, e * 2.0)) - cloth(p.xy - vec2(0.0, e * 2.0))) / (4.0 * e);
    vec3 n = normalize(vec3(-dx, -dy, 1.0));
    // weave
    float thr = noise(vec2(p.x * 900.0, p.y * 120.0)) * 0.5 + noise(vec2(p.x * 110.0, p.y * 1100.0)) * 0.5;
    float slub = noise(vec2(p.x * 14.0, p.y * 520.0));
    n = normalize(n + 0.07 * (1.0 - 0.6 * uSheer) * vec3(noise(vec2(p.x * 1300.0, p.y * 90.0)) - 0.5, noise(vec2(p.x * 90.0, p.y * 1300.0)) - 0.5, 0.0));
    vec3 alb = clothA * (0.88 + 0.16 * thr + 0.10 * (slub - 0.5));
    // heading tape: a doubled band with two rows of stitching
    float band = uEyelet * 0.095 + hw * 0.078;
    float inBand = smoothstep(band + 0.002, band - 0.002, yd);
    alb *= 1.0 - 0.05 * inBand * (1.0 - uSheer);
    float st = max(smoothstep(0.0016, 0.0004, abs(yd - band)), smoothstep(0.0016, 0.0004, abs(yd - 0.007)));
    alb *= 1.0 - 0.22 * st * (0.55 + 0.45 * step(0.5, fract(p.x / 0.0042)));
    // the tack that holds each pleat together
    float u = (fract(p.x / PP + 0.5) - 0.5) * PP;
    float tack = uPleat * smoothstep(0.0032, 0.0012, abs(yd - 0.088)) * smoothstep(0.021, 0.017, abs(u));
    alb *= 1.0 - 0.30 * tack;
    // depth in the fold
    float depth = sat((d / 0.040 + 1.0) * 0.5);
    float ao = 0.42 + 0.58 * smoothstep(0.0, 1.0, depth);
    ao *= 1.0 - 0.30 * hw * exp(-yd / 0.030);
    // key light, with the folds and the hardware shadowing the cloth
    float ndl = dot(n, L), sh = 1.0;
    if (ndl > 0.0) {
      float tEnd = (ZC + MX - p.z) / L.z;
      for (int i = 1; i <= 30; i++) { float t = tEnd * (float(i) - 0.5) / 30.0; vec3 s = p + L * t; if (s.y <= gTop) sh = min(sh, sat((s.z - ZC - cloth(s.xy)) / (0.34 * t + 0.002) + 0.55)); }
      sh = mix(sh, 1.0, 0.45 * uSheer);       // light leaks through a sheer fold
      vec2 o = vec2(YP - p.y, ZC - p.z), l2 = normalize(vec2(L.y, L.z));
      float along = dot(o, l2), off = abs(o.x * l2.y - o.y * l2.x);
      if (along > 0.0) sh *= 1.0 - uEyelet * smoothstep(RP * 1.5 + along * 0.10, RP * 0.6, off);
      float zAt = p.z + L.z * (TRK - p.y) / L.y;
      sh *= 1.0 - hw * 0.85 * smoothstep(0.030, 0.014, abs(zAt - ZC));
    }
    float wrap = sat((ndl + 0.30) / 1.30);
    vec3 E = keyC * wrap * wrap * mix(0.16, 1.0, sh);
    E += skyC * (0.40 + 0.60 * sat(n.z)) * ao;
    E += wallA * 0.20 * sat(-n.z + 0.4) * ao;
    vec3 cc = alb * E;
    float fres = pow(1.0 - sat(dot(n, v)), 4.0);
    cc += alb * fres * (keyC * 0.5 * sat(ndl + 0.3) * sh + skyC) * ao * (1.0 - 0.7 * uSheer);
    cc += keyC * 0.030 * pow(sat(dot(n, hvK)), 16.0) * sh * (1.0 - uSheer);

    if (uSheer > 0.5) {
      // how much weave the ray meets: more on a slope, more where the cloth is doubled or gathered
      float thick = sqrt(1.0 + 3.2 * dx * dx + dy * dy);
      float zone = mix(0.036, 0.0185, smoothstep(0.0, 0.082, yd)); zone = mix(zone, 0.080, smoothstep(0.094, 0.58, yd));
      float fing = uPleat * smoothstep(zone * 1.05, zone * 0.85, abs(u)) * (1.0 - smoothstep(0.10, 0.55, yd));
      thick *= 1.0 + 1.7 * fing;
      thick *= 1.0 + inBand * (1.5 + 2.6 * uPleat);
      float weave = 0.93 + 0.14 * (0.5 * step(0.5, fract(p.x / 0.0034)) + 0.5 * step(0.5, fract(p.y / 0.0034)));
      float alpha = 1.0 - exp(-0.42 * thick * weave * (0.9 + 0.2 * slub));
      // daylight caught in the weave, over the glass only
      float over = smoothstep(WT + 0.03, WT - 0.05, pb.y);
      vec3 skyc = skyBack(p.xy);
      vec3 lit = cc * 0.62 * vec3(1.0, 0.96, 0.90) + clothA * skyc * 0.26 * over + clothA * vec3(1.0, 0.84, 0.60) * 0.95 * exp(-length(p.xy - vec2(-0.80, 2.50)) * 1.5) * over;
      col = bg * (1.0 - alpha) + lit * alpha;
    } else col = cc;

    // eyelet rings: a metal ring pressed through the cloth where each fold crosses the pole
    float hp = PE * 0.5, xk = (floor(p.x / hp) + 0.5) * hp;
    float slope = 0.041 * 2.0 * PI / PE;
    vec2 rv = vec2((p.x - xk) * sqrt(1.0 + slope * slope), p.y - YP);
    float r = length(rv);
    float ring = smoothstep(0.0335, 0.0320, r) * smoothstep(0.0200, 0.0215, r);
    float hole = smoothstep(0.0212, 0.0198, r);
    if (uEyelet > 0.001 && r < 0.045) {
      float k = clamp((r - 0.0268) / 0.0062, -1.0, 1.0);
      vec3 rn = normalize(n * sqrt(1.0 - 0.80 * k * k) + 0.90 * k * vec3(rv.x, rv.y, 0.0) / max(r, 1e-4));
      float roll = 0.20 + 0.95 * smoothstep(-0.45, 0.70, rn.y) - 0.35 * smoothstep(0.75, 1.0, rn.y);
      vec3 rc = metalA * (keyC * sat(dot(rn, L)) * mix(0.3, 1.0, sh) * 0.30 + skyC * 1.5 * roll);
      rc += mix(vec3(1.0), metalA * 3.0, 0.5) * keyC * 0.50 * pow(sat(dot(rn, hvK)), 110.0) * sh + skyC * 0.6 * pow(1.0 - sat(dot(rn, v)), 3.0);
      rc *= 1.0 - 0.35 * smoothstep(0.6, 1.0, abs(k));
      col *= 1.0 - 0.45 * (1.0 - 0.5 * uSheer) * uEyelet * smoothstep(0.0375, 0.0330, length(rv - vec2(0.0025, -0.0035))) * (1.0 - ring) * (1.0 - hole);
      col = mix(col, rc, ring * uEyelet);
      // through the hole: the pole, or whatever is behind the cloth
      vec3 through = uSheer > 0.5 ? bg : wallA * 0.10;
      if (tP > 0.0) through = uSheer > 0.5 ? poleC : metalA * (skyC * (0.35 + 0.45 * sat(pn.y)) + keyC * 0.25 * sat(dot(pn, L)));
      col = mix(col, through * 0.8, hole * uEyelet);
    }
  }

  // ---- hardware in front ----
  // ceiling track: front face and underside
  if (hw > 0.001) {
    float tf = (ZC + 0.017 - ro.z) / rd.z; vec3 a = ro + rd * tf;
    float tu = (TRK - ro.y) / rd.y; vec3 b = ro + rd * tu;
    vec3 tc = vec3(-1.0);
    if (a.y > TRK && a.y < CEIL && tf < tBest + 0.5) {
      float g = (a.y - TRK) / (CEIL - TRK);
      tc = vec3(0.88, 0.87, 0.85) * (keyC * L.z * 0.80 + skyC * 0.9) * (0.90 + 0.10 * g) * (1.0 - 0.25 * smoothstep(0.80, 1.0, g));
      tc *= 1.0 - 0.18 * smoothstep(0.004, 0.0, abs(g - 0.42) * (CEIL - TRK));    // a fine groove along it
    } else if (rd.y > 0.0 && abs(b.z - ZC) < 0.017 && (tC < 0.0 || tu < tC)) {
      tc = vec3(0.88, 0.87, 0.85) * (skyC * 0.50 + wallA * 0.10);
      tc *= 1.0 - 0.75 * smoothstep(0.0045, 0.0030, abs(b.z - ZC));               // the channel the gliders run in
    }
    if (tc.x >= 0.0) col = mix(col, tc, hw);
    // gliders
    float tg = (ZC + 0.003 - ro.z) / rd.z; vec3 g = ro + rd * tg;
    if (g.y > gTop - 0.002 && g.y < TRK + 0.001 && (tC < 0.0 || tg < tC)) {
      float gw = abs(fract(g.x / (PW * 0.5) + 0.5) - 0.5) * PW * 0.5, gp = abs(fract(g.x / PP + 0.5) - 0.5) * PP;
      float m = uWave * smoothstep(0.0050, 0.0040, gw) + uPleat * smoothstep(0.0058, 0.0048, gp);
      vec3 gc = vec3(0.84, 0.83, 0.81) * (keyC * 0.22 + skyC * 0.70) * (0.80 + 0.20 * smoothstep(gTop, TRK, g.y));
      col = mix(col, gc, sat(m));
    }
  }
  // eyelet pole, where it passes in front of the cloth
  if (uEyelet > 0.001 && tP > 0.0 && tP < tBest) col = mix(col, poleC, uEyelet);

  col *= mix(0.92, 0.80, uSheer);
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  vec2 vq = uv - 0.5; col *= 1.0 - 0.10 * dot(vq, vq);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.010;
  outColor = vec4(col, 1.0);
}
`;

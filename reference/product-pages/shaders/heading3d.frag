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
//COMMON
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

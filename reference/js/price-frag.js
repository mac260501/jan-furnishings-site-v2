/* The pricing card scene. One GLSL ES 3.00 fragment shader draws all four rooms; see shaders/price.frag for the readable source. */
var PRICE_FRAG = `
uniform float uTime;
uniform vec2 uResolution;
uniform float uKind;    // 0 sheers, 1 blackout curtains, 2 blackout blind, 3 sheers with curtains
uniform float uClose;   // 0 open, 1 fully dressed
uniform float uClose2;  // the curtains in the pair
uniform float uBreeze;
uniform vec3 uWall;
uniform vec3 uFloor;
uniform vec3 uDay;
uniform vec3 uCloth;
uniform vec3 uCurtain;
uniform vec3 uBlind;
uniform vec3 uFrame;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

const float FLOOR = 0.125;
const float HW = 0.30;
const float WB = 0.30;
const float WT = 0.82;
const float RAIL = 0.905;
const float RHW = 0.47;
const float REV = 0.016;
float aa;
bool hasSheer, hasCurt, hasBlind;
float sGap, gap, blindY;

float sbox(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float inside(float d) { return 1.0 - smoothstep(-aa, aa, d); }

// how much direct daylight gets past the dressing at window column x
float trans(float x) {
  float t = 1.0;
  if (hasSheer) t *= 1.0 - 0.16 * smoothstep(sGap - 0.02, sGap + 0.02, abs(x));
  if (hasCurt) t *= smoothstep(gap + 0.006, gap - 0.006, abs(x));
  if (hasBlind) t *= clamp((blindY - WB - REV) / (WT - WB - 2.0 * REV), 0.0, 1.0);
  return t;
}
vec3 glass(vec2 p) {
  float t = clamp((p.y - WB) / (WT - WB), 0.0, 1.0);
  vec3 sky = mix(uDay, vec3(1.0), 0.30 + 0.50 * t);
  sky += vec3(0.10, 0.08, 0.03) * exp(-length(p - vec2(-0.16, 0.78)) * 3.2);
  // a hazy skyline low in the view
  float sk = WB + 0.085 + 0.050 * noise(vec2(p.x * 9.0 + 3.0, 1.0)) + 0.030 * noise(vec2(p.x * 31.0, 5.0));
  sky = mix(sky, sky * vec3(0.935, 0.925, 0.905), smoothstep(sk + 0.022, sk - 0.022, p.y));
  sky = mix(sky, sky * vec3(0.955, 0.945, 0.925), smoothstep(WB + 0.085, WB + 0.035, p.y));
  return sky;
}
// one blackout panel: s runs from its outer edge (0) to its leading edge (1)
vec3 panel(float s, float y, float depth, float amb, float seed) {
  float wob = 0.40 * sin(y * 4.6 + seed) + 0.9 * (noise(vec2(s * 6.3 + seed, y * 1.7)) - 0.5);
  float ph = s * 7.0 * 6.28318 + wob;
  float h = sin(ph), d = cos(ph);
  float shade = 0.56 + 0.44 * h * depth;
  float sheen = pow(max(d * 0.5 + 0.5, 0.0), 4.0) * 0.16 * depth;
  vec3 c = uCurtain * (0.42 + 0.78 * shade) + sheen * vec3(1.0, 0.95, 0.86);
  c *= 0.84 + 0.16 * smoothstep(1.0, 0.70, y);
  c *= 0.96 + 0.04 * noise(vec2(s * 700.0, y * 330.0));
  return c * amb;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  // on wide, short frames (phones) move in a little so the window stays a good size
  float zoom = clamp(1.36 / asp, 0.80, 1.0);
  vec2 p = vec2((uv.x - 0.5) * asp * zoom, (uv.y - 0.5) * zoom + 0.5);
  aa = 1.25 / uResolution.y;
  hasSheer = uKind < 0.5 || uKind > 2.5;
  hasCurt = (uKind > 0.5 && uKind < 1.5) || uKind > 2.5;
  hasBlind = uKind > 1.5 && uKind < 2.5;
  float cs = clamp(uClose, 0.0, 1.0);
  float cc = clamp(uKind > 2.5 ? uClose2 * 0.56 : uClose, 0.0, 1.0);
  float sx0 = RHW - 0.012;
  sGap = mix(sx0 - 0.060, -0.004, cs);
  gap = mix(RHW - 0.085, 0.0065, cc);
  float cassB = WT - REV - 0.040;
  blindY = mix(cassB - 0.012, WB + REV + 0.034, cs);

  // light in the room
  float L = (trans(-0.24) + trans(-0.12) + trans(0.0) + trans(0.12) + trans(0.24) + trans(-0.004) + trans(0.18) + trans(-0.18)) / 8.0;
  if (hasBlind) L = max(L, 0.012);
  float amb = mix(0.115, 1.0, pow(clamp(L, 0.0, 1.0), 0.50));
  vec2 wc = vec2(0.0, (WB + WT) * 0.5), wh = vec2(HW, (WT - WB) * 0.5);
  float dWin = sbox(p, wc, wh);

  // wall
  vec3 wall = uWall * (0.945 + 0.065 * uv.y);
  wall *= 0.985 + 0.030 * (noise(p * 42.0) - 0.5) + 0.020 * (noise(p * vec2(7.0, 95.0)) - 0.5);
  vec3 col = wall * amb + uDay * L * 0.11 * exp(-max(dWin, 0.0) * 5.5);
  col *= 1.0 - 0.11 * pow(abs(uv.x - 0.5) * 2.0, 3.0);
  col *= 1.0 - 0.07 * smoothstep(0.86, 1.0, uv.y);

  // skirting and floor
  float skTop = FLOOR + 0.034;
  float sk = inside(p.y - skTop) * (1.0 - inside(p.y - FLOOR));
  col = mix(col, uWall * 1.035 * amb * (0.94 + 0.06 * smoothstep(FLOOR, skTop, p.y)), sk);
  col *= 1.0 - 0.20 * exp(-max(p.y - skTop, 0.0) / 0.006) * (1.0 - sk);
  if (p.y < FLOOR + aa) {
    float fd = clamp((FLOOR - p.y) / FLOOR, 0.0, 1.0);
    vec3 fl = uFloor * (0.84 + 0.16 * fd) * amb;
    fl *= 0.96 + 0.07 * (noise(vec2(p.x * 2.6 + floor(p.y * 30.0) * 3.1, p.y * 30.0)) - 0.5);
    fl *= 1.0 - 0.07 * (1.0 - smoothstep(0.0, 0.0022, abs(fract(p.y * 30.0) - 0.5) - 0.47));
    float spread = 1.0 + 0.55 * fd;
    float xs = (p.x - 0.045 - 0.11 * fd) / spread;
    float blur = 0.010 + 0.030 * fd;
    float tx = (trans(xs - blur) + trans(xs - 0.5 * blur) + trans(xs) + trans(xs + 0.5 * blur) + trans(xs + blur) + trans(xs - 0.25 * blur) + trans(xs + 0.25 * blur) + trans(xs - 0.75 * blur) + trans(xs + 0.75 * blur)) / 9.0 * smoothstep(HW - REV + blur, HW - REV - blur, abs(xs));
    fl += uDay * tx * (0.46 - 0.16 * fd);
    fl *= 1.0 - 0.22 * exp(-fd * 9.0);
    col = mix(col, fl, inside(p.y - FLOOR));
  }

  // window: recess, sill, frame, glass
  float op = inside(dWin);
  if (op > 0.0) {
    vec3 g = glass(p);
    float glz = sbox(p, wc, wh - vec2(REV));
    float fr = sbox(p, wc, wh - vec2(REV + 0.013));
    float bars = min(abs(p.x + 0.105), abs(p.y - (WB + (WT - WB) * 0.63))) - 0.0050;
    float line = max(smoothstep(-aa, aa, fr), 1.0 - smoothstep(-aa, aa, bars));
    vec3 frameCol = uFrame * (0.50 + 0.50 * amb);
    vec3 pane = mix(g, frameCol, line);
    // the reveal: the thickness of the wall around the window
    float lit = 0.35 * amb + 0.75 * L;
    vec3 reveal = uWall * (p.y > WT - REV ? 0.64 : (p.y < WB + REV ? 1.04 : (p.x < 0.0 ? 0.98 : 0.82))) * (0.25 * amb + lit * 0.9);
    col = mix(col, mix(reveal, pane, inside(glz)), op);
  }
  float sill = inside(sbox(p, vec2(0.0, WB - 0.011), vec2(HW + 0.034, 0.011)));
  float sillLight = (trans(p.x * 0.96) * 0.55 + 0.25 * L);
  col *= 1.0 - 0.24 * amb * exp(-max(WB - 0.022 - p.y, 0.0) / 0.030) * step(p.y, WB - 0.022) * smoothstep(HW + 0.06, HW + 0.02, abs(p.x));
  col = mix(col, uWall * 1.06 * (0.55 * amb + 0.60 * sillLight) + uDay * 0.10 * sillLight, sill);

  // rail
  if (!hasBlind) {
    col *= 1.0 - 0.20 * amb * exp(-max(RAIL - 0.007 - p.y, 0.0) / 0.014) * step(p.y, RAIL) * smoothstep(RHW + 0.03, RHW, abs(p.x));
    col = mix(col, uFrame * 0.62 * (0.35 + 0.65 * amb), inside(sbox(p, vec2(0.0, RAIL), vec2(RHW + 0.012, 0.0065))));
  }

  // sheers: fine cloth, lit from behind where it hangs over the glass
  if (hasSheer) {
    float hang = max(RAIL - p.y, 0.0);
    float sway = uBreeze * 0.011 * pow(hang, 1.3) * (sin(uTime * 0.62 + hang * 3.0) + 0.6 * sin(uTime * 0.97 + 1.7 + hang * 5.2));
    // two panels that meet in the middle; each is measured from its outer edge
    float side = p.x < 0.0 ? -1.0 : 1.0;
    float xq = abs(p.x - sway);
    float lagS = 0.012 * sin(cs * 3.14159) * (1.0 - uv.y);
    float sE = sGap + lagS;
    float span = sx0 - sE;
    float u = (sx0 - xq) / span + (side < 0.0 ? 0.0 : 3.7);
    float squeeze = (sx0 + 0.004) / span;
    float uw = u + 0.050 * (noise(vec2(u * 4.3, 2.0)) - 0.5) + 0.018 * (noise(vec2(u * 11.0, 6.0)) - 0.5);
    float wob = 0.9 * (noise(vec2(u * 5.0, p.y * 1.4 + 3.0)) - 0.5) + 0.26 * sin(p.y * 4.2 + u * 9.0);
    float ph = uw * 12.0 * 6.28318 + wob * 1.7;
    float h = sin(ph), d = cos(ph);
    float hem = 0.150 + 0.0022 * sin(ph * 0.5 + 1.0) + sway * 0.4;
    float m = smoothstep(sx0 + aa, sx0 - aa, xq) * smoothstep(sE - aa, sE + aa, xq) * smoothstep(hem - aa, hem + aa, p.y) * smoothstep(RAIL + aa, RAIL - aa, p.y);
    float alpha = (0.21 + 0.30 * pow(abs(d), 1.6) + 0.05 * h) * (0.66 + 0.40 * min(squeeze, 4.0));
    alpha += 0.10 * exp(-(xq - sE) / 0.010) * step(sE, xq);
    alpha += 0.34 * smoothstep(RAIL - 0.026, RAIL - 0.008, p.y) + 0.14 * (1.0 - smoothstep(hem + 0.004, hem + 0.012, p.y));
    alpha = clamp(alpha, 0.0, 0.96);
    float back = inside(sbox(p, wc, wh - vec2(REV))) * L;
    vec3 front = uCloth * (0.955 + 0.055 * h) * amb * 1.03;
    vec3 glow = mix(uDay, vec3(1.0), 0.70) * (1.0 - 0.13 * pow(abs(d), 1.6));
    vec3 sc = mix(front, glow, back * 0.86);
    col = mix(col, sc, m * alpha);
    col *= 1.0 - 0.030 * m * smoothstep(0.90, 1.0, abs(h)) * (1.0 - back * 0.7);
  }

  // blackout curtains
  if (hasCurt) {
    float lag = 0.016 * sin(cc * 3.14159) * (1.0 - uv.y);
    float e = gap + lag;
    float x0 = RHW + 0.004;
    float ax = abs(p.x);
    float hem = 0.143 + 0.004 * sin(ax * 60.0);
    float m = smoothstep(e - aa, e + aa, ax) * smoothstep(x0 + aa, x0 - aa, ax) * smoothstep(hem - aa, hem + aa, p.y) * smoothstep(RAIL + 0.004 + aa, RAIL + 0.004 - aa, p.y);
    float s = (x0 - ax) / (x0 - e);
    float depth = mix(1.0, 0.56, cc);
    vec3 pc = panel(s, uv.y, depth, max(amb, 0.24), p.x < 0.0 ? 1.3 : 7.9);
    pc += uDay * 0.34 * L * exp(-(ax - e) / 0.022) * smoothstep(WB - 0.05, WB + 0.02, p.y) * smoothstep(WT + 0.05, WT - 0.02, p.y);
    col *= 1.0 - 0.20 * amb * exp(-max(e - ax, 0.0) / 0.020) * step(ax, e) * step(hem, p.y) * step(p.y, RAIL);
    col = mix(col, pc, m);
    col += uDay * 0.30 * pow(cc, 6.0) * exp(-ax / 0.030) * smoothstep(WB - 0.02, WB + 0.04, p.y) * smoothstep(WT + 0.02, WT - 0.04, p.y) * (hasSheer ? 0.0 : 1.0);
  }

  // blackout roller blind, fitted inside the recess
  if (hasBlind) {
    float bhw = HW - REV - 0.0085;
    float top = WT - REV;
    float fab = inside(sbox(p, vec2(0.0, (blindY + cassB) * 0.5), vec2(bhw, (cassB - blindY) * 0.5)));
    vec3 bc = uBlind * (0.86 + 0.14 * (p.y - WB) / (WT - WB)) * max(amb, 0.40);
    bc += uDay * 0.045 * pow(cs, 3.0) * (exp(-(p.y - blindY) / 0.07) + exp(-(bhw - abs(p.x)) / 0.02));
    bc *= 0.965 + 0.07 * (noise(p * 270.0) - 0.5);
    bc *= 1.0 - 0.10 * exp(-(cassB - p.y) / 0.03);
    col = mix(col, bc, fab);
    // hem bar and pull
    float bar = inside(sbox(p, vec2(0.0, blindY + 0.007), vec2(bhw + 0.002, 0.008)));
    vec3 barc = uFrame * (0.50 + 0.30 * smoothstep(blindY, blindY + 0.014, p.y)) * max(amb, 0.30) + uDay * 0.16 * L * (1.0 - smoothstep(blindY, blindY + 0.008, p.y));
    col = mix(col, barc, bar);
    float ring = abs(length(p - vec2(0.0, blindY - 0.0175)) - 0.0068) - 0.0019;
    float cord = max(abs(p.x) - 0.0011, abs(p.y - (blindY - 0.005)) - 0.006);
    col = mix(col, uFrame * 0.45 * max(amb, 0.3), max(inside(ring), inside(cord)) * step(WB + REV, p.y - 0.0));
    // cassette
    float cas = inside(sbox(p, vec2(0.0, (top + cassB) * 0.5), vec2(HW - REV, (top - cassB) * 0.5)));
    vec3 cc3 = uFrame * (0.42 + 0.20 * smoothstep(cassB, top, p.y)) * max(amb, 0.30);
    col = mix(col, cc3, cas);
    col *= 1.0 - 0.16 * exp(-max(cassB - p.y, 0.0) / 0.012) * step(p.y, cassB) * fab;
    // light that still finds its way round the blind
    float strip = smoothstep(0.0, 0.05, blindY - WB - REV);
    col += uDay * (0.10 + 0.10 * strip) * pow(cs, 3.0) * exp(-abs(p.y - (WB + REV + (blindY - WB - REV) * 0.5)) / 0.045) * smoothstep(HW + 0.04, HW - 0.04, abs(p.x)) * (1.0 - fab * 0.4);
    col += uDay * 0.10 * pow(cs, 3.0) * exp(-abs(abs(p.x) - (HW - REV - 0.004)) / 0.010) * smoothstep(WB, WB + 0.05, p.y) * smoothstep(WT, WT - 0.06, p.y);
  }

  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
  outColor = vec4(col, 1.0);
}
`;

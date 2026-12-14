#version 300 es
precision highp float;
/* Page-transition cloth. One pass, no ray marching: every pixel finds the fold it sits in and shades it.
   Output is premultiplied, so the page shows wherever there is no cloth. */
out vec4 fragColor;
uniform vec2 uRes;          /* drawing buffer, device px */
uniform float uPx;          /* device px per CSS px */
uniform int uKind;          /* 0 blackout curtains, 1 sheer, 2 roller blinds, 3 the house blind */
uniform int uN;             /* folds per panel, or rollers across */
uniform float uTop[40];     /* fold edges at the rail, CSS px, left to right; second panel starts at 20 */
uniform float uBot[40];     /* the same edges at the hem, which trails the rail */
uniform float uFull[40];    /* each fold's width when the cloth is drawn */
uniform float uY[3];        /* bottom of each roller's rail, CSS px */
uniform float uGlow;        /* sheer: sun through the cloth at the moment the page changes */
uniform float uShade;       /* how much shadow the cloth throws on the page; 0 while it is put away */
uniform vec3 uCloth;
uniform vec3 uMetal;

const float TAU = 6.2831853;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

/* The fold under x. `edge` is the distance to the nearer side hem, negative when x is off the cloth. */
bool fold(int base, float x, float wy, out float t, out float w, out float full, out float fi, out float edge) {
  float e0 = mix(uTop[base], uBot[base], wy), eN = mix(uTop[base + uN], uBot[base + uN], wy);
  edge = min(x - e0, eN - x);
  t = 0.0; w = 1.0; full = 1.0; fi = 0.0;
  if (edge < 0.0) return false;
  float a = e0, b = e0;
  for (int i = 0; i < 20; i++) {
    if (i >= uN) break;
    b = mix(uTop[base + i + 1], uBot[base + i + 1], wy);
    if (x < b || i == uN - 1) { w = max(b - a, 0.5); t = clamp((x - a) / w, 0.0, 1.0); full = uFull[base + i]; fi = float(i) + float(base) * 1.37; return true; }
    a = b;
  }
  return false;
}

/* How the cloth hangs across one fold. The cloth is longer than the gap it spans, and the spare length goes into depth:
   a gathered fold is deep and steep, a drawn one shallow. z is height towards the room. */
void hang(float t, float w, float full, float fi, float y, float fullness, out float rise, out float slope, out float depth, out float along) {
  float len = full * fullness;
  depth = 0.5 * sqrt(max(len * len - w * w, 0.0));
  depth *= 0.62 + 0.76 * noise(vec2(fi * 7.13, y * 0.0019));
  depth = min(depth, 1.6 * w + 26.0);
  float lean = (hash(vec2(fi, 3.7)) - 0.5) * 0.9 + (noise(vec2(fi * 3.1, y * 0.0026)) - 0.5) * 0.5;   /* the ridge is never dead centre */
  float k = (hash(vec2(fi, 8.3)) - 0.35) * 0.34;
  float tt = t + lean * sin(TAU * t) / TAU, dtt = 1.0 + lean * cos(TAU * t), ph = TAU * tt;
  rise = 0.5 - 0.5 * (cos(ph) + k * cos(2.0 * ph)) / (1.0 + abs(k));
  slope = depth * TAU * (sin(ph) + 2.0 * k * sin(2.0 * ph)) * dtt / w;
  along = (mod(fi, 6.0) * 2.0 + tt) * len;      /* kept small: the noise loses its precision on big numbers */
}

/* Woven threads in cloth space, so the weave bunches on the steep side of a fold as it does in life. */
float weave(float along, float y, float scale) {
  float grain = noise(vec2(along, y) * 1.35 * scale), thread = noise(vec2(along * 1.6 * scale, y * 0.7 * scale));
  float mottle = noise(vec2(along, y) * 0.17);
  return 0.42 * grain + 0.28 * thread + 0.30 * mottle;
}

/* Blackout curtain: dense, matte, a little sheen on the ridges. */
vec4 drape(int base, vec2 p, float H) {
  float fall = p.y / H, wy = pow(fall, 1.7), t, w, full, fi, edge, lit = p.x / (uRes.x / uPx);
  p.x += (noise(vec2(p.x * 0.0052 + float(base), p.y * 0.0021)) - 0.5) * 30.0 * smoothstep(0.02, 1.0, fall);   /* cloth never hangs ruler straight */
  if (!fold(base, p.x, wy, t, w, full, fi, edge)) return vec4(0.0, 0.0, 0.0, 0.40 * uShade * exp(edge / 34.0) * step(-160.0, edge));
  /* only the leading edge is a hem you can see; the other end runs off behind the wall */
  edge = base == 0 ? mix(uTop[uN], uBot[uN], wy) - p.x : p.x - mix(uTop[base], uBot[base], wy);
  float rise, slope, depth, along;
  hang(t, w, full, fi, p.y, 1.20, rise, slope, depth, along);
  vec3 n = normalize(vec3(-slope, 0.06, 1.0)), L = normalize(vec3(-0.60, 0.26, 0.76));
  float wrap = dot(n, L) * 0.5 + 0.5, deep = clamp(depth / w, 0.0, 2.2);
  float ao = 1.0 - (1.0 - smoothstep(0.0, 0.85, rise)) * (0.20 + 0.50 * smoothstep(0.0, 1.2, deep));
  float sheen = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 20.0);
  float th = weave(along, p.y, 1.0);
  vec3 col = uCloth * (0.40 + 0.80 * wrap * (0.55 + 0.45 * wrap)) * ao;
  col += uCloth * 0.07 * sheen * ao;
  col *= 0.94 + 0.10 * th;
  col *= 0.985 + 0.03 * hash(floor(p * uPx));
  col *= mix(0.50, 1.0, smoothstep(0.0, 0.16, fall)) * mix(1.0, 0.84, smoothstep(0.70, 1.0, fall));   /* shade under the rail, falling off to the floor */
  col *= mix(1.10, 0.84, smoothstep(0.0, 1.0, lit));                                                    /* the room's light comes from one side */
  /* side hem: a doubled edge, a row of stitching, a rounded return */
  float hem = smoothstep(17.0, 15.0, edge);
  col *= 1.0 + 0.07 * hem;
  col *= 1.0 - 0.30 * smoothstep(1.3, 0.0, abs(edge - 15.5)) * (0.55 + 0.45 * step(0.35, fract(p.y / 5.0)));
  col *= mix(0.62, 1.0, smoothstep(0.0, 4.0, edge));
  return vec4(col, 1.0) * smoothstep(0.0, 1.0, edge * uPx);
}

/* Sheer: voile lit from behind. Opacity is the amount of cloth the eye looks through. */
vec4 voile(vec2 p, float H) {
  float fall = p.y / H, wy = pow(fall, 1.5), t, w, full, fi, edge;
  if (!fold(0, p.x, wy, t, w, full, fi, edge)) return vec4(0.0, 0.0, 0.0, 0.14 * uShade * exp(edge / 30.0) * step(-120.0, edge));
  float rise, slope, depth, along;
  hang(t, w, full, fi, p.y, 1.30, rise, slope, depth, along);
  float thick = sqrt(1.0 + slope * slope);
  float warp = noise(vec2(along * 1.3, p.y * 0.22)), weft = noise(vec2(along * 0.22, p.y * 1.3)), yarn = noise(vec2(along * 0.38, p.y * 0.006));
  float a0 = 0.34 + 0.07 * (warp + weft - 1.0) + 0.10 * (yarn - 0.5);
  float hem = smoothstep(23.0, 21.0, edge), foot = smoothstep(H - 64.0, H - 62.0, p.y);
  float layers = mix(1.0, thick, 0.62) * (1.0 + 1.2 * hem + 1.2 * foot);
  float a = 1.0 - pow(1.0 - a0, layers);
  a += 0.14 * smoothstep(1.2, 0.0, abs(edge - 21.5)) + 0.07 * smoothstep(1.4, 0.0, abs(p.y - (H - 63.0)));
  vec3 n = normalize(vec3(-slope, 0.0, 1.0));
  vec3 lit = vec3(1.0, 0.988, 0.955), shade = uCloth * vec3(0.90, 0.86, 0.78);
  vec3 col = mix(lit, shade, smoothstep(1.0, 4.2, layers) * 0.85);
  col *= 0.95 + 0.07 * (dot(n, normalize(vec3(-0.5, 0.2, 0.8))) * 0.5 + 0.5);
  col *= mix(0.90, 1.0, smoothstep(0.0, 0.12, fall));
  col += 0.05 * exp(-pow((p.y - 0.36 * H) / (0.34 * H), 2.0));           /* the sun sits behind it, a little above centre */
  a = clamp(a, 0.0, 0.965) * smoothstep(0.0, 1.0, edge * uPx);
  return vec4(min(col, vec3(1.0)) * a, a);
}

/* Roller fabric and its bottom rail. The weave travels with the rail, the light stays with the room. */
vec4 roller(vec2 p, float W, float H) {
  float n = float(uN), pw = W / n, k = min(floor(p.x / pw), n - 1.0), x = p.x - k * pw;
  float yb = k < 0.5 ? uY[0] : (k < 1.5 ? uY[1] : uY[2]);
  bool house = uKind == 3;
  float B = house ? 7.0 : (W < 600.0 ? 17.0 : 21.0), dy = p.y - yb, side = min(x, pw - x);
  if (dy > 0.0) {
    float sh = 0.44 * exp(-dy / 24.0) * smoothstep(0.0, 30.0, yb);
    if (house) {
      /* the cord and bead of the pull */
      float cx = abs(p.x - 0.5 * W), cord = smoothstep(1.3, 0.5, cx) * step(dy, 27.0);
      float r = length(vec2(p.x - 0.5 * W, dy - 31.0)), bead = smoothstep(5.2, 4.3, r);
      vec3 brass = uMetal * (0.75 + 0.55 * smoothstep(4.5, 0.0, length(vec2(p.x - 0.5 * W + 1.4, dy - 29.6))));
      float a = max(cord, bead) * smoothstep(0.0, 30.0, yb);
      return vec4(mix(uMetal * 0.8, brass, bead) * a, a + sh * (1.0 - a));
    }
    return vec4(0.0, 0.0, 0.0, sh);
  }
  if (yb <= 0.0) return vec4(0.0);
  float gx = x + k * 311.0, fy = dy;      /* cloth coordinates */
  if (dy > -B) {
    /* the rail: an extruded bar, lit along its top shoulder */
    float v = (dy + B) / B;
    vec3 m = uMetal * (0.50 + 0.62 * pow(sin(3.14159 * clamp(v * 0.86 + 0.05, 0.0, 1.0)), 1.4));
    m += vec3(0.20) * exp(-pow((v - 0.27) / 0.09, 2.0));
    m *= 0.96 + 0.07 * noise(vec2(gx * 0.045, v * 9.0));
    m *= mix(0.55, 1.0, smoothstep(0.0, 0.10, v));
    if (!house) {
      float cap = smoothstep(11.0, 10.0, side);                               /* end caps */
      m = mix(m, uMetal * (0.34 + 0.22 * sin(3.14159 * v)), cap);
      m *= 1.0 - 0.45 * smoothstep(1.0, 0.0, abs(side - 10.5));
    }
    return vec4(m, 1.0);
  }
  float warp = noise(vec2(gx * 1.75, fy * 0.04)), weft = noise(vec2(gx * 0.04, fy * 1.75));
  float slub = smoothstep(0.70, 0.97, noise(vec2(gx * 0.010, fy * 0.70))) + 0.6 * smoothstep(0.78, 0.98, noise(vec2(gx * 0.80, fy * 0.008)));
  float cloud = noise(vec2(gx, fy) * 0.0032), ripple = noise(vec2(gx * 0.0022, fy * 0.011));
  float tooth = house ? 0.62 : 1.0;      /* the house blind is a finer cloth */
  vec3 col = uCloth * (1.0 + tooth * (0.10 * warp + 0.10 * weft + 0.045 * slub - 0.115)) * (0.955 + 0.06 * cloud + 0.035 * ripple);
  col *= 0.985 + 0.03 * hash(floor(vec2(gx, fy) * uPx));
  col *= mix(0.78, 1.0, smoothstep(0.0, 0.34 * H, p.y)) * mix(0.96, 1.0, smoothstep(H, 0.6 * H, p.y));
  col *= mix(0.80, 1.0, smoothstep(0.0, 6.0, -dy - B));                       /* where the cloth enters the rail */
  if (uN > 1) { col *= mix(0.58, 1.0, smoothstep(0.0, 6.0, side)); col += 0.035 * smoothstep(2.2, 1.0, abs(side - 2.6)); }   /* the cut edge curls back a little */
  return vec4(col, 1.0);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPx;
  float W = uRes.x / uPx, H = uRes.y / uPx;
  vec4 c;
  if (uKind == 0) {
    vec4 a = drape(0, p, H), b = drape(20, p, H);
    c = a + b * (1.0 - a.a);
  } else if (uKind == 1) {
    c = voile(p, H);
    vec3 sun = mix(vec3(0.985, 0.955, 0.895), vec3(1.0, 0.992, 0.965), exp(-dot((p - vec2(0.5 * W, 0.38 * H)) / vec2(0.7 * W, 0.6 * H), (p - vec2(0.5 * W, 0.38 * H)) / vec2(0.7 * W, 0.6 * H))));
    c = mix(c, vec4(sun, 1.0), uGlow);
  } else c = roller(p, W, H);
  fragColor = c;
}

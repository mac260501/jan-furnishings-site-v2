uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uClose;
uniform vec3 uDay;
uniform vec3 uCurtain;
uniform vec3 uFrame;
uniform float uFolds;
uniform float uGlow;
//COMMON
// the bright window the curtains close over
vec3 daylight(vec2 uv, float asp) {
  vec2 q = vec2((uv.x - 0.5) * asp, uv.y);
  float dx = abs(fract(q.x / 0.48 + 0.5) - 0.5) * 0.48;
  float dy = abs(fract((q.y - 0.14) / 0.43 + 0.5) - 0.5) * 0.43;
  float bar = max(1.0 - smoothstep(0.005, 0.012, dx), 1.0 - smoothstep(0.005, 0.012, dy));
  vec3 sky = mix(uDay, vec3(1.0), 0.20 + 0.50 * uv.y);
  sky += vec3(0.10, 0.08, 0.03) * exp(-length(q - vec2(0.30, 0.80)) * 2.0);
  vec3 c = mix(sky, uFrame, bar * 0.70);
  float fl = smoothstep(0.115, 0.085, uv.y);
  vec3 flr = uDay * (0.74 + 0.5 * uv.y) ;
  return mix(c, flr, fl);
}
// one curtain panel: s runs from its outer edge (0) to its leading edge (1)
vec3 panel(float s, float y, float depth, float amb, float seed) {
  float wob = 0.40 * sin(y * 4.6 + seed) + 0.9 * (noise(vec2(s * uFolds * 0.9 + seed, y * 1.7)) - 0.5);
  float ph = s * uFolds * 6.28318 + wob;
  float h = sin(ph);
  float d = cos(ph);
  float shade = 0.56 + 0.44 * h * depth;
  float sheen = pow(max(d * 0.5 + 0.5, 0.0), 4.0) * 0.20 * depth;
  vec3 c = uCurtain * (0.40 + 0.80 * shade) + sheen * vec3(1.0, 0.95, 0.86) * amb;
  c *= 0.80 + 0.20 * smoothstep(1.0, 0.72, y);
  c *= 0.96 + 0.04 * noise(vec2(s * 900.0, y * 420.0));
  return c * amb;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float c = clamp(uClose, 0.0, 1.0);
  vec3 col = daylight(uv, asp);
  float open = mix(0.085, 0.16, smoothstep(1.4, 0.7, asp));
  float lag = 0.030 * sin(c * 3.14159) * (1.0 - uv.y) + 0.004 * sin(uv.y * 9.0 + c * 6.0) * sin(c * 3.14159);
  float edge = mix(open, 0.502, c) - lag;
  float depth = mix(1.0, 0.50, c);
  float amb = mix(1.0, 0.40, c);
  float xl = uv.x;
  float xr = 1.0 - uv.x;
  float aa = 1.5 / uResolution.x;
  float ml = 1.0 - smoothstep(edge - aa, edge + aa, xl);
  float mr = 1.0 - smoothstep(edge - aa, edge + aa, xr);
  vec3 pl = panel(xl / edge, uv.y, depth, amb, 1.3);
  vec3 pr = panel(xr / edge, uv.y, depth, amb, 7.9);
  float rim = (1.0 - c) * 0.30;
  pl += uDay * rim * exp(-(edge - xl) / 0.030);
  pr += uDay * rim * exp(-(edge - xr) / 0.030);
  // soft shadow the panels cast on the window
  float sh = (1.0 - c) * 0.16 * (exp(-max(xl - edge, 0.0) / 0.02) + exp(-max(xr - edge, 0.0) / 0.02));
  col *= 1.0 - sh;
  col = mix(col, pl, ml);
  col = mix(col, pr, mr);
  // a little warmth near the pointer once the room is dark
  vec2 m = (uMouse - 0.5) * vec2(asp, 1.0);
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  col += uCurtain * uGlow * c * 0.5 * exp(-length(p - m) * 2.6) * max(ml, mr);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.014;
  outColor = vec4(col, 1.0);
}

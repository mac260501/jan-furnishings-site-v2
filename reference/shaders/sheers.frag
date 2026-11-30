uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform vec3 uWall;
uniform vec3 uLight;
uniform vec3 uCloth;
uniform vec3 uFrame;
uniform float uBreeze;
uniform float uSheer;
uniform float uGust;
//COMMON
// height of the fabric's folds at fabric coordinate u
float foldH(float u, float seed, float t) {
  float w = noise(vec2(u * 2.6 + seed, t * 0.12)) * 2.0 - 1.0;
  return 0.56 * sin(u * 30.0 + seed + 1.7 * w) + 0.30 * sin(u * 13.0 - seed * 1.3 + t * 0.14) + 0.14 * sin(u * 67.0 + seed * 2.1);
}
// wall on the left, a bright window with glazing bars on the right
vec3 backdrop(vec2 uv, float asp, float left) {
  float win = smoothstep(left - 0.015, left + 0.015, uv.x);
  vec2 q = vec2((uv.x - left) * asp, uv.y);
  float dx = abs(fract(q.x / 0.36 + 0.5) - 0.5) * 0.36;
  float dy = abs(fract((q.y - 0.10) / 0.40 + 0.5) - 0.5) * 0.40;
  float bar = max(1.0 - smoothstep(0.010, 0.026, dx), 1.0 - smoothstep(0.009, 0.024, dy));
  vec3 sky = mix(uLight, vec3(1.0), 0.30 + 0.30 * uv.y);
  sky += vec3(0.08, 0.06, 0.02) * exp(-length(q - vec2(0.55, 0.78)) * 1.8);
  vec3 glass = mix(sky, uFrame, bar * 0.50);
  vec3 wall = uWall * (0.94 + 0.06 * uv.y);
  wall += (uLight - uWall) * 0.55 * exp(-max(left - uv.x, 0.0) * 7.0);
  vec3 c = mix(wall, glass, win);
  // floor catching the light under the window
  vec3 flr = uWall * 0.90 + (uLight - uWall) * 0.5 * win;
  return mix(c, flr, smoothstep(0.070, 0.050, uv.y));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float t = uTime;
  float left = mix(-0.25, 0.47, smoothstep(0.9, 1.5, asp));
  vec3 col = backdrop(uv, asp, left);
  float top = 1.0 - uv.y;
  float hang = pow(top, 1.4);
  float lean = (uMouse.x - 0.5) * uGust;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float seed = 3.1 + fi * 5.7;
    float sway = hang * uBreeze * (0.085 * sin(t * 0.45 + seed + top * 2.2) + 0.045 * sin(t * 0.80 + seed * 1.7 + top * 4.3) + 0.090 * (noise(vec2(top * 2.2 + seed, t * 0.20)) - 0.5));
    sway += hang * lean * 0.08 * (1.0 + 0.5 * fi);
    float u = (uv.x - sway) * asp;
    float edge = (left - 0.09 + 0.17 * fi + 0.03 * fi * fi) * asp;
    float e = 0.004;
    float h = foldH(u, seed, t);
    float slope = clamp((foldH(u + e, seed, t) - h) / e * 0.045, -1.0, 1.0);
    // cloth seen at an angle looks denser, which is what draws the folds
    float env = mix(0.30, 1.0, smoothstep(0.25, 0.75, noise(vec2(u * 1.4 + seed, top * 0.8 + t * 0.04))));
    slope *= env;
    float dens = 0.5 + 0.5 * h * env;
    float thick = 1.0 + 1.6 * slope * slope + 0.30 * dens;
    float hem = 0.030 + 0.070 * uBreeze * (0.5 + 0.5 * sin(u * 2.4 + t * 0.55 + seed)) * (0.5 + 0.35 * fi);
    float mask = smoothstep(edge, edge + 0.014, u) * smoothstep(hem, hem + 0.006, uv.y);
    float band = 1.0 - smoothstep(hem + 0.010, hem + 0.018, uv.y);
    float selv = 1.0 - smoothstep(edge + 0.010, edge + 0.030, u);
    float weave = sin(u * uResolution.y * 1.15) * sin(uv.y * uResolution.y * 1.15);
    float a = mask * clamp(uSheer * (0.36 * thick + 0.22 * band + 0.20 * selv) + 0.04 * weave, 0.0, 0.95);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 lit = uCloth * (0.66 + 0.44 * lum) * (1.0 + 0.09 * slope) * mix(1.03, 0.93, dens) * (0.97 + 0.03 * weave);
    col = mix(col, lit, a);
  }
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * 0.018;
  outColor = vec4(col, 1.0);
}

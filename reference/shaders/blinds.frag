uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uClose;
uniform vec3 uDay;
uniform vec3 uBlind;
uniform vec3 uWall;
uniform vec3 uFrame;
uniform float uGlow;
//COMMON
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  float c = clamp(uClose, 0.0, 1.0);
  float n = asp < 1.0 ? 2.0 : 3.0;
  float bx = uv.x * n;
  float id = floor(bx);
  float fx = fract(bx);
  float bayAsp = asp / n;
  // each window lowers a little after the one before it
  float local = clamp(c * (1.0 + 0.24 * (n - 1.0)) - 0.24 * id, 0.0, 1.0);
  local = local * local * (3.0 - 2.0 * local);
  float amb = mix(1.0, 0.36, c);
  float side = 0.050;
  float head = 0.070;
  float sill = 0.085;
  float ax = 1.5 / uResolution.x * n;
  float ay = 1.5 / uResolution.y;
  float inX = smoothstep(side - ax, side + ax, fx) * smoothstep(side - ax, side + ax, 1.0 - fx);
  float inY = smoothstep(sill - ay, sill + ay, uv.y) * (1.0 - smoothstep(1.0 - head - ay, 1.0 - head + ay, uv.y));
  float glass = inX * inY;
  // daylight through the glass, with one transom bar
  vec2 q = vec2((fx - 0.5) * bayAsp, uv.y);
  float dy = abs(uv.y - 0.60);
  float bar = 1.0 - smoothstep(0.004, 0.010, dy);
  vec3 sky = mix(uDay, vec3(1.0), 0.22 + 0.50 * uv.y);
  sky += vec3(0.10, 0.08, 0.03) * exp(-length(vec2((uv.x - 0.68) * asp, uv.y - 0.80)) * 1.9);
  vec3 day = mix(sky, uFrame, bar * 0.70);
  // wall, head box and sill, lit by whatever daylight is left
  float spill = (1.0 - local);
  vec3 wall = mix(uWall * 0.13, uWall, smoothstep(0.36, 1.0, amb));
  wall *= 0.94 + 0.06 * uv.y;
  float nearGlass = exp(-min(fx, 1.0 - fx) * 26.0);
  wall += uDay * 0.10 * spill * nearGlass;
  float onSill = 1.0 - smoothstep(sill - 0.012, sill, uv.y);
  wall += uDay * 0.16 * spill * onSill * inX * exp(-(sill - uv.y) * 22.0);
  vec3 col = mix(wall, day, glass);
  // the blind: flat blackout fabric with a weighted bottom bar
  float bottom = mix(1.0 - head - 0.035, sill, local);
  float barH = 0.016;
  float inBlind = glass * smoothstep(bottom - ay, bottom + ay, uv.y);
  float grain = noise(vec2(uv.x * uResolution.x * 0.55, uv.y * uResolution.y * 0.55));
  vec3 fab = uBlind * (0.93 + 0.07 * grain) * (0.96 + 0.04 * sin(uv.y * 150.0));
  fab *= 0.90 + 0.10 * smoothstep(1.0 - head, 0.55, uv.y);
  fab *= amb;
  float onBar = 1.0 - smoothstep(bottom + barH - ay, bottom + barH + ay, uv.y);
  vec3 barCol = uBlind * 0.62 * amb + vec3(0.10) * amb * smoothstep(bottom + barH * 0.55, bottom + barH, uv.y);
  barCol += uDay * 0.22 * spill * (1.0 - smoothstep(bottom, bottom + barH * 0.5, uv.y));
  fab = mix(fab, barCol, onBar);
  // shadow of the head box on the fabric
  fab *= 0.80 + 0.20 * smoothstep(1.0 - head, 1.0 - head - 0.06, uv.y);
  col = mix(col, fab, inBlind);
  // faint warmth near the pointer once the room is dark
  vec2 m = (uMouse - 0.5) * vec2(asp, 1.0);
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  col += uBlind * uGlow * c * 0.45 * exp(-length(p - m) * 2.6);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.014;
  outColor = vec4(col, 1.0);
}

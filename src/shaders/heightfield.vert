uniform sampler2D depthMap;
uniform float depthScale;

varying vec2 vUv;
varying float vElevation;
varying vec3 vNormal;

void main() {
  vUv = uv;

  // Sample depth from texture with bilinear filtering for smoothness
  float elevation = texture2D(depthMap, uv).r;
  vElevation = elevation;

  // Apply smooth clamping to avoid extreme values at edges
  elevation = clamp(elevation, 0.2, 0.95);

  // Only displace forward (positive Z) for facial features
  // Background is typically 0.2-0.4 range (dark gray)
  // Facial features are 0.5-0.9 range (bright)
  // Set threshold so everything below stays completely flat
  float threshold = 0.4;
  float displacement = max(0.0, elevation - threshold);

  vec3 displaced = position;
  displaced.z += displacement * depthScale;

  // Calculate normals for lighting (sample neighboring points)
  float offset = 0.005;
  float elevL = clamp(texture2D(depthMap, uv + vec2(-offset, 0.0)).r, 0.2, 0.95);
  float elevR = clamp(texture2D(depthMap, uv + vec2(offset, 0.0)).r, 0.2, 0.95);
  float elevU = clamp(texture2D(depthMap, uv + vec2(0.0, offset)).r, 0.2, 0.95);
  float elevD = clamp(texture2D(depthMap, uv + vec2(0.0, -offset)).r, 0.2, 0.95);

  // Apply same displacement calculation for normals
  float dispL = max(0.0, elevL - threshold);
  float dispR = max(0.0, elevR - threshold);
  float dispU = max(0.0, elevU - threshold);
  float dispD = max(0.0, elevD - threshold);

  vec3 tangentX = vec3(offset * 2.0, 0.0, (dispR - dispL) * depthScale);
  vec3 tangentY = vec3(0.0, offset * 2.0, (dispU - dispD) * depthScale);
  vNormal = normalize(cross(tangentX, tangentY));

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}

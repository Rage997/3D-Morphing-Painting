attribute vec3 morphPosition;
varying vec2 vUv1;
varying vec2 vUv2;

uniform float morphRatio;
uniform vec2 uvScale1;
uniform vec2 uvOffset1;
uniform vec2 uvScale2;
uniform vec2 uvOffset2;

void main() {
  // Morph between two vertex positions
  vec3 pos = mix(position, morphPosition, morphRatio);

  // Compute UVs from the actual positions (not fixed attributes)
  // This creates proper warping as features slide between portraits
  // Position was stored as (x - 0.5, 0.5 - y), we need UV as (x, 1-y)
  // From position.y = 0.5 - y, we get y = 0.5 - position.y
  // UV.y = 1 - y = 1 - (0.5 - position.y) = 0.5 + position.y
  vUv1 = vec2(position.x + 0.5, 0.5 + position.y);
  vUv2 = vec2(morphPosition.x + 0.5, 0.5 + morphPosition.y);

  // Apply UV transform - DIFFERENT for each portrait!
  vUv1 = vUv1 * uvScale1 + uvOffset1;
  vUv2 = vUv2 * uvScale2 + uvOffset2;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}

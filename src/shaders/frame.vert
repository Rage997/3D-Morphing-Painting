/**
 * Frame vertex shader - Enhanced version
 * Adds subtle beveled edges through geometry manipulation
 */

uniform float bevelWidth;
uniform float frameWidth;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec3 vWorldPosition;

/**
 * Calculate distance from edges
 */
float edgeDistance(vec2 uv) {
  float distLeft = uv.x;
  float distRight = 1.0 - uv.x;
  float distBottom = uv.y;
  float distTop = 1.0 - uv.y;

  return min(min(distLeft, distRight), min(distBottom, distTop));
}

void main() {
  vUv = uv;

  // Calculate edge distance for bevel geometry
  float dist = edgeDistance(uv) / frameWidth;

  // Create subtle geometric bevel (slightly raised edges)
  vec3 pos = position;
  float bevelHeight = 0.0;

  if (dist <= 1.0) {
    // Create curved bevel profile
    float bevelZone = bevelWidth;
    float t = dist / max(bevelZone, 0.01);
    t = clamp(t, 0.0, 1.0);

    // Smooth curve for bevel (rises at edges)
    float curve = sin(t * 3.14159) * 0.5;
    bevelHeight = curve * 0.01; // Subtle 3D depth

    // Apply bevel displacement
    pos.z += bevelHeight;

    // Adjust normal for beveled surface (for better lighting)
    float normalBend = (1.0 - t) * 0.3;
    vec3 bentNormal = normal;

    // Bend normal outward near edges
    if (uv.x < 0.5) {
      bentNormal.x -= normalBend;
    } else {
      bentNormal.x += normalBend;
    }

    if (uv.y < 0.5) {
      bentNormal.y -= normalBend;
    } else {
      bentNormal.y += normalBend;
    }

    vNormal = normalize(normalMatrix * bentNormal);
  } else {
    vNormal = normalize(normalMatrix * normal);
  }

  // Calculate positions
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vPosition = mvPosition.xyz;
  vWorldPosition = (modelMatrix * vec4(pos, 1.0)).xyz;

  gl_Position = projectionMatrix * mvPosition;
}

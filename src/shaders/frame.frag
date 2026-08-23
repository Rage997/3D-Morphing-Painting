/**
 * Frame fragment shader - Enhanced version
 * Creates realistic picture frame with advanced procedural detail
 */

// Uniforms
uniform vec3 baseColor;
uniform vec3 accentColor;
uniform float frameWidth;        // Width of frame border (0-1)
uniform float bevelWidth;        // Portion of frame that's beveled
uniform float bevelIntensity;    // Strength of bevel effect
uniform float grainScale;        // Scale of surface grain/texture
uniform float grainIntensity;    // Strength of grain pattern
uniform float roughness;         // Surface roughness
uniform float metallic;          // Metallic property
uniform float ambientStrength;   // Ambient light contribution

// Varying
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;

/**
 * Hash function for better randomness
 */
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.13);
  p3 += dot(p3, p3.yzx + 3.333);
  return fract((p3.x + p3.y) * p3.z);
}

/**
 * Improved 2D noise (Perlin-like)
 */
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);

  // Quintic interpolation for smoother results
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float a = hash(i + vec2(0.0, 0.0));
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

/**
 * Fractional Brownian Motion (FBM) - Multi-octave noise
 * Creates more natural, detailed patterns
 */
float fbm(vec2 p, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;

  for(int i = 0; i < 8; i++) {
    if(i >= octaves) break;
    value += amplitude * noise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }

  return value;
}

/**
 * Wood grain pattern with directional flow
 */
float woodGrain(vec2 uv) {
  // Create directional flow (horizontal for wood grain)
  float grain = fbm(vec2(uv.x * 0.5, uv.y * 8.0), 4);

  // Add ring patterns (simulating wood rings)
  float rings = sin(uv.y * 40.0 + grain * 3.0) * 0.5 + 0.5;
  rings = pow(rings, 3.0); // Sharpen the rings

  // Combine with fine detail
  float detail = fbm(uv * 25.0, 3) * 0.3;

  return mix(grain, rings, 0.4) + detail;
}

/**
 * Ornate pattern for decorative frames
 */
float ornatePattern(vec2 uv) {
  // Create repeating ornamental detail
  float pattern = 0.0;

  // Add carved detail near edges
  vec2 edgeCoord = vec2(
    min(uv.x, 1.0 - uv.x),
    min(uv.y, 1.0 - uv.y)
  );

  // Repeating ornamental motifs
  float motif = sin(uv.x * 60.0) * sin(uv.y * 60.0);
  motif = smoothstep(0.3, 0.7, motif * 0.5 + 0.5);

  pattern = motif * (1.0 - smoothstep(0.0, 0.05, edgeCoord.x));

  return pattern * 0.3;
}

/**
 * Calculate distance from edges (for bevel effect)
 * Returns 0 at outer edge, 1 at cutout edge
 */
float edgeDistance(vec2 uv) {
  float distLeft = uv.x;
  float distRight = 1.0 - uv.x;
  float distBottom = uv.y;
  float distTop = 1.0 - uv.y;

  return min(min(distLeft, distRight), min(distBottom, distTop));
}

/**
 * Calculate normal from height map (fake normal mapping)
 */
vec3 calculateNormal(vec2 uv, float height, float strength) {
  float offset = 0.01;

  float hL = fbm((uv + vec2(-offset, 0.0)) * grainScale, 3);
  float hR = fbm((uv + vec2(offset, 0.0)) * grainScale, 3);
  float hU = fbm((uv + vec2(0.0, offset)) * grainScale, 3);
  float hD = fbm((uv + vec2(0.0, -offset)) * grainScale, 3);

  vec3 normal;
  normal.x = (hL - hR) * strength;
  normal.y = (hD - hU) * strength;
  normal.z = 1.0;

  return normalize(normal);
}

void main() {
  // Calculate distance from edges (normalized to frame width)
  float dist = edgeDistance(vUv) / frameWidth;

  // Discard pixels in center cutout (painting area)
  if (dist > 1.0) {
    discard;
  }

  // Base frame color
  vec3 color = baseColor;

  // Add sophisticated grain/texture based on material type
  if (grainScale > 0.0) {
    float grain;

    // Wood grain (when metallic is low)
    if (metallic < 0.5) {
      grain = woodGrain(vUv * grainScale * 0.15);

      // Add color variation for wood
      vec3 darkWood = baseColor * 0.8;
      vec3 lightWood = accentColor * 1.1;
      color = mix(darkWood, lightWood, grain * grainIntensity);
    }
    // Metallic texture (brushed metal or ornate gold)
    else {
      grain = fbm(vUv * grainScale, 4);

      // For ornate gold, add decorative patterns
      if (metallic > 0.8) {
        float ornate = ornatePattern(vUv * 2.0);
        grain = mix(grain, ornate, 0.5);
      }

      color = mix(baseColor, accentColor, grain * grainIntensity);
    }
  }

  // Enhanced bevel with better shaping
  float bevelZone = bevelWidth;
  float bevelFactor = smoothstep(0.0, bevelZone, dist) *
                      smoothstep(1.0, 1.0 - bevelZone, dist);
  bevelFactor = pow(bevelFactor, 1.5);

  // Fake normal mapping from grain pattern
  vec3 perturbedNormal = vNormal;
  if (grainScale > 0.0 && grainIntensity > 0.0) {
    vec3 grainNormal = calculateNormal(vUv, 0.0, grainIntensity * 2.0);

    // Blend with geometry normal
    perturbedNormal = normalize(vNormal + grainNormal * 0.3);
  }

  // Advanced lighting setup
  vec3 lightDir1 = normalize(vec3(0.5, 0.3, 1.0));   // Main light
  vec3 lightDir2 = normalize(vec3(-0.3, -0.2, 0.5)); // Fill light
  vec3 viewDir = normalize(-vPosition);

  // Diffuse lighting with multiple lights
  float diff1 = max(dot(perturbedNormal, lightDir1), 0.0);
  float diff2 = max(dot(perturbedNormal, lightDir2), 0.0) * 0.3;
  float diffuse = diff1 + diff2;

  // Rim lighting for edges
  float rim = 1.0 - max(dot(viewDir, perturbedNormal), 0.0);
  rim = pow(rim, 4.0) * 0.3;

  // Combine ambient, diffuse, and rim
  float lighting = ambientStrength + diffuse * (1.0 - ambientStrength) + rim;

  // Apply bevel as additional lighting
  lighting += bevelFactor * bevelIntensity * 0.5;

  color *= lighting;

  // Enhanced specular reflections
  if (metallic > 0.0) {
    // Main specular highlight
    vec3 reflectDir1 = reflect(-lightDir1, perturbedNormal);
    float spec1 = pow(max(dot(viewDir, reflectDir1), 0.0), 16.0 / (roughness + 0.1));

    // Secondary specular for realism
    vec3 reflectDir2 = reflect(-lightDir2, perturbedNormal);
    float spec2 = pow(max(dot(viewDir, reflectDir2), 0.0), 8.0 / (roughness + 0.1)) * 0.5;

    float specular = (spec1 + spec2) * metallic;

    // Fresnel effect for metallic surfaces
    float fresnel = pow(1.0 - max(dot(viewDir, perturbedNormal), 0.0), 5.0);
    specular += fresnel * metallic * 0.3;

    color += specular * accentColor;
  }

  // Add subtle edge darkening for depth
  float edgeDarken = smoothstep(0.0, 0.1, dist) * smoothstep(1.0, 0.9, dist);
  color *= mix(0.7, 1.0, edgeDarken);

  gl_FragColor = vec4(color, 1.0);
}

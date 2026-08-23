uniform sampler2D texture1;
uniform sampler2D texture2;
uniform sampler2D depthMask1;
uniform sampler2D depthMask2;
uniform float morphRatio;

varying vec2 vUv1;
varying vec2 vUv2;

void main() {
  // Sample depth masks at their respective warped UVs
  vec4 depthSample1 = texture2D(depthMask1, vUv1);
  vec4 depthSample2 = texture2D(depthMask2, vUv2);

  // Check if we have valid depth masks (non-zero alpha or non-black)
  bool hasDepthMask1 = (depthSample1.r + depthSample1.g + depthSample1.b) > 0.01;
  bool hasDepthMask2 = (depthSample2.r + depthSample2.g + depthSample2.b) > 0.01;

  float depth;

  if (hasDepthMask1 && hasDepthMask2) {
    // Use real depth masks - extract from red channel (grayscale)
    float depth1 = depthSample1.r;
    float depth2 = depthSample2.r;

    // Blend between the two depth masks
    depth = mix(depth1, depth2, morphRatio);

    // Apply minimum floor like original (0.2)
    depth = max(depth, 0.2);
  } else {
    // Fallback to synthetic depth generation
    vec4 color1 = texture2D(texture1, vUv1);
    vec4 color2 = texture2D(texture2, vUv2);
    vec4 color = mix(color1, color2, morphRatio);

    // Calculate luminance
    float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));

    // Face center (use interpolated UV for geometric calculations)
    vec2 uvMid = mix(vUv1, vUv2, morphRatio);
    vec2 faceCenter = vec2(0.5, 0.40);
    vec2 toCenter = uvMid - faceCenter;
    float distFromCenter = length(toCenter * vec2(1.5, 2.0));

    // Nose area
    float noseMask = 1.0 - smoothstep(0.05, 0.15, distFromCenter);

    // Base depth
    float baseDepth = lum * 0.6 + 0.3;
    depth = baseDepth + noseMask * 0.3;

    // Face boundary
    float faceBoundary = 1.0 - smoothstep(0.3, 0.55, distFromCenter);
    depth = mix(0.4, depth, faceBoundary);
    depth = clamp(depth, 0.2, 0.95);
  }

  gl_FragColor = vec4(vec3(depth), 1.0);
}

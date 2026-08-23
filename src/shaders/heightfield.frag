uniform sampler2D diffuseMap;
uniform sampler2D depthMap;

varying vec2 vUv;
varying float vElevation;
varying vec3 vNormal;

void main() {
  vec4 color = texture2D(diffuseMap, vUv);

  // Apply gamma correction (1.2 from original)
  vec3 gammaCorrected = pow(color.rgb, vec3(1.0 / 1.2));

  // Apply brightness boost (1.2 from original)
  vec3 brightened = gammaCorrected * 1.2;

  // Add subtle lighting based on normals
  vec3 lightDir = normalize(vec3(0.3, 0.5, 1.0));
  float lightIntensity = dot(normalize(vNormal), lightDir) * 0.5 + 0.5;

  // Apply lighting with subtle effect
  vec3 litColor = brightened * (0.7 + lightIntensity * 0.3);

  // Add slight ambient occlusion based on depth
  float ao = smoothstep(0.3, 0.7, vElevation);
  litColor *= (0.85 + ao * 0.15);

  // Subtle sharpening through edge detection
  vec2 texelSize = vec2(1.0 / 2048.0);
  float sharpenAmount = 0.15;

  vec3 center = texture2D(diffuseMap, vUv).rgb;
  vec3 up = texture2D(diffuseMap, vUv + vec2(0.0, texelSize.y)).rgb;
  vec3 down = texture2D(diffuseMap, vUv - vec2(0.0, texelSize.y)).rgb;
  vec3 left = texture2D(diffuseMap, vUv - vec2(texelSize.x, 0.0)).rgb;
  vec3 right = texture2D(diffuseMap, vUv + vec2(texelSize.x, 0.0)).rgb;

  vec3 sharpened = litColor + (litColor - (up + down + left + right) * 0.25) * sharpenAmount;

  // Clamp to valid range
  sharpened = clamp(sharpened, 0.0, 1.0);

  gl_FragColor = vec4(sharpened, color.a);
}

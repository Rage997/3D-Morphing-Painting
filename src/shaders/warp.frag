uniform sampler2D texture1;
uniform sampler2D texture2;
uniform float morphRatio;

varying vec2 vUv1;
varying vec2 vUv2;

void main() {
  // Sample each texture at its own warped UV coordinate
  // tex1 sampled at portrait-A position, tex2 at portrait-B position
  // This creates proper feature warping instead of simple cross-fade
  vec4 color1 = texture2D(texture1, vUv1);
  vec4 color2 = texture2D(texture2, vUv2);

  gl_FragColor = mix(color1, color2, morphRatio);
}

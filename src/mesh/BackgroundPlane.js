import * as THREE from 'three';

/**
 * Background plane that displays the full portrait texture
 * Sits behind the warped face mesh in render target
 */
export class BackgroundPlane {
  constructor() {
    this.mesh = null;
    this.material = null;
    this.geometry = null;
  }

  build() {
    if (this.mesh) return;

    // Full 1x1 plane to fill the ortho camera view
    this.geometry = new THREE.PlaneGeometry(1, 1);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        texture1: { value: null },
        texture2: { value: null },
        morphRatio: { value: 0 },
        uvScale: { value: new THREE.Vector2(1, 1) },
        uvOffset: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: `
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D texture1;
        uniform sampler2D texture2;
        uniform float morphRatio;
        uniform vec2 uvScale;
        uniform vec2 uvOffset;

        varying vec2 vUv;

        void main() {
          vec2 uv = vUv * uvScale + uvOffset;
          vec4 color1 = texture2D(texture1, uv);
          vec4 color2 = texture2D(texture2, uv);
          gl_FragColor = mix(color1, color2, morphRatio);
        }
      `,
      side: THREE.FrontSide,
      depthTest: true,
      depthWrite: true,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.position.z = -0.01; // Behind the face mesh
  }

  get object() {
    return this.mesh;
  }

  set morphRatio(val) {
    if (this.material) this.material.uniforms.morphRatio.value = val;
  }

  set texture1(tex) {
    if (this.material) this.material.uniforms.texture1.value = tex;
  }

  set texture2(tex) {
    if (this.material) this.material.uniforms.texture2.value = tex;
  }

  setUVTransform(scale, offset) {
    if (this.material) {
      this.material.uniforms.uvScale.value.set(scale[0], scale[1]);
      this.material.uniforms.uvOffset.value.set(offset[0], offset[1]);
    }
  }

  dispose() {
    if (this.geometry) { this.geometry.dispose(); this.geometry = null; }
    if (this.material) { this.material.dispose(); this.material = null; }
    this.mesh = null;
  }
}

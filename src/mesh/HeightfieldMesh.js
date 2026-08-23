import * as THREE from 'three';
import vertexShader from '../shaders/heightfield.vert?raw';
import fragmentShader from '../shaders/heightfield.frag?raw';

export class HeightfieldMesh {
  constructor() {
    this.mesh = null;
    this.material = null;
    this.geometry = null;
  }

  build(depthScale) {
    if (this.mesh) return;

    this.geometry = new THREE.PlaneGeometry(1, 1, 250, 250);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        diffuseMap: { value: null },
        depthMap: { value: null },
        depthScale: { value: depthScale },
      },
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
  }

  update(depthScale) {
    if (!this.material) return;
    this.material.uniforms.depthScale.value = depthScale;
  }

  get object() {
    return this.mesh;
  }

  set diffuseMap(tex) {
    if (this.material) this.material.uniforms.diffuseMap.value = tex;
  }

  set depthMap(tex) {
    if (this.material) this.material.uniforms.depthMap.value = tex;
  }

  dispose() {
    if (this.geometry) { this.geometry.dispose(); this.geometry = null; }
    if (this.material) { this.material.dispose(); this.material = null; }
    this.mesh = null;
  }
}

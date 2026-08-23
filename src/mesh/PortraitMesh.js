import * as THREE from 'three';
import vertexShader from '../shaders/warp.vert?raw';
import fragmentShader from '../shaders/warp.frag?raw';
import depthFragmentShader from '../shaders/depth.frag?raw';

export class PortraitMesh {
  constructor() {
    this.mesh = null;
    this.depthMesh = null;
    this.material = null;
    this.depthMaterial = null;
    this.geometry = null;
  }

  build(landmarksA, landmarksB, triangulation, uvScaleA, uvOffsetA, uvScaleB, uvOffsetB) {
    const numPoints = landmarksA.length;

    const positions = new Float32Array(numPoints * 3);
    const morphPositions = new Float32Array(numPoints * 3);

    for (let i = 0; i < numPoints; i++) {
      const [x1, y1] = landmarksA[i];
      const [x2, y2] = landmarksB[i];
      const i3 = i * 3;

      // Position attributes (centered at origin)
      positions[i3]     = x1 - 0.5;
      positions[i3 + 1] = 0.5 - y1;
      positions[i3 + 2] = 0;

      morphPositions[i3]     = x2 - 0.5;
      morphPositions[i3 + 1] = 0.5 - y2;
      morphPositions[i3 + 2] = 0;

      // UVs are computed from positions in the vertex shader
      // No UV attribute needed - this allows proper warping
    }

    this.dispose();

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('morphPosition', new THREE.BufferAttribute(morphPositions, 3));
    this.geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(triangulation), 1));

    const scale1 = new THREE.Vector2(uvScaleA[0], uvScaleA[1]);
    const offset1 = new THREE.Vector2(uvOffsetA[0], uvOffsetA[1]);
    const scale2 = new THREE.Vector2(uvScaleB[0], uvScaleB[1]);
    const offset2 = new THREE.Vector2(uvOffsetB[0], uvOffsetB[1]);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        texture1: { value: null },
        texture2: { value: null },
        morphRatio: { value: 0 },
        uvScale1: { value: scale1 },
        uvOffset1: { value: offset1 },
        uvScale2: { value: scale2 },
        uvOffset2: { value: offset2 },
      },
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
    });

    this.depthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        texture1: { value: null },
        texture2: { value: null },
        depthMask1: { value: null },
        depthMask2: { value: null },
        morphRatio: { value: 0 },
        uvScale1: { value: scale1 },
        uvOffset1: { value: offset1 },
        uvScale2: { value: scale2 },
        uvOffset2: { value: offset2 },
      },
      vertexShader,
      fragmentShader: depthFragmentShader,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.depthMesh = new THREE.Mesh(this.geometry, this.depthMaterial);
  }

  get object() {
    return this.mesh;
  }

  get depthObject() {
    return this.depthMesh;
  }

  set morphRatio(val) {
    if (this.material) this.material.uniforms.morphRatio.value = val;
    if (this.depthMaterial) this.depthMaterial.uniforms.morphRatio.value = val;
  }

  set texture1(tex) {
    if (this.material) this.material.uniforms.texture1.value = tex;
    if (this.depthMaterial) this.depthMaterial.uniforms.texture1.value = tex;
  }

  set texture2(tex) {
    if (this.material) this.material.uniforms.texture2.value = tex;
    if (this.depthMaterial) this.depthMaterial.uniforms.texture2.value = tex;
  }

  set eyePosition(pos) {
    // Eye position no longer used - parallax is handled by camera movement
  }

  set depthMask1(tex) {
    if (this.depthMaterial) this.depthMaterial.uniforms.depthMask1.value = tex;
  }

  set depthMask2(tex) {
    if (this.depthMaterial) this.depthMaterial.uniforms.depthMask2.value = tex;
  }

  updateLandmarks(landmarksA, landmarksB, uvScaleA, uvOffsetA, uvScaleB, uvOffsetB) {
    // Update existing geometry attributes in-place (no recreation = no freeze)
    if (!this.geometry) return;

    const posAttr = this.geometry.getAttribute('position');
    const morphAttr = this.geometry.getAttribute('morphPosition');

    const numPoints = landmarksA.length;

    for (let i = 0; i < numPoints; i++) {
      const [x1, y1] = landmarksA[i];
      const [x2, y2] = landmarksB[i];
      const i3 = i * 3;

      // Update position attributes
      posAttr.array[i3]     = x1 - 0.5;
      posAttr.array[i3 + 1] = 0.5 - y1;
      posAttr.array[i3 + 2] = 0;

      morphAttr.array[i3]     = x2 - 0.5;
      morphAttr.array[i3 + 1] = 0.5 - y2;
      morphAttr.array[i3 + 2] = 0;
    }

    // Mark attributes as needing update
    posAttr.needsUpdate = true;
    morphAttr.needsUpdate = true;

    // Update UV scale/offset uniforms - separate for each portrait
    if (this.material) {
      this.material.uniforms.uvScale1.value.set(uvScaleA[0], uvScaleA[1]);
      this.material.uniforms.uvOffset1.value.set(uvOffsetA[0], uvOffsetA[1]);
      this.material.uniforms.uvScale2.value.set(uvScaleB[0], uvScaleB[1]);
      this.material.uniforms.uvOffset2.value.set(uvOffsetB[0], uvOffsetB[1]);
    }
    if (this.depthMaterial) {
      this.depthMaterial.uniforms.uvScale1.value.set(uvScaleA[0], uvScaleA[1]);
      this.depthMaterial.uniforms.uvOffset1.value.set(uvOffsetA[0], uvOffsetA[1]);
      this.depthMaterial.uniforms.uvScale2.value.set(uvScaleB[0], uvScaleB[1]);
      this.depthMaterial.uniforms.uvOffset2.value.set(uvOffsetB[0], uvOffsetB[1]);
    }
  }

  dispose() {
    if (this.geometry) { this.geometry.dispose(); this.geometry = null; }
    if (this.material) { this.material.dispose(); this.material = null; }
    if (this.depthMaterial) { this.depthMaterial.dispose(); this.depthMaterial = null; }
    this.mesh = null;
    this.depthMesh = null;
  }
}

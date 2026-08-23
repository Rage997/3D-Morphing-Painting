import * as THREE from 'three';

export class BorderPlanes {
  constructor() {
    this.meshes = [];
    this.group = new THREE.Group();
  }

  build(config) {
    if (this.meshes.length === 0) {
      const material = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
      for (let i = 0; i < 4; i++) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
        this.group.add(mesh);
        this.meshes.push(mesh);
      }
    }
    this.update(config);
  }

  update(config) {
    const borderSide = (config.borderSide || 112) / 2048;
    const borderTop = (config.borderTop || 120) / 2048;
    const borderBottom = (config.borderBottom || 110) / 2048;
    const faceWidth = 1.0;
    const faceHeight = 1.0;
    const z = 0.01;

    const [left, right, top, bottom] = this.meshes;

    left.geometry.dispose();
    left.geometry = new THREE.PlaneGeometry(borderSide, faceHeight + borderTop + borderBottom);
    left.position.set(-faceWidth / 2 - borderSide / 2, (borderBottom - borderTop) / 2, z);

    right.geometry.dispose();
    right.geometry = new THREE.PlaneGeometry(borderSide, faceHeight + borderTop + borderBottom);
    right.position.set(faceWidth / 2 + borderSide / 2, (borderBottom - borderTop) / 2, z);

    top.geometry.dispose();
    top.geometry = new THREE.PlaneGeometry(faceWidth + borderSide * 2, borderTop);
    top.position.set(0, faceHeight / 2 + borderTop / 2, z);

    bottom.geometry.dispose();
    bottom.geometry = new THREE.PlaneGeometry(faceWidth + borderSide * 2, borderBottom);
    bottom.position.set(0, -faceHeight / 2 - borderBottom / 2, z);
  }

  get object() {
    return this.group;
  }

  dispose() {
    this.group.clear();
    this.meshes = [];
  }
}

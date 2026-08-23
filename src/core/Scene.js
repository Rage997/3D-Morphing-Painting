import * as THREE from 'three';

export class Renderer {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    this.camera = new THREE.PerspectiveCamera(
      50, window.innerWidth / window.innerHeight, 0.1, 2000
    );
    this.camera.position.z = 1.8;  // Further back to show full square canvas with frame
    this.mouseX = 0;
    this.mouseY = 0;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.autoClear = false;
    document.body.appendChild(this.renderer.domElement);

    const rtOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
    };

    this.rtDiffuse = new THREE.WebGLRenderTarget(2048, 2048, rtOptions);
    this.rtDepth = new THREE.WebGLRenderTarget(2048, 2048, rtOptions);
  }

  updateCamera(mouseX, mouseY) {
    // Physical camera movement for parallax effect
    const cameraTargetX = mouseX * 0.15;
    const cameraTargetY = -mouseY * 0.15;

    this.camera.position.x += (cameraTargetX - this.camera.position.x) * 0.05;
    this.camera.position.y += (cameraTargetY - this.camera.position.y) * 0.05;

    this.camera.lookAt(0, 0, 0);

    // Also store for potential shader use
    this.mouseX = mouseX;
    this.mouseY = mouseY;
  }

  renderToTarget(target, renderObject, overrideCamera) {
    const cam = overrideCamera || this.camera;
    this.renderer.setRenderTarget(target);
    this.renderer.clear();
    this.renderer.render(renderObject, cam);
    this.renderer.setRenderTarget(null);
  }

  render() {
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    this.rtDiffuse.dispose();
    this.rtDepth.dispose();
  }
}

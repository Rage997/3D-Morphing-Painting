import * as THREE from 'three';
import { PortraitMesh } from '../mesh/PortraitMesh.js';
import { HeightfieldMesh } from '../mesh/HeightfieldMesh.js';
import { BorderPlanes } from '../mesh/BorderPlanes.js';
import { BackgroundPlane } from '../mesh/BackgroundPlane.js';
import { FrameMesh } from '../mesh/FrameMesh.js';
import { FrameConfig } from '../config/FrameConfig.js';
import {
  portraitIds,
  portraitConfigs,
  getLandmarks,
  getTriangulation,
} from '../landmarks/portraits.js';

export class Morph {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.portraitMesh = new PortraitMesh();
    this.heightfield = new HeightfieldMesh();
    this.borders = new BorderPlanes();
    this.backgroundPlane = new BackgroundPlane();
    this.frame = new FrameMesh({
      style: FrameConfig.CLASSIC_WOOD,
      frameWidth: 0.08,
      depth: 0.015,
    });

    this.currentIndex = 0;
    this.nextIndex = 1;

    this.morphRatio = 0;
    this.morphSpeed = 0.5;  // Match original's speed multiplier
    this.morphDirection = 1;
    this.isTransitioning = false;

    this.textureLoader = new THREE.TextureLoader();
    this.portraitTextures = [];
    this.depthMaskTextures = [];

    this.warpScene = new THREE.Scene();
    this.warpCamera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1);

    this._precomputedTri = [];
    this._precomputedTriLen = 0;
  }

  init() {
    this.loadAllAssets();
    this._precomputeTriangulations();
    this.buildCurrentMesh();
    this._buildHeightfieldPersistent();
    this.backgroundPlane.build();
    this._buildFrame();
  }

  _buildFrame() {
    this.frame.build();
    this.root.add(this.frame.object);
  }

  _precomputeTriangulations() {
    const tris = portraitIds.map((_, i) => getTriangulation(i));
    this._precomputedTriLen = Math.max(...tris.map(t => t.length));
    this._precomputedTri = tris.map(t => {
      if (t.length === this._precomputedTriLen) return new Uint16Array(t);
      const padded = new Uint16Array(this._precomputedTriLen);
      for (let i = 0; i < t.length; i++) padded[i] = t[i];
      return padded;
    });
  }

  loadAllAssets() {
    portraitIds.forEach((id, i) => {
      const config = portraitConfigs[id];

      const tryLoad = (url, onLoad, fallback) => {
        this.textureLoader.load(url, onLoad, undefined, () => {
          if (fallback && url !== fallback) {
            tryLoad(fallback, onLoad, null);
          }
        });
      };

      // Load portrait texture
      tryLoad(config.textureUrl, (texture) => {
        texture.minFilter = THREE.LinearFilter;
        this.portraitTextures[i] = texture;
        this.syncTextures();
      }, config.fallbackUrl);

      // Load depth mask texture
      if (config.depthMaskUrl) {
        tryLoad(config.depthMaskUrl, (texture) => {
          texture.minFilter = THREE.LinearFilter;
          this.depthMaskTextures[i] = texture;
          this.syncTextures();
        }, null);
      }
    });
  }

  syncTextures() {
    const cur = this.currentIndex;
    const next = this.nextIndex;
    if (this.portraitTextures[cur]) {
      this.portraitMesh.texture1 = this.portraitTextures[cur];
      this.backgroundPlane.texture1 = this.portraitTextures[cur];
    }
    if (this.portraitTextures[next]) {
      this.portraitMesh.texture2 = this.portraitTextures[next];
      this.backgroundPlane.texture2 = this.portraitTextures[next];
    }
    if (this.depthMaskTextures[cur]) this.portraitMesh.depthMask1 = this.depthMaskTextures[cur];
    if (this.depthMaskTextures[next]) this.portraitMesh.depthMask2 = this.depthMaskTextures[next];
  }

  buildCurrentMesh() {
    const lmA = getLandmarks(this.currentIndex);
    const lmB = getLandmarks(this.nextIndex);
    const tri = this._precomputedTriLen > 0
      ? this._precomputedTri[this.currentIndex]
      : new Uint16Array(getTriangulation(this.currentIndex));

    const configA = portraitConfigs[portraitIds[this.currentIndex]];
    const configB = portraitConfigs[portraitIds[this.nextIndex]];

    this.portraitMesh.build(lmA, lmB, tri,
      configA.uvScale, configA.uvOffset,
      configB.uvScale, configB.uvOffset);

    this.portraitMesh.morphRatio = this.morphRatio;

    // Update background plane with portrait A's UV transform
    if (this.backgroundPlane) {
      this.backgroundPlane.setUVTransform(configA.uvScale, configA.uvOffset);
      this.backgroundPlane.morphRatio = this.morphRatio;
    }

    this.syncTextures();
  }

  _buildHeightfieldPersistent() {
    const config = portraitConfigs[portraitIds[this.currentIndex]];

    this.heightfield.build(config.displacementScale);
    this.root.add(this.heightfield.object);

    this.borders.build(config);
    this.root.add(this.borders.object);

    // Apply initial transform
    this._updateRootTransform();
  }

  _updateRootTransform() {
    // Interpolate transform properties between current and next portrait
    const configA = portraitConfigs[portraitIds[this.currentIndex]];
    const configB = portraitConfigs[portraitIds[this.nextIndex]];

    // Smooth interpolation based on morphRatio
    const scale = configA.scale + (configB.scale - configA.scale) * this.morphRatio;
    const positionY = configA.positionY + (configB.positionY - configA.positionY) * this.morphRatio;
    const tiltX = configA.tiltX + (configB.tiltX - configA.tiltX) * this.morphRatio;

    this.root.scale.set(scale, scale, scale);
    this.root.position.y = positionY;
    this.root.rotation.y = tiltX;
  }

  _updateHeightfield() {
    // Interpolate displacement scale
    const configA = portraitConfigs[portraitIds[this.currentIndex]];
    const configB = portraitConfigs[portraitIds[this.nextIndex]];

    const displacementScale = configA.displacementScale +
      (configB.displacementScale - configA.displacementScale) * this.morphRatio;

    this.heightfield.update(displacementScale);
    this.borders.update(configA);  // Borders don't need interpolation
    this._updateRootTransform();
  }

  switchToNext() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.currentIndex = this.nextIndex;
    this.nextIndex = (this.nextIndex + 1) % portraitIds.length;

    this.morphRatio = 0;
    this.morphDirection = 1;

    // Update landmarks in-place instead of rebuilding (prevents freeze)
    this.updateCurrentMesh();
    this._updateHeightfield();

    this.isTransitioning = false;
  }

  updateCurrentMesh() {
    const lmA = getLandmarks(this.currentIndex);
    const lmB = getLandmarks(this.nextIndex);

    const configA = portraitConfigs[portraitIds[this.currentIndex]];
    const configB = portraitConfigs[portraitIds[this.nextIndex]];

    // Update in-place (no rebuild) - pass both UV transforms
    this.portraitMesh.updateLandmarks(lmA, lmB,
      configA.uvScale, configA.uvOffset,
      configB.uvScale, configB.uvOffset);
    this.portraitMesh.morphRatio = this.morphRatio;

    // Update background plane with portrait A's UV transform
    if (this.backgroundPlane) {
      this.backgroundPlane.setUVTransform(configA.uvScale, configA.uvOffset);
      this.backgroundPlane.morphRatio = this.morphRatio;
    }

    this.syncTextures();
  }

  update(deltaTime) {
    if (this.morphDirection === 0) return;

    // Match original: 0.005 * morphSpeed per frame (at 60fps)
    // deltaTime includes both frame delta and speed multiplier from controls
    // Base: 0.005 * 0.5 = 0.0025 per frame at 60fps
    const baseSpeed = 0.005 * this.morphSpeed;  // 0.0025
    const targetPerSecond = baseSpeed * 60;     // 0.15 per second

    // Apply deltaTime (which includes user's speed multiplier)
    this.morphRatio += targetPerSecond * deltaTime * this.morphDirection;

    if (this.morphRatio >= 1) {
      this.morphRatio = 1;
      this.portraitMesh.morphRatio = this.morphRatio;
      if (this.backgroundPlane) this.backgroundPlane.morphRatio = this.morphRatio;

      // Update final interpolated transforms before switching
      this._updateHeightfield();

      // Switch immediately when morph completes (no hold duration)
      this.switchToNext();
      return;
    }

    this.portraitMesh.morphRatio = this.morphRatio;
    if (this.backgroundPlane) this.backgroundPlane.morphRatio = this.morphRatio;

    // Update interpolated transforms every frame
    this._updateHeightfield();
  }

  render() {
    // Render depth
    this.warpScene.children.length = 0;
    if (this.portraitMesh.depthObject) {
      this.warpScene.add(this.portraitMesh.depthObject);
    }
    this.renderer.renderToTarget(this.renderer.rtDepth, this.warpScene, this.warpCamera);

    // Render diffuse (single warp mesh now covers full area)
    this.warpScene.children.length = 0;
    if (this.portraitMesh.object) {
      this.warpScene.add(this.portraitMesh.object);
    }
    this.renderer.renderToTarget(this.renderer.rtDiffuse, this.warpScene, this.warpCamera);

    // Update heightfield
    if (this.heightfield) {
      this.heightfield.diffuseMap = this.renderer.rtDiffuse.texture;
      this.heightfield.depthMap = this.renderer.rtDepth.texture;
    }

    this.renderer.render();
  }

  togglePause() {
    this.morphDirection = this.morphDirection === 0 ? 1 : 0;
  }
}

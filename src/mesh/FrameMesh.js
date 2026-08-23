import * as THREE from 'three';
import vertexShader from '../shaders/frame.vert?raw';
import fragmentShader from '../shaders/frame.frag?raw';
import { FrameConfig, FrameDimensions, validateFrameConfig } from '../config/FrameConfig.js';

/**
 * FrameMesh - Picture frame renderer using custom shaders
 *
 * Creates a frame around the painting with:
 * - Center cutout for painting visibility
 * - Procedural surface details (grain, bevel)
 * - Configurable styles and dimensions
 *
 * @example
 * const frame = new FrameMesh({
 *   style: FrameConfig.CLASSIC_WOOD,
 *   frameWidth: 0.08,
 *   depth: 0.015
 * });
 * frame.build();
 * scene.add(frame.object);
 */
export class FrameMesh {
  /**
   * @param {object} options - Configuration options
   * @param {object} options.style - Frame style config (from FrameConfig)
   * @param {number} options.frameWidth - Frame border width
   * @param {number} options.depth - Z-offset from painting
   */
  constructor(options = {}) {
    this.mesh = null;
    this.material = null;
    this.geometry = null;

    // Configuration
    this.style = options.style || FrameConfig.CLASSIC_WOOD;
    this.frameWidth = options.frameWidth ?? FrameDimensions.FRAME_WIDTH;
    this.depth = options.depth ?? FrameDimensions.DEPTH_OFFSET;

    // Validate style configuration
    if (!validateFrameConfig(this.style)) {
      console.warn('Invalid frame style configuration, using CLASSIC_WOOD');
      this.style = FrameConfig.CLASSIC_WOOD;
    }
  }

  /**
   * Build the frame mesh and material
   * Should be called once during initialization
   */
  build() {
    if (this.mesh) {
      console.warn('FrameMesh already built');
      return;
    }

    this._createGeometry();
    this._createMaterial();
    this._createMesh();
  }

  /**
   * Create frame geometry
   * Single plane that covers entire frame area (cutout handled in shader)
   * @private
   */
  _createGeometry() {
    // Calculate total frame size (painting + border on all sides)
    const totalWidth = 1.0 + (this.frameWidth * 2);
    const totalHeight = 1.0 + (this.frameWidth * 2);

    // Create plane with enough segments for smooth bevel geometry
    // Higher resolution allows vertex shader to create proper curved bevels
    this.geometry = new THREE.PlaneGeometry(totalWidth, totalHeight, 32, 32);
  }

  /**
   * Create shader material with style configuration
   * @private
   */
  _createMaterial() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        // Colors
        baseColor: { value: new THREE.Vector3(
          this.style.baseColor.r,
          this.style.baseColor.g,
          this.style.baseColor.b
        )},
        accentColor: { value: new THREE.Vector3(
          this.style.accentColor.r,
          this.style.accentColor.g,
          this.style.accentColor.b
        )},

        // Frame dimensions
        frameWidth: { value: this.frameWidth / (1.0 + this.frameWidth * 2) },

        // Style properties
        bevelWidth: { value: this.style.bevelWidth },
        bevelIntensity: { value: this.style.bevelIntensity },
        grainScale: { value: this.style.grainScale },
        grainIntensity: { value: this.style.grainIntensity },
        roughness: { value: this.style.roughness },
        metallic: { value: this.style.metallic },
        ambientStrength: { value: this.style.ambientStrength },
      },
      vertexShader,
      fragmentShader,
      side: THREE.FrontSide,
      transparent: false,
    });
  }

  /**
   * Create the mesh and position it
   * @private
   */
  _createMesh() {
    this.mesh = new THREE.Mesh(this.geometry, this.material);

    // Position frame slightly in front of painting
    this.mesh.position.z = this.depth;
  }

  /**
   * Update frame style dynamically
   * @param {object} style - New style configuration (from FrameConfig)
   */
  setStyle(style) {
    if (!validateFrameConfig(style)) {
      console.warn('Invalid frame style configuration');
      return;
    }

    this.style = style;

    if (!this.material) return;

    // Update all style-related uniforms
    this.material.uniforms.baseColor.value.set(
      style.baseColor.r,
      style.baseColor.g,
      style.baseColor.b
    );
    this.material.uniforms.accentColor.value.set(
      style.accentColor.r,
      style.accentColor.g,
      style.accentColor.b
    );
    this.material.uniforms.bevelWidth.value = style.bevelWidth;
    this.material.uniforms.bevelIntensity.value = style.bevelIntensity;
    this.material.uniforms.grainScale.value = style.grainScale;
    this.material.uniforms.grainIntensity.value = style.grainIntensity;
    this.material.uniforms.roughness.value = style.roughness;
    this.material.uniforms.metallic.value = style.metallic;
    this.material.uniforms.ambientStrength.value = style.ambientStrength;
  }

  /**
   * Update frame dimensions
   * @param {object} options - Dimension updates
   * @param {number} options.frameWidth - New frame width
   * @param {number} options.depth - New depth offset
   */
  update(options = {}) {
    if (options.frameWidth !== undefined) {
      this.frameWidth = options.frameWidth;

      if (this.material) {
        this.material.uniforms.frameWidth.value =
          this.frameWidth / (1.0 + this.frameWidth * 2);
      }

      // Rebuild geometry with new dimensions
      if (this.geometry) {
        this._rebuildGeometry();
      }
    }

    if (options.depth !== undefined) {
      this.depth = options.depth;
      if (this.mesh) {
        this.mesh.position.z = this.depth;
      }
    }
  }

  /**
   * Rebuild geometry when dimensions change
   * @private
   */
  _rebuildGeometry() {
    const oldGeometry = this.geometry;
    this._createGeometry();

    if (this.mesh) {
      this.mesh.geometry = this.geometry;
    }

    if (oldGeometry) {
      oldGeometry.dispose();
    }
  }

  /**
   * Get the Three.js mesh object
   * @returns {THREE.Mesh|null}
   */
  get object() {
    return this.mesh;
  }

  /**
   * Clean up resources
   */
  dispose() {
    if (this.geometry) {
      this.geometry.dispose();
      this.geometry = null;
    }
    if (this.material) {
      this.material.dispose();
      this.material = null;
    }
    this.mesh = null;
  }
}

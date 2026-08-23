/**
 * Frame configuration presets and constants
 * Centralizes all frame styling parameters for maintainability
 */

export const FrameConfig = {
  /**
   * Classic wood frame with subtle grain
   */
  CLASSIC_WOOD: {
    name: 'classic_wood',

    // Frame appearance
    baseColor: { r: 0.35, g: 0.25, b: 0.15 },      // Dark wood brown
    accentColor: { r: 0.55, g: 0.40, b: 0.25 },    // Lighter wood highlights

    // Bevel properties
    bevelWidth: 0.15,        // How much of frame width is beveled (0-1)
    bevelIntensity: 0.6,     // Strength of bevel lighting effect

    // Surface detail
    grainScale: 8.0,         // Wood grain pattern scale
    grainIntensity: 0.25,    // Strength of grain pattern
    roughness: 0.7,          // Surface roughness (0=smooth, 1=rough)

    // Lighting
    metallic: 0.0,           // Not metallic
    ambientStrength: 0.4,    // Ambient lighting contribution
  },

  /**
   * Ornate gold frame with high reflectivity
   */
  ORNATE_GOLD: {
    name: 'ornate_gold',

    baseColor: { r: 0.83, g: 0.69, b: 0.22 },      // Gold
    accentColor: { r: 1.0, g: 0.84, b: 0.40 },     // Bright gold highlights

    bevelWidth: 0.25,
    bevelIntensity: 0.9,

    grainScale: 15.0,        // Fine ornate details
    grainIntensity: 0.4,
    roughness: 0.3,          // Shiny

    metallic: 0.9,           // Highly metallic
    ambientStrength: 0.5,
  },

  /**
   * Modern minimalist metal frame
   */
  MODERN_METAL: {
    name: 'modern_metal',

    baseColor: { r: 0.2, g: 0.2, b: 0.22 },        // Dark gunmetal
    accentColor: { r: 0.4, g: 0.4, b: 0.45 },      // Light metal highlights

    bevelWidth: 0.1,         // Subtle bevel
    bevelIntensity: 0.8,

    grainScale: 20.0,        // Fine brushed metal texture
    grainIntensity: 0.15,
    roughness: 0.4,

    metallic: 0.95,
    ambientStrength: 0.3,
  },

  /**
   * Simple black frame (minimal)
   */
  SIMPLE_BLACK: {
    name: 'simple_black',

    baseColor: { r: 0.05, g: 0.05, b: 0.05 },
    accentColor: { r: 0.15, g: 0.15, b: 0.15 },

    bevelWidth: 0.08,
    bevelIntensity: 0.4,

    grainScale: 0.0,         // No texture
    grainIntensity: 0.0,
    roughness: 0.6,

    metallic: 0.1,
    ambientStrength: 0.3,
  },
};

/**
 * Default frame dimensions
 */
export const FrameDimensions = {
  FRAME_WIDTH: 0.08,         // Default frame border width (in normalized units)
  DEPTH_OFFSET: 0.015,       // Z-offset from painting (slight forward)
  CUTOUT_SIZE: 1.0,          // Size of center cutout (painting area)
};

/**
 * Validates a frame configuration object
 * @param {object} config - Configuration to validate
 * @returns {boolean} - True if valid
 */
export function validateFrameConfig(config) {
  const required = [
    'name', 'baseColor', 'accentColor', 'bevelWidth', 'bevelIntensity',
    'grainScale', 'grainIntensity', 'roughness', 'metallic', 'ambientStrength'
  ];

  return required.every(key => key in config);
}

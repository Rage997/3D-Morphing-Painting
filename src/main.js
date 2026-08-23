import { Renderer } from './core/Scene.js';
import { Controls } from './core/Controls.js';
import { Morph } from './effects/Morph.js';

const renderer = new Renderer();
const controls = new Controls(renderer.renderer.domElement);
const morph = new Morph(renderer, renderer.scene);

let lastTime = 0;

morph.init();

function animate(time) {
  requestAnimationFrame(animate);

  const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
  lastTime = time;

  // Update camera for parallax effect
  renderer.updateCamera(controls.mouseX, controls.mouseY);

  if (!controls.isPaused) {
    morph.update(delta * controls.speedMultiplier);
  }

  morph.render();
}

animate(0);

window.addEventListener('resize', () => renderer.resize());

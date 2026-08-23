export class Controls {
  constructor(domElement) {
    this.mouseX = 0;
    this.mouseY = 0;
    this.isPaused = false;
    this.speedMultiplier = 1.0;  // Default speed

    domElement.addEventListener('click', () => {
      this.isPaused = !this.isPaused;
    });

    document.addEventListener('mousemove', (event) => {
      this.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      this.mouseY = (event.clientY / window.innerHeight) * 2 - 1;
    });

    // Keyboard controls for speed (1, 2, 3, 4)
    document.addEventListener('keydown', (event) => {
      switch(event.key) {
        case '1':
          this.speedMultiplier = 0.5;  // Slower
          console.log('Speed: Slow (0.5x)');
          break;
        case '2':
          this.speedMultiplier = 1.0;  // Normal (default)
          console.log('Speed: Normal (1.0x)');
          break;
        case '3':
          this.speedMultiplier = 2.0;  // Fast
          console.log('Speed: Fast (2.0x)');
          break;
        case '4':
          this.speedMultiplier = 4.0;  // Very fast
          console.log('Speed: Very Fast (4.0x)');
          break;
      }
    });
  }
}

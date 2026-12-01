// Aurora Angler — keyboard + mouse input, normalised into one small object.
// Arrow keys / A D move, Space or click casts the line and locks the reel,
// Enter starts, R restarts instantly. Mouse X also steers the diver.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    move: 0, // -1 left, +1 right, from keys or mouse target
    castPressed: false, // edge-triggered: true for one frame after press
    lockPressed: false, // edge-triggered reel lock
    startPressed: false,
    restartPressed: false,
    mouseX: null,
    mouseDown: false,
  };

  function press(code) {
    if (code === 'Space' || code === 'Enter' || code === 'KeyR') {
      // handled by the keydown listener below (edge flags live there)
    }
    void code;
  }
  void press;

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') { input.castPressed = true; input.lockPressed = true; }
    if (e.code === 'Enter') input.startPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  function canvasX(clientX) {
    const r = canvas.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * 1280;
  }
  canvas.addEventListener('pointermove', (e) => { input.mouseX = canvasX(e.clientX); });
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseX = canvasX(e.clientX);
    input.mouseDown = true;
    input.castPressed = true;
    input.lockPressed = true;
  });
  canvas.addEventListener('pointerup', () => { input.mouseDown = false; });

  // Recompute the held direction each frame from the live key set.
  input.poll = () => {
    let m = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) m -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) m += 1;
    input.move = m;
  };

  // Clear the one-frame edge flags after the game has read them.
  input.clearEdges = () => {
    input.castPressed = false;
    input.lockPressed = false;
    input.startPressed = false;
    input.restartPressed = false;
  };
  return input;
}

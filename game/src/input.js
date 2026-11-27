// Keyboard, mouse and touch, read once per frame as one small object.
// Jump and confirm are edges (true only on the frame the key goes down); the rest are held
// states. Space / ArrowUp / W jump, ArrowDown / S duck or hide, A / D or the side arrows
// shuffle the turkey, P pauses, M mutes, R restarts from an end screen. A click or tap
// counts as both confirm and jump, so menus and the game answer the mouse too.

const GAME_KEYS = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyP', 'KeyM', 'KeyR', 'Enter',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let clicked = false;

  function onKeyDown(event) {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });

  function read() {
    const jump = pressed.has('Space') || pressed.has('ArrowUp') || pressed.has('KeyW') || clicked;
    const confirm = pressed.has('Space') || pressed.has('Enter') || clicked;
    const actions = {
      jump,
      down: held.has('ArrowDown') || held.has('KeyS'),
      left: held.has('ArrowLeft') || held.has('KeyA'),
      right: held.has('ArrowRight') || held.has('KeyD'),
      confirm,
      pause: pressed.has('KeyP'),
      mute: pressed.has('KeyM'),
      restart: pressed.has('KeyR'),
      jumpReleased: !held.has('Space') && !held.has('ArrowUp') && !held.has('KeyW'),
    };
    pressed.clear();
    clicked = false;
    return actions;
  }

  return { read };
}

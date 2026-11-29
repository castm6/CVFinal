// Four handles for placing marker centres: drag, tap-then-tap, or arrow keys. Points are in photo pixels.
import { $, el } from './dom.js';
const NAMES = ['top left', 'top right', 'bottom right', 'bottom left'];

export function createMarkerEditor(canvas, host, onChange) {
  let points = null, selected = -1, buttons = [];
  const clamp = (v, max) => Math.min(max - 1, Math.max(0, Math.round(v)));
  const toPhoto = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * canvas.width, y: ((event.clientY - box.top) / box.height) * canvas.height };
  };
  function place(i, p) {
    points[i] = { x: clamp(p.x, canvas.width), y: clamp(p.y, canvas.height) };
    buttons[i].style.left = `${(points[i].x / canvas.width) * 100}%`;
    buttons[i].style.top = `${(points[i].y / canvas.height) * 100}%`;
    buttons[i].setAttribute('aria-label', `Marker handle ${i + 1}, ${NAMES[i]} of photo, at ${points[i].x}, ${points[i].y}`);
    onChange();
  }
  function select(i) { selected = i; buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); }
  canvas.addEventListener('click', (event) => { if (points && selected >= 0) place(selected, toPhoto(event)); });

  return {
    get points() { return points && points.map((p) => ({ ...p })); },
    show() {
      const w = canvas.width, h = canvas.height;
      points = [[0.15, 0.15], [0.85, 0.15], [0.85, 0.85], [0.15, 0.85]].map(([x, y]) => ({ x: x * w, y: y * h }));
      buttons = points.map((_, i) => {
        const button = el('button', { type: 'button', className: 'handle', textContent: String(i + 1) });
        button.addEventListener('click', () => select(i));
        button.addEventListener('pointerdown', (e) => { button.setPointerCapture(e.pointerId); select(i); });
        button.addEventListener('pointermove', (e) => { if (button.hasPointerCapture(e.pointerId)) place(i, toPhoto(e)); });
        button.addEventListener('keydown', (e) => {
          const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!move) return;
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          place(i, { x: points[i].x + move[0] * step, y: points[i].y + move[1] * step });
        });
        return button;
      });
      host.replaceChildren(...buttons);
      points.forEach((p, i) => place(i, p));
      $('markerHelp').hidden = false;
    },
    hide() { points = null; selected = -1; host.replaceChildren(); $('markerHelp').hidden = true; },
  };
}

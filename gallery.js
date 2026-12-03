'use strict';

const scenes = {
  wisteria: { element: document.querySelector('#wisteria'), create: createWisteria, title: 'Wisteria by Moonlight', theme: '#0a0b21' },
  coral: { element: document.querySelector('#coral'), create: createCoral, title: 'Coral Bloom', theme: '#344634' }
};
const picker = document.querySelector('.flower-picker');
const motion = document.querySelector('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.querySelector('meta[name="theme-color"]');
const movePicker = bindGlassPicker(picker, chooseFlower, reducedMotion);
installPickerOptics(picker);
let current;
let flight;

const butterfly = document.createElement('div');
butterfly.className = 'butterfly';
butterfly.setAttribute('aria-hidden', 'true');
butterfly.innerHTML = `<svg viewBox="-52 -42 104 84" fill="none">
  <defs>
    <linearGradient id="silk" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="var(--wing-light)"/><stop offset=".64" stop-color="var(--wing-mid)"/><stop offset="1" stop-color="#513959"/>
    </linearGradient>
    <g id="left-wing">
      <path fill="url(#silk)" stroke="#52394e" stroke-width="1.5" d="M-1 6C-11-13-29-36-46-36C-51-33-44-11-35-3Q-30 2-20 5C-39 4-34 21-25 22L-27 32Q-23 30-19 23C-9 27-4 16-1 6Z"/>
      <path stroke="#664259" stroke-opacity=".66" stroke-width=".9" d="M-2 6Q-18-8-42-30M-2 6Q-24-6-39-12M-2 6Q-19 10-27 18M-3 8Q-16 15-20 21"/>
      <path fill="#fff0d2" d="M-44-29q5 2 6 6-5-2-6-6m3 12q5 1 7 5-6-2-7-5m5 9q4 0 5 3-4 0-5-3"/>
      <circle cx="-27" cy="16" r="2" fill="#ffe2ab"/>
    </g>
  </defs>
  <g class="flap"><use href="#left-wing"/><use href="#left-wing" transform="scale(-1 1)"/></g>
  <path d="M0-8Q-1-15-5-17M0-8Q2-15 6-17" stroke="#403143" stroke-width="1.2"/>
  <ellipse cy="4" rx="1.9" ry="12" fill="#493647"/><circle cy="-7" r="2.2" fill="#524052"/>
</svg>`;
document.body.append(butterfly);

function flyTo(id) {
  if (flight) flight.cancel();
  if (reducedMotion.matches || typeof butterfly.animate !== 'function') return;
  const chip = picker.querySelector('[data-flower="' + id + '"]').getBoundingClientRect();
  const width = innerWidth, height = innerHeight;
  const fromLeft = id === 'coral';
  const x = fraction => (fromLeft ? fraction : 1 - fraction) * width;
  // Lift off at the switch, bank over the flowers, then leave the frame.
  const poses = [
    [chip.left + chip.width / 2, chip.top, -18, .35, 0, 0],
    [width * .26, height * .76, 22, .73, 1, .19],
    [x(.48), height * .49, -16, 1, 1, .48],
    [x(.65), height * .39, 18, .88, 1, .67],
    [x(.76), height * .24, -12, .67, .93, .82],
    [x(.91), -35, 20, .38, 0, 1]
  ];
  flight = butterfly.animate(poses.map(([cx, cy, angle, scale, opacity, offset]) => ({
    transform: 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%) rotate(' + angle + 'deg) scale(' + scale + ')',
    opacity, offset
  })), { duration: 1220, easing: 'cubic-bezier(.3, 0, .48, 1)' });
  butterfly.classList.add('flying');
  flight.onfinish = () => butterfly.classList.remove('flying');
}
function prepareScene(id) {
  const scene = scenes[id];
  if (!scene.controller) scene.controller = scene.create(scene.element);
  return scene.controller;
}
function updatePauseButton() {
  const paused = scenes[current].controller.paused;
  motion.dataset.paused = String(paused);
  motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  motion.title = motion.getAttribute('aria-label') + ' (Space)';
}
function show(id) {
  if (current === id) return;
  const next = prepareScene(id);
  const previous = current;
  if (previous) scenes[previous].controller.setActive(false);
  current = id;
  movePicker(id);
  document.documentElement.dataset.flower = id;
  for (const [name, scene] of Object.entries(scenes)) {
    scene.element.inert = name !== id;
    scene.element.setAttribute('aria-hidden', String(name !== id));
  }
  for (const link of picker.querySelectorAll('a')) {
    if (link.dataset.flower === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  next.setActive(true);
  updatePauseButton();
  document.title = scenes[id].title;
  theme.content = scenes[id].theme;
  if (previous) flyTo(id);
}
function fromUrl() {
  return /\/coral(?:\.html)?\/?$/.test(location.pathname) ? 'coral' : 'wisteria';
}
function chooseFlower(link) {
  if (current === link.dataset.flower) return;
  show(link.dataset.flower);
  if (location.protocol !== 'file:') history.pushState(null, '', link.href);
}
picker.addEventListener('click', event => {
  const link = event.target.closest('a[data-flower]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  chooseFlower(link);
});
window.addEventListener('popstate', () => show(fromUrl()));
function toggleMotion() {
  scenes[current].controller.toggle();
  updatePauseButton();
}
motion.addEventListener('click', toggleMotion);
window.addEventListener('keydown', event => {
  if (event.code === 'Space' && event.target !== motion && !event.repeat) {
    event.preventDefault();
    toggleMotion();
  }
});
show(fromUrl());
// Both scripts arrive with the document. Warm the second scene after the first paint.
requestAnimationFrame(() => requestAnimationFrame(() => {
  const warm = () => prepareScene(current === 'coral' ? 'wisteria' : 'coral');
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 600 });
  else setTimeout(warm, 0);
}));

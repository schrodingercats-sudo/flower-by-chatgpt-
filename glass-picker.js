'use strict';

// Encode the curved rim's displacement into red and green. A neutral center
// leaves the flower visible through the middle of the glass.
function installPickerOptics(picker) {
  if (!/Chrom(?:e|ium)\//.test(navigator.userAgent) || !window.ResizeObserver ||
      !window.CSS?.supports('backdrop-filter', 'url(#picker-lens)')) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.setAttribute('aria-hidden','true');
  svg.style.position = 'absolute';
  svg.innerHTML = '<defs><filter id="picker-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
  document.body.append(svg);
  const map = document.createElement('canvas');
  const ctx = map.getContext('2d');
  if (!ctx) return;
  const image = svg.querySelector('feImage');
  new ResizeObserver(() => {
    const w = picker.offsetWidth, h = picker.offsetHeight;
    if (!w || !h) return;
    map.width = w;
    map.height = h;
    const pixels = ctx.createImageData(w, h);
    const radius = h / 2, bezel = Math.min(11, radius);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const center = Math.max(radius, Math.min(w - radius, x + .5));
        const dx = x + .5 - center, dy = y + .5 - radius;
        const length = Math.hypot(dx, dy), depth = radius - length;
        let shift = 0;
        if (depth > 0 && depth < bezel) {
          const u = 1 - depth / bezel;
          const profile = (1 - u ** 4) ** .25;
          const incident = Math.atan(16 * u ** 3 / (bezel * profile ** 3));
          const refracted = Math.asin(Math.sin(incident) / 1.5);
          shift = Math.min(1, 2 * profile * Math.tan(incident - refracted));
        }
        const i = (y * w + x) * 4;
        pixels.data[i] = 128 - 127 * shift * dx / (length || 1);
        pixels.data[i+1] = 128 - 127 * shift * dy / (length || 1);
        pixels.data[i+2] = 128;
        pixels.data[i+3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    image.setAttribute('href', map.toDataURL());
    picker.style.setProperty('--optics', 'url(#picker-lens)');
  }).observe(picker);
}

function bindGlassPicker(picker, choose, reducedMotion) {
  const links = Array.from(picker.querySelectorAll('a[data-flower]'));
  let target = links.findIndex(link => link.hasAttribute('aria-current'));
  let position = target, velocity = 0, frame = 0, previous = 0;
  let drag = null, suppressClick = false;

  function paint() {
    picker.style.setProperty('--slide', (100 * position).toFixed(3) + '%');
  }
  function settle(now) {
    frame = 0;
    const dt = Math.min(.032, (now - previous) / 1000) / 4;
    previous = now;
    for (let i = 0; i < 4; i++) {
      velocity += (324 * (target - position) - 30 * velocity) * dt;
      position += velocity * dt;
    }
    if (reducedMotion.matches || (Math.abs(target - position) < .001 && Math.abs(velocity) < .01)) {
      position = target;
      velocity = 0;
    } else frame = requestAnimationFrame(settle);
    paint();
  }
  function release() {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      position = target;
      velocity = 0;
      paint();
    } else if (!frame && (position !== target || velocity !== 0)) {
      previous = performance.now();
      frame = requestAnimationFrame(settle);
    }
  }
  function stopDrag() {
    if (!drag) return;
    const { link, id } = drag;
    drag = null;
    picker.removeAttribute('data-held');
    if (link.hasPointerCapture(id)) link.releasePointerCapture(id);
  }
  picker.addEventListener('dragstart', event => event.preventDefault());
  picker.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[data-flower]');
    if (!link) return;
    suppressClick = false;
    drag = { link, id: e.pointerId, x: e.clientX, width: link.getBoundingClientRect().width,
      start: link.hasAttribute('aria-current') ? position : links.indexOf(link), moved: false, last: e.timeStamp };
    link.setPointerCapture(e.pointerId);
    picker.setAttribute('data-held', '');
  });
  picker.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;
    cancelAnimationFrame(frame);
    frame = 0;
    drag.moved = true;
    const next = Math.max(0, Math.min(1, drag.start + dx / drag.width));
    velocity = Math.max(-4, Math.min(4, (next - position) * 1000 / Math.max(8, e.timeStamp - drag.last)));
    position = next;
    drag.last = e.timeStamp;
    paint();
  });
  picker.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.moved;
    if (e.timeStamp - drag.last > 80) velocity = 0;
    stopDrag();
    if (moved) {
      suppressClick = true;
      choose(links[position >= .5 ? 1 : 0]);
    }
    release();
  });
  function cancel(e) {
    if (!drag || drag.id !== e.pointerId) return;
    stopDrag();
    velocity = 0;
    release();
  }
  picker.addEventListener('pointercancel', cancel);
  picker.addEventListener('lostpointercapture', cancel);
  picker.addEventListener('click', e => {
    if (suppressClick && e.detail > 0) {
      e.preventDefault();
      suppressClick = false;
    }
  }, true);
  paint();
  return id => {
    stopDrag();
    target = links.findIndex(link => link.dataset.flower === id);
    release();
  };
}

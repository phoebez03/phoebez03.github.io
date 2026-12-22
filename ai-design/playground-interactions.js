(() => {
  'use strict';

  if (!window.ResizeObserver || !document.createElement('canvas').getContext('2d')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(1, x));

  // Refract the same pixels as the cover. Only redraw the patch under a ripple.
  function pond(art) {
    const image = art.querySelector('img');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.setAttribute('aria-hidden', 'true');
    art.append(canvas);
    let source, wave, frame, scale, lastX, lastY, lastTime;
    const rings = [];
    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      rings.length = 0;
      source = wave = null;
      canvas.width = 0;
    }
    new ResizeObserver(clear).observe(art);
    reduced.addEventListener('change', clear);

    function sample() {
      const box = art.getBoundingClientRect();
      scale = Math.min(devicePixelRatio, 1.5, 1150 / box.width);
      const w = canvas.width = Math.round(box.width * scale);
      const h = canvas.height = Math.round(box.height * scale);
      const zoom = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      const sw = image.naturalWidth * zoom;
      const sh = image.naturalHeight * zoom;
      // Mirror object-fit, object-position and the small crop of the white edge.
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1.04, 1.04);
      ctx.drawImage(image, -sw / 2, (h - sh) * 0.38 - h / 2, sw, sh);
      ctx.restore();
      source = ctx.getImageData(0, 0, w, h);
      wave = ctx.createImageData(w, h);
      ctx.clearRect(0, 0, w, h);
    }

    function render(now) {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      frame = 0;
      while (rings.length && now - rings[0].start > 1150) rings.shift();
      if (!rings.length) return;
      const original = source.data;
      const dest = wave.data;
      for (const ring of rings) {
        const t = clamp((now - ring.start) / 1150);
        const radius = (12 + 134 * (1 - (1 - t) ** 2)) * scale;
        const pad = 34 * scale;
        const left = Math.max(0, Math.floor(ring.x - radius - pad));
        const right = Math.min(w, Math.ceil(ring.x + radius + pad));
        const top = Math.max(0, Math.floor(ring.y - radius - pad));
        const bottom = Math.min(h, Math.ceil(ring.y + radius + pad));
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const dx = x - ring.x;
            const dy = y - ring.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const delta = (dist - radius) / pad;
            if (Math.abs(delta) >= 1 || dist < 1) continue;
            const strength = (1 - t) ** 2 * (1 - delta * delta) ** 3;
            const offset = strength * Math.sin(10 * delta) * 5.5 * scale / dist;
            const u = Math.max(0, Math.min(w - 1, Math.round(x + dx * offset)));
            const v = Math.max(0, Math.min(h - 1, Math.round(y + dy * offset)));
            const light = strength * (12 + 38 * Math.cos(10 * delta));
            const i = (y * w + x) * 4;
            const j = (v * w + u) * 4;
            dest[i] = original[j] + light;
            dest[i + 1] = original[j + 1] + light;
            dest[i + 2] = original[j + 2] + light;
            dest[i + 3] = 255 * clamp(strength * 5);
          }
        }
        ctx.putImageData(wave, 0, 0, left, top, right - left, bottom - top);
      }
      wave.data.fill(0);
      frame = requestAnimationFrame(render);
    }

    function ripple(event) {
      if (reduced.matches || !image.naturalWidth) return;
      const now = performance.now();
      if (event.type === 'pointermove' && (now - lastTime < 110 ||
          Math.hypot(event.clientX - lastX, event.clientY - lastY) < 24)) return;
      if (!source) sample();
      const box = art.getBoundingClientRect();
      lastTime = now;
      lastX = event.clientX;
      lastY = event.clientY;
      rings.push({ x: (lastX - box.left) * scale, y: (lastY - box.top) * scale, start: now });
      if (rings.length > 5) rings.shift();
      if (!frame) frame = requestAnimationFrame(render);
    }
    art.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') ripple(event);
    });
    art.addEventListener('pointerdown', ripple);
    art.addEventListener('pointermove', ripple);
  }

  pond(document.querySelector('#impressionism .artwork'));
})();

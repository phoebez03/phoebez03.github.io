(() => {
  'use strict';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  function magnifier(art) {
    const img = art.querySelector('img');
    const lens = document.createElement('span');
    lens.className = 'loupe';
    lens.setAttribute('aria-hidden', 'true');
    const detail = img.cloneNode();
    detail.alt = '';
    detail.draggable = false;
    lens.append(detail);
    art.append(lens);
    img.draggable = false;
    let touch = null, x, y, frame;

    function draw() {
      frame = 0;
      if (!img.naturalWidth) return;
      const box = art.getBoundingClientRect();
      const r = lens.offsetWidth / 2;
      const cx = clamp(x - box.left, r, box.width - r);
      const cy = clamp(y - box.top - (touch !== null ? r * 0.8 : 0), r, box.height - r);
      // Match object-fit: cover, including the narrow crop at the edges.
      const fit = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const zoom = clamp(1140 / box.width, 2.15, 3.5);
      const w = img.naturalWidth * fit * zoom;
      const h = img.naturalHeight * fit * zoom;
      const tx = r + (box.width / 2 - (x - box.left)) * zoom - w / 2;
      const ty = r + (box.height / 2 - (y - box.top)) * zoom - h / 2;
      detail.style.width = w + 'px';
      detail.style.height = h + 'px';
      detail.style.transform = 'translate(' + clamp(tx, 2*r-w, 0) + 'px,' + clamp(ty, 2*r-h, 0) + 'px)';
      lens.style.transform = 'translate(' + (cx-r) + 'px,' + (cy-r) + 'px)';
      lens.classList.add('visible');
    }
    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      lens.classList.remove('visible');
    }
    function move(e) {
      touch = e.pointerType === 'touch' ? e.pointerId : null;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    }
    art.addEventListener('pointerdown', move);
    art.addEventListener('pointermove', move);
    art.addEventListener('pointerup', e => { if (e.pointerType === 'touch') hide(); });
    art.addEventListener('pointercancel', hide);
    art.addEventListener('pointerleave', hide);
    window.addEventListener('scroll', hide, { passive: true });
  }

  magnifier(document.querySelector('#ai-design .artwork'));
})();

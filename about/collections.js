(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = (x, n) => ((x % n) + n) % n;
  const nearest = (x, n) => wrap(x + n / 2, n) - n / 2;

  // Both views move in item units. Keep an unwrapped position so the last
  // item can move straight to the first without reversing across the set.
  function carousel(root, surface, count, render, initial, onManual) {
    let position = initial;
    let target = initial;
    let frame, gesture, ignoreClick = false;
    const ring = root === surface;
    const paint = () => render(position, wrap(Math.round(position), count));
    let wheelTimer, wheelStart, wheelDistance, wheelFrame;
    function stopWheel() {
      clearTimeout(wheelTimer);
      wheelTimer = null;
      cancelAnimationFrame(wheelFrame);
      wheelFrame = null;
    }
    function settle(next) {
      stopWheel();
      cancelAnimationFrame(frame);
      target = next;
      const start = position;
      const time = performance.now();
      function tick(now) {
        const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - time) / 520));
        position = start + (target - start) * (1 - Math.pow(1 - t, 3));
        paint();
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      tick(time);
    }
    function step(amount, manual = true) {
      if (manual) onManual?.();
      settle(target + amount);
    }
    root.querySelector('.step-prev')?.addEventListener('click', () => step(-1));
    root.querySelector('.step-next')?.addEventListener('click', () => step(1));
    root.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      if (ring) {
        const buttons = [...root.querySelectorAll('button')];
        const index = wrap(buttons.indexOf(event.target) + direction, count);
        buttons[index].focus({ preventScroll: true });
        step(nearest(index - target, count));
      } else {
        step(direction);
      }
    });

    surface.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      ignoreClick = false;
      const box = surface.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const x = event.clientX - cx, y = event.clientY - cy;
      gesture = {
        id: event.pointerId, cx, cy, x, y, start: position,
        distance: ring ? box.width * .31 : surface.firstElementChild.offsetWidth * .8,
        angular: ring && Math.hypot(x, y) > box.width * .29,
        angle: Math.atan2(y, x), rotation: 0
      };
    });
    surface.addEventListener('pointermove', event => {
      const g = gesture;
      if (!g || event.pointerId !== g.id) return;
      const x = event.clientX - g.cx, y = event.clientY - g.cy;
      if (!g.dragging) {
        if (Math.hypot(x - g.x, y - g.y) < 6) return;
        stopWheel();
        g.dragging = true;
        ignoreClick = true;
        onManual?.();
        cancelAnimationFrame(frame);
        surface.setPointerCapture(event.pointerId);
        surface.classList.add('dragging');
      }
      const angle = Math.atan2(y, x);
      g.rotation += nearest(g.angle - angle, 2 * Math.PI);
      g.angle = angle;
      position = g.start + (g.angular ? g.rotation * count / (2 * Math.PI) : (g.x - x) / g.distance);
      paint();
    });
    function snap(start) {
      const delta = position - start;
      const nudge = Math.abs(delta) > .18 && Math.abs(delta) < .5;
      settle(nudge ? Math.round(start) + Math.sign(delta) : Math.round(position));
    }
    function release(event) {
      if (!gesture || gesture.id !== event.pointerId) return;
      if (gesture.dragging) {
        snap(gesture.start);
        surface.classList.remove('dragging');
      }
      gesture = null;
    }
    surface.addEventListener('pointerup', release);
    surface.addEventListener('pointercancel', release);
    surface.addEventListener('lostpointercapture', event => {
      // Touch transfers capture from the tapped icon to the drag surface.
      if (event.target === surface) release(event);
    });
    surface.addEventListener('click', event => {
      if (!ignoreClick || !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
      ignoreClick = false;
    }, true);

    // Accept horizontal trackpad swipes without taking over vertical scrolling.
    surface.addEventListener('wheel', event => {
      if (gesture?.dragging || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (!wheelTimer) {
        onManual?.();
        cancelAnimationFrame(frame);
        wheelStart = position;
        wheelDistance = ring ? surface.offsetWidth * .32 : surface.firstElementChild.offsetWidth * .75;
      }
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? wheelDistance : 1;
      position += event.deltaX * unit / wheelDistance;
      target = Math.round(position);
      if (!wheelFrame) {
        wheelFrame = requestAnimationFrame(() => {
          wheelFrame = null;
          paint();
        });
      }
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => snap(wheelStart), 120);
    }, { passive: false });
    root.classList.add('is-ready');
    root.querySelector('[hidden]').hidden = false;
    paint();
    return { step, select: index => step(nearest(index - target, count)) };
  }

  function setupTools(root) {
    const items = [...root.querySelectorAll('li')];
    const names = items.map(item => item.textContent.trim());
    const label = root.querySelector('.tool-name');
    const buttons = items.map((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', names[i]);
      button.append(item.querySelector('img'));
      item.replaceChildren(button);
      button.addEventListener('click', () => wheel.select(i));
      return button;
    });
    let timer, visible = false, playing = !reduced.matches;
    function play(enabled) {
      playing = enabled;
      clearInterval(timer);
      label.setAttribute('aria-live', playing ? 'off' : 'polite');
      if (playing && visible && !document.hidden) timer = setInterval(() => wheel.step(1, false), 3600);
    }
    function render(position, current) {
      items.forEach((item, i) => {
        const a = (i - position) * Math.PI * 2 / items.length;
        const size = .86 + .26 * Math.pow((1 + Math.cos(a)) / 2, 6);
        item.style.transform = `translate(${39.5 * Math.sin(a)}cqw, ${-39.5 * Math.cos(a)}cqw) scale(${size})`;
      });
      if (label.textContent !== names[current]) {
        label.textContent = names[current];
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
      }
    }
    const wheel = carousel(root, root, items.length, render, 0, () => play(false));
    root.addEventListener('mouseenter', () => clearInterval(timer));
    root.addEventListener('mouseleave', () => play(playing));
    root.addEventListener('focusin', event => {
      if (event.target.matches(':focus-visible')) play(false);
    });
    reduced.addEventListener('change', () => play(false));
    document.addEventListener('visibilitychange', () => play(playing));
    new IntersectionObserver(entries => {
      visible = entries[0].intersectionRatio >= .5;
      play(playing);
    }, { threshold: .5 }).observe(root);
  }

  function setupGallery(root) {
    const grid = root.querySelector('.painting-grid');
    const links = [...grid.querySelectorAll('.painting-open')];
    const dots = links.map((link, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Show painting ${i + 1} of ${links.length}`);
      root.querySelector('.gallery-dots').append(dot);
      dot.addEventListener('click', () => gallery.select(i));
      link.addEventListener('click', event => {
        if (link.hasAttribute('aria-current') || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        gallery.select(i);
      });
      return dot;
    });
    let active;
    function render(position, current) {
      links.forEach((link, i) => {
        const d = nearest(i - position, links.length);
        const distance = Math.abs(d);
        const tilt = Math.min(distance, 1);
        const frame = link.parentElement;
        frame.style.setProperty('--x', `${d * 85}%`);
        frame.style.setProperty('--turn', `${Math.sign(d) * -32 * tilt}deg`);
        frame.style.setProperty('--scale', 1 - .19 * tilt);
        frame.style.zIndex = Math.round(100 - distance * 30);
        frame.style.opacity = Math.min(1, Math.max(0, (1.75 - distance) * 2));
        frame.style.visibility = distance >= 1.75 ? 'hidden' : 'visible';
      });
      if (current === active) return;
      active = current;
      const moveFocus = links.includes(document.activeElement);
      links.forEach((link, i) => {
        link.tabIndex = i === current ? 0 : -1;
        for (const control of [link, dots[i]]) {
          if (i === current) control.setAttribute('aria-current', 'true');
          else control.removeAttribute('aria-current');
        }
      });
      if (moveFocus) links[current].focus({ preventScroll: true });
    }
    const gallery = carousel(root, grid, links.length, render, 3);
    root.addEventListener('paintingchange', event => gallery.select(event.detail));
  }
  setupTools(document.querySelector('.tool-wheel'));
  setupGallery(document.querySelector('.art-carousel'));
})();

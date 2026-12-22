(() => {
  'use strict';

  if (location.hash === '#painting') {
    location.replace('/about/#paintings');
    return;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const course = document.querySelector('.course-viewer');
  const demo = document.querySelector('#glowgo-preview');
  const toggle = document.querySelector('.demo-toggle');
  let inView = !window.IntersectionObserver;
  let wantsPlayback = !reduced.matches;

  function updateControl() {
    const playing = !demo.paused;
    toggle.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' GlowGo preview');
  }

  function syncDemo() {
    if (wantsPlayback && inView && !document.hidden && !course.open) {
      demo.play().catch(updateControl);
    } else {
      demo.pause();
    }
  }

  toggle.hidden = false;
  demo.muted = true;
  demo.addEventListener('play', updateControl);
  demo.addEventListener('pause', updateControl);
  demo.addEventListener('error', () => { toggle.hidden = true; });
  toggle.addEventListener('click', () => {
    wantsPlayback = demo.paused;
    syncDemo();
  });
  reduced.addEventListener('change', () => {
    wantsPlayback = !reduced.matches;
    syncDemo();
  });
  document.addEventListener('visibilitychange', syncDemo);
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncDemo();
    }).observe(demo);
  } else {
    syncDemo();
  }

  function plainClick(event) {
    return !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.button;
  }

  if (course.showModal) {
    const launch = document.querySelector('#course-action');
    launch.setAttribute('aria-haspopup', 'dialog');
    launch.addEventListener('click', event => {
      if (!plainClick(event)) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.title = document.querySelector('#course-name').textContent;
      frame.src = launch.href;
      frame.allowFullscreen = true;
      course.append(frame);
      course.showModal();
      syncDemo();
    });
    course.addEventListener('click', event => {
      if (event.target === course || event.target.closest('button')) course.close();
    });
    course.addEventListener('close', () => {
      // Stop any lesson media when the visitor returns to the gallery.
      course.querySelector('iframe')?.remove();
      syncDemo();
    });
  }

  if (!window.ResizeObserver || !document.createElement('canvas').getContext('2d')) return;

  // The same small, two-tone wings are used for both sketches.
  const colors = [
    ['#00c5a5', '#41bbef'], ['#ff6d9f', '#ff8b18'], ['#ffad02', '#8946d8'],
    ['#7551cb', '#4b61cd'], ['#ff7713', '#05bfaa'], ['#455cc6', '#ff6b9f'],
    ['#48bdec', '#ffae17']
  ];
  const blues = [
    ['#193780', '#4169db'], ['#1767ee', '#3eacff'], ['#56b8fa', '#266ef1'],
    ['#8fcbff', '#478cf4'], ['#454ac2', '#5689f5'], ['#207aea', '#5dd5ea']
  ];
  function sprite([upper, lower]) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const ctx = tile.getContext('2d');
    ctx.translate(48, 48);
    ctx.scale(4, 4);
    for (let side = 0; side < 2; side++) {
      ctx.scale(-1, 1);
      ctx.fillStyle = lower;
      ctx.fill(new Path2D('M0 1 C12 -3 8 11 3 9 Q0 8 0 1'));
      ctx.fillStyle = upper;
      ctx.fill(new Path2D('M0 3 C-1 -12 11 -10 10 -3 Q10 3 0 3'));
      ctx.fillStyle = '#ffffffdb';
      ctx.beginPath();
      ctx.arc(6.15, -4.1, 1.38, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#223041';
      ctx.lineWidth = 0.58;
      ctx.stroke(new Path2D('M0 -3 Q0 -8 3.4 -10.5'));
    }
    ctx.fillStyle = '#20283a';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 0.88, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    return tile;
  }

  const flock = colors.map(sprite);
  const morpho = blues.map(sprite);
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = n => Math.max(0, Math.min(n, 1));
  const ease = n => 1 - (1 - n) ** 3;

  function draw(ctx, tile, x, y, size, rotation, spread = 1, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(spread, 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(tile, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function fit(canvas, paint) {
    const ctx = canvas.getContext('2d');
    const resize = () => {
      const {width, height} = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio, 2.5);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint(ctx, width, height);
    };
    new ResizeObserver(resize).observe(canvas);
    reduced.addEventListener('change', resize);
  }

  // Sample just the ink of the live heading, including its current tracking.
  function perches(title, width, height) {
    const mask = document.createElement('canvas');
    mask.width = Math.ceil(width);
    mask.height = Math.ceil(height);
    const pen = mask.getContext('2d');
    const style = getComputedStyle(title);
    pen.font = [style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    pen.letterSpacing = style.letterSpacing;
    pen.textBaseline = 'middle';
    pen.fillText(title.textContent, 0, height / 2, width);
    const pixels = pen.getImageData(0, 0, mask.width, mask.height).data;
    const points = [];
    const min = height * 0.117;
    for (let i = 0; i < 4800 && points.length < 77; i++) {
      const x = Math.floor(Math.random() * width), y = Math.floor(Math.random() * height);
      if (pixels[4 * (y * mask.width + x) + 3] < 145) continue;
      if (points.every(p => (p.x - x) ** 2 + (p.y - y) ** 2 > min * min)) {
        points.push({x, y});
      }
    }
    return points;
  }

  const heading = document.querySelector('#playground-title');
  const flight = document.querySelector('.flight');
  const replay = document.createElement('button');
  replay.type = 'button';
  replay.textContent = heading.textContent;
  replay.setAttribute('aria-label', 'Playground, replay butterfly animation');
  const headingText = document.createTextNode(heading.textContent);
  let flightFrame;
  let entered = false;
  fit(flight, (ctx, width, height) => {
    cancelAnimationFrame(flightFrame);
    const label = reduced.matches ? headingText : replay;
    if (heading.firstChild !== label) heading.replaceChildren(label);
    const box = heading.getBoundingClientRect();
    const bounds = flight.getBoundingClientRect();
    const left = box.left - bounds.left;
    const top = box.top - bounds.top;
    const unit = box.height;
    const rest = () => {
      ctx.clearRect(0, 0, width, height);
      draw(ctx, flock[0], left + box.width - unit * 0.015, top + unit * 0.084,
        Math.max(21, unit * 0.31), 0.55);
    };
    const initial = !entered && !location.hash && box.bottom > 0;
    entered = true;
    if (reduced.matches) return rest();

    const play = () => {
      cancelAnimationFrame(flightFrame);
      const items = perches(heading, box.width, unit).map(({x, y}, i) => ({
        tile: flock[i % flock.length], x: left + x, y: top + y,
        angle: random(-0.7, 0.7), phase: random(0, 6.28), rate: random(12, 23),
        size: unit * random(0.14, 0.23), drift: unit * random(-0.8, 0.8),
        rise: random(height * 0.27, height * 0.62), approach: unit * random(-1.45, 1.45),
        land: x / box.width * 0.62 + random(0, 0.2),
        leave: 1.14 + x / box.width * 0.68 + random(0, 0.32)
      }));
      const start = performance.now();
      function tick(now) {
        const t = (now - start) / 1000;
        if (t > 3.15) return rest();
        ctx.clearRect(0, 0, width, height);
        items.forEach(p => {
          if (t < p.land || t >= p.leave + 1) return;
          const arriving = clamp((t - p.land) / 0.54);
          const departing = clamp(t - p.leave);
          const approach = 1 - ease(arriving);
          const ascent = departing ** 1.3;
          const air = approach + departing;
          const wing = (1 + Math.cos(t * p.rate + p.phase)) * 0.5;
          const x = p.x + p.drift * ascent + approach * p.approach
            + unit * 0.18 * Math.sin(p.phase + 9 * t) * air;
          const y = p.y - p.rise * (approach + ascent)
            + unit * 0.06 * Math.sin(p.phase + 11 * t) * air;
          draw(ctx, p.tile, x, y, p.size * (1 - 0.32 * ascent),
            p.angle + 0.4 * Math.cos(p.phase + t * 11) * air,
            1 - wing * (0.26 + 0.55 * air),
            clamp(arriving * 3) * clamp((1 - departing) * 2.6));
        });
        const last = clamp((t - 2.24) / 0.76);
        draw(ctx, flock[0], left + box.width - unit * 0.015 + unit * 0.68 * (1 - ease(last)),
          top + unit * 0.084 - unit * (1 - ease(last)), Math.max(21, unit * 0.31),
          0.55, 1 - (1 - last) * Math.sin(t * 16) ** 2, last);
        flightFrame = requestAnimationFrame(tick);
      }
      flightFrame = requestAnimationFrame(tick);
    };
    replay.onclick = play;
    if (initial) play();
    else rest();
  });

  // Pair small butterflies across the wing outline, leaving a few free at the edges.
  function makeWings() {
    const pen = document.createElement('canvas').getContext('2d');
    const wing = new Path2D('M3 2 C14 -47 90 -108 130 -108 C153 -108 133 -34 106 -11 Q97 0 62 6 C111 7 113 32 92 48 C91 71 78 77 66 74 C55 102 36 98 21 78 Q5 54 3 2Z');
    const points = [];
    const pairs = [];
    for (let i = 0; i < 4500; i++) {
      const x = random(6, 143), y = random(-108, 96);
      if (!pen.isPointInPath(wing, x, y)) continue;
      const size = random(7, 18) * (i < 200 ? 1.3 : 0.75);
      if (pairs.some(p => Math.hypot(p.x - x, p.y - y) < (size + p.size) * 0.39)) continue;
      const edge = !pen.isPointInPath(wing, x * 1.15, y * 1.18);
      const color = edge ? (i % 2) : i % morpho.length;
      const angle = Math.atan2(x, -y) - 0.42;
      pairs.push({ x, y, size });
      for (const side of [-1, 1]) {
        points.push({ x: side * x, y, size, angle: angle * side, color });
      }
    }
    for (let i = 0; i < 16; i++) {
      points.push({ x: (i % 3 ? 1 : -1) * random(128, 178),
        y: random(-106, 48), size: random(8, 16), angle: random(-1, 1), color: i % 6 });
    }
    return points;
  }

  const study = document.querySelector('#flutter');
  const field = study.querySelector('button');
  const swarm = makeWings();
  study.hidden = false;
  let returnFrame;
  fit(field.querySelector('canvas'), (ctx, width, height) => {
    cancelAnimationFrame(returnFrame);
    const scale = Math.min(width, height) / 445;
    const bugs = swarm.map(p => ({
      x: width * 0.5 + p.x * scale, y: height * 0.51 + p.y * scale,
      size: p.size * scale, tile: morpho[p.color], angle: p.angle,
      dx: 0, dy: 0, phase: random(0, 6.28), moved: -Infinity
    }));
    function render(now) {
      ctx.clearRect(0, 0, width, height);
      let moving = false;
      for (const b of bugs) {
        const time = clamp((now - b.moved) / 1550);
        const lift = (1 - ease(time)) * ease(clamp(time * 7));
        moving ||= time < 1;
        const x = b.x + b.dx * lift;
        const y = b.y + (b.dy + 14 * Math.cos(time * 23 + b.phase)) * lift;
        const edge = Math.min(x, y, width - x, height - y);
        draw(ctx, b.tile, x, y,
          b.size, b.angle + lift * Math.sin(time * 11 + b.phase),
          1 - lift * Math.sin(time * 34 + b.phase) ** 2, clamp(edge / (22 * scale)));
      }
      returnFrame = moving ? requestAnimationFrame(render) : null;
    }
    function scatter(event) {
      const {left, top} = field.getBoundingClientRect();
      const all = event.type === 'click';
      const keyboard = all && event.detail === 0;
      const x = keyboard ? width / 2 : event.clientX - left;
      const y = keyboard ? height / 2 : event.clientY - top;
      const now = performance.now();
      for (const b of bugs) {
        const distance = Math.hypot(b.x - x, b.y - y);
        if (!all && (distance > 56 * scale || now - b.moved < 980)) continue;
        const angle = Math.atan2(b.y - y, b.x - x) + random(-0.7, 0.7);
        const reach = (all ? random(65, 155) : random(45, 104)) * scale;
        b.moved = now;
        b.dx = reach * Math.cos(angle);
        b.dy = reach * Math.sin(angle);
      }
      if (!returnFrame) returnFrame = requestAnimationFrame(render);
    }
    field.disabled = false;
    field.onpointermove = reduced.matches ? null : scatter;
    field.onclick = reduced.matches ? null : scatter;
    render(performance.now());
  });
})();

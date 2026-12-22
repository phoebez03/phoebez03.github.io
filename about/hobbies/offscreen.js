(() => {
  const collage = document.querySelector('.hobby-collage');
  if (!collage) return;
  collage.classList.add('interactive');

  // Use relative offsets within each layout.
  const narrow = matchMedia('(max-width: 575px)');
  for (const photo of collage.querySelectorAll('figure')) {
    let drag, x = 0, y = 0;
    photo.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, left: event.clientX, top: event.clientY, x, y };
      photo.setPointerCapture(event.pointerId);
    });
    photo.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.left;
      const dy = event.clientY - drag.top;
      if (!photo.classList.contains('moving') && Math.hypot(dx, dy) < 6) return;
      photo.classList.add('moving');
      x = Math.min(collage.clientWidth - photo.offsetLeft - photo.offsetWidth,
        Math.max(-photo.offsetLeft, drag.x * collage.clientWidth + dx)) / collage.clientWidth;
      y = Math.min(collage.clientHeight - photo.offsetTop - photo.offsetHeight,
        Math.max(-photo.offsetTop, drag.y * collage.clientHeight + dy)) / collage.clientHeight;
      photo.style.setProperty('--dx', x * 100 + 'cqw');
      photo.style.setProperty('--dy', y * collage.clientHeight / collage.clientWidth * 100 + 'cqw');
    });
    photo.addEventListener('lostpointercapture', () => {
      drag = null;
      photo.classList.remove('moving');
    });
    function reset() {
      x = y = 0;
      photo.style.removeProperty('--dx');
      photo.style.removeProperty('--dy');
    }
    photo.addEventListener('dblclick', reset);
    narrow.addEventListener('change', reset);
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const soccer = collage.querySelector('.soccer-ball');
  soccer.disabled = reduced.matches;
  soccer.addEventListener('click', () => toss(soccer, 0, Math.min(185, collage.clientHeight * .36), 0));

  // Eight balls cross the collage. The last one settles beside the tennis photo.
  const flybyHeights = [73, 35, 90, 58, 80, 40, 65, 88];
  const balls = Array.from({ length: flybyHeights.length + 1 }, (_, i) => {
    const stop = i === flybyHeights.length;
    const ball = document.createElement(stop ? 'button' : 'div');
    ball.className = 'tennis-ball';
    ball.style.setProperty('--angle', (i * 67 - 26) + 'deg');
    ball.innerHTML = '<span><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M-4 2C46 22 46 78 -4 98M104 2C54 22 54 78 104 98"/></svg></span>';
    if (stop) {
      ball.type = 'button';
      ball.setAttribute('aria-label', 'Bounce tennis ball');
      ball.addEventListener('click', () => toss(ball, 0, 145, 0));
    } else {
      ball.classList.add('flyby');
      ball.setAttribute('aria-hidden', 'true');
    }
    collage.append(ball);
    return ball;
  });

  // Shorter flights after each impact. Height falls with duration squared.
  function toss(ball, distance, height, delay, passing = false) {
    if (reduced.matches) return;
    const spinner = ball.querySelector('svg') || ball.firstElementChild;
    for (const animation of ball.getAnimations({ subtree: true })) animation.cancel();
    const frames = [];
    const flights = passing ? [1, .8] : [1, .58, .33, .18];
    const total = flights.reduce((sum, t) => sum + t, 0);
    let elapsed = 0;
    for (const flight of flights) {
      for (let j = 0; j < 24; j++) {
        const t = j / 24;
        const offset = (elapsed + t * flight) / total;
        const x = distance * (passing ? 1 - offset : (1 - offset) ** 1.5);
        const y = -4 * height * flight ** 2 * t * (1 - t);
        frames.push({ offset, transform: 'translate(' + x + 'px,' + y + 'px)' });
      }
      elapsed += flight;
    }
    frames.push({ offset: 1, transform: 'translate(0,0)' });
    const timing = { duration: Math.sqrt(height) * 56 * total, delay, fill: 'backwards' };
    const motion = ball.animate(frames, timing);
    if (passing) motion.onfinish = () => { ball.style.visibility = 'hidden'; };
    spinner.animate([{ transform: 'rotate(' + (distance < 0 ? -720 : 720) + 'deg)' },
      { transform: 'rotate(0deg)' }], timing);
  }

  let visible = false;
  function arrange() {
    const small = narrow.matches;
    const box = collage.getBoundingClientRect();
    const margin = (window.innerWidth - box.width) / 2 + 85;
    balls.forEach((ball, i) => {
      const stop = i === flybyHeights.length;
      const fromLeft = i % 2 === 0;
      const x = stop ? (small ? .86 : .30) : (fromLeft ? 1 : 0);
      const y = stop ? (small ? 38 : 86) : flybyHeights[i];
      const start = fromLeft ? -margin : box.width + margin;
      const end = stop ? box.width * x : box.width - start;
      ball.style.left = (x * 100) + '%';
      if (!stop) ball.style.marginLeft = (fromLeft ? 1 : -1) * margin + 'px';
      ball.style.top = y + '%';
      ball.style.setProperty('--size', 'max(24px,' + (stop ? 4.8 : 4 + i % 3) * (small ? 1.7 : 1) + 'cqw)');
      const show = reduced.matches ? stop : visible;
      ball.style.visibility = show ? 'visible' : 'hidden';
      if (stop) ball.disabled = reduced.matches;
      if (visible && !reduced.matches) {
        const height = Math.min(box.height * (.31 + .055 * (i % 4)), box.height * y / 100 + 50);
        toss(ball, start - end, height, i * 105, !stop);
      }
    });
  }
  reduced.addEventListener('change', () => {
    soccer.disabled = reduced.matches;
    for (const ball of [soccer, ...balls]) ball.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    arrange();
  });
  narrow.addEventListener('change', arrange);
  new IntersectionObserver(([entry]) => {
    if (visible && entry.isIntersecting) return;
    visible = entry.intersectionRatio >= .22;
    arrange();
  }, { threshold: [0, .22] }).observe(collage);
})();

(() => {
  const atlas = document.querySelector('.hero-atlas-grid');
  const hero = document.querySelector('.hero-atlas');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const demoVideos = [...document.querySelectorAll('video[data-home-demo]')];
  let heroVisible = true;
  let idleMotion = [];
  let playSticker = null;
  let entranceFinished = true;


  const fitAtlas = () => {
    if (!atlas) return;
    const mobile = innerWidth <= 680;
    const scale = Math.min(1, (innerWidth - (mobile ? 26 : 64)) / atlas.offsetWidth, (innerHeight - (mobile ? 112 : 96)) / atlas.offsetHeight);
    atlas.style.setProperty('--atlas-scale', String(Math.max(.25, scale)));
  };
  fitAtlas();
  window.addEventListener('resize', fitAtlas, { passive: true });
  document.fonts?.ready.then(fitAtlas);

  // Keep the sentence intact until a visitor explores one of the three roles.
  const picker = document.querySelector('.role-picker');
  const action = document.querySelector('#intro-action');
  if (picker && action) {
    const roles = [...picker.querySelectorAll('button')];
    const start = action.querySelector('.action-start');
    const end = action.querySelector('.action-end');
    const original = end.textContent;
    const stroke = action.querySelector('svg');
    let active = null;
    const positionLens = () => {
      if (!active) return;
      picker.style.setProperty('--lens-x', active.offsetLeft + 'px');
      picker.style.setProperty('--lens-width', active.offsetWidth + 'px');
    };
    const showRole = role => {
      if (active === role) return;
      const previousWidth = stroke.getBoundingClientRect().width;
      picker.classList.toggle('is-sliding', !!active && !!role);
      active = role;
      positionLens();
      picker.classList.toggle('is-active', !!role);
      roles.forEach(button => button.setAttribute('aria-pressed', String(button === role)));
      end.textContent = role?.dataset.ending || original;
      start.textContent = role ? role.dataset.start + ' ' : '';
      if (!motionPreference.matches && window.gsap) {
        const width = end.getBoundingClientRect().width;
        window.gsap.fromTo(stroke, { scaleX: previousWidth / (width || 1) },
          { scaleX: 1, duration: .4, ease: 'power3.out', overwrite: true, clearProps: 'transform' });
        window.gsap.fromTo(end, { y: 5, opacity: .3 },
          { y: 0, opacity: 1, duration: .3, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' });
      }
    };
    roles.forEach(button => {
      button.disabled = false;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') showRole(button);
      });
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) showRole(button);
      });
      button.addEventListener('click', event => {
        if (event.pointerType === 'mouse') showRole(button);
        else showRole(active === button ? null : button);
      });
    });
    picker.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') showRole(null);
    });
    picker.addEventListener('focusout', event => {
      if (!picker.contains(event.relatedTarget)) showRole(null);
    });
    document.addEventListener('pointerdown', event => {
      if (!picker.contains(event.target)) showRole(null);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') showRole(null);
    });
    window.addEventListener('resize', positionLens, { passive: true });
  }

  document.querySelectorAll('.hobby-play').forEach(button => {
    button.addEventListener('click', () => {
      if (!motionPreference.matches) playSticker?.(button);
    });
  });

  const playDemo = (video) => {
    if (motionPreference.matches || document.hidden || video.dataset.inView !== 'true') {
      video.pause();
      return;
    }
    video.play().catch(() => {});
  };
  const syncMotion = () => {
    const pause = !entranceFinished || document.hidden || !heroVisible || motionPreference.matches;
    idleMotion.forEach(animation => animation.paused(pause));
    demoVideos.forEach(playDemo);
  };
  document.addEventListener('visibilitychange', syncMotion);
  motionPreference.addEventListener('change', syncMotion);

  if ('IntersectionObserver' in window) {
    const demoObserver = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        target.dataset.inView = String(isIntersecting);
        playDemo(target);
      });
    }, { threshold: .3 });
    demoVideos.forEach(video => demoObserver.observe(video));
    const heroObserver = new IntersectionObserver(entries => {
      heroVisible = entries[0].isIntersecting;
      syncMotion();
    }, { threshold: .1 });
    if (hero) heroObserver.observe(hero);
  }

  if (!window.gsap) return;
  const gsap = window.gsap;
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', context => {
    if (!atlas) return;
    entranceFinished = false;
    const entrance = gsap.timeline({
      defaults: { duration: .7, ease: 'power3.out' },
      onComplete: () => { entranceFinished = true; syncMotion(); }
    });
    // Start above the viewport even when the collage has been scaled down.
    const rig = atlas.querySelector('.badge-rig');
    const holder = rig.querySelector('.badge-holder');
    const rest = gsap.getProperty(holder, 'rotation');
    const scale = atlas.getBoundingClientRect().width / atlas.offsetWidth;
    const drop = (rig.getBoundingClientRect().bottom + scrollY) / scale + 48;
    entrance.addLabel('catch', .52).addLabel('studio', .36)
      .addLabel('connections', .8).addLabel('personal', 1.15);
    // Pay out the strap, then damp the swing around the metal clip.
    entrance.fromTo(rig, { y: -drop }, { y: 12, duration: .52, ease: 'power1.in' }, 0)
      .to(rig, { y: -4, duration: .16, ease: 'power2.out' }, 'catch')
      .to(rig, { y: 0, duration: .23, ease: 'sine.inOut', clearProps: 'transform' })
      .fromTo(holder, { rotation: rest - 6 }, { rotation: rest + 7, duration: .68, ease: 'sine.inOut' }, 0)
      .to(holder, { rotation: rest - 2.6, duration: .31, ease: 'sine.inOut' }, '>')
      .to(holder, { rotation: rest + .8, duration: .27, ease: 'sine.inOut' })
      .to(holder, { rotation: rest, duration: .23, ease: 'sine.inOut', clearProps: 'transform' });
    const settle = (target, from, at, extra = {}) => entrance.fromTo(target,
      { opacity: 0, ...from },
      { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1,
        clearProps: 'transform,opacity', ...extra }, at);
    settle('.badge-tagline', { y: 7 }, 'catch+=.4', { duration: .42 });
    settle('.role-picker', { y: 5 }, 'catch+=.52', { duration: .38 });
    settle('.studio-window', { x: 14, y: 18, rotation: -1.5, scale: .975 }, 'studio', { duration: .9 });
    settle('.school-pair', { y: 8 }, 'connections+=.12');
    settle('.callout-code', { x: -5, y: 6, scale: .96 }, 'studio+=.48', { duration: .48 });
    settle('.callout-figma', { x: -5, y: 6, scale: .96 }, 'studio+=.7', { duration: .48 });
    settle('.callout-sketch', { x: -5, y: 6, scale: .96 }, 'studio+=.92', { duration: .48 });
    settle('.screen-time-print', { x: -8, y: 11, rotation: 2 }, 'connections+=.3');
    settle('.tool-dock', { y: 12, scale: .98 }, 'connections+=.7');

    // Small, uneven offsets feel placed by hand; each keeps its final CSS rotation.
    const keepsakes = [
      ['.painting-print', -7, 13, 3, 0],
      ['.sticker-palette', 4, 9, -5, .16]
    ];
    keepsakes.forEach(([selector, x, y, rotation, offset]) => {
      settle(selector, { x, y, rotation, scale: .92 }, `personal+=${offset}`,
        { duration: .72, ease: 'back.out(1.12)' });
    });
    const underline = document.querySelector('.ink-underline path');
    const length = underline.getTotalLength();
    entrance.fromTo(underline, { strokeDasharray: length, strokeDashoffset: length },
      { strokeDashoffset: 0, duration: .55, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 'catch+=.65');

    document.querySelectorAll('.hobby-play img').forEach((image, index) => {
      idleMotion.push(gsap.to(image, {
        y: [-3,-4,-2,-3][index], rotation: [-1.5,2,1.5,-2][index],
        duration: [2.2,1.9,2.6,2.1][index], paused: true,
        repeat: -1, yoyo: true, ease: 'sine.inOut'
      }));
    });
    document.querySelectorAll('.studio-callout').forEach((label, index) => {
      idleMotion.push(gsap.to(label, { x: -2, y: -3, duration: 3.1 + index * .4,
        paused: true, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    });
    // A visitor who starts navigating should never have to wait for the entrance.
    const finishEntrance = () => { if (!entranceFinished) entrance.progress(1); };
    atlas.addEventListener('focusin', finishEntrance);
    atlas.addEventListener('pointerdown', finishEntrance);
    context.add('tossSticker', button => {
      gsap.killTweensOf(button);
      gsap.timeline().fromTo(button, { y: 0, rotation: 0, scale: 1 }, {
        y: -17, rotation: button.dataset.hobby === 'football' ? 22 : -9,
        scale: 1.08, duration: .22, ease: 'power2.out'
      }).to(button, { y: 0, rotation: 0, scale: 1, duration: .7, ease: 'elastic.out(1,.5)', clearProps: 'transform' });
    });
    playSticker = button => context.tossSticker(button);
    syncMotion();

    const features = [...document.querySelectorAll('.project-feature')];
    let projectObserver;
    const reveal = feature => {
      projectObserver?.unobserve(feature);
      gsap.to(feature, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', clearProps: 'transform,opacity' });
    };
    context.add('revealProject', reveal);
    const focusHandlers = [];
    if ('IntersectionObserver' in window) {
      gsap.set(features, { opacity: 0, y: 20 });
      projectObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) context.revealProject(entry.target); });
      }, { threshold: .08 });
      features.forEach(feature => {
        projectObserver.observe(feature);
        const focus = () => context.revealProject(feature);
        feature.addEventListener('focusin', focus);
        focusHandlers.push([feature, focus]);
      });
    }
    return () => {
      atlas.removeEventListener('focusin', finishEntrance);
      atlas.removeEventListener('pointerdown', finishEntrance);
      entranceFinished = true;
      idleMotion = [];
      playSticker = null;

      projectObserver?.disconnect();
      focusHandlers.forEach(([feature, focus]) => feature.removeEventListener('focusin', focus));
    };
  });
})();

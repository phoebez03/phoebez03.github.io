(() => {
  const section = document.querySelector('#my-path');
  if (!section || new URLSearchParams(location.search).get('path') === 'classic') return;

  // Eastward longitudes stay continuous through the international date line.
  const intro = document.querySelector('.about-intro-section');
  const orbit = intro?.querySelector('.intro-orbit');
  if (!orbit) return;
  const places = [
    [60, 28], // Opening camera view only. The route starts in Shanghai.
    [121.47, 31.23, 'China'],
    [144.96, -37.81, 'Australia'],
    [241.76, 34.05, 'United States'],
    [280.00, 40.44, 'United States']
  ];
  const board = section.querySelector('.path-board');
  const stops = [intro, ...board.querySelectorAll('.path-stop')];
  const title = section.querySelector('.path-title');
  if (places.length !== stops.length) return;
  const media = matchMedia('screen and (prefers-reduced-motion: no-preference) and (min-width: 320px) and (min-height: 520px), screen and (prefers-reduced-motion: no-preference) and (min-width: 761px) and (min-height: 390px)');

  // Ray/sphere intersection in an orthographic view. One quad, no animation loop.
  function renderer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, source);
      gl.compileShader(part);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 point;
      varying vec2 xy;
      void main() { xy = point; gl_Position = vec4(point, 0., 1.); }
    `);
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 xy;
      uniform vec2 center;
      uniform sampler2D earth;
      void main() {
        float z = sqrt(max(0., 1. - dot(xy,xy)));
        vec3 n = vec3(xy,z);
        float c = cos(center.y), s = sin(center.y);
        float lat = asin(clamp(xy.y*c + z*s, -1., 1.));
        float lon = center.x + atan(xy.x, z*c - xy.y*s);
        vec2 uv = vec2(fract(0.5 + lon/6.2831853), 0.5 - lat/3.14159265);
        vec3 base = texture2D(earth, uv).rgb;
        float light = dot(n, normalize(vec3(-0.48,0.63,0.85)));
        float rim = pow(1.-z, 2.35);
        vec3 surface = base * (0.39 + 0.75 * smoothstep(-0.62,1.,light));
        surface += vec3(0.012,0.032,0.08) * (1.-light);
        surface = mix(surface, vec3(0.62,0.83,1.), rim * 0.88);
        gl_FragColor = vec4(surface, 1.);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const center = gl.getUniformLocation(program, 'center');
    return {
      upload(image) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      },
      draw(lon, lat) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(center, lon, lat);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  // Keep the same spherical projection without GPU acceleration. Bound the
  // pixel count so that scrubbing does not redraw a full Retina canvas.
  function softwareRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const size = 320;
    const frame = ctx.createImageData(size, size);
    const normals = [];
    for (let j = 0; j < size; j++) {
      const y = 1 - (2*j+1)/size;
      for (let i = 0; i < size; i++) {
        const x = (2*i+1)/size - 1;
        if (x*x + y*y > 1) continue;
        const z = Math.sqrt(1 - x*x - y*y);
        const t = Math.max(0, Math.min(1, (-.48*x + .63*y + .85*z + .72) / 1.88));
        const light = .39 + .75 * t*t*(3-2*t);
        const rim = .88 * (1-z)**2.35;
        normals.push(4*(j*size+i), x, y, z, light*(1-rim), rim);
      }
    }
    let map, width, height;
    return {
      size,
      upload(image) {
        const source = document.createElement('canvas');
        source.width = width = image.naturalWidth;
        source.height = height = image.naturalHeight;
        const sourceCtx = source.getContext('2d');
        sourceCtx.drawImage(image, 0, 0);
        map = sourceCtx.getImageData(0, 0, width, height).data;
      },
      draw(lon, lat) {
        const c = Math.cos(lat), s = Math.sin(lat);
        const pixels = frame.data;
        for (let i = 0; i < normals.length; i += 6) {
          const dest = normals[i], x = normals[i+1], y = normals[i+2], z = normals[i+3];
          const k = normals[i+4], rim = normals[i+5];
          const u = 1.5 + (lon + Math.atan2(x, z*c - y*s)) / (2*Math.PI);
          const v = .5 - Math.asin(Math.min(1, Math.max(-1, y*c + z*s))) / Math.PI;
          const src = 4 * (Math.min(height-1, Math.floor(v*height))*width + Math.floor((u%1)*width));
          pixels[dest] = map[src]*k + 158*rim;
          pixels[dest+1] = map[src+1]*k + 212*rim;
          pixels[dest+2] = map[src+2]*k + 255*rim;
          pixels[dest+3] = 255;
        }
        ctx.putImageData(frame, 0, 0);
      }
    };
  }

  const stage = document.createElement('div');
  stage.className = 'journey-stage';
  const globe = document.createElement('div');
  globe.className = 'journey-earth';
  globe.setAttribute('aria-hidden', 'true');
  globe.innerHTML = `<canvas></canvas>
    <svg viewBox="0 0 400 400" fill="none">
      <path stroke="white" stroke-width="1.8" stroke-dasharray="3 6" stroke-linecap="round"/>
      <g><circle r="15" fill="#ff695a" fill-opacity=".3"/><circle r="7" fill="#e6493b" stroke="white" stroke-width="2.8"/></g>
    </svg>`;
  let canvas = globe.querySelector('canvas');
  let globeView;
  function useSoftware() {
    const replacement = document.createElement('canvas');
    canvas.replaceWith(replacement);
    canvas = replacement;
    globeView = softwareRenderer(canvas);
  }
  try { globeView = renderer(canvas); } catch { /* GPU disabled by browser */ }
  if (!globeView) useSoftware();
  else canvas.addEventListener('webglcontextlost', () => {
    useSoftware();
    if (loaded) globeView.upload(texture);
    resize();
  }, { once: true });
  const line = globe.querySelector('path');
  const dot = globe.querySelector('g');
  const track = document.createElement('nav');
  track.className = 'journey-track';
  track.setAttribute('aria-label', 'Introduction and journey by city');
  track.innerHTML = '<div class="journey-scale" aria-hidden="true">' + '<i></i>'.repeat(81) + '</div>';
  const buttons = stops.map((stop, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = i === 0 ? 'Intro' : stop.querySelector('.journey-city').textContent;
    button.addEventListener('click', () => visit(i));
    track.append(button);
    return button;
  });
  const last = stops.length - 1;
  const rad = Math.PI / 180;
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = x => Math.max(0, Math.min(1,x));
  let active = -1, frame = 0, previous = -1, loaded = false;

  function render(position) {
    const index = Math.min(last - 1, Math.floor(position));
    const from = places[index], to = places[index+1];
    const t = position - index;
    const latitude = mix(from[1], to[1], t);
    const longitude = mix(from[0], to[0], t);
    const lon = (longitude - 10) * rad;
    const lat = latitude * .72 * rad;
    if (loaded) globeView.draw(lon, lat);

    // The trail advances continuously. The pin stays on a real city, even mid-scroll.
    const next = Math.round(position);
    function project(longitude, latitude) {
      const lambda = longitude*rad - lon;
      const phi = latitude*rad;
      const front = Math.cos(phi) * Math.cos(lambda);
      const z = Math.sin(phi)*Math.sin(lat) + front*Math.cos(lat);
      const x = 200 + 200 * Math.cos(phi) * Math.sin(lambda);
      const y = 200 - 200 * (Math.sin(phi)*Math.cos(lat) - front*Math.sin(lat));
      return [x, y, z];
    }
    const [x, y] = project(...places[next]);
    dot.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    let path = '';
    for (let i = 56; i <= Math.ceil(position * 56); i++) {
      const d = Math.min(i / 56, position);
      const k = Math.min(last-1, Math.floor(d));
      const a = places[k], b = places[k+1];
      const [px, py, depth] = project(mix(a[0], b[0], d-k),
        mix(a[1], b[1], d-k) + 5 * Math.sin(Math.PI * (d-k)));
      if (depth < 0) { path = ''; continue; }
      path += (path ? 'L' : 'M') + px.toFixed(2) + ' ' + py.toFixed(2);
    }
    line.setAttribute('d', path);
    track.style.setProperty('--progress', (100 * position / last) + '%');
    if (active === next) return;
    active = next;
    stage.classList.toggle('is-intro', next === 0);
    stops.forEach((stop, i) => {
      stop.inert = i !== next;
      stop.classList.toggle('is-current', i === next);
      if (i === next) buttons[i].setAttribute('aria-current', 'step');
      else buttons[i].removeAttribute('aria-current');
    });
  }

  function update() {
    frame = 0;
    const bounds = section.getBoundingClientRect();
    const stageBounds = stage.getBoundingClientRect();
    const offset = parseFloat(getComputedStyle(stage).top);
    const step = (bounds.height - stageBounds.height) / last;
    if (!step) return;
    const scroll = last * clamp((offset - bounds.top) / (last * step));
    // Pause at each city, leaving the middle of the interval for travel.
    const u = clamp((scroll % 1 - .21) / .58);
    const position = Math.floor(scroll) + u*u*(3-2*u);
    if (position === previous) return;
    previous = position;
    render(position);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function resize() {
    if (!stage.isConnected) {
      canvas.width = canvas.height = globeView.size || 640;
      if (loaded) globeView.draw((places[0][0]-10)*rad, places[0][1]*.72*rad);
      return;
    }
    // Finish the layout change even if scrolling stops between Intro and Shanghai.
    // Temporarily remove the intro transform to measure the city's resting globe.
    globe.style.transition = 'none';
    globe.style.transform = 'none';
    const start = orbit.getBoundingClientRect();
    const end = globe.getBoundingClientRect();
    const dx = start.left + start.width / 2 - end.left - end.width / 2;
    const dy = start.top + start.height / 2 - end.top - end.height / 2;
    globe.style.setProperty('--opening-pose', 'translate(' + dx + 'px,' + dy + 'px) scale(' + start.width / end.width + ')');
    const size = Math.round(Math.max(start.width, end.width) * Math.min(2, devicePixelRatio));
    canvas.width = canvas.height = globeView.size || size;
    previous = -1;
    cancelAnimationFrame(frame);
    update();
    globe.style.removeProperty('transform');
    globe.getBoundingClientRect(); // Commit the new size before enabling transitions.
    globe.style.removeProperty('transition');
  }
  function visit(i, behavior = 'smooth') {
    const rect = section.getBoundingClientRect();
    const top = scrollY + rect.top - parseFloat(getComputedStyle(stage).top);
    window.scrollTo({ top: top + (rect.height - stage.offsetHeight) * i / last, behavior });
  }
  // A sticky child has no unique scroll offset. Give each existing deep link
  // a native target at the corresponding stop on the page instead.
  const anchors = [];
  stops.forEach((stop, i) => {
    const entry = stop.querySelector('.path-affiliation[id]');
    if (!entry) return;
    const target = document.createElement('span');
    target.className = 'journey-anchor';
    target.id = entry.id;
    target.style.setProperty('--stop', i);
    anchors.push({target, entry});
  });
  track.addEventListener('keydown', event => {
    const index = buttons.indexOf(event.target);
    const keys = { ArrowLeft: index-1, ArrowRight: index+1, Home: 0, End: last };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const i = Math.max(0, Math.min(last, keys[event.key]));
    buttons[i].focus({preventScroll:true});
    visit(i);
  });

  // Horizontal gestures on the scale scrub the same native scroll range.
  let dragStart = null;
  let dragged = false;
  let scrub = 0;
  const scale = track.querySelector('.journey-scale');
  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragStart = event.clientX;
    dragged = false;
  });
  track.addEventListener('pointermove', event => {
    if (dragStart === null || !event.isPrimary || !event.buttons) return;
    if (!dragged && Math.abs(event.clientX - dragStart) < 6) return;
    if (!dragged) track.setPointerCapture(event.pointerId);
    dragged = true;
    const rect = scale.getBoundingClientRect();
    scrub = last * clamp((event.clientX - rect.left) / rect.width);
    visit(scrub, 'instant');
  });
  track.addEventListener('pointerup', () => {
    if (dragStart !== null && dragged) visit(Math.round(scrub));
    dragStart = null;
  });
  track.addEventListener('pointercancel', () => { dragStart = null; });
  track.addEventListener('click', event => {
    if (dragged && event.detail) event.stopPropagation();
    dragged = false;
  }, true);

  // The globe stays in the introduction even when a sticky stage would
  // crowd the text. Reuse the same canvas and controls on every resize.
  function unmount() {
    if (!stage.isConnected) return;
    cancelAnimationFrame(frame);
    frame = 0;
    active = previous = -1;
    window.removeEventListener('scroll', schedule);
    anchors.forEach(({target, entry}) => {
      entry.id = target.id;
      entry.classList.remove('journey-entry');
      target.remove();
    });
    section.before(intro);
    section.classList.remove('has-globe');
    stage.replaceWith(title, board);
    stops.forEach(stop => {
      stop.inert = false;
      stop.classList.remove('is-current');
      stop.querySelector('.journey-country')?.remove();
    });
  }
  function layout() {
    if (media.matches && CSS.supports('height: 100svh')) {
      intro.classList.remove('still-journey');
      anchors.forEach(({target, entry}) => {
        entry.removeAttribute('id');
        entry.classList.add('journey-entry');
        section.prepend(target);
      });
      stops.forEach((stop, i) => {
        if (stop === intro) return;
        const country = document.createElement('p');
        country.className = 'journey-country';
        country.textContent = places[i][2];
        stop.querySelector('.path-facts').prepend(country);
      });
      section.classList.add('has-globe');
      // Show the intro before measuring the stage so the first paint doesn't fade in.
      stage.classList.add('is-intro');
      section.append(stage);
      stage.append(intro, title, board, track);
      board.prepend(globe);
      window.addEventListener('scroll', schedule, { passive: true });
    } else {
      unmount();
      intro.classList.add('still-journey');
      orbit.prepend(globe);
    }
    resize();
  }
  const texture = new Image();
  texture.onload = () => {
    globeView.upload(texture);
    loaded = true;
    resize();
  };
  texture.onerror = () => {
    media.removeEventListener('change', layout);
    window.removeEventListener('resize', resize);
    unmount();
    intro.classList.remove('still-journey');
    globe.remove();
  };
  texture.src = '/about/education/about-earth.jpg';
  media.addEventListener('change', layout);
  window.addEventListener('resize', resize);
  layout();
})();

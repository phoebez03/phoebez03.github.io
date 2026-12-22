(() => {
  'use strict';
  const page = document.querySelector('.playground-page');
  const intro = page.querySelector('.bubbles');
  const swarm = page.querySelector('#flutter button');
  const flowers = page.querySelector('.bouquet');
  const foam = page.querySelector('.foam');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.ResizeObserver || !window.Path2D) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) ** 3;

  // A transparent centre keeps the work visible. Bake the refracted rim,
  // two window reflections and the faint pool of light below each sphere.
  function glass(hue) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 560;
    const c = tile.getContext('2d');
    c.translate(280, 280);
    c.scale(224, 224);
    function fill(path, color) {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    }
    function gradient(g, colors) {
      colors.forEach(([offset, color]) => g.addColorStop(offset, color));
      return g;
    }
    function arc(r, a, b, width, color) {
      c.beginPath();
      c.arc(0, 0, r, a, b);
      c.lineWidth = width;
      c.strokeStyle = color;
      c.lineCap = 'round';
      c.stroke();
    }
    c.save();
    c.translate(0.02, 0.17);
    c.scale(1, 0.94);
    c.fillStyle = gradient(c.createRadialGradient(0,0,0.5,0,0,1.19), [
      [0,'#628cad00'], [0.57,'#628cad06'], [0.71,'#628cad38'], [1,'#628cad00']
    ]);
    c.fillRect(-1.2,-1.2,2.4,2.4);
    c.restore();
    c.beginPath();
    c.arc(0, 0, 1, 0, tau);
    c.clip();
    const frost = gradient(c.createRadialGradient(-0.03,-0.06,0.06,0,0,1), [
      [0,'#ffffff02'], [0.58,'#e8f5ff0c'], [0.78,'#aacdf043'],
      [0.91,'#87acd566'], [0.965,'#e9f8ffad'], [0.98,'#ecf8ffed'], [1,'#7699bbab']
    ]);
    c.fillStyle = frost;
    c.fillRect(-1,-1,2,2);
    const rim = c.createConicGradient ? c.createConicGradient(hue,0,0) : c.createLinearGradient(-1,-1,1,1);
    ['#77cce8','#e7edff','#b0a8fc','#fac0e1','#ffebc3','#a1edff','#64a5ee',
     '#ede9ff','#ffcad8','#b4c4ff','#83cbeb','#bbf8ed','#77cce8']
      .forEach((color, i) => rim.addColorStop(i/12, color));
    c.globalAlpha = 0.55;
    arc(0.928,0,tau,0.074,rim);
    c.globalAlpha = 0.92;
    arc(0.989,0,tau,0.021,rim);
    c.globalAlpha = 1;
    const sheen = gradient(c.createLinearGradient(-0.7,-1,0.7,1), [
      [0,'#ffffffde'], [0.25,'#f5faff10'], [0.67,'#f2faff00'], [0.93,'#ffffffa3'], [1,'#fff']
    ]);
    c.fillStyle = sheen;
    c.fillRect(-1,-1,2,2);
    fill('M-.96 .05Q-.95 -.72 -.19 -.94Q-.83 -.68 -.96 .05Z','#ffffffed');
    fill('M-.83 -.27C-.7 -.76 -.15 -.89 -.15 -.78C-.15 -.65 -.59 -.67 -.83 -.27Z','#ffffffed');
    fill('M.87 .08Q.81 .78 .01 .9Q.68 .66 .87 .08Z','#ffffffdc');
    fill('M-.74 .52Q-.42 .84 .15 .83Q-.4 .98 -.74 .52Z','#fdfcffab');
    arc(0.96, 0.05, 1.6, 0.022, '#fff');
    arc(0.99, 3.35, 4.88, 0.016, '#fff');
    arc(0.86, 4.94, 5.67, 0.012, '#ffffffde');
    arc(0.982, 2.04, 3.29, 0.016, '#719fbb7c');
    arc(0.84, 3.57, 3.68, 0.056, '#fff');
    arc(0.82, 0.63, 0.84, 0.039, '#fff');
    return tile;
  }
  const films = [0.4, 1.75, 3.3].map(glass);

  const palettes = [
    ['#fff8d5', '#fffbea', '#e5af64', '#ed8516'],
    ['#ffa891', '#fa5641', '#cd203a', '#3f2540'],
    ['#ffcde0', '#f684aa', '#d64e80', '#f6a016'],
    ['#a5d1ff', '#6780e8', '#4346bc', '#23264a'],
    ['#fff19a', '#ffcb3c', '#fc8827', '#aa4d29'],
    ['#eedfff', '#bfa1ed', '#855ece', '#ffbe19']
  ];
  // Paint each flower head once, including a second layer of petals and pollen.
  function bloom(kind) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 216;
    const c = tile.getContext('2d');
    c.translate(108, 108);
    const [tip, base, root, heart] = palettes[kind];
    const count = [21, 6, 9, 8, 14, 10][kind];
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i + layer * 0.53 + rand(-0.07, 0.07)) * tau / count);
        const w = 318 / count * rand(0.82, 1.1);
        const h = rand(90, 103) * (1 - layer * 0.14);
        const color = c.createLinearGradient(0, -h, 0, 0);
        color.addColorStop(0, tip);
        color.addColorStop(0.48, base);
        color.addColorStop(0.94, root);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-w * 0.26, -25, -w * 1.35, -h * 0.84, -w * 0.64, -h * 0.96);
        c.quadraticCurveTo(-w * 0.33, -h * 1.07, 0, -h * 0.92);
        c.bezierCurveTo(w * 0.68, -h * 1.16, w * 1.23, -h * 0.68, 0, 0);
        c.globalAlpha = layer ? 0.93 : 0.78;
        c.fillStyle = color;
        c.fill();
        c.strokeStyle = root + '48';
        c.lineWidth = 1.25;
        c.stroke();
        c.clip();
        for (let j = -7; j <= 7; j++) {
          c.beginPath();
          c.moveTo(0, -10);
          c.quadraticCurveTo(w * j / 8, -h * 0.52, j * w / 13, -h);
          c.strokeStyle = j % 2 ? '#ffffff49' : root + '32';
          c.lineWidth = rand(0.45, 1.6);
          c.stroke();
        }
        c.restore();
      }
    }
    c.fillStyle = heart;
    c.beginPath();
    c.arc(0, 0, 20, 0, tau);
    c.fill();
    for (let i = 0; i < 130; i++) {
      const r = Math.sqrt(i) * 2.18;
      const a = i * 2.4;
      c.fillStyle = i % 5 === 0 ? '#fff8ad' : i % 4 === 0 ? '#71351d' : heart;
      c.beginPath();
      c.arc(Math.cos(a) * r, Math.sin(a) * r, rand(1, 3), 0, tau);
      c.fill();
    }
    return tile;
  }
  const heads = palettes.map((_, i) => bloom(i));


  const sprites = [];
  let drops = [];
  let width, height, floor, frame, last = 0, route, guide, pageTop;
  let layoutWidth;
  const project = page.querySelector('.gallery');
  function put(x, y, r, group, icon = null) {
    const b = { x, y, r, group, icon, homeX:x, homeY:y, vx:0, vy:0,
      image:films[sprites.length % films.length], start:-Infinity, tilt:Math.sin(x) * 0.46 };
    sprites.push(b);
    return b;
  }

  // Loose clusters taper into the open space around the travelling butterfly.
  function tide() {
    const depth = foam.offsetHeight;
    const scale = Math.min(depth, width * 0.21);
    const clusters = [
      [0.014,0.59,0.31], [0.10,0.22,0.23], [0.164,0.58,0.125],
      [0.25,0.32,0.15], [0.35,0.15,0.09], [0.41,0.39,0.046],
      [0.63,0.22,0.085], [0.723,0.40,0.14], [0.816,0.14,0.16],
      [0.89,0.56,0.30], [0.99,0.23,0.19], [0.985,0.84,0.107]
    ];
    if (width > 540) clusters.push(
      [0.022,0.13,0.076], [0.09,0.85,0.072], [0.185,0.14,0.056],
      [0.292,0.62,0.054], [0.464,0.10,0.058], [0.66,0.54,0.045],
      [0.764,0.79,0.075], [0.93,0.15,0.063], [0.575,0.29,0.039]
    );
    for (const [x, y, radius] of clusters) {
      put(width * x, floor - depth * y, Math.max(5, scale * radius), foam);
    }
  }

  function arrange() {
    width = page.clientWidth;
    height = page.clientHeight;
    const bounds = page.getBoundingClientRect();
    pageTop = bounds.top + scrollY;
    if (width === layoutWidth && height === canvas.clientHeight && route) return follow();
    layoutWidth = width;
    const density = Math.min(devicePixelRatio, 2, Math.sqrt(9500000/(width*height)), 8192/height);
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(canvas.width / width,0,0,canvas.height / height,0,0);
    ctx.imageSmoothingQuality = 'medium';
    sprites.length = 0;
    drops = [];
    function box(element) {
      const rect = element.getBoundingClientRect();
      return { x:rect.left-bounds.left, y:rect.top-bounds.top, w:rect.width, h:rect.height };
    }
    const top = box(intro), wing = box(swarm), bunch = box(flowers), base = box(foam);
    // Use the grid positions, not the entrance animation's vertical offset.
    wing.y = swarm.closest('article').offsetTop;
    floor = base.y + base.h;
    function cluster(area, group, list) {
      const size = Math.min(area.w, area.h);
      for (const [x,y,r,icon] of list) {
        put(area.x+x*area.w, area.y+y*area.h, r*size, group, icon);
      }
    }
    const small = width <= 640;
    cluster(top, intro, [
      [0.52,0.49,0.305], [0.22,0.73,0.126], [0.84,0.31,0.116],
      ...(small ? [] : [[0.80,0.78,0.069],[0.19,0.38,0.055],[0.9,0.62,0.036]])
    ]);
    cluster(wing, swarm, [
      [0.5,0.5,0.47,'swarm'], [0.095,0.72,0.083], [0.17,0.115,0.093], [0.92,0.41,0.048],
      [0.842,0.838,0.102], [0.795,0.096,0.043]
    ]);
    cluster(bunch, flowers, small ? [
      [0.5,0.49,0.37,2], [0.185,0.63,0.21,3], [0.782,0.27,0.185,5],
      [0.82,0.7,0.14,4],[0.29,0.155,0.084],[0.09,0.22,0.044],[0.97,0.4,0.05]
    ] : [
      [0.46,0.465,0.261,2],[0.8,0.22,0.135,5],[0.25,0.81,0.134,3],
      [0.766,0.747,0.111,4],[0.227,0.153,0.074],[0.87,0.51,0.051],[0.11,0.32,0.035],
      [0.496,0.9,0.052],[0.921,0.62,0.022]
    ]);
    const gallery = box(project);
    const gap = gallery.x;
    const side = Math.min(61, gap * 0.65);
    const glow = box(page.querySelector('#glowgo .artwork'));
    const lake = box(page.querySelector('#impressionism .artwork'));
    glow.y = page.querySelector('#glowgo').offsetTop;
    lake.y = page.querySelector('#impressionism').offsetTop;
    // Keep the margins open near type, let occasional bubbles peek past a frame.
    put(gap * 0.23,gallery.y + 52,side * 1.08,page);
    put(gap * 0.62,gallery.y + 63 + side * 1.36,side * 0.32,page);
    put(width-gap * 0.26,glow.y + glow.h * 0.6,side * 1.37,page);
    put(width-gap * 0.53,glow.y + glow.h * 0.6 - side * 1.89,side * 0.37,page);
    put(gap * 0.24,lake.y + lake.h * 0.76,side * 1.21,page);
    put(gap * 0.6,lake.y + lake.h * 0.76 - side * 1.7,side * 0.35,page);
    tide();
    const distance = Math.min(33, Math.max(15,width*0.032));
    guide = put(top.x+top.w*(small ? 0.13 : 0.21),top.y+top.h*0.22,distance,page,'guide');
    const edge = Math.min(gap*0.52, 88);
    // Pass outside the captions and cross the page only in the gaps or over images.
    route = [
      [guide.x,guide.y],
      [width-edge, small ? top.y+top.h*0.91 : gallery.y-18],
      [width-edge,glow.y-28],
      [wing.x+wing.w*0.84, wing.y+wing.h*0.07],
      [wing.x+wing.w*0.13, wing.y+wing.h*0.93],
      ...(small ? [[edge,lake.y+8],[edge,bunch.y-35]] :
        [[bunch.x+bunch.w*0.62,bunch.y+12]]),
      [bunch.x+bunch.w*0.85,bunch.y+bunch.h*0.68],
      [width*0.52, floor-base.h*0.51]
    ];
    follow();
  }
  function follow() {
    if (!route) return;
    const travel = reduced.matches ? 0 : clamp(scrollY/Math.max(1, height-innerHeight));
    const y = mix(route[0][1],route[route.length-1][1],travel);
    let index = 0;
    while (index < route.length-2 && route[index+1][1] < y) index++;
    const [x0,y0] = route[index], [x1,y1] = route[index+1];
    const t = clamp((y-y0)/(y1-y0));
    guide.homeX = mix(x0,x1,t*t*(3-2*t));
    guide.homeY = y;
    guide.tilt = (x1-x0) / width * Math.sin(t*Math.PI) * 0.54;
    if (reduced.matches || Math.abs(guide.y-y)>innerHeight*0.45) {
      guide.x = guide.homeX;
      guide.y = y;
      guide.vx = guide.vy = 0;
    }
    wake();
  }

  function butterfly(x,y,r,tilt,wing) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(tilt);
    ctx.scale(r*wing,r);
    for (let i = 0; i < 2; i++) {
      ctx.scale(-1,1);
      ctx.fillStyle = '#67bee9';
      ctx.fill(new Path2D('M0 .12C.9 -.04 .62 .98 .28 .72Q.04 .61 0 .12'));
      ctx.fillStyle = '#307bdd';
      ctx.fill(new Path2D('M0 .25C0 -.9 1.07 -1 .8 -.36Q.75 .12 0 .25'));
      ctx.fillStyle = '#d8edff';
      ctx.beginPath();
      ctx.arc(.55,-.37,.084,0,tau);
      ctx.fill();
    }
    ctx.fillStyle = '#224479';
    ctx.beginPath();
    ctx.ellipse(0,.06,.078,.6,0,0,tau);
    ctx.fill();
    ctx.restore();
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    const dt = clamp((now-last)/16.67,0.1,2);
    last = now;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    for (const b of sprites) {
      const t = reduced.matches ? 1 : clamp((now - b.start)/560);
      if (t < 1 && now >= b.start) wake();
      if (b.vx || b.vy || b.x !== b.homeX || b.y !== b.homeY) {
        const spring = b === guide ? 0.076 : 0.029;
        const friction = (b === guide ? 0.62 : 0.86) ** dt;
        b.vx = (b.vx + (b.homeX-b.x)*spring*dt)*friction;
        b.vy = (b.vy + (b.homeY-b.y)*spring*dt)*friction;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (Math.abs(b.x-b.homeX)+Math.abs(b.y-b.homeY)+Math.abs(b.vx)+Math.abs(b.vy) < 0.09) {
          b.x=b.homeX; b.y=b.homeY; b.vx=b.vy=0;
        } else wake();
      }
      if (t <= 0) continue;
      const radius = b === guide ? Math.min(b.r, b.x + 1, width-b.x+1) : b.r;
      const r = radius*(1+2.4*(t-1)**3+1.4*(t-1)**2);
      const speed = Math.hypot(b.vx,b.vy);
      const stretch = 1+Math.min(0.08,speed*0.015);
      ctx.save();
      ctx.translate(b.x,b.y);
      ctx.scale(stretch,1/stretch);
      if (typeof b.icon === 'number') {
        ctx.save();
        ctx.rotate(b.tilt+(1-t)+b.vx*0.028);
        const d = r*1.38;
        ctx.drawImage(heads[b.icon],-d/2,-d/2,d,d);
        ctx.restore();
      }
      if (b === guide) {
        butterfly(0,0,r*0.67,b.tilt,1-0.48*Math.sin(now*0.017)**2 * clamp(speed*0.8));
      }
      ctx.drawImage(b.image,-1.25*r,-1.25*r,2.5*r,2.5*r);
      ctx.restore();
    }
    drops = drops.filter(p=>now < p.start+p.life);
    for (const p of drops) {
      const t = clamp((now-p.start)/p.life);
      const x = p.x+p.dx*ease(t)+Math.sin(t*8)*p.drift;
      const y = p.y+p.dy*ease(t)+p.fall*t*t;
      ctx.globalAlpha = 1-t*t;
      if (p.wing) {
        butterfly(x,y,p.r,Math.sin(t*6+p.dx),0.46+0.54*Math.sin(t*19)**2);
      } else if (p.bubble) {
        const size = p.r*(1-0.4*t);
        ctx.drawImage(p.bubble,x-size,y-size,size*2,size*2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(x,y,p.r*(1-t*0.6),p.r*p.aspect,t*6+p.dx,0,tau);
        ctx.fill();
      }
    }
    ctx.restore();
    if (drops.length) wake();
  }

  function burst(b) {
    if (performance.now()<b.start) return;
    const flower = typeof b.icon === 'number';
    const lifted = b === guide || b.icon === 'swarm';
    const color = b.icon;
    const now = performance.now();
    const delay = reduced.matches ? 0 : lifted ? 1020 : flower ? 820 : 1450;
    b.start = now + delay;
    if (flower) b.icon = (color+1+Math.floor(Math.random()*4))%heads.length;

    if (b === guide && !reduced.matches) {
      const target = sprites.find(other=>other.icon==='swarm');
      if (Math.abs(b.y-target.y) < 260) swarm.dispatchEvent(new MouseEvent('click'));
    }
    if (!reduced.matches) {
      for (let i=0; i<(lifted?30:20); i++) {
        const angle = i*tau/(lifted?30:20) + rand(-0.1,0.1);
        const dist = (b.r+12)*rand(1.1,2.2);
        const wing = lifted && i%3===0;
        const petal = flower && i%2===0;
        const bubble = !petal && !wing && i%4===0;
        drops.push({
          start:now, life:wing?1190:petal?960:bubble?770:430, wing,
          x:b.x, y:b.y, dx:Math.cos(angle)*dist, dy:Math.sin(angle)*dist-(wing?52:0),
          fall:wing?-110:petal?89:bubble?-62:17, drift:wing?16:petal?8:2,
          color:petal?palettes[color][i%3]:['#69b8fc','#bfd4ff','#fff','#8fd7e9'][i%4],
          r:wing?rand(6,13):petal?rand(3,5):bubble?rand(6,13):rand(1,3), aspect:petal?2:1,
          bubble:bubble?films[i%3]:null
        });
      }
      if (drops.length>260) drops.splice(0,drops.length-260);
    } else {
      b.image = films[(films.indexOf(b.image)+1)%films.length];
      b.original ||= b.r;
      b.r = b.r === b.original ? b.original*0.73 : b.original;
    }
    setTimeout(wake, delay+20);
    wake();
  }

  function add(x, y, group) {
    const custom = sprites.filter(b=>b.custom);
    if (custom.length >= 10) sprites.splice(sprites.indexOf(custom[0]),1);
    const isFlower = group === flowers;
    const r = isFlower ? rand(18,34) : rand(14,27);
    const box = group.getBoundingClientRect();
    const edge = box.top + scrollY - pageTop;
    const b = put(clamp(x,box.left+r,box.right-r), clamp(y,edge+r,edge+box.height-r),
      r,group,isFlower ? Math.floor(rand(0,heads.length)) : null);
    b.custom = true;
    b.start = performance.now();
    wake();
    requestAnimationFrame(wake);
  }
  const blocked = 'a, .site-header, .site-footer, .demo-toggle, dialog, h1, h2, p';
  function hit(x, y) {
    for (let i=sprites.length-1; i>=0; i--) {
      const b = sprites[i];
      if (performance.now()>=b.start && Math.hypot(b.x-x, b.y-y)<Math.max(b.r,12)) return b;
    }
  }
  function coords(e) {
    return [e.pageX, e.pageY-pageTop];
  }
  let sweep = null, swept = false;
  foam.addEventListener('pointerdown', e=>{
    if (e.button !== 0) return;
    foam.setPointerCapture(e.pointerId);
    swept = false;
    sweep = { id:e.pointerId, x:e.pageX };
  });
  foam.addEventListener('lostpointercapture',()=>{ sweep=null; });
  page.addEventListener('pointermove', e=>{
    if (e.target.closest(blocked)) return;
    const [x,y] = coords(e);
    const near = hit(x,y);
    if (sweep && sweep.id === e.pointerId && Math.abs(e.pageX-sweep.x)>6) {
      swept = true;
      if (near && near.group===foam) burst(near);
      return;
    }
    if (e.pointerType !== 'mouse') return;
    page.classList.toggle('bubble-target',!!near);
    if (reduced.matches) return;
    for (const b of sprites) {
      if (b === guide || b.icon === 'swarm' || b.start > performance.now()) continue;
      const dx=b.x-x, dy=b.y-y;
      const d=Math.hypot(dx,dy)||1;
      if (d>b.r+44) continue;
      const force=clamp(1-d/(b.r+44))*0.48;
      b.vx=clamp(b.vx+dx/d*force,-2,2);
      b.vy=clamp(b.vy+dy/d*force,-2,2);
      wake();
    }
  });
  // Only the small semantic links navigate. All glass is painted on a
  // non-blocking layer so scrolling, selecting text and video controls still work.
  page.addEventListener('click', e=>{
    if (e.target.closest(blocked)) return;
    const group = e.target.closest('button');
    const [x,y]=coords(e);
    if (group===foam && swept && e.detail) return;
    let b = e.detail ? hit(x,y) : sprites.find(s=>s.group===group && s.start<=performance.now());
    if (!e.detail && group===foam) {
      sprites.filter(s=>s.group===foam && s.x>width*0.36 && s.x<width*0.64).slice(0,10).forEach(burst);
      return;
    }
    if (group===swarm && !b) b=sprites.find(s=>s.icon==='swarm');
    if (b) {
      burst(b);
    } else if (e.detail && (group===flowers || group===intro || group===foam)) {
      add(x,y,group);
    }
  });

  canvas.className='bubble-layer';
  canvas.setAttribute('aria-hidden','true');
  page.append(canvas);
  flowers.hidden = foam.hidden = intro.hidden = false;
  new ResizeObserver(arrange).observe(page);
  window.addEventListener('scroll', follow, {passive:true});
  window.addEventListener('resize', follow, {passive:true});
  reduced.addEventListener('change', ()=>{
    route = null;
    arrange();
  });
  arrange();
})();

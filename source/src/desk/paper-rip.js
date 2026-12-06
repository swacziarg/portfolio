(() => {
  const root = document.documentElement;
  if (!root.classList.contains('desk-intro')) return;
  const sheet = document.querySelector('.paper-rip');
  const art = document.querySelector('.desk-scene img');
  let watchdog;
  const release = () => {
    clearTimeout(watchdog);
    root.classList.remove('desk-intro', 'tear-playing', 'tear-ready');
    if (sheet) { sheet.width = 1; sheet.height = 1; }
  };
  watchdog = setTimeout(release, 1800);
  let g;
  try { g = sheet?.getContext('2d'); } catch { release(); return; }
  if (!g || typeof Path2D === 'undefined') { release(); return; }

  let seed = 594411;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grain = document.createElement('canvas');
  grain.width = grain.height = 240;
  const ink = grain.getContext('2d');
  if (!ink) { release(); return; }
  const speckle = ink.createImageData(240, 240);
  for (let i = 0; i < speckle.data.length; i += 4) {
    const n = rand();
    const tone = n > 0.51 ? 255 : 55;
    speckle.data[i] = tone;
    speckle.data[i + 1] = tone;
    speckle.data[i + 2] = tone;
    speckle.data[i + 3] = Math.round(2 + 21 * rand());
  }
  ink.putImageData(speckle, 0, 0);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 240, y = rand() * 240, r = rand();
    ink.strokeStyle = r > 0.38 ? 'rgba(255,252,228,.32)' : 'rgba(103,76,39,.18)';
    ink.lineWidth = .25 + rand() * .60;
    ink.beginPath();
    ink.moveTo(x, y);
    ink.quadraticCurveTo(x + 1.25, y + .45, x + rand() * 4, y + rand() * 2 - .60);
    ink.stroke();
  }

  const clamp = (n) => Math.max(0, Math.min(1, n));
  const ease = (n) => n * n * (3 - 2 * n);
  const tau = Math.PI * 2;
  const petals = [[.27,.19,.8], [.92,.25,1], [1.89,.32,.8], [2.88,.26,.92], [3.68,.30,1], [4.66,.27,.83], [5.58,.22,.92]];
  const ring = [];
  let chatter = 0;
  for (let i = 0; i < 720; i++) {
    const angle = i / 720 * tau;
    const curl = Math.max(...petals.map(([a, width, gain]) => {
      const d = Math.abs(Math.atan2(Math.sin(angle-a), Math.cos(angle-a)));
      return Math.pow(clamp(1-d/width), 1.7) * gain;
    }));
    chatter = chatter * .54 + (rand() - .5) * 1.65;
    ring.push({a:angle, x:Math.cos(angle), y:Math.sin(angle), curl, chatter,
      grain:Math.pow(rand(), 3) * 1.7, fray:rand() > .84 ? .9 + rand() * 2.8 : 0});
  }

  let w, h, visibleH, cx, cy, lastRadius, density, stock, light, underside, topWash;
  const coarse = matchMedia('(pointer:coarse)');
  const viewportHeight = () => {
    const visual = window.visualViewport;
    return Math.ceil(Math.max(window.innerHeight, visual ? visual.height + visual.offsetTop : 0));
  };
  const size = () => {
    w = sheet.clientWidth;
    h = sheet.clientHeight;
    if (!w || !h) return false;
    if(coarse.matches)sheet.style.top=window.scrollY+'px';
    visibleH = Math.min(h, viewportHeight() + (coarse.matches ? 84 : 0));
    cx = w * .50;
    // The drawing extends past mobile browser chrome, but the tear is centered
    // in the real viewport, not the taller drawing surface.
    cy = Math.min(viewportHeight(), window.visualViewport?.height || viewportHeight()) * .44;
    // Account for the inward curl, silhouette variation and the shadow blur.
    lastRadius = (Math.hypot(Math.max(cx,w-cx), Math.max(cy,visibleH-cy)) + 56) / .92;
    density = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(3900000/(w*h)));
    sheet.width = Math.ceil(w * density);
    sheet.height = Math.ceil(h * density);
    g.setTransform(density, 0, 0, density, 0, 0);
    stock = g.createPattern(grain, 'repeat');
    light = g.createLinearGradient(0, 0, w * .48, h);
    light.addColorStop(0, '#eddfc4');
    light.addColorStop(.43, '#e7d4b3');
    light.addColorStop(.76, '#e4cca8');
    light.addColorStop(1, '#d7bc94');
    underside = g.createLinearGradient(0, h*.74, w, h*.2);
    underside.addColorStop(0, '#b99a70');
    underside.addColorStop(.34, '#dfc49a');
    underside.addColorStop(.56, '#efe1c8');
    underside.addColorStop(1, '#fff3d9');
    topWash = null;
    if(coarse.matches){
      const safeTop = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
      topWash = g.createLinearGradient(0,0,0,Math.max(76,safeTop+44));
      topWash.addColorStop(0,'#f6ede0');
      topWash.addColorStop(.12,'#f6ede0');
      topWash.addColorStop(.32,'rgba(246,237,224,.86)');
      topWash.addColorStop(.68,'rgba(246,237,224,.33)');
      topWash.addColorStop(1,'rgba(246,237,224,0)');
    }
    return true;
  };
  const vertex = (item, radius) => [cx + item.x * radius, cy + item.y * radius];
  const contour = (path, items, radius) => {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const pos = vertex(item, item[radius]);
      if (i === 0) path.moveTo(...pos);
      else path.lineTo(...pos);
    }
    path.closePath();
  };
  const band = (items, outside) => {
    const path = new Path2D();
    contour(path, items, outside);
    contour(path, items, 'inner');
    return path;
  };

  const paint = (ms) => {
    const t = clamp((ms - 40) / 900);
    g.clearRect(0, 0, w, h);
    if (!t) {
      g.fillStyle = light; g.fillRect(0, 0, w, h);
      if (stock) { g.fillStyle = stock; g.fillRect(0, 0, w, h); }
      if (topWash) { g.fillStyle = topWash; g.fillRect(0, 0, w, 160); }
      return;
    }

    // A puncture pries outward in all directions. Wider folds sit behind
    // fine torn fibers; neither scales up with the viewport like a zigzag.
    const radius = lastRadius * (.49*t + .51*t*t);
    const loosen = ease(clamp(radius / 64));
    const foldSize = Math.min(40, 5 + radius * .22);
    const edge = ring.map((v) => {
      const wave = .030 * Math.sin(v.a * 3 + 1.4) + .021 * Math.sin(v.a * 7)
        + .012 * Math.sin(v.a * 13 + 3.5) + .008 * Math.sin(v.a * 29 + .5);
      const width = foldSize * v.curl * loosen * (.78 + .22 * Math.sin(t * 7 + v.a));
      const base = radius * (1 + wave) + (v.chatter - v.fray * .82) * loosen;
      const inner = Math.max(1, base - width * .55);
      return {...v, inner, crease:inner + (.64 * width + 1.4) * loosen,
        shade:inner + (width + 4.2) * loosen,
        fiber:inner + (.7 + v.grain + .06 * width) * loosen};
    });

    const paper = new Path2D();
    paper.rect(-60, -60, w+120, h+120);
    contour(paper, edge, 'inner');
    g.save();
    g.shadowColor = 'rgba(58,37,20,' + (.24 * loosen) + ')';
    g.shadowBlur = (4 + 9 * loosen) * density;
    g.shadowOffsetY = 2.8 * loosen * density;
    g.fillStyle = light;
    g.fill(paper,'evenodd');
    g.restore();
    g.save();
    g.clip(paper,'evenodd');
    if (stock) { g.fillStyle = stock; g.fillRect(0,0,w,h); }

    g.fillStyle = 'rgba(105,68,34,.13)';
    g.fill(band(edge, 'shade'),'evenodd');
    const curl = band(edge, 'crease');
    g.fillStyle = underside;
    g.globalAlpha = .56 * loosen;
    g.fill(curl,'evenodd');
    if (stock) { g.fillStyle = stock; g.fill(curl,'evenodd'); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,245,221,.68)';
    g.fill(band(edge, 'fiber'),'evenodd');

    g.lineWidth = .53;
    for (let i = 1; i < edge.length; i += 3) {
      const v = edge[i];
      if (!v.fray) continue;
      g.strokeStyle = v.grain < .78 ? 'rgba(152,114,69,.47)' : 'rgba(255,250,230,.86)';
      const a = vertex(v, v.inner + .22);
      const b = vertex(v, v.inner + v.fray + .6);
      g.beginPath();
      g.moveTo(...a);
      g.quadraticCurveTo((a[0]+b[0])*.5-v.y, (a[1]+b[1])*.5+v.x, ...b);
      g.stroke();
    }
    if (topWash) { g.fillStyle = topWash; g.fillRect(0, 0, w, 160); }
    g.restore();
  };

  if (!size()) { release(); return; }
  paint(0);
  root.classList.add('tear-ready');
  let played = false;
  const play = () => {
    if (played || !root.classList.contains('desk-intro')) return;
    played = true;
    clearTimeout(watchdog);
    watchdog = setTimeout(release, 1350); // Bound the playback, not its asset load.
    root.classList.add('tear-playing');
    try { sessionStorage.setItem('portfolio-paper-circle-v1', '1'); } catch { /* private browsing */ }
    const step = 1000 / 18; // Hold discrete frames, like stop-motion.
    let start, last = -1;
    const tick = (now) => {
      if (!root.classList.contains('desk-intro')) return;
      if (start === undefined) start = now;
      const frame = Math.floor((now - start) / step);
      if (frame >= 18) {
        // Paint a completely clear terminal frame before dismantling the sheet.
        // This also covers a dropped last frame on a busy mobile browser.
        g.clearRect(0, 0, w, h);
        sheet.dataset.frame = '18';
        requestAnimationFrame(release);
        return;
      }
      if (frame !== last) {
        last = frame;
        if ((sheet.clientWidth !== w || sheet.clientHeight !== h || Math.min(h,viewportHeight() + (coarse.matches ? 84 : 0)) !== visibleH) && !size()) { release(); return; }
        paint(frame * step);
        sheet.dataset.frame = String(frame);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  // Do not tear into a blank desk: if the art is slow, leave the plain
  // paper in place, then start from frame zero when the image is decoded.
  if (!art) play();
  else if (art.decode) art.decode().then(play, release);
  else if (art.complete) art.naturalWidth ? play() : release();
  else { art.addEventListener('load', play, {once:true}); art.addEventListener('error', release, {once:true}); }
})();

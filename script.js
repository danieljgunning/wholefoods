(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- header + menu ---------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const menuBtn = $('.menu-btn');
  menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('.nav a').forEach(a => a.addEventListener('click', () => {
    document.body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', false);
  }));

  /* ---------- reviews (from the store's own site) ---------- */
  const reviews = [
    ['Meagan Todd', 'Absolutely love this place! Very reasonable prices. Lots of variety. And friendly, helpful staff.'],
    ['David Mitchell', 'I love the mill-your-own-coffee function.'],
    ['Sally Ian', 'Love love love this store. Really friendly staff and a great range of bulk foods. Definitely recommend if you are in the Coffs Harbour area.'],
    ['Peter Nichols', 'I go nuts for this store and so much more. Friendly staff. Wholesome wholefoods holy cow!'],
    ['Karen Elvin', 'Great range of products and super helpful, knowledgeable and friendly staff.'],
    ['Joanna', 'I’m in love with this place! Such a shame I discovered it so late. Amazing job!'],
  ];
  const card = ([who, text]) => `<figure class="review"><div class="stars" aria-label="5 stars">★★★★★</div><blockquote>“${text}”</blockquote><cite>${who}</cite></figure>`;
  const reviewRow = $('[data-reviews]');
  if (reviewRow) {
    reviewRow.innerHTML = reviews.map(card).join('') + reviews.map(card).join(''); // doubled for seamless loop
    reviewRow.querySelectorAll('.review').forEach((r, i) => i >= reviews.length && r.setAttribute('aria-hidden', 'true'));
  }

  /* ---------- reveal on scroll ---------- */
  const groups = new Map();
  $$('.reveal').forEach(el => {
    const p = el.parentElement; const i = groups.get(p) || 0; groups.set(p, i + 1);
    el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
  });
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));


  /* ---------- open now (Coffs Harbour time) ---------- */
  const hours = { 0: [10, 14], 1: [9, 17.5], 2: [9, 17.5], 3: [9, 17.5], 4: [9, 18], 5: [9, 17.5], 6: [9, 14] };
  const fmt = h => { const hr = Math.floor(h), m = Math.round((h - hr) * 60), ap = hr >= 12 ? 'pm' : 'am', h12 = ((hr + 11) % 12) + 1; return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ap; };
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function updateStatus() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
    const now = +parts.hour + +parts.minute / 60;
    const [o, c] = hours[day];
    let open = now >= o && now < c, msg;
    if (open) msg = `Open now · until ${fmt(c)}`;
    else if (now < o) msg = `Closed · opens ${fmt(o)} today`;
    else { const nd = (day + 1) % 7; msg = `Closed · opens ${days[nd]} ${fmt(hours[nd][0])}`; }
    $$('[data-status], [data-open-pill]').forEach(el => {
      el.classList.toggle('is-open', open); el.classList.toggle('is-closed', !open);
      el.querySelector('span').textContent = el.matches('[data-open-pill]') ? (open ? 'Open now' : 'Closed now') : msg;
    });
    $$('.hours tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === day));
  }
  updateStatus(); setInterval(updateStatus, 60000);
  $('[data-year]').textContent = new Date().getFullYear();

  /* ---------- statement: words light up with scroll ---------- */
  const stmt = $('[data-litwords]');
  if (stmt) {
    // wrap each word in a span, leaving the photo pills intact
    [...stmt.childNodes].forEach(node => {
      if (node.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) frag.append(' ');
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s); }
      });
      node.replaceWith(frag);
    });
    const items = $$('.w, .pic', stmt);
    const light = () => {
      const r = stmt.getBoundingClientRect();
      const p = reduced ? 1 : (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3);
      const n = Math.round(Math.max(0, Math.min(1, p)) * items.length);
      items.forEach((el, i) => el.classList.toggle('lit', i < n));
    };
    addEventListener('scroll', light, { passive: true }); addEventListener('resize', light); light();
  }

  /* ---------- parallax on texture words ---------- */
  const clips = $$('.clip');
  if (!reduced && clips.length) {
    const par = () => clips.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const p = (r.top + r.height / 2) / innerHeight; // 0..1 across viewport
      el.style.setProperty('--py', `${((i ? -1 : 1) * p * 160).toFixed(1)}px`);
    });
    addEventListener('scroll', par, { passive: true }); par();
  }

  /* ---------- hero: drifting wholefoods ---------- */
  const canvas = $('.hero-canvas');
  if (!canvas || reduced) return;
  const ctx = canvas.getContext('2d');
  const kinds = [
    { c: ['#c48a5a', '#a86d42'], w: 13, h: 8, n: 'almond' },   // almond
    { c: ['#e2682b', '#cf5a22'], w: 6, h: 6, n: 'lentil' },    // red lentil
    { c: ['#7f9a3a', '#93ad4a'], w: 11, h: 6, n: 'pepita' },   // pumpkin seed
    { c: ['#8e2b2b', '#6f1f1f'], w: 12, h: 7, n: 'bean' },     // kidney bean
    { c: ['#efe3c8', '#e3d3b1'], w: 6, h: 3.5, n: 'sesame' },  // sesame
    { c: ['#f1c75a', '#e2b440'], w: 7, h: 7, n: 'corn' },      // corn / chickpea
  ];
  let W, H, dpr, seeds = [], mouse = { x: -9999, y: -9999 };
  const rand = (a, b) => a + Math.random() * (b - a);
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, W * H / 16000));
    seeds = Array.from({ length: count }, () => spawn(true));
  }
  function spawn(anywhere) {
    const k = kinds[(Math.random() * kinds.length) | 0], s = rand(.9, 1.9);
    return { k, s, x: rand(0, W), y: anywhere ? rand(-H, H) : rand(-80, -20), vx: rand(-.15, .15), vy: rand(.25, .7) * s * .7,
      r: rand(0, Math.PI * 2), vr: rand(-.012, .012), a: rand(.35, .8), col: k.c[(Math.random() * 2) | 0] };
  }
  function draw(p) {
    const { k, s } = p; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = p.a; ctx.fillStyle = p.col;
    ctx.beginPath();
    if (k.n === 'almond') { ctx.moveTo(-k.w * s / 2, 0); ctx.quadraticCurveTo(0, -k.h * s, k.w * s / 2, 0); ctx.quadraticCurveTo(0, k.h * s, -k.w * s / 2, 0); }
    else if (k.n === 'bean') { ctx.ellipse(0, 0, k.w * s / 2, k.h * s / 2, 0, 0, Math.PI * 2); }
    else if (k.n === 'pepita') { ctx.ellipse(0, 0, k.w * s / 2, k.h * s / 2, 0, 0, Math.PI * 2); }
    else ctx.ellipse(0, 0, k.w * s / 2, k.h * s / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // highlight
    ctx.globalAlpha = p.a * .35; ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.ellipse(-k.w * s * .12, -k.h * s * .14, k.w * s * .18, k.h * s * .14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  let running = true;
  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < seeds.length; i++) {
      const p = seeds[i];
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 16000) { const f = (16000 - d2) / 16000 * .9, d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; p.vr += f * .02; }
      p.vx *= .96; p.vy = p.vy * .96 + .02 * p.s; p.vr *= .99;
      p.vy = Math.min(p.vy, 1.6);
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.y > H + 30 || p.x < -40 || p.x > W + 40) seeds[i] = spawn(false);
      draw(p);
    }
    requestAnimationFrame(frame);
  }
  const hero = $('.hero');
  hero.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) frame(); }).observe(hero);
  addEventListener('resize', resize);
  resize(); frame();
})();

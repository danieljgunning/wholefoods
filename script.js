(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- EDITABLE: opening hours per store ----------
     Day 0 = Sunday. Times are decimal hours (17.5 = 5:30pm).
     If these change, update the hours tables in index.html too. */
  const HOURS = {
    'coffs-harbour': { 0: [10, 14], 1: [9, 17.5], 2: [9, 17.5], 3: [9, 17.5], 4: [9, 18], 5: [9, 17.5], 6: [9, 14] },
    'lismore':       { 0: [10, 14], 1: [9, 17.5], 2: [9, 17.5], 3: [9, 17.5], 4: [9, 18], 5: [9, 17.5], 6: [9, 14] },
  };
  // One-off closures for both stores, as 'YYYY-MM-DD'. NSW public holidays are worked out below.
  const EXTRA_CLOSED = [];

  /* ---------- hero: tap a bin, fill the jar ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // gap = spacing between grains, base = shadow colour behind them
  const GRAINS = {
    almond: { gap: [22, 13], base: '#7d4a25', name: 'almonds' },
    lentil: { gap: [12, 11], base: '#b64a18', name: 'red lentils' },
    bean:   { gap: [21, 14], base: '#5c1418', name: 'kidney beans' },
    pepita: { gap: [17, 10], base: '#566d20', name: 'pepitas' },
  };
  const LAYERS = 6, LAYER_H = 22, FLOOR = 552;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); parent.append(el); return el; };
  const grain = (kind, x, y, parent) => make('use', { href: `#g-${kind}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rnd(-75, 75).toFixed(0)})` }, parent);
  function pack(kind, x0, y0, x1, y1, parent) {
    const { gap: [gx, gy], base } = GRAINS[kind];
    make('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: base }, parent);
    let odd = 0;
    for (let y = y1; y > y0 - gy / 2; y -= gy, odd ^= 1)
      for (let x = x0 + (odd * gx) / 2; x <= x1 + gx / 2; x += gx) grain(kind, x + rnd(-2, 2), y + rnd(-2, 2), parent);
  }

  const bins = $$('.bin'), jar = $('#jar'), layers = $('#layers'), falling = $('#falling');
  const hint = $('[data-hint]'), emptyBtn = $('[data-empty]');
  const spoutX = i => 82 + i * 158;
  let count = 0, busy = false;
  const moveJar = i => { jar.style.transform = `translateX(${spoutX(i)}px)`; };

  function addLayer(kind, animate) {
    const top = FLOOR - (count + 1) * LAYER_H;
    const g = make('g', {}, layers);
    layers.prepend(g); // newest sits behind, so older grains overlap its base
    pack(kind, -56, top, 56, top + LAYER_H + 4, g);
    count++;
    if (animate) g.animate([{ transform: `translateY(${LAYER_H + 8}px)` }, { transform: 'none' }], { duration: 750, easing: 'ease-out' });
  }
  function pour(i) {
    if (busy) return;
    if (count >= LAYERS) { hint.textContent = 'That jar’s full!'; return; }
    const kind = bins[i].dataset.kind, top = FLOOR - count * LAYER_H;
    moveJar(i);
    const done = () => {
      busy = false;
      emptyBtn.hidden = false;
      hint.textContent = count >= LAYERS ? 'Full jar! Now come and fill a real one.' : `Added ${GRAINS[kind].name}. What’s next?`;
    };
    if (reduced) { addLayer(kind); done(); return; }
    busy = true;
    setTimeout(() => {
      bins[i].classList.add('pouring');
      for (let n = 0; n < 26; n++) {
        const holder = make('g', {}, falling), x = spoutX(i) + rnd(-13, 13);
        grain(kind, x, 366, holder);
        holder.style.opacity = 0;
        holder.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${rnd(-22, 22)}px, ${top - 366}px)`, opacity: 1 }],
          { duration: 380, delay: n * 28, easing: 'cubic-bezier(.5,0,.9,.6)' }).onfinish = () => holder.remove();
      }
      setTimeout(() => addLayer(kind, true), 300);
      setTimeout(() => { bins[i].classList.remove('pouring'); done(); }, 1100);
    }, 380);
  }
  bins.forEach((bin, i) => {
    pack(bin.dataset.kind, 4, 84, 136, 352, $('.grains', bin));
    bin.addEventListener('click', () => pour(i));
    bin.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pour(i); } });
  });
  emptyBtn.addEventListener('click', () => {
    if (busy) return;
    layers.replaceChildren(); count = 0; emptyBtn.hidden = true;
    hint.textContent = 'Tap a bin to fill the jar';
    bins[0].focus({ preventScroll: true });
  });
  moveJar(1);
  ['lentil', 'pepita', 'almond'].forEach(k => addLayer(k));

  /* ---------- NSW public holidays ---------- */
  const DAY = 864e5;
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const dow = t => new Date(t).getUTCDay();
  function holidays(y) {
    const utc = (m, d) => Date.UTC(y, m - 1, d);
    const nthMonday = (m, n) => { const first = utc(m, 1); return first + (((8 - dow(first)) % 7) + (n - 1) * 7) * DAY; };
    // Easter Sunday (Gregorian computus)
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114, easter = utc(Math.floor(n / 31), (n % 31) + 1);
    const list = [utc(1, 1), utc(1, 26), utc(4, 25), utc(12, 25), utc(12, 26),
      easter - 2 * DAY, easter - DAY, easter, easter + DAY, nthMonday(6, 2), nthMonday(10, 1)];
    // Weekend holidays also give a weekday off
    [utc(1, 1), utc(1, 26)].forEach(t => { if (dow(t) === 6) list.push(t + 2 * DAY); if (dow(t) === 0) list.push(t + DAY); });
    const xmas = dow(utc(12, 25));
    if (xmas === 6) list.push(utc(12, 27), utc(12, 28)); // Sat + Sun
    if (xmas === 0) list.push(utc(12, 27));              // Sun + Mon
    if (xmas === 5) list.push(utc(12, 28));              // Fri + Sat
    return new Set(list.map(iso));
  }
  const isClosed = t => EXTRA_CLOSED.includes(iso(t)) || holidays(new Date(t).getUTCFullYear()).has(iso(t));

  /* ---------- open now (NSW time, whatever the visitor's time zone) ---------- */
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = h => { const hr = Math.floor(h), m = Math.round((h - hr) * 60); return ((hr + 11) % 12) + 1 + (m ? ':' + String(m).padStart(2, '0') : '') + (hr >= 12 ? 'pm' : 'am'); };

  function statusFor(hours, today, now) {
    const [o, c] = hours[dow(today)];
    const shut = isClosed(today);
    if (!shut && now >= o && now < c) return [true, `Open until ${fmt(c)}`];
    if (!shut && now < o) return [false, `Opens ${fmt(o)} today`];
    let next = today + DAY;
    while (isClosed(next)) next += DAY;
    const when = next === today + DAY ? 'tomorrow' : DAYS[dow(next)];
    return [false, `${shut ? 'Closed today, opens' : 'Closed, opens'} ${fmt(hours[dow(next)][0])} ${when}`];
  }
  function updateStatus() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const today = Date.UTC(+p.year, p.month - 1, +p.day), now = +p.hour + p.minute / 60;
    $$('[data-store]').forEach(store => {
      const [open, msg] = statusFor(HOURS[store.dataset.store], today, now);
      store.classList.toggle('is-open', open);
      $$('[data-status]', store).forEach(el => { el.textContent = msg; });
      $$('.hours tr', store).forEach(tr => tr.classList.toggle('today', !isClosed(today) && tr.dataset.days.includes(dow(today))));
    });
    // Name any public holidays in the next fortnight
    const soon = Array.from({ length: 14 }, (_, i) => today + i * DAY).filter(isClosed)
      .map(t => new Date(t).toLocaleDateString('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''));
    if (soon.length) $$('[data-closures]').forEach(el => { el.textContent = `Closed for public holidays: ${soon.join(', ')}.`; });
    $('[data-year]').textContent = p.year;
  }
  updateStatus();
  setInterval(updateStatus, 60000);
})();

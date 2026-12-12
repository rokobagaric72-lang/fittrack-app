'use strict';
// ============ Weihnachtsdesign: Schnee, Lichterkette, Tannenbaum, Adventskranz, Weihnachtsverse ============
// Automatisch vom 1. Dezember bis 6. Januar (Epiphanias), im Profil fest an/aus schaltbar.

const XMAS_KEY = 'fittrack-xmas';
const getXmas = () => { try { return localStorage.getItem(XMAS_KEY) || 'auto'; } catch { return 'auto'; } };
function xmasSeason(d = new Date()) { return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); }
const isXmas = () => { const m = getXmas(); return m === 'on' || (m === 'auto' && xmasSeason()); };

// Luther 1912 (gemeinfrei), Rechtschreibung angepasst
const XMAS_VERSES = [
  ['Fürchtet euch nicht! Siehe, ich verkündige euch große Freude, die allem Volk widerfahren wird; denn euch ist heute der Heiland geboren, welcher ist Christus, der Herr.', 'Lukas 2,10–11'],
  ['Denn uns ist ein Kind geboren, ein Sohn ist uns gegeben, und er heißt Wunderbar, Rat, Kraft, Held, Ewig-Vater, Friedefürst.', 'Jesaja 9,5'],
  ['Ehre sei Gott in der Höhe und Friede auf Erden und den Menschen ein Wohlgefallen.', 'Lukas 2,14'],
  ['Und das Wort ward Fleisch und wohnte unter uns, und wir sahen seine Herrlichkeit, voller Gnade und Wahrheit.', 'Johannes 1,14'],
  ['Also hat Gott die Welt geliebt, dass er seinen eingeborenen Sohn gab, auf dass alle, die an ihn glauben, nicht verloren werden, sondern das ewige Leben haben.', 'Johannes 3,16'],
  ['Mache dich auf, werde licht! Denn dein Licht kommt, und die Herrlichkeit des HERRN geht auf über dir.', 'Jesaja 60,1'],
  ['Siehe, eine Jungfrau wird schwanger sein und einen Sohn gebären, und sie werden seinen Namen Immanuel heißen, das ist: Gott mit uns.', 'Matthäus 1,23'],
  ['Ich bin das Licht der Welt; wer mir nachfolgt, der wird nicht wandeln in der Finsternis, sondern wird das Licht des Lebens haben.', 'Johannes 8,12'],
  ['Freuet euch in dem Herrn allewege! Und abermals sage ich: Freuet euch!', 'Philipper 4,4'],
  ['Du Tochter Zion, freue dich sehr! Siehe, dein König kommt zu dir, ein Gerechter und ein Helfer.', 'Sacharja 9,9'],
  ['Das Volk, das im Finstern wandelt, sieht ein großes Licht, und über die da wohnen im finstern Lande, scheint es hell.', 'Jesaja 9,1'],
  ['Und sie gebar ihren ersten Sohn und wickelte ihn in Windeln und legte ihn in eine Krippe; denn sie hatten sonst keinen Raum in der Herberge.', 'Lukas 2,7'],
];
const xmasVerse = () => XMAS_VERSES[dayIndex() % XMAS_VERSES.length];

/** 1. Advent = 4. Sonntag vor dem 25.12. Gibt die Zahl der brennenden Kerzen zurück (0–4). */
function adventCandles(d = new Date()) {
  const y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  const xmas = new Date(y, 11, 25);
  const fourth = addDays(xmas, -((xmas.getDay() + 6) % 7 + 1));
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let n = 0;
  for (let i = 3; i >= 0; i--) if (today >= addDays(fourth, -7 * i)) n++;
  return n;
}
function xmasGreeting(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if (m === 11 && day >= 24 && day <= 26) return 'Frohe und gesegnete Weihnachten';
  if (m === 11 && day > 26) return 'Gesegnete Weihnachtszeit';
  if (m === 0) return 'Gesegnetes neues Jahr';
  return 'Gesegnete Adventszeit';
}
function xmasCountdown(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if (m === 11 && day < 24) {
    const n = 24 - day;
    return `<div class="countdown"><b>${n}</b><span>${n === 1 ? 'Tag' : 'Tage'} bis<br>Heiligabend</span></div>`;
  }
  if (m === 11 && day <= 26) return `<div class="countdown big"><span>Christus, der Retter, ist da!</span></div>`;
  return '';
}

const XMAS_TREE = (() => {
  const bulbs = [[60, 46], [48, 62], [72, 66], [40, 84], [62, 88], [82, 86], [32, 106], [52, 110], [74, 112], [92, 104], [26, 128], [46, 132], [68, 134], [90, 130], [100, 124]];
  const cols = ['#ff5a5f', '#ffd166', '#7bdff2', '#ffffff', '#ff9f1c'];
  return `<svg class="xtree" viewBox="0 0 120 170" aria-hidden="true">
    <defs>
      <radialGradient id="xglow"><stop offset="0" stop-color="#fff4c2" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd166" stop-opacity=".5"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
      <linearGradient id="xleaf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f8f5b"/><stop offset="1" stop-color="#145a37"/></linearGradient>
    </defs>
    <circle cx="60" cy="20" r="26" fill="url(#xglow)" class="xstarglow"/>
    <rect x="53" y="146" width="14" height="16" rx="2" fill="#6b4226"/>
    <path d="M60 30 L88 72 L74 72 L98 106 L82 106 L110 146 L10 146 L38 106 L22 106 L46 72 L32 72 Z" fill="url(#xleaf)"/>
    <path d="M24 106 Q60 124 96 104 M36 72 Q60 86 84 70 M14 144 Q60 164 106 142" fill="none" stroke="#ffd166" stroke-width="1.6" stroke-dasharray="2 3" opacity=".8"/>
    ${bulbs.map(([x, y], i) => `<circle class="xbulb" cx="${x}" cy="${y}" r="3.2" fill="${cols[i % cols.length]}" style="animation-delay:${(i * 0.37) % 2.4}s"/>`).join('')}
    <g class="xstar" transform="translate(60 20)">
      <rect x="-2.2" y="-12" width="4.4" height="24" rx="1.4" fill="#ffd166"/>
      <rect x="-8" y="-5.5" width="16" height="4.4" rx="1.4" fill="#ffd166"/>
    </g>
  </svg>`;
})();

function adventWreath() {
  const n = adventCandles();
  if (!n) return '';
  const xs = [18, 40, 62, 84];
  return `<div class="advent"><svg viewBox="0 0 102 44" aria-hidden="true">
      <ellipse cx="51" cy="36" rx="48" ry="7" fill="#1d6b43"/>
      ${[8, 22, 36, 50, 64, 78, 92].map((x, i) => `<circle cx="${x}" cy="${35 + (i % 2) * 3}" r="2.2" fill="#e63946"/>`).join('')}
      ${xs.map((x, i) => `<rect x="${x - 4}" y="14" width="8" height="20" rx="2" fill="${i < n ? '#f1e3c6' : '#c9b99a'}"/>
        ${i < n ? `<path class="xflame" style="animation-delay:${i * 0.3}s" d="M${x} 4 C${x + 3} 8 ${x + 3} 11 ${x} 13 C${x - 3} 11 ${x - 3} 8 ${x} 4Z" fill="#ffb703"/>` : `<rect x="${x - 0.6}" y="10" width="1.2" height="4" fill="#5b4a3a"/>`}`).join('')}
    </svg><span>${n}. Advent</span></div>`;
}

function xmasHero(name) {
  return `<section class="hero xhero">
    <div class="xsnowcap"></div>
    <div class="xhero-body">
      <div class="xhero-text">
        <div class="hero-greet">${xmasGreeting()}${name}! ✨</div>
        ${xmasCountdown()}
        ${adventWreath()}
      </div>
      ${XMAS_TREE}
    </div>
    ${verse(xmasVerse(), 'big-verse')}
    <div class="hero-sub">Weihnachtsvers des Tages</div>
  </section>`;
}

// ---------- Lichterkette oben ----------
function garlandHTML() {
  const n = 13, w = 390, cols = ['#ff4d5a', '#ffd166', '#3ddc84', '#5bc0ff', '#ff9f1c'];
  let wire = '', bulbs = '';
  for (let i = 0; i < n; i++) {
    const x0 = i * w / n, x1 = (i + 1) * w / n, mx = (x0 + x1) / 2;
    wire += `${i ? '' : `M${x0},4`} Q${mx},22 ${x1},4 `;
    const bx = mx, by = 13;
    bulbs += `<g class="xlight" style="--c:${cols[i % cols.length]};animation-delay:${(i * 0.29) % 1.8}s">
      <rect x="${bx - 2}" y="${by - 1}" width="4" height="4" rx="1" fill="#3a3a3a"/>
      <ellipse cx="${bx}" cy="${by + 8}" rx="4.2" ry="6.2" fill="${cols[i % cols.length]}"/></g>`;
  }
  return `<svg viewBox="0 0 ${w} 32" preserveAspectRatio="none" aria-hidden="true"><path d="${wire}" fill="none" stroke="#2f3b2f" stroke-width="1.4"/>${bulbs}</svg>`;
}

// ---------- Schneefall ----------
const snow = (() => {
  let cv, ctx, flakes = [], raf = 0, W = 0, H = 0, last = 0;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(90, W * H / 9000));
    while (flakes.length < want) flakes.push(mk(true));
    flakes.length = want;
  }
  const mk = init => ({ x: Math.random() * W, y: init ? Math.random() * H : -6, r: 0.8 + Math.random() * 2.4, s: 0.25 + Math.random() * 0.8, d: Math.random() * Math.PI * 2, a: 0.35 + Math.random() * 0.5 });
  function frame(t) {
    const dt = Math.min(50, t - (last || t)) / 16.7; last = t;
    ctx.clearRect(0, 0, W, H);
    const col = getComputedStyle(document.documentElement).getPropertyValue('--snow').trim() || '255,255,255';
    for (const f of flakes) {
      f.d += 0.01 * dt; f.y += f.s * dt * (0.6 + f.r / 3); f.x += Math.sin(f.d) * 0.35 * dt;
      if (f.y > H + 6) Object.assign(f, mk(false));
      if (f.x > W + 5) f.x = -5; else if (f.x < -5) f.x = W + 5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col},${f.a})`; ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (reduce()) return;
      if (!cv) {
        cv = Object.assign(document.createElement('canvas'), { id: 'snow' });
        cv.setAttribute('aria-hidden', 'true');
        document.body.prepend(cv); ctx = cv.getContext('2d');
        addEventListener('resize', () => cv && resize());
      }
      resize();
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    },
    stop() { cancelAnimationFrame(raf); raf = 0; cv?.remove(); cv = null; flakes = []; },
  };
})();

function applyXmas() {
  const on = isXmas(), root = document.documentElement;
  root.classList.toggle('xmas', on);
  let g = document.getElementById('garland');
  if (on && !g) { g = Object.assign(document.createElement('div'), { id: 'garland', innerHTML: garlandHTML() }); document.body.prepend(g); }
  if (!on && g) g.remove();
  if (on) snow.start(); else snow.stop();
}
function setXmas(v) {
  try { if (v === 'auto') localStorage.removeItem(XMAS_KEY); else localStorage.setItem(XMAS_KEY, v); } catch {}
  applyXmas();
}

// Schnee pausieren, wenn die App im Hintergrund ist (spart Akku)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') snow.stop(); else if (isXmas()) snow.start();
});

const _segX = actions.seg;
actions.seg = el => {
  if (el.dataset.name === 'xmas') { setXmas(el.dataset.val); render(); return; }
  _segX(el);
};
applyXmas();

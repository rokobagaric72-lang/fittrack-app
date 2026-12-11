'use strict';
// ============ Training: Krafttraining tracken (Vorlagen, Sätze, Pausentimer, Progress) ============
// Baut auf app.js auf (state, ui, actions, forms, Helfer) und wird danach geladen.

const EX_CATS = ['Brust', 'Rücken', 'Beine', 'Schultern', 'Arme', 'Core'];
const BUILTIN_EX = [
  ['bench', 'Bankdrücken (Langhantel)', 'Brust'],
  ['db-bench', 'Bankdrücken (Kurzhantel)', 'Brust'],
  ['incline', 'Schrägbankdrücken (Langhantel)', 'Brust'],
  ['db-incline', 'Schrägbankdrücken (Kurzhantel)', 'Brust'],
  ['chest-press', 'Brustpresse (Maschine)', 'Brust'],
  ['fly', 'Butterfly (Maschine)', 'Brust'],
  ['cable-fly', 'Kabelzug-Fliegende', 'Brust'],
  ['dips', 'Dips', 'Brust', 'bw'],
  ['pushup', 'Liegestütze', 'Brust', 'bw'],
  ['deadlift', 'Kreuzheben', 'Rücken'],
  ['pullup', 'Klimmzüge', 'Rücken', 'bw'],
  ['chinup', 'Chin-ups (Untergriff)', 'Rücken', 'bw'],
  ['latpull', 'Latziehen', 'Rücken'],
  ['bb-row', 'Langhantelrudern', 'Rücken'],
  ['db-row', 'Kurzhantelrudern (einarmig)', 'Rücken'],
  ['cable-row', 'Rudern am Kabel (sitzend)', 'Rücken'],
  ['tbar-row', 'T-Bar-Rudern', 'Rücken'],
  ['hyperext', 'Hyperextensions', 'Rücken', 'bw'],
  ['squat', 'Kniebeuge (Langhantel)', 'Beine'],
  ['front-squat', 'Frontkniebeuge', 'Beine'],
  ['hack-squat', 'Hackenschmidt-Kniebeuge', 'Beine'],
  ['legpress', 'Beinpresse', 'Beine'],
  ['rdl', 'Rumänisches Kreuzheben', 'Beine'],
  ['leg-ext', 'Beinstrecker', 'Beine'],
  ['leg-curl', 'Beinbeuger', 'Beine'],
  ['lunge', 'Ausfallschritte (Kurzhantel)', 'Beine'],
  ['split-squat', 'Bulgarian Split Squats', 'Beine'],
  ['hip-thrust', 'Hip Thrust', 'Beine'],
  ['calf', 'Wadenheben', 'Beine'],
  ['ohp', 'Schulterdrücken (Langhantel)', 'Schultern'],
  ['db-ohp', 'Schulterdrücken (Kurzhantel)', 'Schultern'],
  ['arnold', 'Arnold Press', 'Schultern'],
  ['lateral', 'Seitheben (Kurzhantel)', 'Schultern'],
  ['cable-lateral', 'Seitheben (Kabel)', 'Schultern'],
  ['rear-fly', 'Reverse Butterfly', 'Schultern'],
  ['facepull', 'Face Pulls', 'Schultern'],
  ['shrug', 'Shrugs', 'Schultern'],
  ['bb-curl', 'Bizepscurls (Langhantel)', 'Arme'],
  ['db-curl', 'Bizepscurls (Kurzhantel)', 'Arme'],
  ['hammer', 'Hammercurls', 'Arme'],
  ['preacher', 'Scottcurls', 'Arme'],
  ['pushdown', 'Trizepsdrücken (Kabel)', 'Arme'],
  ['skull', 'French Press (SZ-Stange)', 'Arme'],
  ['oh-ext', 'Trizepsstrecken über Kopf', 'Arme'],
  ['cgbench', 'Enges Bankdrücken', 'Arme'],
  ['crunch', 'Crunches', 'Core', 'bw'],
  ['leg-raise', 'Hängendes Beinheben', 'Core', 'bw'],
  ['ab-wheel', 'Ab-Roller', 'Core', 'bw'],
  ['cable-crunch', 'Kabel-Crunch', 'Core'],
].map(([id, name, cat, kind = 'w']) => ({ id, name, cat, kind }));
const BUILTIN_MAP = Object.fromEntries(BUILTIN_EX.map(e => [e.id, e]));

const EXAMPLE_TEMPLATES = [
  ['Push (Brust, Schulter, Trizeps)', [['bench', 3], ['db-incline', 3], ['db-ohp', 3], ['lateral', 3], ['pushdown', 3]]],
  ['Pull (Rücken, Bizeps)', [['deadlift', 3], ['pullup', 3], ['bb-row', 3], ['facepull', 3], ['db-curl', 3]]],
  ['Beine', [['squat', 3], ['rdl', 3], ['legpress', 3], ['leg-curl', 3], ['calf', 3]]],
];

const RANGES = [[7, '1 W'], [14, '2 W'], [28, '4 W'], [61, '2 M'], [91, '3 M'], [182, '6 M'], [365, '1 J'], [0, 'Alle']];
const RANGE_NAME = { 7: 'letzte Woche', 14: 'letzte 2 Wochen', 28: 'letzte 4 Wochen', 61: 'letzte 2 Monate', 91: 'letzte 3 Monate', 182: 'letzte 6 Monate', 365: 'letztes Jahr', 0: 'seit Beginn' };
const RANGE_PREV = { 7: 'Woche davor', 14: '2 Wochen davor', 28: '4 Wochen davor', 61: '2 Monate davor', 91: '3 Monate davor', 182: 'Halbjahr davor', 365: 'Jahr davor' };

Object.assign(ui, { trView: 'start', trRange: 28, sessRange: {}, sessMetric: {}, trMetric: null, trEx: null, trChartEx: null, trTpl: null, rest: null, pickFor: null });
Object.assign(ico, {
  dumbbell: '<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
});

// ============ Übungen & Kennzahlen ============
const allEx = () => [...BUILTIN_EX, ...state.customEx];
const exById = id => BUILTIN_MAP[id] || state.customEx.find(e => e.id === id) || { id, name: 'Unbekannte Übung', cat: 'Sonstiges', kind: 'w' };

const kgv = v => v ? (+v).toLocaleString('de-DE', { maximumFractionDigits: 2 }) : '';
const vol = v => int(v) + ' kg';
const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf(Math.abs(v * 100), 1) + ' %';
const pgClass = v => v == null ? '' : v > 0.005 ? 'pg-up' : v < -0.005 ? 'pg-down' : 'pg-flat';
const pgDelta = v => v == null || !isFinite(v) ? '' : `<span class="delta ${pgClass(v)}">${v > 0.005 ? '▲' : v < -0.005 ? '▼' : '●'} ${pct(v)}</span>`;
const pgDiff = (d, unit = '') => `<span class="delta ${pgClass(d)}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}${unit}</span>`;
function dur(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
const durShort = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const fmtDate = (t, o = { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' }) => new Date(t).toLocaleDateString('de-DE', o);
function relDays(t) {
  const n = dayIndex() - dayIndex(new Date(t));
  return n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`;
}
const setText = (ex, s) => ex.kind === 'r' ? `${s.reps} Wdh` : ex.kind === 'bw' ? (s.kg ? `+${kgv(s.kg)} kg × ${s.reps}` : `${s.reps} Wdh`) : `${kgv(s.kg) || 0} kg × ${s.reps}`;
const setShort = (ex, s) => ex.kind === 'r' ? `${s.reps} Wdh` : ex.kind === 'bw' ? (s.kg ? `+${kgv(s.kg)} × ${s.reps}` : `${s.reps} Wdh`) : `${kgv(s.kg) || 0} × ${s.reps}`;

function bodyKg() {
  const w = [...state.weights].sort((a, b) => a.t.localeCompare(b.t)).at(-1);
  return w ? w.kg : 75;
}
/** Geschätztes Maximalgewicht für 1 Wiederholung (Epley). */
const e1rm = (load, reps) => reps <= 1 ? load : load * (1 + Math.min(reps, 30) / 30);
const working = sets => sets.filter(s => s.type !== 'w' && s.reps > 0);

/** Kennzahlen einer Übung in einem Training (nur Arbeitssätze, ohne Aufwärmen). */
function sessionStats(exId, sets, bkg = bodyKg()) {
  const ex = exById(exId), ws = working(sets);
  if (!ws.length) return null;
  let best = ws[0], score = -1, maxKg = 0, volume = 0, reps = 0, totalReps = 0;
  for (const s of ws) {
    const load = (s.kg || 0) + (ex.kind === 'bw' ? bkg : 0);
    const sc = ex.kind === 'r' ? s.reps : load > 0 ? e1rm(load, s.reps) : 0;
    if (sc > score || (sc === score && s.reps > best.reps)) { score = sc; best = s; }
    maxKg = Math.max(maxKg, s.kg || 0);
    volume += (s.kg || 0) * s.reps;
    reps = Math.max(reps, s.reps);
    totalReps += s.reps;
  }
  return { e1rm: score, maxKg, volume, reps, totalReps, best, sets: ws.length };
}
/** Alle Einheiten einer Übung, älteste zuerst. */
function exHistory(exId) {
  const bkg = bodyKg(), out = [];
  for (const w of state.workouts) for (const e of w.exercises) {
    if (e.ex !== exId) continue;
    const s = sessionStats(exId, e.sets, bkg);
    if (s) out.push({ ...s, t: w.start, w, all: e.sets });
  }
  return out;
}
/** Verlauf für den Vergleich: bevorzugt dieselbe Vorlage (Rotation A/B), sonst alle. */
function exHistoryFor(exId, tpl) {
  const h = exHistory(exId).filter(s => s.w.id !== state.active?.id), same = tpl ? h.filter(s => s.w.tpl === tpl) : [];
  return same.length ? same : h;
}
const workoutVolume = w => w.exercises.reduce((a, e) => a + working(e.sets).reduce((b, s) => b + (s.kg || 0) * s.reps, 0), 0);
const workoutSets = w => w.exercises.reduce((a, e) => a + working(e.sets).length, 0);
const lastSetCount = exId => { const l = exHistory(exId).at(-1); return l ? Math.max(1, l.all.length) : 3; };

/** Anzahl Rekorde (1RM, Gewicht, Volumen) pro Training, in einem Durchlauf. */
function prCounts() {
  const best = {}, out = {}, bkg = bodyKg();
  for (const w of state.workouts) {
    let n = 0;
    for (const e of w.exercises) {
      const s = sessionStats(e.ex, e.sets, bkg);
      if (!s) continue;
      const b = best[e.ex];
      if (b) n += (s.e1rm > b.e1rm + 0.01) + (s.maxKg > b.maxKg) + (s.volume > b.volume);
      best[e.ex] = b ? { e1rm: Math.max(b.e1rm, s.e1rm), maxKg: Math.max(b.maxKg, s.maxKg), volume: Math.max(b.volume, s.volume) } : s;
    }
    out[w.id] = n;
  }
  return out;
}

/** Vergleich eines Trainings mit dem jeweils letzten Mal pro Übung. */
function compareWorkout(w) {
  const bkg = bodyKg();
  const rows = w.exercises.map(e => {
    const cur = sessionStats(e.ex, e.sets, bkg);
    if (!cur) return null;
    const h = exHistory(e.ex).filter(s => s.t < w.start);
    const same = w.tpl ? h.filter(s => s.w.tpl === w.tpl) : [];
    const prev = (same.length ? same : h).at(-1) || null;
    let change = null, status = 'new';
    if (prev) {
      change = prev.e1rm > 0 ? cur.e1rm / prev.e1rm - 1 : (cur.reps - prev.reps) / Math.max(prev.reps, 1);
      status = change > 0.005 ? 'up' : change < -0.005 ? 'down' : cur.volume > prev.volume * 1.02 ? 'up' : 'same';
    }
    const prs = h.length ? [
      cur.e1rm > Math.max(...h.map(s => s.e1rm)) + 0.01 && '1RM',
      cur.maxKg > Math.max(...h.map(s => s.maxKg)) && 'Gewicht',
      cur.volume > Math.max(...h.map(s => s.volume)) && 'Volumen',
    ].filter(Boolean) : [];
    return { ex: exById(e.ex), cur, prev, change, status, prs };
  }).filter(Boolean);
  const before = state.workouts.filter(x => x.start < w.start);
  const prevW = before.filter(x => w.tpl ? x.tpl === w.tpl : x.name === w.name).at(-1) || null;
  const cnt = k => rows.filter(r => r.status === k).length;
  return { rows, prevW, up: cnt('up'), down: cnt('down'), same: cnt('same'), known: rows.length - cnt('new'), prs: rows.reduce((a, r) => a + r.prs.length, 0) };
}
function workoutVerdict(c) {
  if (!c.known) return ['pg-flat', '🌱 Ausgangsbasis gelegt', 'Beim nächsten Mal siehst du hier, ob du besser geworden bist.'];
  if (c.up > c.down) return ['pg-up', '📈 Progress!', `${c.up} von ${c.known} Übungen besser als letztes Mal${c.down ? `, ${c.down} schwächer` : ''}.`];
  if (c.down > c.up) return ['pg-down', '📉 Diesmal kein Progress', `${c.down} von ${c.known} Übungen schwächer als letztes Mal. Schlaf, Essen, Pause – nächstes Mal wieder!`];
  if (!c.up) return ['pg-flat', '➡️ Leistung gehalten', 'Gleiches Niveau wie letztes Mal. Nächstes Mal ein Gewicht oder eine Wdh mehr!'];
  return ['pg-flat', '↔️ Gemischt', `${c.up} Übungen besser, ${c.down} schwächer als letztes Mal.`];
}
const verdictBox = ([cls, head, sub]) => `<div class="verdict ${cls}"><b>${head}</b><span>${sub}</span></div>`;

/** Zeitraum-Auswertung: Bestleistung pro Übung im Zeitraum vs. letzter Stand davor. */
function rangeData(days) {
  const now = Date.now(), from = days ? now - days * DAY : 0;
  const cur = state.workouts.filter(w => w.start >= from);
  const prev = days ? state.workouts.filter(w => w.start >= from - days * DAY && w.start < from) : null;
  const agg = ws => ({
    n: ws.length, volume: ws.reduce((a, w) => a + workoutVolume(w), 0), sets: ws.reduce((a, w) => a + workoutSets(w), 0),
    dur: ws.length ? ws.reduce((a, w) => a + (w.end - w.start), 0) / ws.length : null,
  });
  const ids = [...new Set(cur.flatMap(w => w.exercises.map(e => e.ex)))];
  const rows = ids.map(id => {
    const h = exHistory(id);
    const base = days ? h.filter(s => s.t < from).at(-1) : h[0];
    const pool = days ? h.filter(s => s.t >= from) : h.slice(1);
    const sessions = h.filter(s => s.t >= from).length;
    if (!pool.length || !base) return { id, ex: exById(id), sessions, base: null, best: pool[0] || base, change: null };
    const best = pool.reduce((a, s) => s.e1rm > a.e1rm ? s : a);
    return { id, ex: exById(id), sessions, base, best, change: base.e1rm > 0 ? best.e1rm / base.e1rm - 1 : null };
  }).filter(r => r.best).sort((a, b) => (b.change ?? -9) - (a.change ?? -9));
  const comp = rows.filter(r => r.change != null);
  const strength = comp.length ? comp.reduce((a, r) => a + r.change, 0) / comp.length : null;
  return { from, now, cur, a: agg(cur), b: prev && agg(prev), rows, comp, strength };
}
function rangeVerdict(R, days) {
  const name = RANGE_NAME[days];
  if (!R.cur.length) return ['pg-flat', `Keine Trainings (${name})`, 'Starte ein Training, dann siehst du hier deinen Fortschritt.'];
  if (R.strength == null) return ['pg-flat', '🌱 Noch kein Vergleich möglich', 'Trainiere die Übungen ein zweites Mal, dann zeigt dir FitTrack hier deinen Progress.'];
  const up = R.comp.filter(r => r.change > 0.005).length, down = R.comp.filter(r => r.change < -0.005).length;
  const sub = `${up} von ${R.comp.length} Übungen stärker${down ? `, ${down} schwächer` : ''} · Ø Kraft ${pct(R.strength)}`;
  if (R.strength > 0.005) return ['pg-up', `📈 Progress – ${name}`, sub];
  if (R.strength < -0.005) return ['pg-down', `📉 Kein Progress – ${name}`, sub];
  return ['pg-flat', `➡️ Kraft gehalten – ${name}`, sub];
}

const METRICS = {
  e1rm: ['1RM', s => s.e1rm, v => nf(v, 1) + ' kg', 'Geschätztes Maximalgewicht für 1 Wdh (Epley) aus deinem besten Satz'],
  maxKg: ['Max kg', s => s.maxKg, v => kgv(v) + ' kg', 'Schwerstes Gewicht in einem Arbeitssatz'],
  volume: ['Volumen', s => s.volume, v => vol(v), 'Gewicht × Wiederholungen, alle Arbeitssätze zusammen'],
  reps: ['Max Wdh', s => s.reps, v => int(v) + ' Wdh', 'Meiste Wiederholungen in einem Satz'],
};
const metricFor = ex => ui.trMetric && METRICS[ui.trMetric] ? ui.trMetric : ex.kind === 'w' ? 'e1rm' : 'reps';

// ============ Diagramme ============
let chartSeq = 0;
function trLineChart(pts, { from, fmt = v => int(v), aria = 'Verlauf', pctMode = false } = {}) {
  if (!pts.length) return `<div class="empty small">Noch keine Daten in diesem Zeitraum.</div>`;
  const W = 340, H = 200, L = 42, R = 16, T = 24, B = 22;
  const t0 = Math.min(from || pts[0].t, pts[0].t), t1 = Math.max(Date.now(), pts.at(-1).t, t0 + DAY);
  const vs = pts.map(p => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const padv = (hi - lo) * 0.25 || Math.max(hi * 0.06, 1);
  if (pctMode) { lo = Math.min(lo, 0) - padv; hi = Math.max(hi, 0) + padv; } else { lo = Math.max(0, lo - padv); hi += padv; }
  const x = t => L + (t - t0) / (t1 - t0) * (W - L - R);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const first = pts[0].v, last = pts.at(-1).v;
  const ch = pctMode ? (last - first) / 100 : pts.length > 1 && first > 0 ? last / first - 1 : 0;
  const col = `var(${ch > 0.005 ? '--green' : ch < -0.005 ? '--red' : '--blue'})`;
  const id = 'trg' + (++chartSeq);
  let s = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= 3; i++) {
    const v = lo + (hi - lo) * i / 3;
    s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${fmt(v).replace(/ .*/, '')}</text>`;
  }
  if (pctMode) s += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>`;
  if (pts.length > 1) {
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
    s += `<path d="${line}L${x(pts.at(-1).t).toFixed(1)},${y(lo)}L${x(pts[0].t).toFixed(1)},${y(lo)}Z" fill="url(#${id})"/>`;
    s += `<path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  pts.forEach(p => { s += `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="3.6" fill="${p.base ? 'var(--card)' : col}" stroke="${col}" stroke-width="2"/>`; });
  const lab = (p, anchor) => `<text x="${x(p.t)}" y="${y(p.v) - 9}" text-anchor="${anchor}" style="fill:var(--text);font-weight:700">${fmt(p.v).replace(/ .*/, '')}</text>`;
  s += lab(pts.at(-1), 'end');
  if (pts.length > 1) s += lab(pts[0], 'start');
  const d = t => fmtDate(t, { day: '2-digit', month: '2-digit' });
  s += `<text x="${L}" y="${H - 6}">${d(t0)}</text><text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${d((t0 + t1) / 2)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${d(t1)}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${s}</svg>`;
}
function trBarChart(bars, { fmt = v => int(v), aria = 'Balkendiagramm' } = {}) {
  if (!bars.some(b => b.v > 0)) return `<div class="empty small">Noch keine Daten in diesem Zeitraum.</div>`;
  const W = 340, H = 180, L = 42, R = 8, T = 14, B = 22, n = bars.length;
  const hi = Math.max(...bars.map(b => b.v)) * 1.15;
  const bw = (W - L - R) / n, y = v => T + (1 - v / hi) * (H - T - B);
  let s = '';
  for (let i = 0; i <= 2; i++) {
    const v = hi * i / 2;
    s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${fmt(v)}</text>`;
  }
  const step = Math.ceil(n / 6);
  bars.forEach((b, i) => {
    if (b.v > 0) s += `<rect x="${L + i * bw + Math.min(3, bw * 0.15)}" y="${y(b.v)}" width="${Math.max(1, bw - Math.min(6, bw * 0.3))}" height="${y(0) - y(b.v)}" rx="${Math.min(3, bw / 4)}" fill="var(--green)" opacity="${i === n - 1 ? 1 : 0.75}"/>`;
    if ((n - 1 - i) % step === 0) s += `<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${b.label}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${s}</svg>`;
}
const kFmt = v => v >= 10000 ? nf(v / 1000, 0) + 'k' : v >= 1000 ? nf(v / 1000, 1) + 'k' : int(v);

/** Verlauf einer Übung im Zeitraum, inkl. letzter Einheit davor als Ausgangspunkt. */
function exChart(exId, days, metric) {
  const h = exHistory(exId), from = days ? Date.now() - days * DAY : 0;
  const [, get, fmt] = METRICS[metric];
  const inR = h.filter(s => s.t >= from), base = days ? h.filter(s => s.t < from).at(-1) : null;
  const pts = [...(base ? [{ t: base.t, v: get(base), base: true }] : []), ...inR.map(s => ({ t: s.t, v: get(s) }))];
  let change = null;
  if (pts.length > 1 && pts[0].v > 0) change = pts.at(-1).v / pts[0].v - 1;
  const bestIn = inR.length ? Math.max(...inR.map(get)) : null;
  return {
    pts, change, html: trLineChart(pts, { from, fmt, aria: `${exById(exId).name}: ${METRICS[metric][0]}` }),
    stats: pts.length ? `<div class="stats three" style="margin-top:10px">
      ${stat(base ? 'Davor' : 'Start', fmt(pts[0].v).replace(' ', '&nbsp;'), base ? fmtDate(base.t, { day: '2-digit', month: '2-digit' }) : '')}
      ${stat('Bestwert', bestIn != null ? fmt(bestIn).replace(' ', '&nbsp;') : '–', RANGE_NAME[days])}
      ${stat('Veränderung', change != null ? pgDelta(change) : '–', 'erster → letzter Punkt')}
    </div>` : '',
  };
}

// ============ Trend pro Session (Vorlage) ============
const pctTxt = v => (v > 0.05 ? '+' : v < -0.05 ? '−' : '±') + nf(Math.abs(v), 1) + ' %';
/** Bestes 1RM pro Übung in einem Training. */
function workoutScores(w, bkg = bodyKg()) {
  const m = {};
  for (const e of w.exercises) { const s = sessionStats(e.ex, e.sets, bkg); if (s) m[e.ex] = Math.max(m[e.ex] || 0, s.e1rm); }
  return m;
}
/** Veränderung eines Trainings gegenüber einem Basis-Training in Prozent (Kraft = Ø über gemeinsame Übungen). */
function pctVs(w, base, metric) {
  if (metric === 'volume') { const b = workoutVolume(base); return b ? (workoutVolume(w) / b - 1) * 100 : null; }
  const a = workoutScores(w), b = workoutScores(base);
  const ids = Object.keys(a).filter(id => a[id] > 0 && b[id] > 0);
  return ids.length ? ids.reduce((x, id) => x + a[id] / b[id] - 1, 0) / ids.length * 100 : null;
}
/** Basis = letzte Session vor dem Zeitraum (sonst erste im Zeitraum), dann alle Sessions im Zeitraum. */
function sessionSeries(tplId, days, metric) {
  const ws = state.workouts.filter(w => w.tpl === tplId);
  const from = days ? Date.now() - days * DAY : 0;
  const before = days ? ws.filter(w => w.start < from) : [];
  const inR = ws.filter(w => w.start >= from);
  const base = before.at(-1) || inR[0];
  if (!base) return { pts: [], change: null, base: null, n: 0 };
  const list = [base, ...inR.filter(w => w !== base)];
  const pts = list.map(w => ({ t: w.start, v: pctVs(w, base, metric), base: w === base && before.length > 0 })).filter(p => p.v != null);
  const change = list.length > 1 ? pctVs(list.at(-1), base, metric) : null;
  return { pts, change, base, n: inR.length, from };
}
function trendGrid(tplId, metric, active, action = 'trSessRange') {
  return `<div class="trendgrid">${RANGES.map(([d, l]) => {
    const c = sessionSeries(tplId, d, metric).change;
    const cls = c == null ? '' : pgClass(c / 100);
    return `<button class="trendtile ${d === active ? 'on' : ''}" data-action="${action}" data-tpl="${tplId}" data-val="${d}">
      <span>${l}</span><b class="${cls}">${c == null ? '–' : pctTxt(c)}</b></button>`;
  }).join('')}</div>`;
}
function sessionCard(tplId) {
  const t = state.templates.find(x => x.id === tplId);
  if (!t) return '';
  const metric = ui.sessMetric[tplId] || 'kraft', days = ui.sessRange[tplId] ?? 28, S = sessionSeries(tplId, days, metric);
  const total = state.workouts.filter(w => w.tpl === tplId).length;
  let body = `<div class="seg">${[['kraft', 'Kraft'], ['volume', 'Volumen']].map(([v, l]) =>
      `<button data-action="trSessMetric" data-tpl="${tplId}" data-val="${v}" class="${v === metric ? 'on' : ''}">${l}</button>`).join('')}</div>
     ${trendGrid(tplId, metric, days)}`;
  if (S.pts.length > 1) {
    body += `<div style="margin-top:12px">${trLineChart(S.pts, { from: S.from, fmt: pctTxt, aria: `Trend ${t.name}`, pctMode: true })}</div>
      <div class="stats three" style="margin-top:10px">
        ${stat('Basis', fmtDate(S.base.start, { day: '2-digit', month: '2-digit' }), S.pts[0].base ? 'Session davor' : 'erste Session')}
        ${stat('Sessions', S.n, RANGE_NAME[days])}
        ${stat('Steigerung', S.change != null ? `<span class="${pgClass(S.change / 100)}">${pctTxt(S.change)}</span>` : '–')}
      </div>`;
  } else {
    body += `<div class="empty small">${total < 2 ? 'Ab der 2. Session dieser Vorlage siehst du hier deinen Trend.' : `Für ${RANGE_NAME[days]} gibt es noch keinen Vergleich.`}</div>`;
  }
  return card(`${esc(t.name)}`, 'var(--green)', ico.chart, body);
}

// ============ Ansichten ============
function viewTraining() {
  if (ui.trEx) return viewExercise(ui.trEx);
  if (ui.trTpl) return viewTplEdit();
  if (state.active) return viewActive();
  const top = seg('trView', [['start', 'Training'], ['history', 'Verlauf'], ['progress', 'Fortschritt']], ui.trView);
  const v = ui.trView === 'history' ? viewTrHistory() : ui.trView === 'progress' ? viewTrProgress() : viewTrStart();
  return { ...v, html: top + v.html };
}

function trainingHomeCard() {
  const a = state.active;
  if (a) return card('Training läuft', 'var(--green)', ico.dumbbell,
    `<p class="small" style="margin:0 0 12px"><b>${esc(a.name)}</b> · seit <b data-elapsed>${dur(Date.now() - a.start)}</b></p>
     <button class="btn go" data-action="trResume">Weiter trainieren</button>`);
  const ws = state.workouts, wk = weekStart(new Date()).getTime(), last = ws.at(-1);
  const n = ws.filter(w => w.start >= wk).length;
  let body = `<div class="stats">
      ${stat('Diese Woche', `${n} ${n === 1 ? 'Training' : 'Trainings'}`)}
      ${stat('Letztes Training', last ? relDays(last.start) : '–', last ? esc(last.name) : 'Noch keins')}
    </div>`;
  if (last) {
    const R = rangeData(7);
    body += `<div style="margin-top:12px">${verdictBox(R.strength != null ? rangeVerdict(R, 7) : workoutVerdict(compareWorkout(last)))}</div>`;
  }
  body += `<button class="btn go" data-action="trGo" data-view="start" style="margin-top:14px">Training starten</button>`;
  if (ws.length) body += `<button class="btn sec" data-action="trGo" data-view="progress">Fortschritt ansehen</button>`;
  return card('Training', 'var(--green)', ico.dumbbell, body);
}

function viewTrStart() {
  let h = card('Schnellstart', 'var(--green)', ico.dumbbell,
    `<button class="btn go" data-action="trStart">Leeres Training starten</button>`);
  const tpls = state.templates;
  const lastOf = id => state.workouts.filter(w => w.tpl === id).at(-1);
  const lastTpl = [...state.workouts].reverse().find(w => tpls.some(t => t.id === w.tpl))?.tpl;
  const nextId = lastTpl ? tpls[(tpls.findIndex(t => t.id === lastTpl) + 1) % tpls.length].id : null;
  h += card('Meine Vorlagen', 'var(--text)', ico.list,
    (tpls.length ? `<div class="list">${tpls.map(t => {
      const l = lastOf(t.id);
      return `<div class="li tpl">
        <button class="grow tplbody" data-action="trTplEdit" data-id="${t.id}">
          <b>${esc(t.name)}</b>${t.id === nextId ? ' <span class="tagnew">Als Nächstes</span>' : ''}
          <div class="sub">${t.exercises.map(e => `${e.sets} × ${esc(exById(e.ex).name)}`).join(' · ') || 'Keine Übungen'}</div>
          <div class="sub">${l ? 'Zuletzt ' + relDays(l.start) : 'Noch nie gemacht'}</div>
        </button>
        <button class="btn small go" data-action="trStart" data-tpl="${t.id}">Start</button>
      </div>`;
    }).join('')}</div>` : `<div class="empty small">Noch keine Vorlagen. Lege deine Trainingstage an (z. B. Push, Pull, Beine) oder nimm die Beispiele.</div>`) +
    `<button class="btn sec" data-action="trTplNew" style="margin-top:12px">+ Neue Vorlage</button>` +
    (tpls.length ? '' : `<button class="btn sec" data-action="trExamples">Beispiel-Vorlagen hinzufügen (Push / Pull / Beine)</button>`));
  h += card('Pausen-Timer', 'var(--text)', ico.clock,
    seg('trRest', [[0, 'Aus'], [60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00'], [240, '4:00']], state.trRest) +
    `<p class="sub">Startet automatisch, wenn du einen Satz abhakst.</p>`);
  h += `<label class="btn sec">Trainings aus Datei importieren<input type="file" accept="application/json,.json" data-file="backup" hidden></label>`;
  return { html: h };
}

function viewActive() {
  const a = state.active;
  const doneSets = a.exercises.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  const volume = a.exercises.reduce((n, e) => n + e.sets.filter(s => s.done && s.type !== 'w').reduce((m, s) => m + (s.kg || 0) * (s.reps || 0), 0), 0);
  let h = `<section class="card wk-head">
    <input class="wk-name" data-wname value="${esc(a.name)}" aria-label="Name des Trainings">
    <div class="wk-meta"><span>${ico.clock}${a.editing ? `<b>${fmtDate(a.start)}</b>` : `<b data-elapsed>${dur(Date.now() - a.start)}</b>`}</span><span>${vol(volume)}</span><span>${doneSets} ${doneSets === 1 ? 'Satz' : 'Sätze'}</span></div>
  </section>`;
  if (!a.exercises.length) h += `<div class="empty">Füge deine erste Übung hinzu.</div>`;
  a.exercises.forEach((e, ei) => {
    const ex = exById(e.ex), last = exHistoryFor(e.ex, a.tpl).at(-1), prev = last?.all || [];
    let n = 0;
    h += `<section class="card wk-ex">
      <div class="wk-exhead"><button class="wk-exname" data-action="trExMenu" data-ei="${ei}">${esc(ex.name)}</button>
        <button class="more" data-action="trExMenu" data-ei="${ei}" aria-label="Optionen">•••</button></div>
      <div class="sub">${last ? `Letztes Mal ${relDays(last.t)} · bester Satz <b>${setText(ex, last.best)}</b>` : 'Neue Übung – heute legst du die Basis.'}</div>
      <div class="setrow head"><span>Satz</span><span>Vorher</span><span>${ex.kind === 'bw' ? '+kg' : ex.kind === 'r' ? '' : 'kg'}</span><span>Wdh</span><span></span><span></span></div>
      ${e.sets.map((s, si) => {
        const p = prev[si], label = s.type === 'w' ? 'W' : ++n;
        const d = `data-ei="${ei}" data-si="${si}"`;
        return `<div class="setrow ${s.done ? 'done' : ''}">
          <button class="setno ${s.type === 'w' ? 'w' : ''}" data-action="trSetType" ${d} aria-label="Satzart wechseln">${label}</button>
          <button class="prev" data-action="trFillPrev" ${d} ${p ? '' : 'disabled'}>${p ? setShort(ex, p) : '–'}</button>
          ${ex.kind === 'r' ? '<span class="sub" style="text-align:center">max</span>' : `<input data-wset="${ei}:${si}:kg" inputmode="decimal" value="${s.kg == null ? "" : String(s.kg).replace(".", ",")}" placeholder="${p ? kgv(p.kg) || (ex.kind === 'bw' ? '0' : '') : ''}" aria-label="Gewicht">`}
          <input data-wset="${ei}:${si}:reps" inputmode="numeric" value="${s.reps ?? ''}" placeholder="${p?.reps ?? ''}" aria-label="Wiederholungen">
          <button class="tick" data-action="trTick" ${d} aria-label="${s.done ? 'Satz zurücknehmen' : 'Satz abhaken'}">${ico.check}</button>
          <button class="x" data-action="trDelSet" ${d} aria-label="Satz löschen">×</button>
        </div>`;
      }).join('')}
      <button class="btn sec addset" data-action="trAddSet" data-ei="${ei}">+ Satz hinzufügen</button>
    </section>`;
  });
  h += `<button class="btn" data-action="trPick" data-for="active">+ Übungen hinzufügen</button>
    <button class="btn go" data-action="trFinish">Training beenden</button>
    <button class="btn danger-btn" data-action="trDiscard">${a.editing ? 'Änderungen verwerfen' : 'Training abbrechen'}</button>
    <p class="sub" style="text-align:center;margin:0">Tipp: Auf die Satznummer tippen = Aufwärmsatz (W). Auf „Vorher“ tippen übernimmt die Werte vom letzten Mal.</p>`;
  return { html: h, title: a.editing ? 'Bearbeiten' : 'Training', action: `<button class="btn small go" data-action="trFinish">${a.editing ? 'Speichern' : 'Beenden'}</button>` };
}

function viewTrHistory() {
  if (!state.workouts.length) return { html: `<div class="empty">Noch keine Trainings.<br>Starte dein erstes im Tab <b>Training</b>.</div>` };
  const prs = prCounts();
  let h = '', month = '';
  for (const w of [...state.workouts].reverse()) {
    const m = fmtDate(w.start, { month: 'long', year: 'numeric' });
    if (m !== month) {
      month = m;
      const cnt = state.workouts.filter(x => fmtDate(x.start, { month: 'long', year: 'numeric' }) === m).length;
      h += `<div class="monthhead">${m} <span>${cnt} ${cnt === 1 ? 'Training' : 'Trainings'}</span></div>`;
    }
    h += `<button class="card wcard" data-action="trWorkout" data-id="${w.id}">
      <div class="wtop"><b>${esc(w.name)}</b><span class="sub">${fmtDate(w.start)}</span></div>
      <div class="wk-meta"><span>${ico.clock}${durShort(w.end - w.start)}</span><span>${vol(workoutVolume(w))}</span>${prs[w.id] ? `<span class="pr">${ico.trophy}${prs[w.id]} ${prs[w.id] === 1 ? 'Rekord' : 'Rekorde'}</span>` : ''}</div>
      <div class="wlist">${w.exercises.map(e => {
        const ex = exById(e.ex), s = sessionStats(e.ex, e.sets);
        return `<div><span>${working(e.sets).length} × ${esc(ex.name)}</span><span>${s ? setText(ex, s.best) : ''}</span></div>`;
      }).join('')}</div>
    </button>`;
  }
  return { html: h };
}

function viewTrProgress() {
  const days = ui.trRange;
  let h = '';
  if (!state.workouts.length) return { html: `<div class="empty">Noch keine Trainings.<br>Nach deinem ersten Training siehst du hier Graphen.</div>` };
  // Trend pro Session – jede Vorlage einzeln
  const tplsDone = state.templates.filter(t => state.workouts.some(w => w.tpl === t.id));
  if (tplsDone.length) {
    h += `<div class="monthhead">Trend pro Session <span>Steigerung in %</span></div>`;
    for (const t of tplsDone) h += sessionCard(t.id);
    h += `<p class="sub" style="margin:-4px 4px 0">Kraft = Ø Veränderung des besten Satzes (geschätztes 1RM) aller Übungen gegenüber der Session vor dem Zeitraum. Verglichen wird nur A mit A und B mit B. Volumen = kg × Wdh der ganzen Session.</p>`;
  }

  h += `<div class="monthhead">Gesamt <span>alle Trainings</span></div><section class="card">${seg('trRange', RANGES, days)}</section>`;
  const R = rangeData(days);
  const cmp = (cur, prev, f) => R.b && prev != null && cur != null ? f(cur, prev) : '';
  h += card('Progress', 'var(--green)', ico.chart,
    verdictBox(rangeVerdict(R, days)) +
    `<div class="stats" style="margin-top:14px">
      ${stat('Trainings', R.a.n, cmp(R.a.n, R.b?.n, (c, p) => pgDiff(c - p) + ' zur ' + RANGE_PREV[days]))}
      ${stat('Volumen', kFmt(R.a.volume) + ' kg', cmp(R.a.volume, R.b?.volume, (c, p) => p ? pgDelta(c / p - 1) : ''))}
      ${stat('Sätze', R.a.sets, cmp(R.a.sets, R.b?.sets, (c, p) => p ? pgDelta(c / p - 1) : ''))}
      ${stat('Ø Dauer', R.a.dur ? durShort(R.a.dur) : '–')}
    </div>
    <p class="sub">Kraft = bester Satz pro Übung (geschätztes 1RM) in diesem Zeitraum verglichen mit deinem letzten Stand davor.</p>`);

  // Volumen-Verlauf
  let volHtml;
  if (days && days <= 30) {
    volHtml = trLineChart(R.cur.map(w => ({ t: w.start, v: workoutVolume(w) })), { from: R.from, fmt: kFmt, aria: 'Volumen pro Training' });
  } else {
    const first = days ? R.from : state.workouts[0].start;
    const monthly = (Date.now() - first) / DAY > 26 * 7 && !days;
    const start = monthly ? new Date(new Date(first).getFullYear(), new Date(first).getMonth(), 1) : weekStart(new Date(first));
    const bars = [];
    for (let d = start; d <= new Date(); d = monthly ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : addDays(d, 7)) {
      const end = monthly ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : addDays(d, 7);
      const v = state.workouts.filter(w => w.start >= d && w.start < end).reduce((a, w) => a + workoutVolume(w), 0);
      bars.push({ v, label: monthly ? d.toLocaleDateString('de-DE', { month: 'short' }) : 'KW' + isoWeek(d) });
    }
    volHtml = trBarChart(bars, { fmt: kFmt, aria: `Volumen pro ${monthly ? 'Monat' : 'Woche'}` });
  }
  h += card(days && days <= 30 ? 'Volumen pro Training' : 'Volumen pro ' + (!days && (Date.now() - state.workouts[0].start) / DAY > 26 * 7 ? 'Monat' : 'Woche'), 'var(--text)', ico.chart,
    volHtml + `<p class="sub">Volumen = Gewicht × Wiederholungen aller Arbeitssätze.</p>`);

  // Einzelne Übung
  const freq = {};
  for (const w of state.workouts) for (const e of w.exercises) if (working(e.sets).length) freq[e.ex] = (freq[e.ex] || 0) + 1;
  const ids = Object.keys(freq).sort((a, b) => freq[b] - freq[a]);
  if (ids.length) {
    if (!freq[ui.trChartEx]) ui.trChartEx = R.rows[0]?.id || ids[0];
    const ex = exById(ui.trChartEx), metric = metricFor(ex), C = exChart(ex.id, days, metric);
    h += card('Übung im Detail', 'var(--text)', ico.chart,
      `<select data-trchart aria-label="Übung wählen">${ids.map(id => `<option value="${id}" ${id === ex.id ? 'selected' : ''}>${esc(exById(id).name)} (${freq[id]}×)</option>`).join('')}</select>
       <div style="margin-top:10px">${seg('trMetric', Object.entries(METRICS).map(([k, m]) => [k, m[0]]), metric)}</div>
       <div style="margin-top:12px">${C.html}</div>${C.stats}
       <p class="sub">${METRICS[metric][3]}${ex.kind === 'bw' && metric === 'e1rm' ? ' (inkl. Körpergewicht)' : ''}.</p>
       <button class="btn sec" data-action="trOpenEx" data-id="${ex.id}" style="margin-top:10px">Rekorde & Verlauf</button>`);
  }

  // Alle Übungen im Zeitraum
  if (R.rows.length) {
    h += card(`Alle Übungen – ${RANGE_NAME[days]}`, 'var(--text)', ico.list, `<div class="list">${R.rows.map(r => `
      <button class="li exrow" data-action="trOpenEx" data-id="${r.id}">
        <div class="grow"><b>${esc(r.ex.name)}</b>
          <div class="sub">${r.base ? `${setText(r.ex, r.base.best)} → <b>${setText(r.ex, r.best.best)}</b>` : `${r.sessions}× · bester Satz ${setText(r.ex, r.best.best)}`}</div></div>
        <div>${r.change != null ? pgDelta(r.change) : '<span class="tagnew">neu</span>'}</div>
      </button>`).join('')}</div>`);
  }
  return { html: h };
}

function viewExercise(id) {
  const ex = exById(id), h0 = exHistory(id), metric = metricFor(ex);
  const back = `<button class="btn small sec" data-action="trBack">‹ Zurück</button>`;
  const head = `<section class="card"><div class="exhead">${esc(ex.name)}</div><div class="sub">${ex.cat}${ex.kind === 'bw' ? ' · Körpergewicht' : ex.kind === 'r' ? ' · nur Wiederholungen' : ''}</div>`;
  if (!h0.length) return { title: 'Übung', action: back, html: head + `<div class="empty">Diese Übung hast du noch nicht gemacht.</div></section>` };
  const C = exChart(id, ui.trRange, metric);
  let h = head + `<div style="margin-top:12px">${seg('trRange', RANGES, ui.trRange)}</div>
    <div style="margin-top:10px">${seg('trMetric', Object.entries(METRICS).map(([k, m]) => [k, m[0]]), metric)}</div>
    <div style="margin-top:12px">${C.html}</div>${C.stats}
    <p class="sub">${METRICS[metric][3]}.</p></section>`;
  const best = k => h0.reduce((a, s) => s[k] > a[k] ? s : a);
  const b1 = best('e1rm'), bk = best('maxKg'), bv = best('volume'), br = best('reps');
  h += card('Rekorde', 'var(--gold)', ico.trophy, `<div class="stats">
    ${ex.kind === 'w' ? stat('1RM (geschätzt)', nf(b1.e1rm, 1) + ' kg', fmtDate(b1.t)) : ''}
    ${stat('Max. Gewicht', kgv(bk.maxKg) ? kgv(bk.maxKg) + ' kg' : '–', bk.maxKg ? fmtDate(bk.t) : '')}
    ${stat('Max. Volumen', vol(bv.volume), fmtDate(bv.t))}
    ${stat('Max. Wdh', br.reps, fmtDate(br.t))}
  </div><p class="small">Bester Satz: <b>${setText(ex, b1.best)}</b> · ${h0.length}× trainiert</p>`);
  h += card('Verlauf', 'var(--text)', ico.list, `<div class="list">${[...h0].reverse().map((s, i, arr) => {
    const older = arr[i + 1], ch = older && older.e1rm ? s.e1rm / older.e1rm - 1 : null;
    return `<div class="li"><div class="grow"><b>${fmtDate(s.t)}</b> <span class="sub">${esc(s.w.name)}</span>
      <div class="sub">${s.all.filter(x => x.reps > 0).map(x => (x.type === 'w' ? 'W: ' : '') + setShort(ex, x)).join(' · ')}</div></div>
      <div style="text-align:right">${ch != null ? pgDelta(ch) : ''}</div></div>`;
  }).join('')}</div>`);
  return { html: h, title: 'Übung', action: back };
}

function viewTplEdit() {
  const t = ui.trTpl;
  let h = `<section class="card"><label class="f" style="margin:0">Name der Vorlage<input data-tplname value="${esc(t.name)}" placeholder="z. B. Push, Oberkörper A …"></label></section>`;
  h += card('Übungen', 'var(--text)', ico.list, t.exercises.length ? `<div class="list">${t.exercises.map((e, i) => `
    <div class="li"><div class="grow"><b>${esc(exById(e.ex).name)}</b><div class="sub">${exById(e.ex).cat}</div></div>
      <div class="stepper"><button data-action="trTplSets" data-i="${i}" data-d="-1" aria-label="Weniger Sätze">−</button><span>${e.sets}</span><button data-action="trTplSets" data-i="${i}" data-d="1" aria-label="Mehr Sätze">+</button></div>
      <button class="x" data-action="trTplMove" data-i="${i}" data-d="-1" aria-label="Nach oben" ${i ? '' : 'disabled'}>↑</button>
      <button class="x" data-action="trTplMove" data-i="${i}" data-d="1" aria-label="Nach unten" ${i < t.exercises.length - 1 ? '' : 'disabled'}>↓</button>
      <button class="x" data-action="trTplDel" data-i="${i}" aria-label="Entfernen">×</button>
    </div>`).join('')}</div><p class="sub">Zahl = Anzahl Sätze</p>` : `<div class="empty small">Noch keine Übungen.</div>`);
  h += `<button class="btn sec" data-action="trPick" data-for="tpl">+ Übungen hinzufügen</button>
    <button class="btn" data-action="trTplSave">Vorlage speichern</button>
    ${t.id ? `<button class="btn go" data-action="trTplSaveStart">Speichern & Training starten</button>
    <button class="btn danger-btn" data-action="trTplDelete">Vorlage löschen</button>` : ''}
    <button class="btn danger-btn" data-action="trTplCancel" style="color:var(--muted)">Abbrechen</button>`;
  return { html: h, title: t.id ? 'Vorlage' : 'Neue Vorlage' };
}

// ============ Dialoge ============
function openPicker(forWhat, preselect = []) {
  ui.pickFor = forWhat;
  const multi = !forWhat.startsWith('replace');
  const exs = allEx();
  const recent = [...new Set(state.workouts.slice(-8).reverse().flatMap(w => w.exercises.map(e => e.ex)))].slice(0, 8);
  const item = e => `<label class="pick" data-name="${esc(e.name.toLowerCase())}"><input type="${multi ? 'checkbox' : 'radio'}" name="ex" value="${e.id}" ${preselect.includes(e.id) ? 'checked' : ''}>
    <span>${esc(e.name)}${e.kind === 'bw' ? ' <i>Körpergewicht</i>' : e.kind === 'r' ? ' <i>nur Wdh</i>' : ''}</span></label>`;
  const groups = [
    ...(recent.length ? [['Zuletzt gemacht', recent.map(exById)]] : []),
    ...EX_CATS.map(c => [c, exs.filter(e => e.cat === c).sort((a, b) => a.name.localeCompare(b.name, 'de'))]),
  ].filter(([, l]) => l.length);
  openDialog(`<form data-form="trPick" autocomplete="off" class="picker">
    <h3>${multi ? 'Übungen hinzufügen' : 'Übung ersetzen'}</h3>
    <input type="search" data-exsearch placeholder="Übung suchen …" aria-label="Übung suchen">
    <div class="picklist">${groups.map(([c, l]) => `<div class="pickcat">${c}</div>${l.map(item).join('')}`).join('')}</div>
    <div class="pickfoot">
      <button class="btn">${multi ? 'Hinzufügen' : 'Ersetzen'}</button>
      <div class="row"><button type="button" class="btn sec" data-action="trNewEx">+ Eigene Übung</button><button type="button" class="btn sec" data-action="close">Abbrechen</button></div>
    </div>
  </form>`);
}

function showSummary(w, fresh) {
  const c = compareWorkout(w), prevV = c.prevW ? workoutVolume(c.prevW) : null, v = workoutVolume(w);
  openDialog(`<h3>${fresh ? 'Training beendet 💪' : esc(w.name)}</h3>
    ${fresh ? `<p class="sub" style="margin:-8px 0 12px">${esc(w.name)} · ${fmtDate(w.start)}</p>` : ''}
    ${verdictBox(workoutVerdict(c))}
    ${w.tpl && state.workouts.filter(x => x.tpl === w.tpl).length > 1 ? `<p class="sub" style="margin:12px 0 0"><b>Trend dieser Session</b> (Kraft):</p>${trendGrid(w.tpl, 'kraft', -1, 'trSessGo')}` : ''}
    <div class="stats" style="margin:14px 0 4px">
      ${stat('Dauer', durShort(w.end - w.start))}
      ${stat('Volumen', vol(v), prevV ? pgDelta(v / prevV - 1) + ' zum letzten Mal' : '')}
      ${stat('Sätze', workoutSets(w))}
      ${stat('Rekorde', c.prs ? `🏆 ${c.prs}` : '0')}
    </div>
    <div class="list sumlist">${c.rows.map(r => `<div class="li"><div class="grow"><b>${esc(r.ex.name)}</b>
        ${r.prs.length ? `<span class="prbadge">🏆 ${r.prs.join(', ')}</span>` : ''}
        <div class="sub">${r.prev ? `Letztes Mal: ${setText(r.ex, r.prev.best)} → heute: <b>${setText(r.ex, r.cur.best)}</b>` : `Heute: <b>${setText(r.ex, r.cur.best)}</b> · erstes Mal`}</div></div>
        <div>${r.change != null ? pgDelta(r.change) : '<span class="tagnew">neu</span>'}</div></div>`).join('')}</div>
    <p class="sub">Vergleich: bester Satz (geschätztes 1RM) gegenüber dem letzten Mal in derselben Vorlage bzw. Rotation (sonst dem letzten Mal überhaupt).</p>
    <div style="height:8px"></div>
    <button class="btn go" data-action="trGo" data-view="progress">Fortschritt-Graphen ansehen</button>
    ${w.tpl && state.templates.some(t => t.id === w.tpl)
      ? `<button class="btn sec" data-action="trSaveTpl" data-id="${w.id}" data-update="1">Vorlage mit diesem Training aktualisieren</button>`
      : `<button class="btn sec" data-action="trSaveTpl" data-id="${w.id}">Als Vorlage speichern</button>`}
    ${fresh ? '' : `<button class="btn sec" data-action="trEditWorkout" data-id="${w.id}">Training bearbeiten</button>
      <button class="btn sec" data-action="trRepeat" data-id="${w.id}">Nochmal machen</button>
      <button class="btn danger-btn" data-action="trDelWorkout" data-id="${w.id}">Training löschen</button>`}
    <button class="btn sec" data-action="close">${fresh ? 'Fertig' : 'Schließen'}</button>`);
}

function workoutDetail(w) {
  const rows = w.exercises.map(e => {
    const ex = exById(e.ex);
    let n = 0;
    return `<div class="li"><div class="grow"><b>${esc(ex.name)}</b>${e.sets.map(s => `<div class="sub">${s.type === 'w' ? 'W' : ++n}. ${setText(ex, s)}</div>`).join('')}</div></div>`;
  }).join('');
  return `<div class="list">${rows}</div>`;
}

// ============ Aktives Training ============
const defaultName = () => { const h = new Date().getHours(); return h < 11 ? 'Morgentraining' : h < 17 ? 'Mittagstraining' : 'Abendtraining'; };
const newSet = () => ({ kg: null, reps: null, done: false, type: 'n' });
const newEntry = (exId, n) => ({ id: uid(), ex: exId, sets: Array.from({ length: n ?? lastSetCount(exId) }, newSet) });

function startWorkout(name, tpl, exercises) {
  if (state.active && !confirm('Es läuft schon ein Training. Dieses verwerfen und neu starten?')) return;
  state.active = { id: uid(), name: name || defaultName(), tpl: tpl || null, start: Date.now(), exercises: exercises.map(([ex, n]) => newEntry(ex, n)) };
  ui.trEx = ui.trTpl = null; ui.rest = null; ui.tab = 'training';
  closeDialog(); save(); render(); scrollTo(0, 0);
  if (!exercises.length) openPicker('active');
}
const getSet = el => {
  const e = state.active?.exercises[+el.dataset.ei];
  return [e, e?.sets[+el.dataset.si], +el.dataset.si];
};
const prevSet = (e, si) => exHistoryFor(e.ex, state.active?.tpl).at(-1)?.all[si];

// Pausen-Timer & Live-Leiste
let actx;
function unlockAudio() {
  try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch {}
}
function beep() {
  if (!actx) return;
  try {
    [0, 0.22, 0.44].forEach(d => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + d;
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.18);
    });
  } catch {}
}
function startRest() {
  const sec = state.trRest;
  if (!sec) return;
  ui.rest = { end: Date.now() + sec * 1000, total: sec * 1000 };
}

let liveMode = '';
function updateLive() {
  let bar = $('#livebar');
  if (!bar) { bar = Object.assign(document.createElement('div'), { id: 'livebar' }); document.body.append(bar); }
  const a = state.active, now = Date.now();
  const resting = a && ui.rest && ui.rest.end > now;
  const away = a && (ui.tab !== 'training' || ui.trEx || ui.trTpl);
  const mode = resting ? 'rest' : away ? 'away' : '';
  if (mode !== liveMode) {
    liveMode = mode;
    bar.innerHTML = mode === 'rest'
      ? `<div class="live rest"><i class="fill"></i><span class="lbl">Pause <b data-rest></b></span>
          <button data-action="trRestAdj" data-d="-15">−15</button><button data-action="trRestAdj" data-d="15">+15</button><button data-action="trRestSkip">Weiter</button></div>`
      : mode === 'away'
        ? `<button class="live" data-action="trResume"><span class="lbl">${ico.dumbbell}<span data-livename></span></span><b data-elapsed></b><span class="go">Fortsetzen ›</span></button>`
        : '';
    document.body.classList.toggle('has-live', !!mode);
  }
  if (mode === 'rest') {
    const left = ui.rest.end - now;
    bar.querySelector('[data-rest]').textContent = dur(left + 999);
    bar.querySelector('.fill').style.width = Math.max(0, left / ui.rest.total * 100) + '%';
  }
  if (mode === 'away') bar.querySelector('[data-livename]').textContent = a.name;
  if (a && !a.editing) document.querySelectorAll('[data-elapsed]').forEach(el => { el.textContent = dur(now - a.start); });
}
setInterval(() => {
  if (ui.rest && ui.rest.end <= Date.now()) {
    ui.rest = null;
    beep(); navigator.vibrate?.([200, 100, 200]);
    toast('Pause vorbei – nächster Satz! 💪');
  }
  updateLive();
}, 1000);

// ============ Aktionen ============
const _tab = actions.tab, _seg = actions.seg;
Object.assign(actions, {
  tab(el) { if (el.dataset.tab === 'training') ui.trEx = null; _tab(el); },
  seg(el) {
    if (el.dataset.name === 'trRest') { state.trRest = +el.dataset.val; save(); render(); return; }
    if (el.dataset.name === 'trView') ui.trEx = null;
    _seg(el);
  },
  trGo(el) { closeDialog(); ui.tab = 'training'; ui.trEx = ui.trTpl = null; ui.trView = el.dataset.view || 'start'; render(); scrollTo(0, 0); },
  trSessRange(el) { ui.sessRange[el.dataset.tpl] = +el.dataset.val; render(); },
  trSessMetric(el) { ui.sessMetric[el.dataset.tpl] = el.dataset.val; render(); },
  trSessGo(el) {
    closeDialog(); ui.sessRange[el.dataset.tpl] = +el.dataset.val; ui.sessMetric[el.dataset.tpl] = 'kraft'; ui.tab = 'training'; ui.trView = 'progress'; ui.trEx = ui.trTpl = null; render();
    const c = document.querySelector(`[data-action=trSessRange][data-tpl="${el.dataset.tpl}"]`);
    c ? c.closest('.card').scrollIntoView({ block: 'start' }) : scrollTo(0, 0);
  },
  trResume() { ui.tab = 'training'; ui.trEx = ui.trTpl = null; render(); scrollTo(0, 0); },
  trStart(el) {
    const t = el.dataset.tpl && state.templates.find(x => x.id === el.dataset.tpl);
    startWorkout(t?.name, t?.id, t ? t.exercises.map(e => [e.ex, e.sets]) : []);
  },
  trRepeat(el) {
    const w = state.workouts.find(x => x.id === el.dataset.id);
    if (w) startWorkout(w.name, w.tpl, w.exercises.map(e => [e.ex, e.sets.length]));
  },
  trPick(el) { openPicker(el.dataset.for); },
  trNewEx() {
    openDialog(`<form data-form="trNewEx" autocomplete="off">
      <h3>Eigene Übung</h3>
      <label class="f">Name<input name="name" required placeholder="z. B. Schrägbank an der Multipresse"></label>
      <label class="f">Muskelgruppe<select name="cat">${EX_CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
      <label class="f">Art<select name="kind"><option value="w">Gewicht + Wiederholungen</option><option value="bw">Körpergewicht (+ Zusatzgewicht)</option><option value="r">Nur Wiederholungen (z. B. Maschine auf max)</option></select></label>
      <button class="btn">Speichern</button>
      <button type="button" class="btn sec" data-action="trPick" data-for="${ui.pickFor || 'active'}">Zurück</button>
    </form>`);
  },
  trExMenu(el) {
    const ei = +el.dataset.ei, e = state.active.exercises[ei];
    openDialog(`<h3>${esc(exById(e.ex).name)}</h3>
      <button class="btn sec" data-action="trOpenEx" data-id="${e.ex}">Rekorde & Verlauf</button>
      <button class="btn sec" data-action="trExMove" data-ei="${ei}" data-d="-1" ${ei ? '' : 'disabled'}>Nach oben</button>
      <button class="btn sec" data-action="trExMove" data-ei="${ei}" data-d="1" ${ei < state.active.exercises.length - 1 ? '' : 'disabled'}>Nach unten</button>
      <button class="btn sec" data-action="trPick" data-for="replace:${ei}">Übung ersetzen</button>
      <button class="btn danger-btn" data-action="trExDel" data-ei="${ei}">Übung entfernen</button>
      <button class="btn sec" data-action="close">Abbrechen</button>`);
  },
  trExMove(el) {
    const l = state.active.exercises, i = +el.dataset.ei, j = i + +el.dataset.d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    save(); closeDialog(); render();
  },
  trExDel(el) {
    const l = state.active.exercises, i = +el.dataset.ei;
    if (l[i].sets.some(s => s.done) && !confirm('Übung mit abgehakten Sätzen entfernen?')) return;
    l.splice(i, 1);
    save(); closeDialog(); render();
  },
  trAddSet(el) {
    const e = state.active.exercises[+el.dataset.ei], last = e.sets.at(-1);
    e.sets.push({ ...newSet(), kg: last?.kg ?? null, reps: last?.reps ?? null });
    save(); render();
  },
  trDelSet(el) {
    const [e, , si] = getSet(el);
    e.sets.splice(si, 1);
    save(); render();
  },
  trSetType(el) {
    const [, s] = getSet(el);
    s.type = s.type === 'w' ? 'n' : 'w';
    save(); render();
  },
  trFillPrev(el) {
    const [e, s, si] = getSet(el), p = prevSet(e, si);
    if (!p) return;
    s.kg = p.kg; s.reps = p.reps;
    save(); render();
  },
  trTick(el) {
    const [e, s, si] = getSet(el);
    if (!s) return;
    if (s.done) { s.done = false; save(); render(); return; }
    const ex = exById(e.ex), p = prevSet(e, si);
    if (s.kg == null && p) s.kg = p.kg;
    if (!s.reps && p?.reps) s.reps = p.reps;
    if (!s.reps) return toast('Bitte Wiederholungen eintragen');
    if (ex.kind === 'w' && !s.kg) return toast('Bitte Gewicht eintragen');
    unlockAudio();
    // Rekord? (gegen alle früheren Einheiten und die anderen Sätze heute)
    if (s.type !== 'w') {
      const bkg = bodyKg(), score = x => ex.kind === 'r' ? x.reps : e1rm((x.kg || 0) + (ex.kind === 'bw' ? bkg : 0), x.reps);
      const best = Math.max(0, ...exHistory(e.ex).map(h => h.e1rm), ...working(e.sets.filter(x => x.done)).map(score));
      if (best > 0 && score(s) > best + 0.01) setTimeout(() => toast(`🏆 Neuer Rekord: ${exById(e.ex).name} ${setText(ex, s)}`), 50);
    }
    s.done = true;
    if (!state.active.editing) startRest();
    save(); render();
  },
  trRestAdj(el) {
    if (!ui.rest) return;
    ui.rest.end += +el.dataset.d * 1000;
    ui.rest.total = Math.max(ui.rest.total, ui.rest.end - Date.now());
    updateLive();
  },
  trRestSkip() { ui.rest = null; updateLive(); },
  trDiscard() {
    if (!confirm(state.active?.editing ? 'Änderungen verwerfen? Das gespeicherte Training bleibt wie vorher.' : 'Training abbrechen? Alle Eingaben dieses Trainings gehen verloren.')) return;
    state.active = null; ui.rest = null;
    save(); render(); toast('Training verworfen');
  },
  trFinish() {
    const a = state.active;
    const exercises = a.exercises.map(e => ({ ex: e.ex, sets: e.sets.filter(s => s.done && s.reps > 0).map(({ kg, reps, type }) => ({ kg: kg || 0, reps, type })) })).filter(e => e.sets.length);
    if (!exercises.length) {
      if (confirm('Du hast noch keinen Satz abgehakt (✓). Training ohne Speichern beenden?')) { state.active = null; ui.rest = null; save(); render(); }
      return;
    }
    const open = a.exercises.reduce((n, e) => n + e.sets.filter(s => !s.done).length, 0);
    if (!confirm(open ? `${open} nicht abgehakte ${open === 1 ? 'Satz wird' : 'Sätze werden'} nicht gespeichert. ${a.editing ? 'Änderungen speichern' : 'Training beenden'}?` : a.editing ? 'Änderungen speichern?' : 'Training beenden und speichern?')) return;
    const w = { id: a.id, name: a.name.trim() || defaultName(), tpl: a.tpl, start: a.start, end: a.editing ? a.end : Date.now(), exercises };
    state.workouts = state.workouts.filter(x => x.id !== w.id);
    state.workouts.push(w);
    state.workouts.sort((x, y) => x.start - y.start);
    state.active = null; ui.rest = null;
    save(); render(); scrollTo(0, 0);
    showSummary(w, !a.editing);
    if (a.editing) toast('Training aktualisiert ✓');
  },
  trEditWorkout(el) {
    const w = state.workouts.find(x => x.id === el.dataset.id);
    if (!w) return;
    if (state.active) return toast('Beende zuerst das laufende Training');
    state.active = { ...JSON.parse(JSON.stringify(w)), editing: true,
      exercises: w.exercises.map(e => ({ id: uid(), ex: e.ex, sets: e.sets.map(s => ({ ...s, done: true })) })) };
    ui.rest = null; ui.trEx = ui.trTpl = null; ui.tab = 'training';
    closeDialog(); save(); render(); scrollTo(0, 0);
  },
  trWorkout(el) {
    const w = state.workouts.find(x => x.id === el.dataset.id);
    if (!w) return;
    showSummary(w, false);
    dlg.querySelector('.sumlist').insertAdjacentHTML('afterend', `<details class="sets-detail"><summary>Alle Sätze anzeigen</summary>${workoutDetail(w)}</details>`);
  },
  trDelWorkout(el) {
    if (!confirm('Dieses Training endgültig löschen?')) return;
    state.workouts = state.workouts.filter(w => w.id !== el.dataset.id);
    save(); closeDialog(); render(); toast('Training gelöscht');
  },
  trSaveTpl(el) {
    const w = state.workouts.find(x => x.id === el.dataset.id);
    if (!w) return;
    const exercises = w.exercises.map(e => ({ ex: e.ex, sets: e.sets.length }));
    if (el.dataset.update) {
      const t = state.templates.find(x => x.id === w.tpl);
      t.exercises = exercises;
    } else {
      const t = { id: uid(), name: w.name, exercises };
      state.templates.push(t);
      w.tpl = t.id;
    }
    save(); closeDialog(); render(); toast(el.dataset.update ? 'Vorlage aktualisiert ✓' : 'Als Vorlage gespeichert ✓');
  },
  trOpenEx(el) { closeDialog(); ui.trEx = el.dataset.id; ui.trMetric = null; ui.tab = 'training'; render(); scrollTo(0, 0); },
  trBack() { ui.trEx = null; render(); scrollTo(0, 0); },
  trExamples() {
    for (const [name, ex] of EXAMPLE_TEMPLATES) state.templates.push({ id: uid(), name, exercises: ex.map(([e, n]) => ({ ex: e, sets: n })) });
    save(); render(); toast('Beispiel-Vorlagen hinzugefügt ✓');
  },
  trTplNew() { ui.trTpl = { id: null, name: '', exercises: [] }; render(); scrollTo(0, 0); },
  trTplEdit(el) {
    const t = state.templates.find(x => x.id === el.dataset.id);
    if (t) { ui.trTpl = JSON.parse(JSON.stringify(t)); render(); scrollTo(0, 0); }
  },
  trTplSets(el) {
    const e = ui.trTpl.exercises[+el.dataset.i];
    e.sets = Math.min(12, Math.max(1, e.sets + +el.dataset.d));
    render();
  },
  trTplMove(el) {
    const l = ui.trTpl.exercises, i = +el.dataset.i, j = i + (+el.dataset.d || -1);
    if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]];
    render();
  },
  trTplDel(el) { ui.trTpl.exercises.splice(+el.dataset.i, 1); render(); },
  trTplSave() { return saveTpl(); },
  trTplSaveStart() {
    const t = saveTpl();
    if (t) startWorkout(t.name, t.id, t.exercises.map(e => [e.ex, e.sets]));
  },
  trTplDelete() {
    if (!confirm('Vorlage löschen? Deine bisherigen Trainings bleiben erhalten.')) return;
    state.templates = state.templates.filter(t => t.id !== ui.trTpl.id);
    ui.trTpl = null; save(); render();
  },
  trTplCancel() { ui.trTpl = null; render(); },
});

function saveTpl() {
  const t = ui.trTpl;
  t.name = t.name.trim();
  if (!t.name) { toast('Bitte einen Namen eingeben'); return null; }
  if (!t.exercises.length) { toast('Bitte mindestens eine Übung hinzufügen'); return null; }
  if (t.id) state.templates = state.templates.map(x => x.id === t.id ? t : x);
  else { t.id = uid(); state.templates.push(t); }
  ui.trTpl = null; ui.trView = 'start';
  save(); render(); scrollTo(0, 0); toast('Vorlage gespeichert ✓');
  return t;
}

Object.assign(forms, {
  trPick(f) {
    const ids = [...f.querySelectorAll('input[name=ex]:checked')].map(i => i.value);
    if (!ids.length) return toast('Bitte eine Übung auswählen');
    const to = ui.pickFor || 'active';
    if (to === 'tpl' && ui.trTpl) {
      for (const id of ids) ui.trTpl.exercises.push({ ex: id, sets: Math.min(lastSetCount(id), 6) });
    } else if (to.startsWith('replace:') && state.active) {
      const e = state.active.exercises[+to.split(':')[1]];
      if (e) { e.ex = ids[0]; e.sets = e.sets.map(newSet); }
    } else if (state.active) {
      for (const id of ids) state.active.exercises.push(newEntry(id));
    }
    save(); closeDialog(); render();
    if (to === 'active') scrollTo(0, document.body.scrollHeight);
  },
  trNewEx(f) {
    const name = f.name.value.trim();
    if (!name) return toast('Bitte einen Namen eingeben');
    const e = { id: 'c' + uid(), name, cat: f.cat.value, kind: f.kind.value };
    state.customEx.push(e);
    save();
    openPicker(ui.pickFor || 'active', [e.id]);
    toast('Übung angelegt ✓');
  },
});

// ============ Eingaben ============
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.wset && state.active) {
    const [ei, si, f] = t.dataset.wset.split(':');
    const s = state.active.exercises[+ei]?.sets[+si];
    if (!s) return;
    const v = num(t.value);
    s[f] = v == null ? null : f === 'reps' ? Math.max(0, Math.round(v)) : Math.max(0, v);
    save();
  }
  if ('wname' in t.dataset && state.active) { state.active.name = t.value; save(); }
  if ('tplname' in t.dataset && ui.trTpl) ui.trTpl.name = t.value;
  if ('exsearch' in t.dataset) {
    const q = t.value.trim().toLowerCase();
    let head = null, any = false;
    const flush = () => { if (head) head.hidden = !any; };
    for (const el of dlg.querySelector('.picklist').children) {
      if (el.classList.contains('pickcat')) { flush(); head = el; any = false; continue; }
      const show = !q || el.dataset.name.includes(q);
      el.hidden = !show; any ||= show;
    }
    flush();
  }
});
document.addEventListener('change', e => {
  if ('trchart' in e.target.dataset) { ui.trChartEx = e.target.value; ui.trMetric = null; render(); }
});
// Enter im Satzfeld springt zum nächsten Feld statt zu nichts
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.dataset.wset) return;
  e.preventDefault();
  const all = [...document.querySelectorAll('[data-wset]')], i = all.indexOf(e.target);
  (all[i + 1] || e.target).focus();
});

// ============ Trainings-Import (fügt hinzu, ersetzt nichts) ============
function importTraining(data) {
  const upsert = (list, items) => {
    let added = 0;
    for (const it of items || []) {
      const i = list.findIndex(x => x.id === it.id);
      if (i < 0) { list.push(it); added++; } else list[i] = it;
    }
    return added;
  };
  const n = (data.workouts || []).length, t = (data.templates || []).length;
  if (!confirm(`${n} Trainings und ${t} Vorlagen übernehmen? Gleiche Einträge aus einem früheren Import werden aktualisiert, deine anderen Daten bleiben erhalten.`)) return;
  const drop = new Set(data.removeTemplates || []);
  state.templates = state.templates.filter(x => !drop.has(x.id));
  const dropW = new Set(data.removeWorkouts || []);
  state.workouts = state.workouts.filter(x => !dropW.has(x.id));
  upsert(state.customEx, data.customEx);
  upsert(state.templates, data.templates);
  upsert(state.workouts, data.workouts);
  // Reihenfolge der importierten Vorlagen übernehmen (wichtig für die Rotation)
  const order = (data.templates || []).map(x => x.id);
  state.templates.sort((a, b) => (order.includes(a.id) ? order.indexOf(a.id) : 99) - (order.includes(b.id) ? order.indexOf(b.id) : 99));
  state.workouts.sort((a, b) => a.start - b.start);
  ui.tab = 'training'; ui.trView = 'start'; ui.trEx = ui.trTpl = null;
  save(); render(); scrollTo(0, 0);
  toast('Importiert ✓');
}

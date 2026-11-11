/**
 * Renders the Apple Wallet pass images into server/wallet-assets/:
 *   icon(@2x,@3x).png, logo(@2x,@3x).png, strip-<target>-<stamps>(@2x,@3x).png
 *
 * Usage: node scripts/wallet-assets.cjs [target=10]
 * Needs Playwright with Chromium (dev only). Re-run after changing "stamps per reward".
 */
const { chromium } = require('playwright');
const { mkdirSync, readFileSync } = require('fs');
const { join } = require('path');

const root = join(__dirname, '..');
const out = join(root, 'server', 'wallet-assets');
const target = Number(process.argv[2] ?? 10);
const anton = readFileSync(join(root, 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2')).toString('base64');

const B = [[27, 37], [23, 52], [28, 67]];
const S = [[71, 35, 25], [77, 51, 80], [70, 67, 140]];
const BL = [[44, 23], [56, 21], [50, 32]];
const G = [[42, 46, 20, 0], [50, 44, -15, 1], [57, 48, 40, 2], [45, 54, -30, 2], [53, 55, 10, 0], [60, 57, 60, 1], [41, 62, 35, 1], [49, 64, -20, 2], [56, 66, 15, 0], [46, 73, 50, 0], [54, 75, -40, 1], [38, 54, 70, 2]];
const GC = ['#c9944f', '#e0b877', '#a9743a'];
const C = [[36, 44, 30], [63, 42, -40], [61, 72, 20], [39, 76, -25], [50, 82, 5]];

const defs = `<defs>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f1e8f7"/><stop offset="1" stop-color="#cbb7dc"/></linearGradient>
<radialGradient id="acai" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#8f52b8"/><stop offset=".5" stop-color="#5f2c88"/><stop offset="1" stop-color="#35164f"/></radialGradient>
<radialGradient id="berry" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#5b62b5"/><stop offset="1" stop-color="#23234f"/></radialGradient>
<radialGradient id="straw" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#ffd3cf"/><stop offset=".45" stop-color="#f2696f"/><stop offset="1" stop-color="#d2303f"/></radialGradient>
<radialGradient id="shine" cx="32%" cy="24%" r="45%"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>`;

const bowl = (rot = 0) =>
  `<g transform="rotate(${rot} 50 50)"><circle cx="50" cy="50" r="48" fill="url(#rim)"/><circle cx="50" cy="50" r="42.5" fill="#2a1140" opacity=".55"/><circle cx="50" cy="50.6" r="41" fill="url(#acai)"/>` +
  G.map(([x, y, r, c]) => `<rect x="${x - 3.2}" y="${y - 2.2}" width="6.4" height="4.4" rx="1.6" fill="${GC[c]}" transform="rotate(${r} ${x} ${y})"/>`).join('') +
  C.map(([x, y, r]) => `<rect x="${x - 2.6}" y="${y - 0.7}" width="5.2" height="1.4" rx=".7" fill="#fffdf7" transform="rotate(${r} ${x} ${y})"/>`).join('') +
  B.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f8e7a8" stroke="#e2c56c" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="3" fill="#efd688"/>`).join('') +
  S.map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -8.5C5 -8.5 7.5 -4.5 6.5 .5C5.6 5 2.6 8.5 0 8.5C-2.6 8.5 -5.6 5 -6.5 .5C-7.5 -4.5 -5 -8.5 0 -8.5Z" fill="url(#straw)" stroke="#c22a3a" stroke-width=".7"/><path d="M0 -4.5C1.6 -2 1.6 2.5 0 5C-1.6 2.5 -1.6 -2 0 -4.5Z" fill="#fff1ee" opacity=".85"/></g>`).join('') +
  BL.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.2" fill="url(#berry)"/><circle cx="${x - 1.7}" cy="${y - 1.8}" r="1" fill="#fff" opacity=".45"/>`).join('') +
  `<circle cx="50" cy="50" r="48" fill="url(#shine)"/></g>`;

const gift = `<g fill="none" stroke="#e8d3a6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(38 38)"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></g>`;

function strip(stamps) {
  const perRow = Math.ceil(target / 2);
  const size = 46;
  const gapX = (375 - 2 * 20 - perRow * size) / (perRow - 1);
  const rowY = [12, 65];
  let cells = '';
  for (let i = 0; i < target; i++) {
    const row = i < perRow ? 0 : 1;
    const col = row ? i - perRow : i;
    const x = 20 + col * (size + gapX);
    const y = rowY[row];
    const reward = i === target - 1;
    const filled = i < stamps;
    cells += `<g transform="translate(${x} ${y}) scale(${size / 100})">`;
    if (filled) cells += `<circle cx="50" cy="50" r="50" fill="${reward ? 'rgba(232,211,166,.35)' : 'rgba(214,190,236,.25)'}"/>${bowl(i * 47)}`;
    else {
      cells += `<circle cx="50" cy="50" r="47" fill="rgba(255,255,255,.08)" stroke="${reward ? 'rgba(232,211,166,.75)' : 'rgba(243,232,255,.32)'}" stroke-width="2.4"/>`;
      cells += reward ? gift.replace('translate(38 38)', 'translate(26 26) scale(2)') : `<text x="50" y="62" text-anchor="middle" font-family="Helvetica, Arial" font-size="30" font-weight="600" fill="rgba(243,232,255,.4)">${i + 1}</text>`;
    }
    cells += '</g>';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="375" height="123" viewBox="0 0 375 123">${defs}
    <rect width="375" height="123" fill="rgb(43,26,61)"/>
    <rect width="375" height="123" fill="url(#bgglow)"/>
    <defs><radialGradient id="bgglow" cx="85%" cy="0%" r="80%"><stop offset="0" stop-color="#7a4aa3" stop-opacity=".55"/><stop offset="1" stop-color="#7a4aa3" stop-opacity="0"/></radialGradient></defs>
    ${cells}</svg>`;
}

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 100 100">${defs}<rect width="100" height="100" fill="#5e3a7c"/><g transform="translate(10 10) scale(.8)">${bowl()}</g></svg>`;

const logo = `<div style="width:160px;height:50px;display:flex;align-items:center;font-family:Anton;font-size:30px;letter-spacing:.01em;line-height:1">
  <span style="background:linear-gradient(90deg,#f1e59a,#e6cfc4 60%,#d9a3e6);-webkit-background-clip:text;color:transparent">Mor</span><span style="color:#d9a3e6;margin-left:2px">BERRY</span></div>`;

(async () => {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const shot = async (html, w, h, scale, file, transparent = false) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.setContent(`<html><head><style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${anton})}html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, file), omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
    await page.close();
  };
  for (const [scale, suffix] of [[1, ''], [2, '@2x'], [3, '@3x']]) {
    await shot(icon, 29, 29, scale, `icon${suffix}.png`);
    await shot(logo, 160, 50, scale, `logo${suffix}.png`, true);
  }
  for (let n = 0; n <= target; n++) {
    for (const [scale, suffix] of [[2, '@2x'], [3, '@3x']]) await shot(strip(n), 375, 123, scale, `strip-${target}-${n}${suffix}.png`);
  }
  await browser.close();
  console.log(`Wallet assets written to ${out}`);
})();

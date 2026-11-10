/**
 * Rendert das Werbevideo Bild für Bild zu einem MP4 (H.264, 1080×1920, 30 fps).
 *
 * Voraussetzungen: Playwright (Chromium) und ffmpeg.
 *   npm run build && npm run preview   # in einem zweiten Terminal
 *   node scripts/render-promo.cjs [url] [ausgabe.mp4] [dauer-in-sekunden]
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const URL = process.argv[2] || 'http://localhost:4173/promo.html';
const OUT = process.argv[3] || 'maloa-stempelkarte-promo.mp4';
const FPS = 30;
const DURATION = Number(process.argv[4] || 26);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await page.goto(URL);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  const ffmpeg = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-movflags', '+faststart', OUT,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  ffmpeg.on('exit', (code) => {
    if (code) {
      console.error(`ffmpeg beendet mit Code ${code}`);
      process.exit(1);
    }
  });

  const total = Math.round(DURATION * FPS);
  for (let f = 0; f < total; f++) {
    const ms = (f / FPS) * 1000;
    await page.evaluate((t) => {
      for (const anim of document.getAnimations()) {
        anim.pause();
        anim.currentTime = t;
      }
    }, ms);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ffmpeg.stdin.write(buf)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    if (f % 60 === 0) process.stdout.write(`frame ${f}/${total}\n`);
  }
  ffmpeg.stdin.end();
  await new Promise((r) => ffmpeg.on('close', r));
  await browser.close();
  console.log('fertig:', OUT);
})();

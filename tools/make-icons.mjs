/**
 * Genera le icone «Carta e inchiostro» da un unico SVG, con il Chromium di Playwright
 * (nessuna dipendenza in più). Uscite: public/icons/*.png, risorse Android (se esiste android/).
 *   node tools/make-icons.mjs
 */
import { chromium } from 'playwright';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const PAPER = '#F7F2E9';
const SHEET = '#FFFDF8';
const INK = '#23212B';
const ACCENT = '#B04832';
const LINE = '#E4DCCB';

/** Foglio a strappo con spirale: `pad` è il margine di sicurezza (maschere adattive). */
function svg({ size = 512, pad = 0, bg = PAPER, round = true, fgOnly = false }) {
  const s = 512;
  const inner = s - pad * 2;
  const k = inner / s;
  const g = `translate(${pad} ${pad}) scale(${k})`;
  const rings = [150, 210, 270, 330, 390]
    .map(
      (x) =>
        `<rect x="${x - 9}" y="86" width="18" height="58" rx="9" fill="none" stroke="${INK}" stroke-width="12"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${s} ${s}">
  ${fgOnly ? '' : `<rect width="512" height="512" ${round ? 'rx="112"' : ''} fill="${bg}"/>`}
  <g transform="${g}">
    <path d="M104 116 H408 a20 20 0 0 1 20 20 V372 L360 432 H124 a20 20 0 0 1 -20 -20 Z" fill="${SHEET}" stroke="${LINE}" stroke-width="6"/>
    <path d="M360 432 V392 a20 20 0 0 1 20 -20 H428 Z" fill="${LINE}"/>
    <rect x="104" y="116" width="324" height="34" fill="${ACCENT}"/>
    ${rings}
    <text x="256" y="338" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="150" font-weight="600" fill="${INK}">D</text>
    <path d="M168 372 H344" stroke="${ACCENT}" stroke-width="10" stroke-linecap="round"/>
  </g>
</svg>`;
}

/** Icona monocromatica per le notifiche Android (bianco su trasparente). */
function svgStat(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">
  <path d="M5 5h14v11l-4 4H5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
  <path d="M8 3v4M12 3v4M16 3v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
  <path d="M8 12h8M8 15.5h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}

const browser = await chromium.launch(
  process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
);
const page = await browser.newPage();
async function png(svgText, size, out, transparent = false) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svgText.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`)}</body></html>`,
  );
  const buf = await page.screenshot({
    omitBackground: transparent,
    clip: { x: 0, y: 0, width: size, height: size },
  });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buf);
}

const web = 'public/icons';
await png(svg({}), 192, join(web, 'icon-192.png'), true);
await png(svg({}), 512, join(web, 'icon-512.png'), true);
await png(svg({ round: false, pad: 64 }), 512, join(web, 'icon-maskable-512.png'));
await png(svg({ round: false }), 180, join(web, 'apple-touch-icon.png'));
await png(svgStat(96), 96, join(web, 'badge-96.png'), true);
await png(svg({ round: false, pad: 40 }), 1024, 'store/icon-1024.png');
await png(svg({ round: false, pad: 0 }), 512, 'store/play-icon-512.png');

const res = 'android/app/src/main/res';
if (existsSync(res)) {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, f] of Object.entries(dens)) {
    await png(svg({}), Math.round(48 * f), `${res}/mipmap-${d}/ic_launcher.png`, true);
    await png(svg({ round: true }), Math.round(48 * f), `${res}/mipmap-${d}/ic_launcher_round.png`, true);
    // primo piano adattivo 108dp con 18dp di margine: il disegno sta nei 72dp centrali
    await png(
      svg({ fgOnly: true, pad: 120 }),
      Math.round(108 * f),
      `${res}/mipmap-${d}/ic_launcher_foreground.png`,
      true,
    );
    await png(
      svgStat(Math.round(24 * f)),
      Math.round(24 * f),
      `${res}/drawable-${d}/ic_stat_diario.png`,
      true,
    );
  }
  // splash: icona su carta
  const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="${PAPER}"/><g transform="translate(340 760)">${svg({ size: 400, fgOnly: true }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.setContent(
    `<html><body style="margin:0">${splash.replace('<g transform="translate(340 760)">', '<g transform="translate(284 704) scale(1.0)">')}</body></html>`,
  );
  mkdirSync(`${res}/drawable`, { recursive: true });
  writeFileSync(
    `${res}/drawable/splash.png`,
    await page.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 } }),
  );
}
await browser.close();
console.log('Icone generate.');

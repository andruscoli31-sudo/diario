/* global window */
/**
 * Schermate per la scheda dello store (non pubblicate): diario di esempio inventato,
 * telefono 1080×2400. Richiede `npm run build && npm run preview` in un altro terminale.
 *   node tools/store-screens.mjs [--dark]
 */
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const dark = process.argv.includes('--dark');
const out = 'store/screenshots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(
  process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
);
const ctx = await browser.newContext({
  ...devices['Pixel 7'],
  deviceScaleFactor: 1080 / 412,
  viewport: { width: 412, height: 915 },
  locale: 'it-IT',
  timezoneId: 'Europe/Rome',
  colorScheme: dark ? 'dark' : 'light',
});
const page = await ctx.newPage();
await page.goto('http://localhost:4173/');
await page.getByTestId('ob-start').click();
await page.getByTestId('ob-skip').click();
await page.evaluate(async () => {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = Date.now();
  const today = new Date();
  const T = iso(today);
  const st = { createdAt: now, updatedAt: now };
  const texts = [
    'Mattina lenta, caffè sul balcone. Ho finito il **secondo capitolo** del libro.\n\nNel pomeriggio passeggiata al parco con Giulia: le foglie gialle ovunque. #autunno',
    'Lezione di cinese: finalmente i toni mi tornano. Cena con i colleghi, troppe risate. #cinese',
    'Pioggia tutto il giorno. Ho sistemato le foto dell’estate e riletto il diario di agosto.',
    'Corsa lungo il fiume, 7 km. Mi sento più leggero. #corsa',
    'Giornata piena al lavoro, ma una bella telefonata con la nonna la sera.',
  ];
  const days = [],
    notes = [];
  for (let i = 0; i < 400; i++) {
    const d = iso(new Date(today.getTime() - i * 86400000));
    const mood = [4, 3, 5, 4, 2, 3, 4, 5, 3, 4][(i * 7) % 10];
    const weather = ['sun', 'partly', 'cloud', 'rain', 'sun'][i % 5];
    days.push({ date: d, schema: 5, mood, weather: { code: weather, temperatureC: 12 + (i % 9) }, ...st });
    if (i % 3 !== 2) notes.push({ id: 'n' + i, date: d, kind: 'free', text: texts[i % texts.length], ...st });
  }
  notes.push({ id: 'dream', date: T, kind: 'dream', text: 'Volavo sopra una città di carta.', ...st });
  const cats = [
    { id: 'c1', name: 'Lavoro', color: '#3F5F9E', order: 0, ...st },
    { id: 'c2', name: 'Studio', color: '#B04832', order: 1, ...st },
    { id: 'c3', name: 'Sport', color: '#5E8C61', order: 2, ...st },
  ];
  const ev = (id, title, h1, h2, cat, rule) => ({
    id,
    title,
    note: '',
    start: `${T}T${h1}`,
    end: `${T}T${h2}`,
    categoryId: cat,
    rule,
    reminders: [10],
    ...st,
  });
  const events = [
    ev('e1', 'Riunione di progetto', '09:30', '11:00', 'c1', { freq: 'weekly', interval: 1 }),
    ev('e2', 'Lezione di cinese', '18:00', '19:30', 'c2', { freq: 'weekly', interval: 1 }),
    ev('e3', 'Corsa al parco', '07:00', '07:45', 'c3', { freq: 'daily', interval: 2 }),
    ev('e4', 'Pranzo con Marco', '13:00', '14:00', null),
  ];
  const later = new Date(today.getTime() + 23 * 86400000);
  const countdowns = [{ id: 'k1', name: 'Viaggio a Lisbona', date: iso(later), pinned: true, ...st }];
  await window.__diario.repo.writeSnapshot(
    {
      format: 'diario-snapshot',
      schema: 5,
      exportedAt: now,
      app: 'store',
      days,
      notes,
      events,
      photos: [],
      categories: cats,
      places: [],
      countdowns,
      settings: null,
    },
    new Map(),
    'replace',
    false,
  );
});
await page.reload();
await page.getByTestId('sheet').waitFor();
await page.addStyleTag({ content: '*{caret-color:transparent!important}' });
const sfx = dark ? '-dark' : '';
const shot = async (name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}${sfx}.png` });
};
await shot('1-oggi');
await page.getByTestId('tab-calendar').click();
await shot('2-calendario');
await page.getByTestId('tab-schedule').click();
await shot('3-programma');
await page.getByTestId('tab-tools').click();
await shot('4-strumenti');
await browser.close();
console.log('Schermate in', out);

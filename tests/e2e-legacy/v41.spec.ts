import { test, expect, type Page } from '@playwright/test';

// Fase 0: criteri di uscita del rilascio interno 4.1.
// - dopo 50 operazioni di prova non restano foto orfane
// - il reset azzera tutto
// - nessun confirm() residuo

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function orphanCount(page: Page) {
  return page.evaluate(async () => {
    const w = window as unknown as {
      __diario: {
        photoKeys: () => Promise<string[]>;
        state: () => { days: Record<string, { ph?: string[] }> };
        persistNow: () => void;
      };
    };
    w.__diario.persistNow();
    const keys = await w.__diario.photoKeys();
    const raw = JSON.parse(localStorage.getItem('diario.v1') || '{"days":{}}');
    const ref = new Set<string>();
    for (const d of Object.values(raw.days as Record<string, { ph?: string[] }>))
      for (const id of d.ph || []) ref.add(id);
    return { orphans: keys.filter((k) => !ref.has(k)).length, total: keys.length, referenced: ref.size };
  });
}

test('4.1: nessun confirm() nativo nel codice', async ({ page }) => {
  page.on('dialog', () => {
    throw new Error('Dialogo nativo aperto');
  });
  const res = await page.request.get('/index-v4.1.html');
  const html = await res.text();
  expect(html).not.toMatch(/[^.\w]confirm\(/);
  expect(html).not.toMatch(/[^.\w]alert\(/);
});

test('4.1: 50 operazioni senza foto orfane, poi reset completo', async ({ page }) => {
  page.on('dialog', () => {
    throw new Error('Dialogo nativo aperto');
  });
  await page.goto('/index-v4.1.html');
  await page.waitForFunction(() => !!(window as unknown as { __diario?: unknown }).__diario);
  let ops = 0;
  for (let i = 0; i < 10; i++) {
    // 1) aggiungi foto al giorno corrente (giorno solo-foto: il bug A1 la rendeva orfana)
    await page.locator('#fotoIn').setInputFiles({ name: `p${i}.png`, mimeType: 'image/png', buffer: PNG });
    await expect(page.locator('#fotoList img')).toHaveCount(1);
    ops++;
    // 2) forza un salvataggio (prima della correzione, cleanup cancellava il giorno solo-foto)
    await page.evaluate(() =>
      (window as unknown as { __diario: { persistNow: () => void } }).__diario.persistNow(),
    );
    ops++;
    // 3) elimina la foto con conferma propria
    await page.locator('#fotoList button').first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Elimina' }).click();
    ops++;
    // 4) annulla l'eliminazione (i pari) o lascia scadere (i dispari)
    if (i % 2 === 0) {
      await page.locator('#toast').getByRole('button', { name: 'Annulla' }).click();
      await expect(page.locator('#fotoList img')).toHaveCount(1);
    } else {
      await page.waitForTimeout(5300);
      await expect(page.locator('#fotoList img')).toHaveCount(0);
    }
    ops++;
    // 5) cambia giorno con la tastiera sul foglio (A7)
    await page.locator('#sheet').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(450);
    ops++;
  }
  expect(ops).toBe(50);
  const c = await orphanCount(page);
  expect(c.orphans).toBe(0);
  expect(c.referenced).toBe(5);

  // Reset completo (A2)
  await page.evaluate(() => {
    localStorage.setItem('diario.conti', JSON.stringify([{ id: 'x', name: 'Test', date: '2030-01-01' }]));
    localStorage.setItem('diario.pref', JSON.stringify({ theme: 'dark' }));
  });
  await page.locator('#gearBtn').click();
  await page.locator('#setWipe').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancella tutto' }).click();
  await expect(page.locator('#toast')).toContainText('cancellati');
  const after = await page.evaluate(async () => {
    const w = window as unknown as { __diario: { photoKeys: () => Promise<string[]> } };
    return {
      photos: (await w.__diario.photoKeys()).length,
      diario: localStorage.getItem('diario.v1'),
      pref: localStorage.getItem('diario.pref'),
      conti: localStorage.getItem('diario.conti'),
    };
  });
  expect(after.photos).toBe(0);
  expect(after.pref).toBeNull();
  expect(after.conti).toBeNull();
  expect(JSON.parse(after.diario || '{"days":{}}').days).toEqual({});
});

test('4.1: umorometro da tastiera (A7)', async ({ page }) => {
  await page.goto('/index-v4.1.html');
  await page.locator('#sheet').click();
  const slider = page.getByRole('slider', { name: 'Come ti senti' });
  await slider.focus();
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuenow', '5');
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Bene');
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
});

/**
 * Converte i dati della v4 nel formato istantanea v5, da riga di comando.
 *
 *   npm run migrate:v4 -- <ingresso.json> [uscita.json]
 *
 * <ingresso.json> può contenere il valore di localStorage `diario.v1`, oppure
 * l'esportazione della v4.1. Il file di ingresso non viene mai modificato.
 * L'uscita si importa nella v5 da Strumenti › Importa e migra.
 * La logica è in src/storage/migrations/v4.ts (con test in tests/unit/migrate-v4.test.ts).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { migrateV4, MigrationError } from '../src/storage/migrations/v4';

const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Uso: npm run migrate:v4 -- <ingresso.json> [uscita.json]');
  process.exit(2);
}
try {
  const { snapshot, report } = migrateV4(readFileSync(input, 'utf8'));
  const out = output ?? input.replace(/\.json$/i, '') + '.v5.json';
  writeFileSync(out, JSON.stringify({ ...snapshot, photoDataUrls: report.photoDataUrls }, null, 1));
  console.log('Migrazione riuscita →', out);
  console.table({ prima: report.before, dopo: { ...report.after } });
  if (report.warnings.length) console.log('Avvisi:\n - ' + report.warnings.join('\n - '));
  if (report.source === 'diario.v1' && report.after.photos > 0)
    console.log(
      `Nota: ${report.after.photos} foto sono citate ma i file restano nel browser della v4. Usa l’esportazione della 4.1 o la v5 web sulla stessa origine.`,
    );
} catch (e) {
  console.error(e instanceof MigrationError ? 'Migrazione non riuscita: ' + e.message : e);
  process.exit(1);
}

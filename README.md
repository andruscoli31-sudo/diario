# Diario 5

Un diario personale che funziona offline, sul web (PWA) e su Android (APK).
Ogni giorno ha un foglio da strappare, con umore, meteo, impegni, foto e ricordi.
I dati restano sul dispositivo: niente account, nessuna analisi d'uso, nessuna pubblicità.
L'unica chiamata di rete sono le tile della mappa di OpenStreetMap, quando apri lo strumento Luoghi.

| Documento                                      | Contenuto                                             |
| ---------------------------------------------- | ----------------------------------------------------- |
| [REPORT.md](REPORT.md)                         | Sintesi finale, comandi di verifica, rischi, proposte |
| [docs/STATUS.md](docs/STATUS.md)               | Cosa è completo, cosa è parziale, cosa manca          |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)   | Moduli, flusso dei dati, piattaforme                  |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md)       | Entità, archiviazione, cifratura, formati di file     |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | «Carta e inchiostro»: token, tipografia, componenti   |
| [docs/MIGRATION.md](docs/MIGRATION.md)         | Come passare dalla v4 alla v5                         |
| [docs/DECISIONS.md](docs/DECISIONS.md)         | Le scelte prese e il loro perché                      |
| [docs/MANUAL-TEST.md](docs/MANUAL-TEST.md)     | Prova manuale su un telefono Android                  |
| [docs/privacy.md](docs/privacy.md)             | Informativa sulla privacy                             |
| [CHANGELOG.md](CHANGELOG.md)                   | Registro delle modifiche                              |

## Requisiti

- **Web:** Node.js 22 o superiore, npm.
- **Android:**
  - Node.js 24 o superiore: la CLI di Capacitor 9 lo richiede.
  - JDK 21.
  - Android SDK con platform 37 e build-tools, con la variabile `ANDROID_HOME` impostata.
  - In alternativa, Android Studio.

## Avvio e sviluppo

```bash
npm install
npm run dev          # http://localhost:5173
```

| Comando                                 | Cosa fa                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run build`                         | Controllo dei tipi e build della PWA in `dist/web/`                                 |
| `npm run preview`                       | Serve `dist/web/` su http://localhost:4173                                          |
| `npm test`                              | Test unitari (Vitest): modello, ricorrenze, ricerca, migrazione, storage, contrasto |
| `npm run e2e`                           | Test end-to-end (Playwright). Richiede prima `npm run build`                        |
| `npm run lint`                          | ESLint                                                                              |
| `npm run typecheck`                     | Controllo dei tipi                                                                  |
| `npm run format`                        | Formattazione con Prettier                                                          |
| `npm run icons`                         | Rigenera le icone (web, Android, store) da un unico SVG                             |
| `npm run migrate:v4 -- file.json`       | Migrazione v4 → v5 da riga di comando, utile per controllare un file                |
| `node tools/store-screens.mjs [--dark]` | Genera le schermate per lo store. Richiede `npm run preview` attivo                 |

La PWA si può pubblicare su qualunque hosting statico. Basta copiare `dist/web/`.
Il service worker mette in cache tutti i file della build, così l'app funziona senza rete dopo la prima apertura.

## Android

```bash
export ANDROID_HOME=$HOME/android-sdk      # oppure il percorso dell'SDK di Android Studio
npm run android:debug     # → dist/android/diario-5.1.0-debug.apk
npm run android:release   # → dist/android/diario-5.1.0-release.apk e .aab (firmati)
```

`tools/android-build.mjs` esegue in ordine `vite build`, `cap sync android` e Gradle, poi copia i file prodotti in `dist/android/`.
La build release legge la chiave da `secrets/keystore.properties`; il file `secrets/README.md` spiega come funziona.
Se quel file manca, Gradle produce una release non firmata.

**Installare l'APK sul telefono:**

- con il cavo: `adb install -r dist/android/diario-5.1.0-release.apk`;
- senza cavo: copia il file sul telefono, aprilo e consenti l'installazione da origini sconosciute.

Android 8.0 (API 26) è la versione minima. Il target è l'API 37.

> **La chiave di firma è insostituibile.** Senza la stessa chiave, i futuri aggiornamenti non si installano sopra questa versione. Fai una copia di `secrets/` in un posto sicuro, fuori dal computer.

## Struttura

```
src/
  model/      tipi e funzioni pure (date, ricorrenze, ricerca, statistiche, ICS, inserimento rapido)
  storage/    IndexedDB, cifratura, backup ZIP, migrazioni
  app/        stato condiviso (signals), navigazione, servizi, blocco
  features/   today, writing, calendar, schedule, events, photos, tools, places, data, settings, lock, onboarding
  ui/         token, componenti, grafici, CSS di base
  platform/   notifiche, promemoria, file, immagini, ponte nativo
  i18n/       it.ts, en.ts
android/      progetto Capacitor + plugin nativo DiarioNative (Java)
tests/        unit/, e2e/, e2e-legacy/, fixtures/
tools/        build Android, icone, schermate, migrazione da CLI
reference/    la v4 originale, intatta
legacy/       rilascio interno 4.1 (correzioni sulla v4)
store/        materiali per Play Store (non pubblicati)
secrets/      chiave di firma (esclusa da git)
```

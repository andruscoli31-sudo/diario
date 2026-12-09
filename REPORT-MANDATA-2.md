# Rapporto — seconda mandata (Diario 5.1.0)

Data: 9 dicembre 2026 · Ramo: `claude/new-session-z8maje` · Versione: 5.1.0 (versionCode 50100)

Tutti e dieci i punti sono stati fatti. Ognuno si chiude con i test automatici verdi, `CHANGELOG.md` e `docs/STATUS.md` aggiornati, e nessuna regressione sulla prima mandata: le suite complete sono passate dopo ogni punto.

Quello che resta aperto è la prova su un telefono vero (notifiche ad app chiusa, widget, Gboard). L'ambiente di sviluppo non ha né telefono né emulatore; i passi da fare sono in `docs/MANUAL-TEST.md`.

## Punti completati

| #   | Punto                | Priorità | Esito                                                                                                                                                                                                                                                     | Dove guardare                                                             |
| --- | -------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Colori degli impegni | P2       | ✅ 48 tinte, colori esadecimali personali, sei motivi con secondo colore, contrasto AA calcolato per ogni combinazione, palette nel backup                                                                                                                | D33 · `src/ui/ColorPicker.tsx` · `tests/e2e/colors.spec.ts`               |
| 2   | Gboard (B-01)        | P0       | ✅ correzione automatica e dettatura: `captureInput` spento, attributi dei campi, composizione rispettata, nessuna sovrascrittura dal caricamento                                                                                                         | D30–D31 · `docs/BUGS.md` · `tests/e2e/keyboard.spec.ts`                   |
| 3   | Calendari esterni    | P1       | ✅ importazione `.ics` da Impostazioni e Calendario senza riavvio; sottoscrizioni https/webcal con intervallo e «Aggiorna ora»; RRULE, fusi, ora legale; eventi separati, marcati, in sola lettura; rete solo con una sottoscrizione                      | D36 · `src/model/extcal.ts` · `tests/e2e/extcal.spec.ts`                  |
| 4   | Ricordi dinamici     | P1       | ✅ otto fonti; stessa data, un anno fa, un mese fa, settimana dell'anno scorso, uno a caso con regola di varietà; rinnovati a ogni apertura; filtri e ricordi fissati                                                                                     | D38 · `src/model/memories.ts` · `tests/e2e/memories.spec.ts`              |
| 5   | Notifiche            | P1       | ✅ quattro tipi con interruttore, canale Android e testo propri; preavvisi da 0 minuti a un giorno; promemoria per scrivere con ora e giorni; contatori a fine giornata; permesso alla prima funzione; ricalcolo a riavvio e cambio di fuso; guida Xiaomi | D37 · `src/platform/reminders.ts` · `tests/e2e/notifications.spec.ts`     |
| 6   | Diario counter       | P1       | ✅ contatori con + e −, valore esatto, totali, storico settimana/mese, riordino, disattiva/elimina con annulla                                                                                                                                            | D34 · `src/features/counters/` · `tests/e2e/counters.spec.ts`             |
| 7   | Canzone del giorno   | P2       | ✅ link Spotify/YouTube riconosciuti senza rete; lettore e oEmbed solo al tocco; «Apri nel browser»; link sconosciuti come testo; in editor, Oggi e Ricordi                                                                                               | D39 · `src/model/song.ts` · `tests/e2e/song.spec.ts`                      |
| 8   | Ordine delle sezioni | P1       | ✅ trascinamento e frecce, sezioni nascondibili senza perdere dati, vale per Oggi ed editor                                                                                                                                                               | D35 · `src/features/settings/Sections.tsx` · `tests/e2e/sections.spec.ts` |
| 9   | Umorometro           | P1       | ✅ nero, rosso, grigio, verde chiaro, verde; simboli; anello nel tema scuro; contrasto verificato                                                                                                                                                         | D32 · `tests/unit/contrast.test.ts`                                       |
| 10  | Widget               | P2       | ✅ agenda (14 giorni anticipati), «Scrivi una nota», contatori con − e + ad app chiusa; `RemoteViews` in Java; contratto scritto prima del codice                                                                                                         | D40 · `docs/WIDGET-CONTRACT.md` · `tests/unit/widget.test.ts`             |

## Punti parziali e perché

Nessun punto è rimasto a metà nel codice. Restano tre limiti, tutti dichiarati nell'app o nei documenti:

- **Prova su telefono.** Notifiche ad app chiusa, riavvio, cambio di fuso, widget sulla schermata Home, Gboard e percorsi Xiaomi non si possono provare qui: nessun dispositivo, nessun emulatore con accelerazione. La logica è coperta da test (piani delle notifiche, contenuto dei widget, attributi dei campi). Gli APK si compilano, sono firmati e contengono i tre widget. La lista dei passi è in `docs/MANUAL-TEST.md` (§2, §3, §5) e in `docs/BUGS.md`.
- **Sottoscrizioni sul web.** Nel browser un calendario si legge solo se il server lo permette (CORS). Molti server non lo permettono. Nell'APK la lettura passa dall'HTTP nativo e funziona sempre. Sul web l'errore lo spiega e propone di importare il file.
- **Notifiche sul web.** Senza un server push arrivano solo con la scheda aperta. Era già così nella prima mandata, ed è scritto nelle Impostazioni.

## Decisioni nuove (in `docs/DECISIONS.md`)

- **D30.** `captureInput` spento; attributi dei campi in un solo modulo.
- **D31.** Un caricamento in background non sostituisce mai ciò che l'utente ha appena scritto.
- **D32.** Umore: nero → rosso → grigio → verde chiaro → verde, con anello e simbolo.
- **D33.** Colori degli impegni come token; motivi in SVG; testo nero puro o bianco.
- **D34.** Contatori: definizioni in uno store nuovo (database v2, solo aggiunte), valori nel record del giorno.
- **D35.** Ordine delle sezioni: un elenco unico; la visibilità delle domande guida resta nel loro flag.
- **D36.** Calendari esterni: archivio separato in sola lettura, istanti calcolati all'importazione, HTTP nativo sull'APK, CSP `connect-src https:`.
- **D37.** Notifiche: un canale per tipo, piani calcolati e sostituiti in blocco, permesso alla prima funzione.
- **D38.** Ricordi dinamici: una scelta pura e testata, una carta per data, varietà.
- **D39.** Canzone del giorno: riconoscimento locale, rete solo al tocco, `frame-src` limitato ai due lettori.
- **D40.** Widget: `RemoteViews` in Java (scartato Jetpack Glance), dati anticipati nelle `SharedPreferences`, coda per i contatori.

**Sulla rete.** La CSP ora permette `connect-src https:` e `frame-src` per Spotify e YouTube. Le uniche richieste di rete partono:

- da una sottoscrizione a un calendario creata dall'utente;
- dal tocco su «Ascolta qui» o «Apri nel browser»;
- dalle tile della mappa dei Luoghi (prima mandata).

I test e2e registrano ogni richiesta e verificano che, nell'uso normale, non ne parta nessuna.

## Numeri

- Test unitari: **153**, tutti verdi.
- Test end-to-end: **25**, tutti verdi, compresa la prova di prestazioni (avvio sotto 1 s con 5 anni di dati e 500 foto).
- Build: `dist/web/`, `dist/android/diario-5.1.0-debug.apk`, `diario-5.1.0-release.apk` (firmato, 1,6 MB), `diario-5.1.0-release.aab` (2,3 MB).

## Comandi di verifica

```bash
npm ci
npm run lint                 # ESLint + Prettier
npx tsc --noEmit -p .        # tipi
npx vitest run               # 153 test unitari
npx vite build && npx playwright test --trace off   # 25 test end-to-end (Chromium)

# Android (Node ≥ 24 per la CLI di Capacitor, SDK in $ANDROID_HOME)
export ANDROID_HOME=$HOME/android-sdk
npm run android:debug        # → dist/android/diario-5.1.0-debug.apk
npm run android:release      # → dist/android/diario-5.1.0-release.apk e .aab, firmati con secrets/
apksigner verify --print-certs dist/android/diario-5.1.0-release.apk
adb install -r dist/android/diario-5.1.0-release.apk
```

Poi i passi di `docs/MANUAL-TEST.md`, in particolare:

- §2: notifiche, quattro canali, permesso;
- §3: Xiaomi;
- §5: tre widget, contatori ad app chiusa.

## File modificati

Rispetto alla fine della prima mandata (commit `97ff23e`). I file in `dist/` sono prodotti dalla build e non stanno nel repository.

### Android (22)

- `android/app/build.gradle` — M
- `android/app/src/main/AndroidManifest.xml` — M
- `android/app/src/main/java/app/diario/personale/DiarioCountersWidget.java` — A
- `android/app/src/main/java/app/diario/personale/DiarioNativePlugin.java` — M
- `android/app/src/main/java/app/diario/personale/DiarioWidget.java` — M
- `android/app/src/main/java/app/diario/personale/DiarioWriteWidget.java` — A
- `android/app/src/main/java/app/diario/personale/TimeChangeReceiver.java` — M
- `android/app/src/main/java/app/diario/personale/WidgetStore.java` — A
- `android/app/src/main/res/drawable/ic_widget_pen.xml` — A
- `android/app/src/main/res/drawable/widget_bg.xml` — M
- `android/app/src/main/res/drawable/widget_btn.xml` — M
- `android/app/src/main/res/drawable/widget_step.xml` — A
- `android/app/src/main/res/layout/widget_counters.xml` — A
- `android/app/src/main/res/layout/widget_today.xml` — M
- `android/app/src/main/res/layout/widget_write.xml` — A
- `android/app/src/main/res/values-it/strings.xml` — M
- `android/app/src/main/res/values-night/widget_colors.xml` — A
- `android/app/src/main/res/values/strings.xml` — M
- `android/app/src/main/res/values/widget_colors.xml` — A
- `android/app/src/main/res/xml/widget_counters_info.xml` — A
- `android/app/src/main/res/xml/widget_today_info.xml` — M
- `android/app/src/main/res/xml/widget_write_info.xml` — A

### Documentazione (9)

- `CHANGELOG.md` — M
- `README.md` — M
- `REPORT-MANDATA-2.md` — nuovo
- `docs/BUGS.md` — A
- `docs/DECISIONS.md` — M
- `docs/DESIGN-SYSTEM.md` — M
- `docs/MANUAL-TEST.md` — M
- `docs/STATUS.md` — M
- `docs/WIDGET-CONTRACT.md` — A

### Codice dell’app (src) (62)

- `src/app/App.tsx` — M
- `src/app/calendars.ts` — A
- `src/app/nav.ts` — M
- `src/app/services.ts` — M
- `src/app/store.ts` — M
- `src/features/calendar/Calendar.tsx` — M
- `src/features/calendar/calendar.css` — M
- `src/features/calendars/ExtCalendars.tsx` — A
- `src/features/calendars/extcal.css` — A
- `src/features/counters/Counters.tsx` — A
- `src/features/counters/counters.css` — A
- `src/features/data/Data.tsx` — M
- `src/features/events/EventForm.tsx` — M
- `src/features/events/open.ts` — A
- `src/features/memories/Memories.tsx` — A
- `src/features/memories/memories.css` — A
- `src/features/photos/PhotoViewer.tsx` — M
- `src/features/places/Places.tsx` — M
- `src/features/schedule/Schedule.tsx` — M
- `src/features/schedule/schedule.css` — M
- `src/features/settings/Sections.tsx` — A
- `src/features/settings/Settings.tsx` — M
- `src/features/settings/settings.css` — M
- `src/features/song/Song.tsx` — A
- `src/features/song/song.css` — A
- `src/features/today/Today.tsx` — M
- `src/features/tools/Tools.tsx` — M
- `src/features/tools/YearReport.tsx` — M
- `src/features/writing/Editor.tsx` — M
- `src/i18n/en.ts` — M
- `src/i18n/it.ts` — M
- `src/main.tsx` — M
- `src/model/colors.ts` — A
- `src/model/counters.ts` — A
- `src/model/extcal.ts` — A
- `src/model/ics.ts` — M
- `src/model/memories.ts` — A
- `src/model/recurrence.ts` — M
- `src/model/rrule.ts` — A
- `src/model/sections.ts` — A
- `src/model/settings.ts` — M
- `src/model/song.ts` — A
- `src/model/types.ts` — M
- `src/model/tz.ts` — A
- `src/model/validate.ts` — M
- `src/platform/http.ts` — A
- `src/platform/native.ts` — M
- `src/platform/notifications.ts` — M
- `src/platform/reminders.ts` — M
- `src/platform/sw-template.js` — M
- `src/storage/backup.ts` — M
- `src/storage/db.ts` — M
- `src/storage/migrations/index.ts` — M
- `src/storage/repo.ts` — M
- `src/ui/ColorPicker.tsx` — A
- `src/ui/base.css` — M
- `src/ui/components.css` — M
- `src/ui/components.tsx` — M
- `src/ui/feedback.tsx` — M
- `src/ui/icons.tsx` — M
- `src/ui/textinput.ts` — A
- `src/ui/tokens.ts` — M

### Test (18)

- `tests/e2e/colors.spec.ts` — A
- `tests/e2e/counters.spec.ts` — A
- `tests/e2e/extcal.spec.ts` — A
- `tests/e2e/keyboard.spec.ts` — A
- `tests/e2e/memories.spec.ts` — A
- `tests/e2e/notifications.spec.ts` — A
- `tests/e2e/sections.spec.ts` — A
- `tests/e2e/song.spec.ts` — A
- `tests/unit/colors.test.ts` — A
- `tests/unit/contrast.test.ts` — M
- `tests/unit/counters.test.ts` — A
- `tests/unit/extcal.test.ts` — A
- `tests/unit/keyboard.test.ts` — A
- `tests/unit/memories.test.ts` — A
- `tests/unit/reminders.test.ts` — M
- `tests/unit/sections.test.ts` — A
- `tests/unit/song.test.ts` — A
- `tests/unit/widget.test.ts` — A

### Configurazione (5)

- `.gitignore` — modificato
- `capacitor.config.ts` — M
- `index.html` — M
- `package-lock.json` — M
- `package.json` — M

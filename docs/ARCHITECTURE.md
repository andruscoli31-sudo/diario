# Architettura

Il codice è lo stesso sul web e su Android. Capacitor carica la build web in una WebView.
Le differenze tra le due piattaforme stanno tutte in `src/platform/`, più il plugin Java `DiarioNative`.

## Strati

```
┌──────────────────────────────────────────────────────────────┐
│ features/*   schermate e strumenti (Preact)                  │
│ ui/          token, componenti, grafici SVG                   │
├──────────────────────────────────────────────────────────────┤
│ app/store    stato condiviso: signals per giorno, indici      │
│ app/services backup automatico, promemoria, migrazione locale │
│ app/nav      schede, strati (layer) e tasto Indietro          │
│ app/lock     blocco, sblocco, blocco automatico               │
├──────────────────────────────────────────────────────────────┤
│ model/       funzioni pure, senza DOM né I/O (testate)        │
│ storage/     Repo su IndexedDB, cifratura, ZIP, migrazioni    │
│ platform/    notifiche, file, immagini, ponte nativo          │
│ i18n/        testi it/en                                      │
└──────────────────────────────────────────────────────────────┘
```

- **`model/`** contiene solo funzioni pure:
  - `dates`: orari locali senza fuso (D10).
  - `recurrence`: espansione delle ricorrenze, eccezioni, divisione delle serie, `EventIndex`.
  - `search`: `SearchIndex` per paragrafo, che ignora accenti e maiuscole.
  - `stats`, `ics`, `quickadd`, `format`, `text`, `validate`.

  Nessun modulo di `model/` importa da `storage/`, `app/` o `features/`.

- **`storage/repo.ts`** è l'unico punto che legge e scrive IndexedDB:
  - un record per giorno con le note dentro (D9);
  - uno store per impegni, foto, blob, categorie, luoghi e conti alla rovescia;
  - `meta` per impostazioni, chiave cifrata e marcatori.

  Se il PIN è attivo, ogni record passa da `crypto.ts`.

- **`app/store.ts`** tiene lo stato in memoria:
  - un `signal` per ogni giorno e per le foto di ogni giorno;
  - gli indici di impegni e ricerca, aggiornati a ogni modifica;
  - contatori di revisione (`eventsRev`, `searchRev`, `wordsRev`) per le viste derivate.

  Modificare un giorno aggiorna solo quel giorno: nessuna ridisegnatura globale, che era il debito tecnico della v4.

- **`features/`** contiene i componenti. Le schermate pesanti si caricano a richiesta con `lazy()`: Luoghi con Leaflet, Il tuo anno, Dati, Impostazioni.

## Avvio (obiettivo: Oggi in meno di 1 s)

`main.tsx` procede così:

1. apre il Repo;
2. se il PIN è attivo, mostra la schermata di blocco;
3. `loadInitial()` legge solo il giorno di oggi e le sue foto;
4. disegna;
5. solo dopo, `loadAllData()` carica e indicizza tutto il resto.

Misura con 5 anni di note e 500 foto: tra 68 e 156 ms fino a Oggi (`tests/e2e/perf.spec.ts`).

## Salvataggio

Il salvataggio delle note parte 300 ms dopo l'ultima modifica, separatamente per ogni giorno, e viene forzato quando l'app va in secondo piano (`flushSaves`).
In caso di errore compare un avviso persistente con «Riprova» (bug 9 della v4).
Un giorno che ha solo foto non viene mai eliminato (bug 1): `isEmptyBundle` controlla le foto nel loro store.

## Navigazione

Ci sono quattro schede: Oggi, Calendario, Programma, Strumenti.
Il pulsante centrale «Scrivi» apre l'editor del giorno selezionato.
Strumenti, editor e moduli si aprono come strati (`layers`) sopra le schede. Ogni strato aggiunge una voce alla cronologia, quindi il tasto Indietro di Android o del browser lo chiude.
Mentre uno strato è aperto, il contenuto sotto è `inert`.

## Notifiche e promemoria

`platform/reminders.ts` calcola, con una funzione pura, tutte le occorrenze dei prossimi 60 giorni:

- comprese le ricorrenze e le eccezioni;
- con i promemoria multipli (10 minuti, 1 ora, il giorno prima);
- con id stabili, al massimo 400.

`platform/notifications.ts` le consegna in due modi:

- **APK:** `@capacitor/local-notifications`, programmate dal sistema, che funzionano anche ad app chiusa. Si ricalcolano:
  - all'apertura;
  - a ogni modifica;
  - al riavvio del telefono, con il ripristino del plugin;
  - al cambio di fuso o di ora, e dopo un aggiornamento, tramite `TimeChangeReceiver`, che ricalcola l'istante dall'ora locale salvata nella notifica (D22).
- **Web:** un timer controlla le notifiche finché la pagina è aperta. Il limite è dichiarato in Impostazioni.

## Android (`android/`)

| Parte                       | Ruolo                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Plugin di Capacitor         | app, filesystem, local-notifications, share, splash-screen                                                     |
| `DiarioNativePlugin.java`   | Tutto il codice nativo specifico, in un solo plugin locale (D15)                                               |
| `MainActivity`              | Registra il plugin, applica `FLAG_SECURE` e riceve la condivisione e le scorciatoie                            |
| `DiarioWidget`              | Widget con l'agenda di oggi e il pulsante «Scrivi». Legge un riassunto senza testi privati che l'app gli passa |
| `TimeChangeReceiver`        | Ricalcola le notifiche al cambio di fuso, di ora o dopo un aggiornamento                                       |
| `res/xml/shortcuts.xml`     | Scorciatoie dell'icona: «Nuova nota», «Nuovo impegno»                                                          |
| `data_extraction_rules.xml` | Esclude il diario dal backup cloud e dal trasferimento tra dispositivi (D20)                                   |

`DiarioNativePlugin.java` gestisce:

- `FLAG_SECURE`;
- la condivisione verso l'app e le scorciatoie;
- l'aggiornamento del widget;
- i colori dinamici di Material You;
- la dettatura con `RecognizerIntent`;
- le schermate di sistema, con i percorsi Xiaomi e un ripiego;
- la cassaforte biometrica: una chiave nel Keystore con autenticazione obbligatoria cifra una copia della chiave dei dati e la sblocca con `BiometricPrompt` + `CryptoObject` (D21).

## Rete

La Content-Security-Policy in `index.html` permette solo `'self'`, più le immagini da `tile.openstreetmap.org`.
Il service worker mette in cache soltanto risorse della stessa origine.
Un test end-to-end fallisce se durante i flussi principali parte una richiesta verso un'altra origine.

## Test

| Tipo                               | Dove                | Cosa                                                                                                                                                                                                                  |
| ---------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unitari (Vitest, `fake-indexeddb`) | `tests/unit/`       | 79 test: date, ricorrenze ed eccezioni, ricerca e prestazioni, inserimento rapido, ICS, statistiche, migrazione v4 su fixture, storage (foto orfane, reset, cifratura, fusione), promemoria, contrasto WCAG dei token |
| End-to-end (Playwright, Pixel 7)   | `tests/e2e/`        | 7 flussi più una prova di prestazioni                                                                                                                                                                                 |
| End-to-end della 4.1               | `tests/e2e-legacy/` | 50 operazioni senza foto orfane, reset completo, nessun `confirm()`                                                                                                                                                   |

# Stato — Diario 5.1.0 (seconda mandata)

Aggiornato al 2026-12-05.

Legenda:

- ✅ completo e testato.
- 🟡 completo, ma verificabile solo su un telefono reale, oppure parziale (il motivo è indicato).
- ❌ non fatto.

## Seconda mandata

| #   | Punto                                         | Priorità | Stato                                                                                                                                                                                                                                                                                          |
| --- | --------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2   | Tastiera Gboard (B-01)                        | P0       | ✅ corretto, con test di regressione · 🟡 verifica su telefono da fare (`BUGS.md`)                                                                                                                                                                                                             |
| 9   | Umorometro: nuovi colori                      | P1       | ✅ contrasto AA verificato nei due temi, anello per il nero nel tema scuro, simboli                                                                                                                                                                                                            |
| 1   | Colori impegni: 48 tinte, esadecimale, motivi | P2       | ✅ contrasto AA calcolato per ogni tinta × motivo × secondo colore; palette nel backup                                                                                                                                                                                                         |
| 6   | Diario counter                                | P1       | ✅ contatori con totali, storico, riordino, disattiva/elimina con annulla; in Oggi, editor, ricordi, statistiche e backup                                                                                                                                                                      |
| 8   | Ordine delle sezioni                          | P1       | ✅ maniglie e frecce, sezioni nascondibili senza perdere dati; vale per Oggi ed editor; nelle impostazioni e nel backup                                                                                                                                                                        |
| 3   | Calendari esterni (ICS e sottoscrizioni)      | P1       | ✅ file e indirizzi webcal/https, RRULE, fusi e ora legale, sola lettura con marcatore, nascondi/rimuovi; rete solo con sottoscrizione · 🟡 sul web serve un server che permetta CORS                                                                                                          |
| 5   | Notifiche                                     | P1       | ✅ quattro tipi con interruttore, canale Android e testo propri; preavvisi da 0 a 1 giorno; scrivere con ora e giorni; contatori a fine giornata; permesso alla prima funzione; ricalcolo a riavvio e cambio di fuso · 🟡 consegna ad app chiusa da provare sul telefono (`MANUAL-TEST.md` §2) |
| 4   | Ricordi dinamici                              | P1       | ✅ otto fonti (canzoni comprese), cinque criteri di scelta con varietà, filtri per tipo, ricordi fissati, aperti con un tocco; scelta rinnovata a ogni apertura                                                                                                                                |
| 7   | Canzone del giorno                            | P2       | ✅ link Spotify/YouTube riconosciuti senza rete; lettore e oEmbed solo al tocco; «apri nel browser»; link sconosciuti come testo; in editor, Oggi e Ricordi                                                                                                                                    |
| 10  | Widget                                        | P2       | ✅ tre widget RemoteViews (agenda di 14 giorni, scrivi una nota, contatori con − e + ad app chiusa), contratto in `WIDGET-CONTRACT.md`, build Android riuscita · 🟡 da provare sul telefono (`MANUAL-TEST.md` §5)                                                                              |

## Fasi

| Fase                         | Criterio di uscita                                                    | Esito                                                                                              |
| ---------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 0 — Rilascio 4.1             | 50 operazioni senza foto orfane, reset totale, nessun `confirm()`     | ✅ `tests/e2e-legacy/v41.spec.ts`                                                                  |
| 1 — Fondamenta               | Migrazione delle fixture senza perdite, test verdi                    | ✅ 79 test unitari                                                                                 |
| 2 — Nuova interfaccia        | Ricerca < 200 ms su 5.000 giorni, contrasto AA, test end-to-end verdi | ✅ ricerca in pochi ms, contrasto testato, 7 flussi end-to-end                                     |
| 3 — APK e promemoria         | Build debug e release, prova manuale documentata                      | ✅ build fatte · 🟡 la prova manuale ([MANUAL-TEST.md](MANUAL-TEST.md)) va eseguita su un telefono |
| 4 — Approfondimenti e Luoghi | D1–D7, Luoghi, funzioni E residue, widget                             | ✅ · 🟡 widget da verificare su telefono                                                           |

## Obiettivi misurabili

| Obiettivo                                              | Misura                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Avvio fino a Oggi < 1 s con 5 anni di dati e 500 foto  | ✅ 68–156 ms in Chromium desktop, con profilo Pixel 7 (`tests/e2e/perf.spec.ts`) |
| Ricerca su 5.000 giorni < 200 ms                       | ✅ test unitario; nel browser 3 ms su 1.825 giorni                               |
| Nessuna ridisegnatura dell'intero diario a ogni azione | ✅ signal per giorno, indici aggiornati in modo mirato                           |
| Migrazione senza perdite sulle fixture                 | ✅                                                                               |
| APK release < 15 MB                                    | ✅ 1,6 MB (AAB 2,2 MB)                                                           |

## Bug P0 della v4

| #   | Correzione               | Test                                                                       |
| --- | ------------------------ | -------------------------------------------------------------------------- |
| 1   | Foto perse               | ✅ `storage.test.ts`, `migrate-v4.test.ts`, legacy                         |
| 2   | Reset incompleto         | ✅ `storage.test.ts`, legacy                                               |
| 3   | Promemoria fragili       | ✅ `reminders.test.ts` · 🟡 consegna ad app chiusa da provare sul telefono |
| 4   | Viste incoerenti         | ✅ `model.test.ts` («vista giorno e vista settimana coincidono»)           |
| 5   | Memoria e URL delle foto | ✅ `BlobImage` revoca gli URL; si caricano solo le foto visibili           |
| 6   | Ricorrenze               | ✅ `model.test.ts`, end-to-end «solo questa» con annullamento              |
| 7   | Umorometro da tastiera   | ✅ end-to-end                                                              |
| 8   | Dialoghi nativi          | ✅ nessun `confirm()`; annullamento di 5 s                                 |
| 9   | Errori silenziosi        | ✅ avviso persistente con «Riprova»; lettura illeggibile segnalata         |
| 10  | Statistiche fragili      | ✅ per categoria (D6); conteggi per parola intera (D23)                    |
| 11  | Conto alla rovescia      | ✅ nessuna ricostruzione del DOM                                           |
| 12  | Collisione CSS           | ✅ CSS riscritto per componente                                            |
| 13  | Vincoli orari            | ✅ 00:00–24:00, impegni oltre la mezzanotte (end-to-end)                   |
| 14  | Risorse mancanti         | ✅ font inclusi, manifest, icone, service worker                           |

## Funzioni

### A — Correzioni (P0)

✅ A3 · ✅ A5 · ✅ A6 · ✅ A7

### B — Dati e affidabilità (P1)

|                                          |                                                                                                                                                                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1 ZIP completo                          | ✅ end-to-end: esportazione → importazione in un profilo nuovo                                                                                                                                                         |
| B2 Importazione con anteprima e fusione  | ✅                                                                                                                                                                                                                     |
| B3 Schema versionato, migrazioni testate | ✅                                                                                                                                                                                                                     |
| B4 Date di creazione e modifica          | ✅                                                                                                                                                                                                                     |
| B5 IndexedDB, un record per giorno       | ✅                                                                                                                                                                                                                     |
| B6 Backup automatico                     | ✅ APK: cartella Documenti, ultimi 5 file · 🟡 web: cartella scelta solo dove esiste `showDirectoryPicker` (Chrome, Edge); altrove, quando il backup è dovuto, un avviso ricorda di farlo da Strumenti › Dati e backup |
| B7 PIN e blocco automatico (5 min)       | ✅ · 🟡 impronta: implementata con Keystore + BiometricPrompt, da provare sul telefono                                                                                                                                 |
| B8 Cifratura AES-GCM + PBKDF2, avviso    | ✅ test unitario + end-to-end                                                                                                                                                                                          |
| B9 Persistenza spiegata                  | ✅                                                                                                                                                                                                                     |

### C — Scrittura

|                                           |                                                                                                                                                     |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1 Grassetto, elenchi, citazioni          | ✅                                                                                                                                                  |
| C2 Domande guida personalizzabili         | ✅                                                                                                                                                  |
| C3 Bozza sempre salvata, conteggio parole | ✅                                                                                                                                                  |
| C4 Dettatura                              | 🟡 Web Speech API e `RecognizerIntent` su APK. Prima del primo uso un avviso spiega che il servizio vocale del sistema può elaborare l'audio online |
| C5 Completamento e pannello hashtag       | ✅                                                                                                                                                  |
| C6 Ricerca avanzata                       | ✅                                                                                                                                                  |
| C7 Ricerca negli impegni                  | ✅                                                                                                                                                  |
| C8 Accenti e maiuscole                    | ✅                                                                                                                                                  |

### D — Approfondimenti

✅ D1 mappa dell'anno · ✅ D2 media mobile a 7 giorni · ✅ D3 riepilogo settimana/mese con foto e note principali · ✅ D4 confronto con gli anni passati · ✅ D5 correlazioni umore/meteo e umore/categoria · ✅ D6 per categoria · ✅ D7 «Il tuo anno» con esportazione PNG

### E — Pianificazione

✅ E1 categorie e filtri · ✅ E2 trascinamento nella settimana (anche da tastiera: Alt+frecce) · ✅ E3 inserimento rapido it/en · ✅ E4 ICS in entrata e in uscita · ✅ E5 10 min / 1 h / giorno prima · ✅ E6 conto alla rovescia fissato · ✅ E7 fine ed eccezioni

### F — Foto e ricordi

|                                              |                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| F1 Galleria a griglia con didascalie         | ✅                                                                                                              |
| F2 Qualità di compressione                   | ✅                                                                                                              |
| F3 «Oggi nel tempo» con notifica facoltativa | ✅                                                                                                              |
| F4 Scatto dall'app                           | 🟡 campo file con `capture`: su APK apre la fotocamera tramite la WebView di Capacitor; da provare sul telefono |

### G — Piattaforma

|                             |                                                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 Widget                   | 🟡 widget nativo con l'agenda di oggi (senza testi delle note) e il pulsante «Scrivi»; da provare sul telefono                                                                     |
| G2 Condivisione verso l'app | 🟡 su APK aggiunge il testo condiviso alla nota di oggi; sul web non c'è il Web Share Target, perché richiederebbe un'installazione come PWA e un service worker che gestisce POST |
| G3 Scorciatoie dell'icona   | ✅ APK (`shortcuts.xml`) e PWA (`manifest.shortcuts`)                                                                                                                              |
| G4 Offline, font inclusi    | ✅                                                                                                                                                                                 |
| G5 Temi e colore dinamico   | ✅ · 🟡 colore dinamico solo su Android 12 e successivi                                                                                                                            |
| G6 Italiano e inglese       | ✅                                                                                                                                                                                 |
| G7 Luoghi                   | ✅ elenco, mappa OSM a richiesta, «usa posizione attuale» solo al tocco                                                                                                            |

### H — Accessibilità

✅ H1 contrasto (test) · ✅ H2 ruoli ed etichette · ✅ H3 movimento ridotto e scala del carattere · ✅ H4 44 px
🟡 Nessuna prova con TalkBack su un telefono reale.

### I — Qualità

✅ I1 · ✅ I2 · ✅ I3 (ESLint + Prettier) · ✅ I4 versione e novità in Impostazioni

## Cosa manca e perché

- **Prova sul telefono.** Notifiche ad app chiusa, riavvio, cambio di fuso, impronta, widget, fotocamera, dettatura, percorsi Xiaomi e TalkBack.
  L'ambiente di sviluppo non ha né un telefono né un emulatore con accelerazione.
  La lista dei passi è in [MANUAL-TEST.md](MANUAL-TEST.md).
- **Percorsi delle schermate Xiaomi.** Cambiano tra MIUI e HyperOS. Il pulsante prova le intent note e, se non funzionano, apre i dettagli dell'app. Vanno verificati su un telefono reale.
- **Web Share Target (G2 sul web).** Escluso: vedi sopra.
- **Sincronizzazione.** Non richiesta. Il modello è pronto (id stabili, `updatedAt`).

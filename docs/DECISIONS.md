# Decisioni

Registro delle scelte non ovvie prese durante lo sviluppo della v5. Formato: data · decisione · alternativa scartata · motivo.

## 2026-12-05 — Avvio

### D1. Il file originale e gli asset della v4 vanno in `reference/`

- **Scelta:** `index.html`, `manifest.json`, `sw.js`, `mappa-test.html` e le icone della v4 sono stati spostati in `reference/` (`reference/index-v4.html` resta identico byte per byte all'originale).
- **Scartata:** lasciarli alla radice accanto al nuovo progetto Vite.
- **Motivo:** la radice ora è un progetto Vite; tenere un secondo `index.html` alla radice confonderebbe la build. Il prompt diceva che manifest, icone e `sw.js` mancavano: in realtà erano nel repository. Sono conservati come riferimento e la v5 li rigenera dalla nuova identità visiva.

### D2. Preact (con `@preact/signals`) invece di Svelte

- **Scelta:** Preact 11 + signals.
- **Scartata:** Svelte 5.
- **Motivo:** Preact pesa circa 4 kB, è TypeScript/JSX puro (niente compilatore dedicato né file `.svelte` da imparare per chi riprende il progetto), e i signals danno aggiornamenti mirati: un componente si ridisegna solo quando cambia il dato che legge, così nessuna azione ridisegna tutto il diario (obiettivo «nessuna ridisegnatura dell'intero diario»).

### D3. Wrapper IndexedDB: `idb` (1 kB)

- **Scartata:** wrapper scritto a mano; Dexie (~25 kB).
- **Motivo:** `idb` aggiunge solo le promesse sopra l'API nativa, senza un modello proprio. I test usano `fake-indexeddb`.

### D4. ZIP: `fflate`

- **Scartata:** JSZip (~100 kB, più lento).
- **Motivo:** è piccolo, veloce e funziona in modo sincrono e asincrono. Serve all'esportazione completa B1 e all'importazione B2.

### D5. Icone: `lucide-preact`

- **Motivo:** il prompt chiede Lucide con tratto 1,5 px. Il pacchetto si può alleggerire con il tree-shaking: entrano nella build solo le icone importate.

### D6. Mappa dei Luoghi: Leaflet caricato a richiesta

- **Scartata:** MapLibre (~200 kB, WebGL); OpenLayers.
- **Motivo:** Leaflet pesa circa 40 kB gzip ed era già stato provato in `mappa-test.html`. Si carica con `import()` solo all'apertura dello strumento Luoghi, quindi non pesa sull'avvio e non fa chiamate di rete altrove.

### D7. Font da `@fontsource-variable` (Fraunces con asse `opsz`, Inter)

- **Motivo:** i font sono inclusi nella build (G4, offline) e non si chiama Google Fonts. Per Fraunces si usa il file con l'asse ottico.

### D8. Service worker scritto a mano, generato da un plugin Vite di 40 righe

- **Scartata:** `vite-plugin-pwa` + Workbox.
- **Motivo:** basta un precache di tutti i file della build con versione nel nome della cache. Così si evitano una ventina di dipendenze transitive, e il file generato è leggibile.

### D9. Archiviazione: un record per giorno, entità logiche separate

- **Scelta:** nel modello TypeScript Giorno, Nota, Impegno, Foto, Categoria, Luogo e Impostazioni sono entità separate (`src/model/types.ts`). In IndexedDB lo store `days` contiene **un record per giorno** con i metadati del giorno più l'elenco delle sue note (B5). Impegni, foto (metadati), blob delle foto, miniature, categorie, luoghi, conti e impostazioni hanno store propri.
- **Scartata:** uno store per le note con indice per data.
- **Motivo:** il prompt chiede sia entità separate sia «un record per giorno». Raggruppare le note nel giorno rende l'avvio e la cifratura per-record molto più veloci (circa 3.650 record in 10 anni invece di 15.000), e le note hanno comunque id, giorno, tipo e date proprie, pronte per una futura sincronizzazione.

### D10. Date e orari come stringhe locali

- **Scelta:** giorni `YYYY-MM-DD`, impegni `YYYY-MM-DDTHH:mm` in **orario locale senza fuso**.
- **Motivo:** un impegno alle 9:00 deve restare alle 9:00 anche dopo un cambio di ora legale o un viaggio. Le notifiche vengono ricalcolate in istanti assoluti solo al momento della programmazione.

### D11. Cifratura: chiave dati casuale incapsulata dal PIN

- **Scelta:** una chiave AES-GCM 256 bit casuale (DEK) cifra i record. La DEK è cifrata («wrapped») con una chiave derivata dal PIN tramite PBKDF2-SHA-256, 600.000 iterazioni, sale casuale. Cambiare il PIN ricifra solo la DEK. Le chiavi di indice (data, id) restano in chiaro, il contenuto no.
- **Scartata:** derivare direttamente dal PIN la chiave dei dati.
- **Motivo:** cambiare PIN non richiede di ricifrare il diario. L'impronta nell'APK sblocca una copia della DEK protetta dal Keystore Android (vedi D15). Limite onesto: un PIN di 4-6 cifre resiste poco a un attacco offline sul file del database, quindi l'app consiglia un PIN lungo. Tutto è documentato in `docs/privacy.md`.

### D12. Ricorrenze: regola semplice + eccezioni per data

- **Scelta:** `rule = {freq: daily|weekly|monthly|yearly, interval, until?}`. Le eccezioni sono una mappa `data originale → {skip} | {override}`. «Questa e le successive» divide la serie: la vecchia finisce il giorno prima e ne nasce una nuova con `seriesOf` che punta all'originale.
- **Scartata:** RRULE completo (RFC 5545).
- **Motivo:** copre tutto ciò che la v4 permetteva più data di fine ed eccezioni (E7). Si converte da e verso ICS per i casi semplici. Se una ricorrenza mensile cade il 31, nei mesi senza 31 viene saltata (come in RFC 5545).

### D13. Categorie migrate dai colori della v4

- **Scelta:** ogni colore usato dagli impegni v4 diventa una categoria, con il colore originale e come nome il titolo più frequente tra gli impegni di quel colore (es. «Lavoro»).
- **Motivo:** conserva l'aspetto e dà alle statistiche per categoria (D6) un punto di partenza sensato, senza indovinare dal testo. Le parole «lavoro» e «corsa» delle preferenze v4 restano solo come nome suggerito.

### D14. Rilascio interno 4.1 in `legacy/index-v4.1.html`

- **Scelta:** la fase 0 corregge una copia della v4 (A1, A2, A3, A6, A7, B9) e aggiunge un'esportazione JSON completa, foto comprese in base64, che la v5 sa importare.
- **Motivo:** `reference/index-v4.html` non si tocca. Chi usa ancora la v4 sulla sua origine web ha così una correzione immediata e un ponte sicuro verso l'APK, che da solo non vede quei dati.

### D15. Codice nativo Android in un plugin locale `DiarioNative` (Java)

- **Scelta:** FLAG_SECURE, testo condiviso verso l'app (G2), scorciatoie dell'icona (G3), widget (G1), apertura delle schermate Xiaomi e degli allarmi precisi, colori dinamici (G5) e cassaforte biometrica della chiave (Keystore + BiometricPrompt con CryptoObject) stanno in un unico plugin dentro `android/app`.
- **Scartata:** cinque o sei plugin di terze parti.
- **Motivo:** meno dipendenze, nessun codice esterno con accesso ai dati, e un solo posto da aggiornare.

### D16. TypeScript 6.0 e non 7.0

- **Motivo:** `typescript-eslint` supporta TypeScript fino a < 6.1. La 7.0 (il port in Go) arriverà quando lo supporterà il lint.

### D17. Ambiente di build: SDK installato da riga di comando

- **Scelta:** Android SDK (platform 37, build-tools 37.0.0, platform-tools) installato in `~/android-sdk` con `sdkmanager`. Nel sandbox `dl.google.com` era bloccato: è stato creato un ambiente con quell'host consentito.
- **Motivo:** il prompt chiede di installarlo dalla riga di comando.

### D18. Accento chiaro #B04832 al posto di #C8553D (2026-12-05)

- **Scelta:** l'accento del tema chiaro è `#B04832`; le tinte morbide (`--accent-soft`, `--blue-soft`) sono il 10% del colore sulla superficie.
- **Scartata:** `#C8553D` della tabella del prompt.
- **Motivo:** `#C8553D` su carta dà 3,9:1, sotto il 4,5:1 richiesto da WCAG AA per il testo. `#B04832` dà 4,93:1 su carta e 5,50:1 con testo bianco sopra. Stessa famiglia di colore, verificato da `tests/unit/contrast.test.ts`.

### D19. Scala dell'umore ricalibrata (2026-12-05)

- **Scelta:** `#3F5F9E, #86B6D6, #8F887A, #EBA048, #C64B2B` (da freddo a caldo, neutro al centro).
- **Scartata:** la prima scala `#4E6FA8 … #D35F3A`.
- **Motivo:** il validatore della palette (separazione percettiva in OKLab, simulazione di daltonismo) dava 10,3 di ΔE tra «Così così» e «Bene» per la visione normale, sotto la soglia di 15. Con la nuova scala ogni coppia vicina supera 15 (visione normale) e 14 (protanopia/deuteranopia), in chiaro e in scuro. Il colore non è mai l'unica informazione: l'umore ha sempre la sua etichetta (H2).

### D20. Niente backup cloud di Android (2026-12-05)

- **Scelta:** `allowBackup=false` e regole di estrazione dati che escludono tutto, sia dal backup cloud sia dal trasferimento tra dispositivi.
- **Scartata:** il backup automatico predefinito di Android.
- **Motivo:** il prompt vieta servizi esterni. Il backup automatico copierebbe il database del diario (anche in chiaro, se il PIN non è attivo) sui server di Google. Il backup dell'utente resta il file ZIP, manuale o automatico in Documenti/Diario (B6).

### D21. Rimosso `@aparajita/capacitor-biometric-auth` (2026-12-05)

- **Scelta:** l'impronta passa dal plugin locale `DiarioNative` (Keystore + `BiometricPrompt` con `CryptoObject`), con la sola dipendenza `androidx.biometric`.
- **Scartata:** il plugin di terze parti installato all'inizio.
- **Motivo:** quel plugin verifica l'identità ma non lega la chiave del diario all'autenticazione. Con `CryptoObject` la copia della chiave si decifra solo dopo un'impronta valida e viene invalidata se si aggiunge una nuova impronta. Una dipendenza in meno.

### D22. Fuso orario e ora legale: ricalcolo nativo dei promemoria (2026-12-05)

- **Scelta:** ogni notifica programmata porta con sé l'ora locale di consegna (`extra.local`). Un ricevitore Android (`TimeChangeReceiver`) su `TIMEZONE_CHANGED`, `TIME_SET` e `MY_PACKAGE_REPLACED` ricalcola l'istante da quell'ora locale e fa riprogrammare tutto al sistema. Il riavvio è coperto dal ricevitore del plugin delle notifiche. All'apertura l'app ricalcola comunque i 60 giorni.
- **Scartata:** aspettare la riapertura dell'app.
- **Motivo:** un impegno «alle 18» resta alle 18 dopo un viaggio o il cambio dell'ora, anche se l'app non viene aperta.

### D23. Ricerca per sottostringa, statistiche per parola intera (2026-12-05)

- **Scelta:** la ricerca trova anche parti di parola («cine» trova «cinese»), ignorando maiuscole e accenti. Le statistiche contano solo parole intere.
- **Motivo:** chi cerca mentre scrive si aspetta risultati dalla prima lettera. Il bug della v4 sulle parole intere riguardava i conteggi delle statistiche, ed è corretto lì.

### D24. Node 24 per la CLI di Capacitor (2026-12-05)

- **Scelta:** Capacitor CLI 9 richiede Node ≥ 24. Vite, i test e la build web funzionano anche con Node 22. Per `npm run android:*` serve Node 24.
- **Motivo:** documentato in README per evitare l'errore all'avvio della CLI.

### D25. Viste legate a una data: `useMemo` e non `useComputed` (2026-12-05)

- **Scelta:** dove il calcolo dipende da una data ricevuta come proprietà (Programma, «Oggi nel tempo») si usa `useMemo` con le dipendenze esplicite, non `useComputed`.
- **Motivo:** `useComputed` si ricalcola solo quando cambiano i segnali letti al suo interno. Con una data passata come proprietà la vista restava ferma al primo giorno: un bug trovato dai test end-to-end.

### D26. Dettatura: avviso prima del primo uso (2026-12-05)

- **Scelta:** la dettatura (C4) usa il servizio vocale del sistema: Web Speech API sul web, `RecognizerIntent` su APK. Al primo tocco del microfono un dialogo spiega che l'audio può essere elaborato online dal fornitore del servizio. L'avviso si ripete finché l'utente non conferma.
- **Scartata:** un riconoscimento vocale incluso nell'app (modelli da decine di MB, contro il limite di 15 MB); oppure nessuna dettatura.
- **Motivo:** il diario non invia nulla da sé, ma Chrome e molti telefoni elaborano l'audio sui server di Google. È un'azione esplicita dell'utente e va dichiarata (`docs/privacy.md`).

### D27. Niente Web Share Target sulla PWA (2026-12-05)

- **Scelta:** la condivisione verso l'app (G2) funziona solo nell'APK.
- **Motivo:** sul web richiede un'installazione come PWA, una voce `share_target` con POST gestita dal service worker e la scrittura su IndexedDB dal worker, che però non può decifrare il diario quando il PIN è attivo. Il costo è alto per un caso marginale: sul web si può copiare e incollare.

### D28. Backup automatico sul web: promemoria invece del download silenzioso (2026-12-05)

- **Scelta:** dove non si può scegliere una cartella (Firefox, Safari) o il permesso è scaduto, il backup automatico non scarica file da solo. Mostra un avviso, una volta per sessione, che porta a «Esegui ora».
- **Motivo:** un download non richiesto a ogni avvio sarebbe invadente, e il browser lo bloccherebbe senza un gesto dell'utente.

### D29. Schermate per lo store da un diario inventato (2026-12-05)

- **Scelta:** `tools/store-screens.mjs` compila un diario di esempio e cattura le schermate a 1080×2400, nei temi chiaro e scuro.
- **Motivo:** si possono rigenerare dopo ogni cambio di interfaccia e non contengono dati reali.

## 2026-12-09 — Seconda mandata

### D30. `captureInput` spento; attributi dei campi in un solo modulo

- **Scelta:** `android.captureInput: false`. Gli attributi dei campi di testo (`autocomplete`, `autocorrect`, `spellcheck`, `autocapitalize`, `inputmode`) stanno in `src/ui/textinput.ts` e si applicano con uno spread (`{...PROSE}`).
- **Scartata:** tenere `captureInput` e aggiungere un plugin per la tastiera.
- **Motivo:** `captureInput` sostituisce la connessione IME di Chrome con una semplificata, e toglie a Gboard composizione, correzione e dettatura (BUGS.md B-01). Un solo modulo per gli attributi evita che un campo nuovo nasca senza.

### D31. Un caricamento in background non sostituisce mai ciò che l'utente ha appena scritto

- **Scelta:** `loadAllData` conserva la copia in memoria dei giorni modificati durante il caricamento o con un salvataggio in attesa o in corso.
- **Motivo:** era la causa della riscrittura del campo durante la composizione, e una perdita di dati silenziosa (B-01).

### D32. Umore: nero → rosso → grigio → verde chiaro → verde, con anello e simbolo

- **Scelta:** una tavolozza per tema (`MOOD_LIGHT`, `MOOD_DARK`). Per ogni livello ci sono le variabili `--mood-N`, `-tint`, `-ring` e `-on`. Ogni livello ha un simbolo (`−−`, `−`, `=`, `+`, `++`) mostrato nell'umorometro e nelle chip. Sostituisce D19.
- **Scartata:** un solo colore per entrambi i temi. Il nero sul fondo scuro (1,3:1) sarebbe invisibile.
- **Scartata:** un bordo chiaro su tutti i livelli. Appesantisce la mappa dell'anno.
- **Motivo:** la richiesta dell'utente (verde = bella giornata). Rosso e verde sono la coppia peggiore per il daltonismo, quindi il significato passa anche da simbolo e testo. Il numero salvato resta lo stesso: nessuna migrazione.

### D33. Colori degli impegni come token; motivi in SVG; testo nero puro o bianco

- **Scelta.**
  - Un impegno salva `style: { color, pattern?, color2? }`, dove un colore è un token (`blu-4`, famiglia e passo) oppure un esadecimale `#RRGGBB`.
  - Il token si risolve in un solo punto (`src/model/colors.ts`), così Programma, Oggi, Calendario e il futuro widget mostrano la stessa tinta.
  - I motivi sono tessere SVG ripetute (data URI) sopra il colore base, con opacità fissa 0,55. Senza secondo colore se ne calcola uno più scuro o più chiaro del base.
  - Il testo è bianco oppure nero puro (`#000`): con il nero puro qualsiasi sfondo raggiunge almeno 4,5:1 con uno dei due.
  - Se il motivo porta il contrasto sotto 4,5:1 in qualche punto, titolo e ora ricevono una «targhetta» del colore base.
  - Il colore si può cambiare anche per una sola occorrenza di una serie (`override.style`, `null` torna al colore della serie).
  - La tavolozza personale (massimo 24 colori) sta nelle impostazioni. Nell'importazione per fusione si aggiungono solo i colori mancanti.
  - Nell'ICS lo stile viaggia in `X-DIARIO-STYLE`, che gli altri calendari ignorano.
- **Alternative scartate.**
  - Salvare l'esadecimale risolto: un ritocco futuro della tavolozza non arriverebbe agli impegni esistenti.
  - Motivi con `repeating-linear-gradient`: zebrato e diagonale sì, ma mucca, pois e onde no.
  - Testo `#1B1A17` (l'inchiostro dell'app): su alcune tinte medie si ferma a 4,47:1.
- **Verifica.** `tests/unit/colors.test.ts` prova il contrasto di tutte le 48 tinte × 7 motivi × secondi colori; `tests/e2e/colors.spec.ts` prova scelta, persistenza e backup.

### D34. Diario counter: definizioni in un nuovo store, valori nel record del giorno

- **Scelta.**
  - Le definizioni (nome, icona, colore, passo, unità, attivo, ordine) stanno nello store `counters`. Il database passa alla versione 2, che aggiunge solo store nuovi (`counters` e `calendars`, quest'ultimo per il punto 3): nessun dato esistente viene riscritto.
  - Il valore di un giorno sta in `Day.counters[id]`. Così segue senza codice nuovo salvataggio, cifratura, backup, fusione e il segno «giorno con contenuto» del calendario.
  - Lo zero non viene salvato; i valori non scendono sotto zero e si arrotondano a tre decimali (passi come 0,1).
  - Un tocco su + o − viene scritto subito, senza la pausa usata per il testo: è già una modifica completa, e chiudere l'app subito dopo non deve perderla.
  - Disattivare nasconde il contatore da Oggi e dall'editor, ma la storia resta. Eliminare toglie anche i valori nei giorni, dopo conferma; «Annulla» rimette contatore e valori.
  - Lo storico mostra barre giornaliere della settimana (lun–dom) o del mese, con frecce per i periodi precedenti.
  - Nelle statistiche c'è un riquadro per contatore, non un grafico comune: unità diverse non stanno sulla stessa scala.
  - Il contatore d'esempio «cacche» viene creato la prima volta che si apre la sezione, se non ce ne sono altri. Un flag nelle impostazioni impedisce di ricrearlo dopo un'eliminazione.
  - Gli strati ascoltano Esc e Tab sul documento (solo lo strato in cima): prima, se l'elemento con il fuoco spariva, Esc non chiudeva più lo strato.
- **Alternative scartate.**
  - Un record per valore (contatore × giorno) in uno store dedicato: più flessibile, ma avrebbe richiesto un percorso nuovo per backup, fusione e cifratura.
  - Definizioni nelle impostazioni: in una fusione le impostazioni non si importano, e i contatori sono contenuto dell'utente.
  - Lasciare i valori orfani dopo l'eliminazione: chi elimina si aspetta che i dati spariscano.

### D35. Ordine delle sezioni: un elenco unico, la visibilità delle domande guida resta nel loro flag

- **Scelta.**
  - `settings.sections = { order, hidden }`, ripulito a ogni lettura: id sconosciuti tolti, doppioni tolti, sezioni mancanti aggiunte in coda. Un backup vecchio o modificato a mano non rompe nulla.
  - Oltre alle nove sezioni richieste ci sono «Domande personali» (le domande guida aggiunte dall'utente) e «Luoghi»: senza, una parte dell'editor resterebbe fuori dall'ordine.
  - L'ordine predefinito è quello dell'editor della prima mandata: chi non lo cambia non vede differenze.
  - Per Sogni, Riflessioni e Cosa ho imparato la visibilità è il flag `enabled` della domanda guida, che esisteva già: una sola fonte di verità, e le due schermate restano coerenti.
  - Nascondere non tocca i dati. Se una sezione nascosta ha contenuto nel giorno aperto, l'editor mostra un chip per aprirla.
  - In Oggi l'ordine decide quale testo fa da anteprima al foglio (la prima sezione visibile con testo), l'ordine dei chip umore e meteo e l'ordine dei blocchi contatori, foto e canzone sotto il foglio.
  - Nell'importazione per fusione le impostazioni non si toccano (regola della prima mandata), con un'eccezione: se qui l'ordine è ancora quello predefinito, si adotta quello del backup.
  - Il trascinamento usa i pointer event (dito, mouse, penna) e scambia la riga con la vicina appena se ne supera la metà. Le frecce restano l'alternativa accessibile e annunciano la nuova posizione.
- **Alternative scartate.**
  - Una libreria di drag and drop: troppo peso per un elenco di 11 righe.
  - L'API HTML5 drag and drop: non funziona con il tocco su Android WebView.
  - Una visibilità separata per le domande guida: due interruttori per la stessa cosa.

### D36. Calendari esterni: archivio separato in sola lettura, istanti calcolati all'importazione

- **Scelta.**
  - Ogni calendario è un record dello store `calendars` (creato con la versione 2 del database). Contiene gli eventi già espansi e l'elenco degli eventi nascosti. Gli impegni propri non vengono mai toccati: rimuovere un calendario cancella solo quel record.
  - Le ripetizioni si espandono sulla data «da orologio» nel fuso del calendario; poi ogni istanza diventa un istante UTC con `Intl`. Così un evento delle 9:00 a Roma resta alle 9:00 anche dopo il cambio dell'ora legale. Un orario che non esiste (l'ora saltata a marzo) va avanti di un'ora, come fanno Google e Apple.
  - Fusi riconosciuti: nomi IANA, nomi Windows (tabella), nomi con un IANA dentro, UTC. Un fuso sconosciuto si tratta come ora locale e la schermata lo segnala.
  - Finestra: da un anno indietro a due anni avanti, al massimo 20.000 eventi per calendario. Ripetizioni infinite non bloccano l'app.
  - Gli eventi esterni si leggono soltanto. Nell'agenda, nel calendario e nella pianificazione hanno il simbolo del collegamento e il nome del calendario. Non si trascinano, e aprendoli si vede una scheda con «Nascondi questo evento» e «Gestisci il calendario».
  - Rete: nessuna richiesta senza una sottoscrizione. Gli aggiornamenti partono 5 secondi dopo l'apertura, poi ogni 15 minuti, al ritorno in primo piano e al ritorno della connessione, solo per i calendari scaduti. Dopo un errore si riprova dopo 30 minuti. Offline non si prova.
  - Nell'APK la lettura passa dall'HTTP nativo di Capacitor, che non ha limiti CORS, e usa ETag e Last-Modified. Sul web si usa `fetch` senza cookie né referrer, e senza intestazioni personalizzate, per non far partire una richiesta preliminare CORS. A riconoscere un calendario invariato ci pensa un'impronta del contenuto.
  - La politica di sicurezza dei contenuti (CSP) ora permette `connect-src https:`. Senza, il browser blocca le sottoscrizioni prima ancora di inviare la richiesta. Il limite «nessuna rete senza sottoscrizione» sta nel codice ed è verificato dai test e2e, che registrano ogni richiesta.
  - Un `.ics` oltre i 10 MB o senza `BEGIN:VCALENDAR` viene rifiutato con un messaggio chiaro.
- **Alternative scartate.**
  - Copiare gli eventi tra gli impegni propri: si mescolerebbero ai dati dell'utente, e rimuovere il calendario diventerebbe rischioso.
  - Espandere le ricorrenze a ogni disegno: più lento, e con 20.000 eventi la pianificazione rallenterebbe.
  - Una libreria ICS (ical.js): pesa circa 70 kB, e servivano comunque la gestione dei fusi Windows e la finestra limitata.
  - Aggiornare in background con l'app chiusa: sarebbe servito un lavoro nativo periodico. La richiesta dice «quando l'app è in uso».

### D37. Notifiche: un canale per tipo, piani calcolati e sostituiti in blocco

- **Scelta.**
  - Quattro tipi (impegni, scrivere, «Oggi nel tempo», contatori), ognuno con un canale Android: `promemoria`, `scrivere`, `ricordi`, `contatori`. Il canale degli impegni tiene l'id della prima mandata, così chi l'aveva già regolato non perde le sue scelte. Al cambio di lingua i canali si ricreano: Android aggiorna solo nome e descrizione.
  - Tutti i tipi passano dalla stessa pianificazione: funzioni pure, testate, che producono l'elenco delle prossime notifiche (impegni per 60 giorni, gli altri per 14 o 30). L'elenco sostituisce quello programmato. Ogni notifica ha un id stabile e l'ora locale (`local`), che il ricevitore nativo usa al cambio di fuso o di ora legale. Al riavvio del telefono le ripristina il plugin.
  - «Ho già scritto oggi» conta il testo, l'umore, le foto e le altre sezioni, ma non i contatori. «Contatori aggiornati» vuol dire che oggi almeno un contatore attivo ha un valore diverso da zero. Lo zero non si salva (D34), quindi non si distingue da «non segnato».
  - Si ricalcola solo quando cambia la risposta a queste due domande, non a ogni tasto: riprogrammare 400 allarmi mentre si scrive sarebbe uno spreco.
  - Il permesso si chiede una volta sola, alla prima funzione accesa o al primo impegno salvato con un promemoria. In quel caso si accendono anche i promemoria degli impegni: chi spunta «10 minuti prima» si aspetta l'avviso. Dopo, si chiede solo dal pulsante nelle impostazioni. Gli avvisi sul permesso compaiono solo se almeno un tipo è acceso.
  - I tipi nuovi partono spenti.
  - Il tocco porta nel posto giusto: impegno → Programma del giorno; scrivere → editor del giorno; ricordi e contatori → Oggi. Sul web il service worker passa il tocco alla pagina.
- **Alternative scartate.**
  - Notifiche ripetute di Android (`schedule.every` / `on`): non si può saltare il giorno in cui hai già scritto, e al cambio di fuso non si ricalcolano dall'ora locale.
  - Un solo canale con categorie: l'utente non potrebbe spegnere un tipo dalle impostazioni di sistema.

### D38. Ricordi dinamici: una scelta pura e testata, una carta per data

- **Scelta.**
  - `pickMemories(oggi, fonti, opzioni)` è una funzione pura: le fonti arrivano come funzioni di lettura, il caso come parametro. I test controllano ogni criterio con un generatore deterministico.
  - Ordine: fissati, poi stessa data negli anni passati (l'anno scorso con l'etichetta «Un anno fa»; se quel giorno è vuoto, il più vicino entro 3 giorni), poi un mese fa, poi un giorno della stessa settimana dell'anno scorso, infine uno a caso più vecchio di 30 giorni. Al massimo 8 carte, una per data: meglio date diverse che quattro carte dello stesso giorno.
  - Varietà: per ogni data si sceglie il tipo meno usato finora (a parità: foto, frase, canzone, impegno, giornata piena, umore, contatore, meteo). Il ricordo a caso evita le ultime 20 date mostrate (salvate in `localStorage`, perché sono stato dell'interfaccia e non dati del diario) e, se può, il tipo già più presente.
  - «Giornate in cui hai scritto di più»: il 10% dei giorni con più parole, con almeno 150 parole, così un diario piccolo non chiama «piena» una giornata di tre righe.
  - Frasi: da 25 a 220 caratteri, senza formattazione. A ogni apertura può uscirne un'altra.
  - Ricordi fissati: chiave `tipo|data|riferimento` (foto, frase, impegno, contatore) nelle impostazioni, massimo 50. Se il contenuto sparisce, sparisce anche la carta, senza errori.
  - I filtri (tipi mostrati) stanno nelle impostazioni; nessun filtro vuol dire tutti i tipi.
  - Si ricalcola all'apertura di Oggi, al ritorno in primo piano, con «Altri ricordi» e quando cambiano i dati, non a ogni tasto.
- **Alternative scartate.**
  - Più carte per la stessa data: la fila diventava lunga e ripetitiva.
  - Un generatore casuale con seme giornaliero: la richiesta vuole ricordi aggiornati a ogni apertura.
  - Un elenco dei ricordi già visti nel database: sarebbe finito nei backup per niente.

### D39. Canzone del giorno: riconoscimento locale, rete solo al tocco

- **Scelta.**
  - `Day.song` contiene il link canonico e il servizio, oppure il testo così com'è. Titolo e autore si aggiungono dopo il primo «Ascolta qui». Il riconoscimento dei link (Spotify: brano, album, playlist, episodio, podcast, artista; YouTube: `watch`, `youtu.be`, Music, Shorts, `embed`) è una funzione pura, senza rete.
  - Nessuna richiesta prima del tocco: niente anteprime, copertine o titoli automatici. Al tocco di «Ascolta qui» si carica il lettore in un iframe e si chiede oEmbed. Le copertine non si scaricano mai: sarebbero un'altra richiesta a server di terzi.
  - YouTube dal dominio `youtube-nocookie.com`. La CSP elenca solo i due domini dei lettori in `frame-src`.
  - Sull'APK «Apri nel browser» usa un intent `ACTION_VIEW` (metodo nativo `openUrl`, solo https): apre l'app di Spotify o YouTube se c'è. Sul web apre una nuova scheda senza referrer.
  - oEmbed sull'APK passa dall'HTTP nativo; sul web da `fetch` senza cookie né referrer. Se non risponde (CORS, rete), il titolo resta il link e il lettore funziona lo stesso.
  - Senza connessione «Ascolta qui» è disattivato e lo dice; il link resta salvato.
- **Alternative scartate.**
  - Leggere il titolo appena si incolla il link: comodo, ma manda il link a Spotify o YouTube senza un'azione esplicita.
  - Le API di Spotify o YouTube: servono chiavi e account, e un servizio esterno fisso.
  - Il lettore subito visibile: l'iframe chiama il servizio già all'apertura del giorno.

### D40. Widget: RemoteViews in Java, dati anticipati nelle SharedPreferences, coda per i contatori

- **Scelta.**
  - Tre widget con `RemoteViews` in Java, come il resto del codice nativo (plugin, ricevitori). Layout semplici (`LinearLayout`, `TextView`, `ImageView`), colori in `values` e `values-night`.
  - Contratto scritto prima del codice (`docs/WIDGET-CONTRACT.md`). L'app invia con `syncWidgets` un unico JSON: testi tradotti, agenda dei prossimi 14 giorni, contatori attivi, valori di ieri e di oggi, blocco. Il widget sceglie da solo il giorno corrente. Così resta giusto anche se l'app non viene aperta per giorni, e a mezzanotte (allarme inesatto, più `TIME_SET` e `TIMEZONE_CHANGED`) passa al giorno nuovo.
  - Contatori ad app chiusa: il tocco su − o + aggiunge un delta a una coda nelle `SharedPreferences`. Il widget mostra «valore inviato + delta in coda» e si ridisegna subito. All'avvio e al ritorno in primo piano, a dati caricati, l'app svuota la coda (`consumeCounterDeltas`, in un solo passaggio), applica i delta al diario e reinvia lo stato. Il diario resta l'unica fonte di verità.
  - Quattro contatori al massimo, i primi attivi nell'ordine scelto: con `RemoteViews` le righe fisse sono più affidabili di un elenco a scorrimento, e quattro stanno in un widget 3 × 2.
  - Con il PIN attivo l'agenda non porta titoli: il widget è visibile a chiunque sblocchi il telefono. I contatori restano, perché l'utente li mette sulla Home apposta e il valore non è testo del diario.
  - Il widget «Scrivi» e il pulsante dell'agenda aprono sempre l'editor del giorno corrente.
- **Alternative scartate.**
  - **Jetpack Glance (Kotlin).** Avrebbe aggiunto il plugin Kotlin, Compose e circa 1–2 MB all'APK, per tre layout che `RemoteViews` disegna già bene. Il resto del codice nativo è in Java.
  - Leggere IndexedDB dal lato nativo: il formato interno di Chromium non è un'interfaccia pubblica, e con la cifratura servirebbe la chiave fuori dall'app.
  - Aprire l'app a ogni + o −: la richiesta chiede che i contatori funzionino ad app chiusa.
  - Un elenco a scorrimento (`RemoteViewsService`) per i contatori: più codice e i pulsanti nelle righe sono più fragili sui launcher Xiaomi.

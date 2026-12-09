# Registro modifiche

Formato ispirato a «Keep a Changelog». Le versioni seguono SemVer.

## [5.1.0] — seconda mandata — 2026-12-09

### Corretto

- L'aggiornamento automatico dei calendari sottoscritti partiva solo nell'APK: ora anche sul web.
- Negli strati (Strumenti, impegno, editor) Esc e Tab funzionano anche quando l'elemento con il fuoco sparisce, per esempio dopo aver disattivato un contatore.
- **B-01 (P0), tastiera Google (Gboard): correzione automatica e digitazione vocale.** Le cause e i test sono in `docs/BUGS.md`.
  - Nell'APK la connessione semplificata della tastiera (`captureInput`) è spenta.
  - I campi di testo libero hanno suggerimenti e correzione attivi; prima la ricerca e l'inserimento rapido li disattivavano.
  - Il caricamento in background non sovrascrive più il testo appena scritto: era anche una perdita di dati.
  - Invio non interrompe più la parola in composizione, e l'inserimento rapido tiene l'ultima parola confermata con Invio.
  - A tastiera aperta la barra inferiore si nasconde e il campo resta visibile.

### Cambiato

- **Umorometro, nuovi colori.**
  - La scala va da pessimo a ottimo: nero, rosso, grigio, verde chiaro, verde.
  - Ogni livello ha un simbolo (−−, −, =, +, ++) oltre all'etichetta.
  - Nel tema scuro il nero ha un anello chiaro.
  - Gli stessi colori valgono nel calendario, nella mappa dell'anno, nelle statistiche e in «Il tuo anno».
  - Le scelte salvate restano valide.

### Aggiunto

- **Tre widget Android.** Il contratto tra app e widget è in `docs/WIDGET-CONTRACT.md`.
  - **Agenda:** data e impegni del giorno. L'app invia 14 giorni, così il widget resta giusto anche ad app chiusa, e a mezzanotte passa al giorno nuovo. Con il PIN attivo non mostra titoli.
  - **Scrivi una nota:** un tocco apre l'editor del giorno corrente.
  - **Contatori:** fino a quattro contatori attivi con − e +. Funzionano ad app chiusa: il tocco aggiorna subito il widget, e l'app lo scrive nel diario alla prossima apertura.
  - Colori carta e inchiostro, con la variante scura. Nessuna rete.
- **Canzone del giorno.**
  - Nell'editor si incolla un link di Spotify o YouTube (anche `spotify:`, `youtu.be`, YouTube Music, Shorts) o si scrive un titolo. Una canzone al giorno.
  - Finché non tocchi un pulsante, ai servizi non arriva nulla. «Ascolta qui» carica il lettore (YouTube dal dominio senza cookie) e legge titolo e autore con oEmbed; «Apri nel browser» apre il link fuori dall'app.
  - I link non riconosciuti si tengono come testo.
  - Compare in Oggi (nell'ordine delle sezioni) e tra i Ricordi.
- **Ricordi dinamici in Oggi** (al posto di «Oggi nel tempo»).
  - Fonti: foto, frasi delle note, impegni, umore, meteo, valori dei contatori, giornate in cui hai scritto di più (e canzoni, con il punto 7).
  - Date: questa data negli anni passati, un anno fa, un mese fa, questa settimana dell'anno scorso, più un ricordo a caso che non ripete quelli visti di recente né il tipo già più presente.
  - Si rinnovano a ogni apertura dell'app e con «Altri ricordi». Un tocco apre il giorno.
  - Filtri per tipo e ricordi fissati, che restano in testa finché il contenuto esiste.
- **Notifiche, quattro tipi separati.**
  - Promemoria degli impegni con più preavvisi: all'inizio, 5, 10, 30 minuti, 1 o 2 ore, il giorno prima.
  - Promemoria per scrivere, con ora e giorni della settimana. Se quel giorno hai già scritto, salta.
  - «Oggi nel tempo», al massimo una al giorno; il tocco apre il giorno.
  - Avviso dei contatori a fine giornata, solo se oggi non hai segnato nulla.
  - Ogni tipo ha il suo interruttore, il suo canale Android e il suo testo in italiano e in inglese. Il tocco porta nel posto giusto: impegno → Programma, scrivere → editor, gli altri → Oggi.
  - Il permesso si chiede una volta, alla prima funzione che ne ha bisogno (anche il primo impegno con promemoria), non all'avvio.
- **Calendari esterni.**
  - Importazione di un file `.ics` in qualsiasi momento, dalle Impostazioni e dalla schermata Calendario, senza riavviare.
  - Sottoscrizione a un indirizzo (`https://` o `webcal://`), aggiornata ogni 1, 6, 12 o 24 ore (o solo a mano) mentre l'app è in uso, con «Aggiorna ora». Se il calendario non è cambiato non si riscrive nulla.
  - Ogni calendario ha nome, colore, interruttore di visibilità; si rimuove (con «Annulla») senza toccare i propri impegni.
  - Gli eventi importati restano separati: hanno il simbolo del collegamento e il nome del calendario, si aprono in sola lettura, si possono solo nascondere.
  - Ricorrenze (RRULE con BYDAY, BYMONTHDAY, BYSETPOS, COUNT, UNTIL; EXDATE, RDATE, eccezioni con RECURRENCE-ID), fusi orari IANA e Windows, ora legale, eventi di tutto il giorno.
  - Nessuna richiesta di rete se non c'è una sottoscrizione attiva.
- **Ordine delle sezioni**, in Impostazioni.
  - Si trascina la maniglia (con il dito o il mouse) oppure si usano le frecce su e giù, accessibili da tastiera e lettore di schermo.
  - Sezioni: Umorometro, Note, Meteo, Diario counter, Sogni, Riflessioni, Cosa ho imparato, Domande personali, Canzone del giorno, Foto, Luoghi.
  - L'ordine vale per l'editor e per Oggi (anteprima del foglio, chip, contatori e foto).
  - Ogni sezione si può nascondere senza perdere dati. Se una sezione nascosta ha contenuto in quel giorno, l'editor lo segnala e permette di aprirla.
  - L'ordine è nelle impostazioni e nel backup; ripristinando un backup su un'installazione nuova torna anche l'ordine.
- **Diario counter**, in Strumenti.
  - Contatori con nome, icona, colore, passo (predefinito 1) e unità facoltativa.
  - Pulsanti − e +; con una pressione lunga (o un tocco sul numero) si scrive il valore esatto. Ogni tocco viene salvato subito.
  - Un valore per giorno, con totali di giorno, settimana, mese e anno e uno storico a barre per settimana o per mese.
  - Riga compatta in Oggi e sezione nell'editor; i valori compaiono anche nei ricordi e nelle statistiche.
  - Si possono riordinare e disattivare senza perdere la storia. L'eliminazione chiede conferma e si può annullare, valori compresi.
  - Contatore d'esempio «cacche», proposto una volta sola.
  - Contatori e valori sono nel backup e si fondono senza doppioni.
- **Colori e motivi degli impegni.**
  - 48 tinte in 12 famiglie, più colori personalizzati in esadecimale (anche con il selettore di sistema).
  - Sei motivi facoltativi con un secondo colore: zebrato, mucca, pois, quadretti, onde, diagonale.
  - Il testo dell'impegno sceglie da solo bianco o nero. Se un motivo abbassa il contrasto, titolo e ora poggiano su una targhetta del colore base.
  - Senza colore proprio vale quello della categoria; senza motivo la tinta è piena.
  - Lo stesso colore compare nel Programma, nell'agenda di Oggi e nell'anteprima del Calendario, ed è pronto per il widget.
  - Colori e tavolozza personale viaggiano nel backup ZIP; il colore viaggia anche nell'esportazione ICS.

## [5.0.0] — 2026-12-05

Prima versione della nuova app: PWA e APK Android dallo stesso codice (TypeScript, Vite, Preact, Capacitor).

### Aggiunto

- **Interfaccia «Carta e inchiostro».**
  - Quattro schede (Oggi, Calendario, Programma, Strumenti) e il pulsante «Scrivi».
  - Foglio del giorno da strappare.
  - Tema chiaro, scuro o del sistema, e colore dinamico su Android 12 e successivi.
  - Italiano e inglese.
- **Scrittura.**
  - Formattazione leggera, domande guida personalizzabili, bozza sempre salvata, conteggio parole.
  - Hashtag con completamento e pannello.
  - Dettatura, con un avviso sulla privacy prima del primo uso.
- **Ricerca** che ignora accenti e maiuscole, anche negli impegni, con filtri per date, umore, meteo, impegni, foto, categoria e tipo di nota.
- **Programma.**
  - Vista giorno con colonne per categoria e vista settimana con trascinamento, anche da tastiera.
  - Inserimento rapido in linguaggio naturale, in italiano e in inglese.
  - Categorie e filtri, ricorrenze con data di fine ed eccezioni, impegni oltre la mezzanotte.
  - Importazione ed esportazione ICS.
- **Promemoria** da 10 minuti, 1 ora o il giorno prima.
  - Su APK sono programmati dal sistema per 60 giorni e vengono ricalcolati all'apertura, al riavvio e al cambio di fuso o di ora.
  - Avvisi sui permessi e guida per i telefoni Xiaomi.
- **Approfondimenti.**
  - Statistiche, mappa dell'anno per umore, media mobile a 7 giorni, confronto con gli anni passati.
  - Correlazioni con meteo e categorie, riepilogo della settimana e del mese.
  - «Il tuo anno», esportabile in PNG.
- **Foto e ricordi.** Galleria con didascalie, qualità di compressione, scatto diretto, «Oggi nel tempo» con notifica facoltativa.
- **Luoghi** con mappa OpenStreetMap caricata a richiesta. La posizione si legge solo al tocco.
- **Dati.**
  - Esportazione ZIP completa e backup cifrato con frase segreta.
  - Importazione con anteprima e fusione dei duplicati.
  - Backup automatico periodico.
  - Migrazione non distruttiva dalla v4, con tabella prima/dopo.
- **Sicurezza.**
  - PIN con cifratura a riposo AES-GCM: chiave dei dati incapsulata con PBKDF2, 600.000 iterazioni.
  - Sblocco con l'impronta tramite il Keystore Android.
  - Blocco automatico.
  - Blocco degli screenshot, che si può disattivare.
- **Android.**
  - Widget dell'agenda con il pulsante «Scrivi», scorciatoie dell'icona, condivisione di testo verso l'app.
  - Icona adattiva e schermata di avvio.
  - Diario escluso dal backup cloud.
- Novità e versione in Impostazioni.

### Corretto (rispetto alla v4)

Tutti i bug P0 elencati in `docs/STATUS.md`. In particolare:

- le foto non si perdono più;
- il reset è completo;
- giorno e settimana coincidono;
- modificare una ricorrenza non sposta più tutta la serie;
- l'umorometro si usa da tastiera;
- non ci sono più `confirm()`;
- gli errori sono visibili;
- gli impegni possono superare la mezzanotte.

### Tecnico

- Codice diviso in moduli: modello puro, storage IndexedDB con un record per giorno, stato a signal con aggiornamenti mirati.
- 79 test unitari, 8 test end-to-end e 3 test end-to-end della 4.1.
- ESLint e Prettier.
- Avvio fino a Oggi in meno di 0,2 s con 5 anni di dati. APK release di 1,6 MB.

## [5.0.0-rc.1] — rilascio interno (fase 3)

- Progetto Android con Capacitor: plugin nativo `DiarioNative`, notifiche locali, ricalcolo al cambio di fuso, cassaforte biometrica, widget.
- Chiave di firma, APK di debug, APK release firmato e AAB.

## [5.0.0-beta.1] — rilascio interno (fase 2)

- Interfaccia completa: Oggi, editor, Calendario con ricerca avanzata, Programma, Strumenti, Dati, Impostazioni, blocco, benvenuto.
- Service worker e icone.
- Test end-to-end dei flussi principali e prova di prestazioni.

## [5.0.0-alpha.1] — rilascio interno (fase 1)

- Modello dati v5, ricorrenze con eccezioni, indice degli impegni, ricerca, statistiche, ICS, inserimento rapido.
- IndexedDB con cifratura per record.
- Migrazione v4 con fixture, esportazione e importazione ZIP.

## [4.1.0] — rilascio interno (fase 0)

File: `legacy/index-v4.1.html` (la v4 originale resta intatta in `reference/index-v4.html`).

### Corretto

- A1 — Un giorno con sole foto non viene più eliminato al salvataggio (`isEmpty` considera `ph`), quindi le foto non restano più orfane.
- A2 — «Cancella tutti i dati» svuota diario, foto in IndexedDB, conti e preferenze.
- A3 — Gli URL delle foto vengono revocati. Le foto si ricaricano solo quando cambia il giorno o il loro elenco, e il carosello carica solo le immagini visibili.
- A6 — Finestre di conferma proprie al posto di `confirm()`, e annullamento entro 5 secondi dopo l'eliminazione di foto, impegni e conti.
- A7 — Tastiera per umorometro (frecce, Home, Fine, 1-5), carosello (frecce) e foglio (frecce e PagSu/PagGiù per strappare).
- Errori di lettura: messaggio visibile, e il diario illeggibile non viene sovrascritto.
- Statistiche: le parole chiave si cercano come parole intere («corsa» non trova più «percorsa»).
- Conto alla rovescia: aggiorna il testo senza ricostruire il DOM ogni secondo.
- Font: niente più Google Fonts.

### Aggiunto

- B9 — Richiesta di archiviazione persistente, spiegata in Impostazioni.
- Esportazione completa in JSON, foto incluse, importabile dalla v5.

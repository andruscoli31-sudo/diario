# Registro dei bug

## B-01 — Gboard: correzione automatica e digitazione vocale non funzionano (P0)

**Stato:** corretto in 5.1.0. Il test di regressione è automatico. La verifica su telefono è da fare (vedi «Verifica manuale»).

### Segnalazione

Con la tastiera Google (Gboard) la correzione automatica e la digitazione vocale non funzionano nell'app, sia nella versione web sia nell'APK.

### Riproduzione

L'ambiente di sviluppo non ha né un telefono né un emulatore Android: non c'è virtualizzazione (`/dev/kvm`). Per questo la riproduzione è stata fatta in due modi:

1. **Analisi del codice e delle librerie**, per l'APK.
2. **Simulazione della tastiera** in Chromium con il protocollo DevTools. `Input.imeSetComposition` e `Input.insertText` producono gli stessi eventi `compositionstart`, `compositionupdate` e `compositionend` di Gboard. Una sonda registra ogni scrittura del valore del campo e ogni `preventDefault` durante la composizione. Il test è `tests/e2e/keyboard.spec.ts`.

Passi sul telefono, per chi verifica:

1. Apri l'app, poi Scrivi, poi tocca la nota.
2. Scrivi «buongirno» con Gboard: la barra dei suggerimenti propone «buongiorno», e lo spazio la corregge.
3. Tocca il microfono di Gboard e detta una frase: il testo compare mentre parli.
4. Ripeti in Programma, nel campo «inserimento rapido», e nella ricerca del Calendario.

Prima della correzione:

- nell'APK, al passo 2 non comparivano suggerimenti e al passo 3 la dettatura non scriveva;
- sul web, nella ricerca e nell'inserimento rapido non comparivano suggerimenti.

### Cause verificate, nell'ordine richiesto

| #   | Ipotesi                                                     | Esito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Correzione                                                                                                                                                                                                                                                        |
| --- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Il valore del campo viene riscritto durante la composizione | **Confermata, in un caso.** Quando l'archivio viene ricaricato (il caricamento completo in background dopo l'avvio, che su un telefono con anni di dati dura secondi), il giorno in memoria veniva sostituito dalla copia su disco, più vecchia se il salvataggio era ancora in attesa. Il testo appena scritto veniva sovrascritto in memoria e poi salvato così: **perdita di dati**. Nei casi normali invece Preact riscrive il valore solo se diverso da quello del campo, e la sonda non registra scritture                                     | `loadAllData` non sostituisce i giorni modificati durante il caricamento, con un salvataggio in attesa o in corso (`src/app/store.ts`). Il valore passato all'editor durante la composizione è quello del campo stesso (`imeSafeValue`)                           |
| 2   | Attributi del campo                                         | **Confermata.** La ricerca e l'inserimento rapido avevano `autocomplete="off"`, che Chrome per Android traduce in «nessun suggerimento» per la tastiera. Le note non avevano attributi espliciti                                                                                                                                                                                                                                                                                                                                                     | Attributi unici in `src/ui/textinput.ts`: `autocomplete="on"`, `autocorrect="on"`, `spellcheck`, `autocapitalize` su tutti i campi di testo libero; `inputmode` sui campi numerici; correzione spenta solo dove si incolla codice (importazione) e sulle password |
| 3   | Finestra Android e tastiera                                 | **Confermata la causa principale dell'APK.** In `capacitor.config.ts` c'era `android.captureInput: true`. Con questa opzione Capacitor sostituisce la connessione della tastiera di Chrome (`onCreateInputConnection`) con una `BaseInputConnection` semplificata. Senza composizione, la tastiera non può correggere né dettare: lo dice la documentazione di Capacitor, «a simpler keyboard which may have some limitations». `windowSoftInputMode="adjustResize"` era già corretto, e Capacitor 9 applica lo spazio della tastiera in modo nativo | `captureInput: false` (D30). Inoltre, a tastiera aperta la barra inferiore si nasconde, il campo attivo resta visibile e la pagina non si sposta più quando cambia solo l'altezza                                                                                 |
| 4   | `preventDefault` o gestori di tasti                         | **Confermata.** Nell'editor, Invio continua gli elenchi con `preventDefault`. Arrivava anche con la composizione aperta (`keyCode` 229), interrompendo la parola. Nell'inserimento rapido, l'Invio leggeva lo stato del componente, che non conteneva ancora la parola appena confermata dalla tastiera                                                                                                                                                                                                                                              | `isComposing()`: durante la composizione i gestori non intervengono. L'inserimento rapido legge il campo, non lo stato                                                                                                                                            |

### Test di regressione

- `tests/unit/keyboard.test.ts`:
  - `captureInput` spento;
  - `adjustResize`;
  - attributi dei campi;
  - nessun `autocomplete="off"` sui campi di testo libero;
  - riconoscimento dei tasti in composizione.
- `tests/e2e/keyboard.spec.ts`, simulazione IME:
  - la nota non viene riscritta durante la composizione, e una copia vecchia su disco non sostituisce il testo scritto;
  - Invio in composizione non interviene;
  - l'inserimento rapido con Invio immediato tiene l'ultima parola;
  - attributi su ricerca e titolo dell'impegno.

Senza le correzioni falliscono tutti e quattro i test end-to-end e due test unitari: verificato rimettendo il codice precedente.

### Verifica manuale (da fare)

Ripeti i passi della riproduzione su un telefono con Gboard, sia nell'APK 5.1.0 sia nella PWA in Chrome. Annota qui modello, versione di Android, versione di Gboard ed esito.

| Data | Telefono | Android | Gboard | APK | Web | Note |
| ---- | -------- | ------- | ------ | --- | --- | ---- |
|      |          |         |        |     |     |      |

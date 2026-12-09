# Design system «Carta e inchiostro»

Il diario deve sembrare un oggetto di carta: un blocco a strappo, inchiostro scuro, un solo accento caldo.
Tutti i colori nascono in `src/ui/tokens.ts`. `applyTokens()` ne ricava le variabili CSS, e `tests/unit/contrast.test.ts` verifica il contrasto WCAG AA proprio su quei valori.
Non ci sono colori scritti a mano nei componenti.

## Colori

| Token         | Chiaro    | Scuro     | Uso                                |
| ------------- | --------- | --------- | ---------------------------------- |
| `--paper`     | `#F7F2E9` | `#1B1A17` | Sfondo                             |
| `--surface`   | `#FFFDF8` | `#252420` | Fogli, schede, editor              |
| `--ink`       | `#23212B` | `#EDE7DC` | Testo principale                   |
| `--ink-soft`  | `#6E6A60` | `#A8A196` | Testo secondario, bordi dei campi  |
| `--line`      | `#E4DCCB` | `#3A372F` | Divisori                           |
| `--accent`    | `#B04832` | `#E07A5F` | Azione principale, data, selezione |
| `--on-accent` | `#FFFFFF` | `#1B1A17` | Testo sopra l'accento              |
| `--blue`      | `#3D5A80` | `#8AA4C8` | Link, impegni, informazioni        |
| `--danger`    | `#A63A2B` | `#F08A78` | Errori, eliminazioni               |

- **Accento chiaro.** È `#B04832` e non il `#C8553D` della specifica, che sulla carta arriva a 3,9:1, sotto la soglia AA per il testo piccolo (D18).
- **Tinte tenui.** `--accent-soft` e `--blue-soft` sono il 10% del colore sopra la superficie.
- **Colore dinamico.** Nell'APK con Android 12 o superiore, l'opzione «Colore dinamico» sostituisce l'accento con `system_accent1` del tema del telefono: tono 700 nel tema chiaro, 200 nel tema scuro.

### Umore (1 = pessimo … 5 = ottimo) — dalla 5.1

| Livello | Etichetta | Simbolo | Chiaro                  | Scuro                                 |
| ------- | --------- | ------- | ----------------------- | ------------------------------------- |
| 1       | Pessimo   | `−−`    | `#1F1D24` nero          | `#0B0A0D` nero, **con anello chiaro** |
| 2       | Giù       | `−`     | `#C0392B` rosso         | `#E5584A`                             |
| 3       | Così così | `=`     | `#8A8478` grigio neutro | `#A39C90`                             |
| 4       | Bene      | `+`     | `#5E9B3A` verde chiaro  | `#A6D57C`                             |
| 5       | Ottimo    | `++`    | `#1D7A3E` verde         | `#45B86A`                             |

Il verde indica una bella giornata; il rosso e il nero una brutta (D32). Le regole:

- **Colore pieno sulla superficie ≥ 3:1.** Dove il colore non arriva a 3:1 (il nero nel tema scuro), c'è un anello in inchiostro tenue: `--mood-N-ring`.
- **Simbolo sopra il colore pieno ≥ 4,5:1.** Il colore del simbolo, bianco o inchiostro scuro, viene scelto in automatico: `--mood-N-on`.
- **Numero del giorno sulla tinta del calendario ≥ 4,5:1.** La tinta è il 42% del colore mescolato alla superficie: `--mood-N-tint`.
- **Mai il colore da solo.** Rosso e verde si confondono con il daltonismo più comune, quindi ogni livello ha sempre un simbolo e un'etichetta nell'umorometro e nelle chip, e un nome accessibile e una tabella dati nel calendario e nei grafici.

Tutte le regole sono verificate in `tests/unit/contrast.test.ts`.
La scala precedente (blu → arancio, D19) è sostituita. I numeri salvati non cambiano: cambia solo il colore.

### Categorie

Dieci colori proposti (`CATEGORY_COLORS`), pensati per restare distinguibili in entrambi i temi.
Il titolo di un impegno è sempre scritto in inchiostro sulla superficie. Il colore della categoria compare solo come barra o pallino.

## Tipografia

- **Fraunces Variable**, con l'asse ottico `opsz`: titoli, numero del giorno, date.
- **Inter Variable**: interfaccia e testo delle note.

I font sono inclusi nella build (`@fontsource-variable`). Il service worker mette in cache solo i sottoinsiemi latini.
La dimensione del testo delle note si regola con `--note-size`, 17 px di base. Tutte le misure in `rem` seguono la scala del carattere del sistema (H3).

## Spazi, forme, movimento

| Token                   | Valori                                                             |
| ----------------------- | ------------------------------------------------------------------ |
| Spazi `--s-1` … `--s-6` | 4 · 8 · 12 · 16 · 24 · 32 px                                       |
| Raggi                   | `--r-sm` 10 · `--r-md` 14 · `--r-lg` 20 · `--r-pill`               |
| Tocco                   | `--tap` 44 px: altezza minima di ogni controllo (H4)               |
| Ombre                   | `--shadow-1` (schede), `--shadow-2` (fogli, strati)                |
| Movimento               | `--t-fast` 200 · `--t-med` 260 · `--t-slow` 320 ms, curva `--ease` |

Con `prefers-reduced-motion` le durate scendono a 120–150 ms, e lo strappo del foglio diventa una dissolvenza senza movimento.

## Icone

Lucide (`lucide-preact`), tratto 1,5 px, 20–22 px.
Le icone da sole hanno sempre `aria-label` o un testo nascosto.

## Componenti (`src/ui/components.tsx`)

| Componente                                 | Note                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Layer`                                    | Strato a schermo intero con titolo e Indietro. Il fuoco va su `[data-autofocus]` oppure sul titolo, e viene restituito alla chiusura |
| `MoodMeter`                                | Gruppo di pulsanti radio. Si usa con frecce, Home, Fine e i tasti 1–5 (A7)                                                           |
| `MoodChip`, `WeatherChip`, `WeatherPicker` |                                                                                                                                      |
| `BlobImage`                                | Immagine da IndexedDB. Crea l'URL quando è visibile e lo revoca quando esce dalla vista (A3)                                         |
| `Segmented`                                | Scelta tra due o tre opzioni, `role="radiogroup"`                                                                                    |
| `ToolCard`                                 | Scheda degli Strumenti, con anteprima                                                                                                |
| `Progress`                                 | Avanzamento accessibile                                                                                                              |
| `feedback.tsx`                             | `confirmDialog`, `chooseDialog` (sostituiscono `confirm()`), avvisi con «Annulla» per 5 s (A6)                                       |
| `charts.tsx`                               | `BarChart`, `LineChart`, `HBars` in SVG. Ognuno ha una tabella dati nascosta per i lettori di schermo e un `<title>` per ogni segno  |

## Schermate tipiche

- **Oggi.**
  - Il foglio del giorno: anelli, giorno della settimana, numero grande in Fraunces nell'accento, mese e anno.
  - Sotto, l'anteprima delle note, le chip di umore e meteo, l'angolo da trascinare per strappare.
  - Poi l'agenda e «Oggi nel tempo».
- **Calendario.** Ricerca con filtri sopra la griglia del mese. Le celle sono tinte dall’umore (42% del colore mescolato alla superficie), e il numero resta in inchiostro: il contrasto è verificato da un test.
- **Programma.**
  - Giorno: colonne per categoria.
  - Settimana: sette colonne, con trascinamento per spostare.
  - La linea dell'ora attuale è nell'accento.
- **Barra inferiore.** Quattro schede e il pulsante «Scrivi» al centro, circolare, nell'accento.

## Accessibilità verificata

- Il contrasto AA dei token, nei due temi, è coperto da test automatici.
- Gli elementi interattivi sono tutti `<button>`, `<a>` o campi: nessun `div` cliccabile. La griglia del mese ha `role="grid"` e si naviga con le frecce.
- I test end-to-end usano ruoli ed etichette, quindi verificano anche le etichette.
- Non sono state fatte prove con TalkBack su un telefono reale: vedi `MANUAL-TEST.md`.

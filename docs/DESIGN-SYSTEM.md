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

### Umore (1 = pessimo … 5 = ottimo)

`#3F5F9E` · `#86B6D6` · `#8F887A` · `#EBA048` · `#C64B2B`

La scala è divergente: da freddo a caldo, con un grigio caldo al centro (D19).
È stata verificata con un validatore di palette:

- separazione con visione normale ΔE ≥ 15;
- separazione per daltonismo sulle coppie vicine.

L'umore non è mai affidato solo al colore: c'è sempre un'etichetta («Bene»), il numero nel lettore di schermo o la tabella dei dati.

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

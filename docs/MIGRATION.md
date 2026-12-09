# Passare dalla v4 alla v5

La migrazione **non cancella nulla**.

- I dati della v4 restano dove sono finché tu non premi «Elimina i dati della v4» e confermi.
- Puoi ripetere la migrazione: gli elementi già importati vengono riconosciuti come duplicati.

## Dove sono i dati della v4

La v4 salva tutto nel browser, legato all'indirizzo (origine) da cui la apri:

| Dove                               | Cosa contiene                                                                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `localStorage["diario.v1"]`        | `{v, saved, days}`: per ogni data il testo (`t`), sogno (`so`), riflessione (`ri`), imparato (`im`), umore (`m`), meteo (`w`), impegni (`ev`) e id delle foto (`ph`) |
| `localStorage["diario.pref"]`      | Preferenze                                                                                                                                                           |
| `localStorage["diario.conti"]`     | Conti alla rovescia                                                                                                                                                  |
| IndexedDB `diario-foto`, store `f` | Le foto, come Blob, con chiave = id                                                                                                                                  |

## Caso 1 — v5 web sullo stesso indirizzo della v4

1. Apri la v5 dove usavi la v4.
2. All'avvio la v5 trova i dati: nella schermata di benvenuto, oppure in **Strumenti › Dati › Migrazione dalla v4**, premi **Migra**.
3. Compare la tabella **prima / dopo**: giorni, note, impegni, foto, conti alla rovescia, parole. Le colonne devono coincidere.
4. Controlla il diario. Solo quando sei sicuro, premi **Elimina i dati della v4** e conferma.

## Caso 2 — APK, o v5 su un altro indirizzo

L'APK ha un'origine sua, quindi non vede i dati del browser. Il ponte è il **rilascio 4.1**:

1. Sostituisci la v4 con `legacy/index-v4.1.html` sullo stesso indirizzo, insieme a `legacy/manifest.json`, `legacy/sw.js` e alle icone.
   La 4.1 è la v4 con le correzioni urgenti: foto non più perse, reset completo, finestre di conferma e annullamento.
2. Aprila: legge i dati di sempre. In **Impostazioni › Dati › Esporta backup completo (JSON con foto)** scarica un file con diario, preferenze, conti e **foto** in base64.
3. Nella v5, vai in **Strumenti › Dati › Importa**, scegli il file e guarda l'anteprima. Poi premi **Importa**.

In alternativa, senza la 4.1, puoi incollare in **Importa › Incolla** il valore di `localStorage["diario.v1"]`.
Lo trovi negli strumenti per sviluppatori del browser, nel pannello Application › Local Storage. Così le foto non vengono trasferite.

## Da riga di comando

```bash
npm run migrate:v4 -- vecchio.json nuovo.json
```

Il comando stampa i conteggi prima e dopo e gli avvisi, e scrive un'istantanea v5 da importare.
Il file di ingresso non viene modificato.

## Corrispondenze

| v4                                                                        | v5                                                                                                                            |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Giorno `days[data]`                                                       | `Day` (umore, meteo) + una `Note` per ogni testo non vuoto                                                                    |
| `t`, `so`, `ri`, `im`                                                     | `Note.kind` = `free`, `dream`, `reflection`, `learned`                                                                        |
| `m` (1–5)                                                                 | `Day.mood`                                                                                                                    |
| `w.c` (`sole`, `parz`, `nuv`, `nebb`, `pioggia`, `temp`, `neve`, `vento`) | `Day.weather.code` (`sun`, `partly`, `cloud`, `fog`, `rain`, `storm`, `snow`, `wind`), con temperatura e nota                 |
| `ev[]` `{s, e}` in minuti, `t`, `n`, `c`, `rr`                            | `CalEvent` con `start`/`end` locali, `title`, `note`, categoria, `rule` (`d`, `w`, `m`, `y` → daily, weekly, monthly, yearly) |
| Colore dell'impegno `c`                                                   | `Category`: una per ogni colore, con nome = titolo più frequente (D13)                                                        |
| `ph[]` + Blob in `diario-foto`                                            | `Photo` + blob, con miniatura generata                                                                                        |
| `diario.conti`                                                            | `Countdown`                                                                                                                   |
| `diario.pref` (`theme`, `notif`)                                          | `Settings` (tema, promemoria predefinito di 10 minuti se le notifiche erano attive)                                           |

## Garanzie (verificate dai test)

`tests/unit/migrate-v4.test.ts`, sulle fixture in `tests/fixtures/`, verifica che:

- con la fixture vuota non nasca nulla di spurio;
- la fixture completa, con ricorrenze, migri **senza perdite**: conteggi uguali e testi identici carattere per carattere;
- i giorni con sole foto mantengano le foto (bug 1);
- l'esportazione della 4.1 con foto venga ricostruita completa;
- l'ingresso non venga mai modificato (confronto profondo prima e dopo);
- i dati non validi producano un errore chiaro e nessun risultato parziale;
- i valori strani vengano corretti con avvisi: umore fuori scala, orari mancanti, date impossibili;
- le versioni future dello schema vengano rifiutate.

`tests/unit/storage.test.ts` verifica che la migrazione venga scritta in un'unica transazione.
`tests/e2e/v5.spec.ts` esegue la migrazione nel browser, confronta prima e dopo e controlla che i dati della v4 siano ancora lì.

## Cosa può cambiare

- **Orari.** Gli impegni v4 prima delle 06:00 o oltre la mezzanotte non esistevano. Gli orari non validi diventano 09:00, con un avviso.
- **Ricorrenze.** Sono diventate regole con eccezioni. Modificare un'occorrenza ora tocca solo quella, se lo scegli.
- **Date di creazione.** Prendono il mezzogiorno del giorno. La data di modifica è l'ultimo salvataggio della v4.

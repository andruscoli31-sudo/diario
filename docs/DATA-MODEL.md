# Modello dati v5

I tipi stanno in `src/model/types.ts` (`SCHEMA_VERSION = 5`). Ogni entità ha:

- un identificativo stabile;
- `createdAt` e `updatedAt`, in millisecondi Unix.

Una futura sincronizzazione cifrata potrà confrontare i record senza migrare i dati.

## Convenzioni di tempo (D10)

| Tipo            | Formato            | Uso                                                                                                            |
| --------------- | ------------------ | -------------------------------------------------------------------------------------------------------------- |
| `ISODate`       | `YYYY-MM-DD`       | Giorno di calendario locale                                                                                    |
| `LocalDateTime` | `YYYY-MM-DDTHH:mm` | Inizio e fine degli impegni, **senza fuso**: le 9:00 restano le 9:00 dopo un cambio di ora legale o un viaggio |
| `Timestamp`     | numero             | Creazione e modifica                                                                                           |

La fine di un impegno può cadere il giorno dopo, per gli impegni oltre la mezzanotte.
La durata massima è 7 giorni.

## Entità

| Entità        | Campi principali                                                                                        | Note                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Day**       | `date`, `mood?` (1–5), `weather?` `{code, temperatureC?, note?}`, `placeIds?`, `schema`                 | Metadati del giorno                                                         |
| **Note**      | `id`, `date`, `kind` (`free` · `dream` · `reflection` · `learned` · `answer`), `promptId?`, `text`      | Testo con formattazione leggera: `**grassetto**`, `- elenco`, `> citazione` |
| **CalEvent**  | `id`, `title`, `note`, `start`, `end`, `categoryId`, `rule?`, `exceptions?`, `reminders[]`, `seriesOf?` | `start` ed `end` sono quelli della prima occorrenza                         |
| **Photo**     | `id`, `date`, `caption`, `width`, `height`, `mime`, `bytes`, `blobKey`, `thumbKey`                      | I byte stanno nello store `blobs`                                           |
| **Category**  | `id`, `name`, `color`, `order`                                                                          |                                                                             |
| **Place**     | `id`, `name`, `lat`, `lng`, `note`                                                                      | Collegato ai giorni con `Day.placeIds`                                      |
| **Countdown** | `id`, `name`, `date`, `pinned`                                                                          | Se `pinned`, compare in cima a Oggi                                         |
| **Settings**  | tema, lingua, domande guida, promemoria, blocco, backup…                                                | Record unico                                                                |

### Ricorrenze (D12)

```ts
rule = { freq: 'daily' | 'weekly' | 'monthly' | 'yearly', interval: number, until?: ISODate }
exceptions = { [dataOriginale]: { skip: true } | { override: { start?, end?, title?, note?, categoryId? } } }
```

Le operazioni sulle occorrenze funzionano così:

- **«Solo questa»** aggiunge un'eccezione con la data originale dell'occorrenza.
- **«Questa e le successive»** chiude la serie con `until` il giorno prima e ne crea una nuova con `seriesOf` = id della serie originale.
- **«Tutta la serie»** sposta `start` ed `end` dello stesso scarto.

`EventIndex` (`model/recurrence.ts`) restituisce le occorrenze di un intervallo senza scorrere tutta la storia.
Gli impegni non ricorrenti sono indicizzati per data. Le serie vengono espanse solo nell'intervallo richiesto.
Giorno, settimana, calendario, ricerca e promemoria usano lo stesso indice (bug 4).

Due casi limite: una ricorrenza mensile il 31 salta i mesi più corti, e una annuale il 29 febbraio compare solo negli anni bisestili.

## Archiviazione (IndexedDB `diario5`, versione 1)

| Store                                | Chiave                | Contenuto                                                                    |
| ------------------------------------ | --------------------- | ---------------------------------------------------------------------------- |
| `days`                               | data                  | `DayBundle` = `{date, day, notes[]}`, cioè **un record per giorno** (B5, D9) |
| `events`                             | id                    | `CalEvent`                                                                   |
| `photos`                             | id, con indice `date` | Metadati `Photo`                                                             |
| `blobs`                              | blobKey / thumbKey    | Byte delle foto e delle miniature                                            |
| `categories`, `places`, `countdowns` | id                    |                                                                              |
| `meta`                               | stringa               | `settings`, `crypto` (busta della chiave), marcatori di migrazione e backup  |

Ogni record è in uno di due formati:

- in chiaro: `{k, d}`;
- cifrato: `{k, iv, ct}`.

Le chiavi restano in chiaro: si può leggere un giorno senza decifrare tutto il diario.
Un database convertito solo in parte resta leggibile, perché ogni record dice da sé come è salvato.

## Cifratura a riposo (B8, D11)

Quando il PIN è attivo:

- Una **DEK**, chiave AES-GCM a 256 bit casuale, cifra ogni record e ogni blob, ciascuno con un IV di 12 byte nuovo.
- La DEK viene salvata solo «incapsulata» (`wrapKey` con AES-GCM) da una **KEK** derivata dal PIN, con PBKDF2-SHA-256, 600.000 iterazioni e sale di 16 byte.
- Cambiare il PIN ricifra solo la DEK, non il diario.
- **APK con impronta:** una copia della DEK è cifrata da una chiave del Keystore Android che richiede l'autenticazione biometrica. La chiave viene invalidata se cambiano le impronte registrate.

Limiti, dichiarati anche nell'app:

- Senza PIN né backup, i dati persi non si possono recuperare.
- Un PIN corto si può indovinare con un attacco offline, se qualcuno copia il database. Per questo l'app suggerisce PIN di almeno 6 cifre o una frase.

## Esportazione e importazione

### ZIP completo (B1)

```
diario.json      Snapshot: {format: "diario-snapshot", schema, exportedAt, app, days, notes, events,
                 photos, categories, places, countdowns, settings}
photos/<blobKey>.<ext>
thumbs/<thumbKey>.<ext>
LEGGIMI.txt
```

### Backup cifrato

È un file che inizia con `DIARIOENC1\n`, seguito da una riga JSON `{salt, iv, iterations}` e dallo ZIP cifrato con AES-GCM.
La chiave si ricava dalla frase segreta con PBKDF2.

### Importazione (B2)

L'importazione riconosce questi formati:

- ZIP, anche cifrato;
- `diario-snapshot` JSON;
- i formati della v4: `diario.v1` incollato, oppure l'esportazione della 4.1;
- ICS.

`planMerge` prepara un'anteprima prima di applicare:

- **Nuovi:** le voci con id sconosciuti.
- **Duplicati:** gli stessi id, oppure note con lo stesso testo nello stesso giorno, anche con id diversi.
- **Aggiornamenti:** a parità di id vince il record con `updatedAt` più recente.

L'utente vede i conteggi e conferma prima che venga scritto qualcosa.

### ICS (E4)

- **Esportazione:** `VEVENT` con `RRULE` (`FREQ`, `INTERVAL`, `UNTIL`), `EXDATE` per le occorrenze saltate e `RECURRENCE-ID` per quelle modificate.
- **Importazione:** legge orari UTC, locali e giornate intere. Le categorie si creano da `CATEGORIES`.

## Migrazioni

`storage/migrations/index.ts` porta qualunque formato noto allo schema corrente:

- rifiuta le versioni future con un messaggio chiaro;
- non modifica mai l'ingresso.

La migrazione v4 → v5 è descritta in [MIGRATION.md](MIGRATION.md).

## Dimensionamento

L'obiettivo è reggere 10 anni di dati e 2.000 foto l'anno. Per questo:

- Le foto vengono ridimensionate in JPEG all'importazione secondo la qualità scelta (F2): piccola 1024 px (qualità 0,72), media 1600 px (0,8), alta 2560 px (0,9), sul lato lungo.
- Accanto a ogni foto c'è una miniatura da 360 px.
- Il diario mostra solo le miniature visibili. Gli URL vengono revocati quando escono dalla vista (A3).

Il test di prestazioni carica 5 anni di note e 500 foto. La ricerca su 5.000 giorni sintetici richiede pochi millisecondi (`tests/unit/search.test.ts`).

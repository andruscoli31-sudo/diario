# Contratto dei widget Android

Seconda mandata, punto 10. Questo documento è il contratto tra l'app (WebView, TypeScript) e i widget (Java, `RemoteViews`). Ogni modifica a uno dei due lati passa prima da qui.

## Principi

- **Funzionano ad app chiusa.** Un widget non può leggere IndexedDB, che vive dentro la WebView. L'app quindi scrive in anticipo nelle `SharedPreferences` (file `diario_native`) tutto ciò che serve ai widget, e i widget leggono solo da lì.
- **Nessuna rete.** I widget non fanno richieste, non caricano immagini e non usano servizi esterni.
- **Testi già tradotti.** Le stringhe visibili arrivano dall'app (`src/i18n`). Il lato nativo ha solo i testi di riserva in `res/values/strings.xml`, per il caso in cui l'app non sia mai stata aperta.
- **Una sola fonte di verità.** Il diario resta in IndexedDB. Quello che si fa da un widget (+ e − dei contatori) va in una coda nativa, che l'app applica al diario all'avvio o al ritorno in primo piano, e poi svuota.

## Widget

| Widget          | Classe                 | Dimensione minima | Contenuto                                              | Tocco                                        |
| --------------- | ---------------------- | ----------------- | ------------------------------------------------------ | -------------------------------------------- |
| Agenda          | `DiarioWidget`         | 3 × 2             | Data e impegni del giorno corrente, al massimo 6 righe | Riga o sfondo → Oggi; «Scrivi» → editor      |
| Scrivi una nota | `DiarioWriteWidget`    | 1 × 1             | Icona e etichetta «Scrivi»                             | Editor del giorno corrente                   |
| Contatori       | `DiarioCountersWidget` | 3 × 2             | Fino a 4 contatori attivi: nome, valore di oggi, − e + | − / + cambiano il valore subito; nome → Oggi |

## Dati scritti dall'app: `DiarioNative.syncWidgets(payload)`

```ts
interface WidgetPayload {
  /** Testi tradotti. */
  texts: {
    agendaTitle: string; // «Agenda»
    agendaEmpty: string; // «Nessun impegno.»
    write: string; // «Scrivi»
    countersTitle: string; // «Contatori»
    countersEmpty: string; // «Nessun contatore attivo.»
    locked: string; // «Contenuto nascosto: il diario è bloccato.»
    minus: string; // descrizione per i lettori di schermo, «Togli uno da %s»
    plus: string; // «Aggiungi uno a %s»
    dateFormat: string; // es. «EEEE d MMMM», pattern di SimpleDateFormat
    locale: string; // «it» | «en»
  };
  /** Agenda dei prossimi 14 giorni, da oggi: data ISO → righe già formattate («09:00  Dentista»). */
  agenda: Record<string, string[]>;
  /** Blocco attivo: l'agenda non mostra i titoli. */
  locked: boolean;
  /** Contatori attivi, in ordine (al massimo 4 usati dal widget). */
  counters: { id: string; name: string; unit: string; step: number }[];
  /** Valori dei contatori per data (oggi e ieri bastano, per il passaggio di mezzanotte ad app chiusa). */
  counterValues: Record<string, Record<string, number>>;
}
```

Chiavi nelle `SharedPreferences`:

| Chiave       | Tipo         | Contenuto                                    |
| ------------ | ------------ | -------------------------------------------- |
| `w2_payload` | stringa JSON | L'intero `WidgetPayload`                     |
| `w2_deltas`  | stringa JSON | Coda dei tocchi: `[{ date, id, delta, at }]` |

L'app chiama `syncWidgets`:

- all'avvio, dopo il caricamento dei dati;
- quando cambiano impegni, contatori, valori di oggi, lingua o blocco;
- al ritorno in primo piano e al cambio di giorno.

## Dati letti dall'app: `DiarioNative.consumeCounterDeltas()`

Restituisce `{ deltas: { date: string; id: string; delta: number }[] }` e svuota la coda nello stesso passaggio, in modo atomico sul lato nativo. L'app somma ogni delta al valore salvato del giorno, senza scendere sotto zero, scrive subito e poi chiama `syncWidgets`.

## Regole sul lato nativo

- **Giorno corrente.** È la data di sistema, letta a ogni disegno. Se manca nell'agenda (app chiusa da più di 14 giorni), il widget mostra il testo «nessun impegno» e non inventa nulla.
- **Valore mostrato di un contatore** = valore inviato dall'app per oggi (0 se manca) + somma dei delta in coda per oggi, mai sotto zero.
- **Un tocco su + o −** aggiunge `± step` alla coda, aggiorna subito il widget e non apre l'app. Un − che porterebbe sotto zero viene ignorato.
- **Aggiornamento.** I widget si ridisegnano:
  - a ogni `syncWidgets`;
  - a ogni tocco;
  - al cambio di giorno (allarme inesatto a mezzanotte, ripianificato a ogni aggiornamento) e al cambio di ora o di fuso (`TIME_SET`, `TIMEZONE_CHANGED`, tramite `TimeChangeReceiver`);
  - ogni 30 minuti (`updatePeriodMillis`, il minimo concesso da Android), come rete di sicurezza.
- **Blocco attivo.** L'agenda mostra solo il testo `locked`. I contatori restano: l'utente li ha messi sulla schermata Home apposta, e il valore non è testo del diario.
- **Mai.** Il lato nativo non legge né scrive IndexedDB, e non mostra note, umore o foto.

## Versioni

- **v1** (prima mandata, G1): `updateWidget({ title, lines, empty, write })`, solo il giorno corrente. Sostituito da `syncWidgets`; le chiavi `w_*` vengono ignorate.
- **v2** (questa): tre widget, agenda di 14 giorni, contatori con coda dei tocchi.

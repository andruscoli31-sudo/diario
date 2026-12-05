# Registro modifiche

Formato ispirato a «Keep a Changelog». Le versioni seguono SemVer.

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

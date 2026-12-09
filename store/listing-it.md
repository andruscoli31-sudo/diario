# Scheda Play Store — italiano (bozza, non pubblicata)

**Nome:** Diario — carta e inchiostro
**Breve descrizione (≤ 80):** Il tuo diario offline: giornate, umore, impegni, foto. Niente account, niente pubblicità.

## Descrizione completa

Un diario che sembra un blocco di carta. Ogni giorno è un foglio da strappare. Ci scrivi com'è andata, segni l'umore e il meteo, e ritrovi impegni e foto.

**Scrivere**
• Grassetto, elenchi e citazioni, senza distrazioni
• Domande guida personalizzabili: sogni, riflessioni, cose imparate
• Bozza sempre salvata, conteggio delle parole, hashtag con suggerimenti
• Dettatura vocale, se il telefono la offre

**Ritrovare**
• Ricerca che ignora accenti e maiuscole, con filtri per date, umore, meteo, foto e impegni
• «Oggi nel tempo»: cosa scrivevi in questo giorno negli anni passati
• Mappa dell'anno colorata dall'umore, andamento, confronti e «Il tuo anno»

**Organizzare**
• Programma del giorno e della settimana, con categorie colorate
• Inserimento rapido: «lezione di cinese martedì 10-12»
• Ricorrenze con eccezioni, impegni oltre la mezzanotte, promemoria
• Conti alla rovescia, luoghi, importazione ed esportazione ICS

**Privato davvero**
• Tutto resta sul telefono: nessun account, nessuna analisi d'uso, nessuna pubblicità
• PIN con cifratura AES-GCM e sblocco con l'impronta
• Screenshot bloccati: si possono riattivare dalle impostazioni
• Esportazione completa in ZIP, backup automatico e backup cifrato

Funziona senza connessione. In italiano e in inglese, con tema chiaro, scuro o del sistema.

## Classificazione e dichiarazioni

- **Categoria:** Stile di vita (in alternativa: Produttività).
- **Sicurezza dei dati:** nessun dato raccolto, nessun dato condiviso. I dati sono cifrati se il PIN è attivo. L'utente può eliminarli dall'app.
- **Pubblicità:** no. **Acquisti in-app:** no.
- **Informativa sulla privacy:** `docs/privacy.md`, da pubblicare a un URL pubblico prima dell'invio.
- **Permessi sensibili:** allarmi precisi (`SCHEDULE_EXACT_ALARM`) per i promemoria all'ora esatta. Se negato, l'app ripiega su promemoria non esatti.

## Grafica

| File | Uso |
|---|---|
| `store/play-icon-512.png` | Icona ad alta risoluzione, 512×512 |
| `store/icon-1024.png` | Icona sorgente |
| `store/screenshots/*.png` | Schermate del telefono, 1080×2400, temi chiaro e scuro, con un diario inventato. Si rigenerano con `node tools/store-screens.mjs` |
| Immagine in evidenza, 1024×500 | Da preparare |

# Prova manuale su Android

Queste prove riguardano ciò che i test automatici non possono verificare: le funzioni del sistema e il comportamento ad app chiusa.
Servono circa 30 minuti, con un telefono Android 8 o successivo; meglio Android 13 o successivo, per i permessi delle notifiche.
Segna l'esito accanto a ogni punto.

## Preparazione

```bash
npm run android:release
adb install -r dist/android/diario-5.0.0-release.apk
```

In alternativa, copia l'APK sul telefono e aprilo.

## 1. Primo avvio e migrazione

- [ ] La schermata di avvio è color carta, con l'icona. Poi compare il benvenuto.
- [ ] «Inizia» → «Salta»: si apre Oggi con il foglio del giorno.
- [ ] Importa un file esportato dalla 4.1 (Strumenti › Dati e backup › Importa). L'anteprima mostra i conteggi; l'importazione ripristina note e foto.

## 2. Promemoria (bug 3)

1. [ ] Crea un impegno tra 15 minuti con promemoria di 10 minuti. Alla prima richiesta, concedi il permesso per le notifiche.
2. [ ] **Chiudi l'app** scorrendola via dalle recenti. La notifica arriva all'ora giusta, con l'icona monocromatica.
3. [ ] Tocca la notifica: si apre il giorno dell'impegno.
4. [ ] Crea un impegno ricorrente settimanale con promemoria: la notifica della settimana prossima è programmata. Si controlla con `adb shell dumpsys alarm | grep diario`.
5. [ ] **Riavvia il telefono** senza aprire l'app: i promemoria arrivano lo stesso.
6. [ ] **Cambio di fuso.** In Impostazioni › Data e ora, scegli un fuso con un'ora di differenza. Un promemoria impostato per le 10:00 deve arrivare alle 10:00 dell'ora nuova.
7. [ ] Nega gli allarmi precisi (Impostazioni dell'app › Sveglie e promemoria). Il diario mostra l'avviso con il pulsante per correggerlo. I promemoria arrivano comunque, magari con qualche minuto di ritardo.
8. [ ] Blocca le notifiche dalle impostazioni di sistema. Il diario mostra l'avviso «Notifiche bloccate» con il pulsante che apre le impostazioni giuste.
9. [ ] **Seconda mandata, tipi separati.** Impostazioni dell'app › Notifiche: ci sono quattro canali, «Impegni», «Scrivere», «Oggi nel tempo» e «Contatori». Spegnere un canale non tocca gli altri.
10. [ ] Promemoria per scrivere: impostalo fra 3 minuti, solo per oggi. Arriva con l'app chiusa, e il tocco apre l'editor del giorno. Poi scrivi una riga: quello di domani c'è ancora, quello di oggi (se non è ancora arrivato) sparisce.
11. [ ] Avviso dei contatori: impostalo fra 3 minuti, senza segnare nulla. Arriva, e il tocco apre Oggi. Segna un contatore e reimposta l'ora: oggi non arriva più.
12. [ ] Il permesso si chiede una volta sola, alla prima funzione accesa (o al primo impegno con promemoria), non all'avvio.

## 3. Telefoni Xiaomi (MIUI e HyperOS)

- [ ] Impostazioni › Notifiche › «Guida per telefoni Xiaomi». Ogni pulsante apre la schermata indicata:
  - avvio automatico;
  - risparmio batteria «Nessuna restrizione»;
  - notifiche;
  - blocco nelle recenti.

  Se la schermata non esiste, si aprono i dettagli dell'app.

- [ ] Annota la versione di MIUI o HyperOS e quali percorsi funzionano, poi aggiorna il testo della guida.

## 4. Blocco, impronta, cifratura

- [ ] Imposta un PIN di 6 cifre e chiudi l'app. Alla riapertura la schermata di blocco chiede il PIN.
- [ ] Attiva l'impronta. Alla riapertura compare la richiesta biometrica di sistema; con un'impronta valida il diario si apre.
- [ ] Aggiungi una nuova impronta nelle impostazioni del telefono. L'impronta nel diario viene disattivata, per sicurezza, e serve il PIN: è il comportamento atteso.
- [ ] Blocco automatico: con 1 minuto impostato, metti l'app in secondo piano per più di un minuto. Al ritorno l'app è bloccata.
- [ ] Con «Blocca gli screenshot» attivo, lo screenshot risulta nero o viene rifiutato, e le recenti mostrano un riquadro vuoto. Disattivato, gli screenshot funzionano.

## 5. Piattaforma

- [ ] **Widget «Agenda».** Aggiungilo alla schermata Home. Mostra la data e gli impegni di oggi, senza testi delle note. «Scrivi» apre l'editor di oggi. Dopo aver aggiunto un impegno, il widget si aggiorna.
- [ ] **Agenda ad app chiusa.** Chiudi l'app la sera e riguarda il widget dopo mezzanotte: mostra il giorno nuovo e i suoi impegni, senza aprire l'app.
- [ ] **Agenda con il PIN.** Con il blocco attivo, l'agenda mostra «Contenuto nascosto» al posto dei titoli.
- [ ] **Widget «Scrivi».** Un tocco apre l'editor del giorno corrente, anche se nell'app era selezionato un altro giorno.
- [ ] **Widget «Contatori».** Con l'app chiusa (scorsa via dalle recenti), tocca + tre volte e − una volta. Il valore cambia subito. Apri l'app: in Oggi il contatore vale +2, e il widget mostra lo stesso numero. Un − a zero non fa niente.
- [ ] **Tema scuro.** Con il tema scuro del telefono, i tre widget usano i colori scuri.
- [ ] **Scorciatoie.** Tieni premuta l'icona: «Nuova nota» apre l'editor, «Nuovo impegno» apre il modulo.
- [ ] **Condivisione.** Da Chrome, condividi un link verso Diario: il testo viene aggiunto alla nota di oggi.
- [ ] **Fotocamera.** Editor › Foto › «Scatta»: si apre la fotocamera, e la foto compare nella galleria del giorno.
- [ ] **Dettatura.** Al primo tocco compare l'avviso sul servizio vocale; poi il testo dettato entra nella nota.
- [ ] **Colore dinamico** (Android 12 o successivo): Impostazioni › Aspetto › Colore dinamico. L'accento prende il colore dello sfondo del telefono.
- [ ] **Backup automatico.** Attivalo ogni giorno, poi controlla che in Documenti compaia `diario-backup-….zip`. Se serve, sposta in avanti la data del telefono per farlo scattare.
- [ ] **Luoghi.** «Usa posizione attuale» chiede il permesso solo in quel momento. La mappa carica le tile solo con la schermata aperta.
- [ ] **Tasto Indietro.** Chiude lo strato aperto. Su Oggi, chiude l'app.

## 6. Accessibilità

- [ ] Con TalkBack attivo, ogni pulsante ha un nome. L'umorometro si legge come «1 di 5, Male» eccetera. La griglia del calendario si percorre.
- [ ] Con il carattere di sistema al 130%, nessun testo è tagliato su Oggi, nell'editor e nel Programma.
- [ ] Con «Rimuovi animazioni» attivo, lo strappo del foglio diventa una dissolvenza.

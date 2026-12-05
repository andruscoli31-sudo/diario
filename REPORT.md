# Rapporto finale — Diario 5.0.0

## Sintesi

Diario 5 è una riscrittura completa della v4. È una PWA e un'app Android, con lo stesso codice: TypeScript, Vite, Preact con i signal, Capacitor 9.

- **Funzioni.** Tutte le funzioni P0, P1 e P2 della lista sono implementate. Dei P3 sono implementati D7 («Il tuo anno»), F4 (scatto) e G1 (widget nativo).
- **Bug della v4.** I 14 bug P0 sono corretti e coperti da test.
- **Migrazione.** È non distruttiva, con tabella prima/dopo. Per l'APK passa dal rilascio 4.1 (`legacy/`), che esporta anche le foto.

Quello che non si è potuto fare qui, e perché:

- **Prova su un telefono.** L'ambiente non ha né un telefono né la virtualizzazione (`/dev/kvm`) necessaria per un emulatore. Le funzioni di sistema sono quindi implementate ma non provate su un dispositivo:
  - notifiche ad app chiusa;
  - impronta;
  - widget;
  - fotocamera;
  - dettatura;
  - percorsi Xiaomi;
  - TalkBack.

  La procedura è in [docs/MANUAL-TEST.md](docs/MANUAL-TEST.md).

- **Web Share Target** sulla PWA: escluso per scelta, vedi D27.

Lo stato voce per voce è in [docs/STATUS.md](docs/STATUS.md).

## Risultati

| Verifica                                                         | Risultato                                                                                                                                                                                                                          |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Test unitari (Vitest)                                            | **79/79** verdi                                                                                                                                                                                                                    |
| End-to-end v5 (Playwright, Pixel 7)                              | **8/8** verdi: nota, hashtag e ricerca · umore da tastiera · impegno oltre la mezzanotte · ricorrenza «solo questa» con annullamento · migrazione v4 · PIN e cifratura · ZIP esportato e reimportato senza duplicati · prestazioni |
| End-to-end 4.1                                                   | **3/3** verdi: 50 operazioni senza foto orfane e reset completo · nessun `confirm()` · umorometro da tastiera                                                                                                                      |
| Chiamate di rete esterne nei flussi end-to-end                   | **0** (il test fallisce se ce n'è una)                                                                                                                                                                                             |
| Avvio fino a Oggi, 5 anni di note e 500 foto                     | **68–156 ms** su più esecuzioni (obiettivo < 1 s)                                                                                                                                                                                                    |
| Ricerca su 5.000 giorni (unitario) · su 1.825 giorni nel browser | < 200 ms · **3 ms**                                                                                                                                                                                                                |
| Contrasto WCAG AA dei token, due temi                            | verificato da test                                                                                                                                                                                                                 |
| TypeScript, ESLint, Prettier                                     | puliti                                                                                                                                                                                                                             |
| PWA, JavaScript iniziale                                         | 90 kB gzip (Leaflet, 43 kB, solo con la mappa)                                                                                                                                                                                     |
| APK release firmato                                              | **1,59 MB** (obiettivo < 15 MB)                                                                                                                                                                                                    |
| AAB · APK di debug                                               | 2,21 MB · 5,19 MB                                                                                                                                                                                                                  |

### File prodotti (`dist/`, esclusi da git)

```
dist/web/                              PWA pronta per un hosting statico
dist/android/diario-5.0.0-debug.apk    sha256 4478359e…50eb
dist/android/diario-5.0.0-release.apk  sha256 2e97c339…fd1f   firmato (schema v2)
dist/android/diario-5.0.0-release.aab  sha256 276e13ce…694c
```

- **Certificato di firma:** CN=Diario, O=Diario personale, C=IT.
- **SHA-256:** `0b:c0:73:39:14:8d:ac:6b:1f:8c:33:db:df:21:e5:c7:40:0c:31:36:e2:6b:fa:af:e7:b2:f5:38:2a:25:e6:8e`
- **Identificativo:** `app.diario.personale`, versione 5.0.0 (50000).
- **Android:** minimo 8.0 (API 26), target API 37.

## Comandi per verificare

```bash
npm install
npm run typecheck && npm run lint && npm run format:check
npm test                                   # 79 test unitari
npm run build && npm run e2e               # 11 test end-to-end, comprese le prestazioni
npm run migrate:v4 -- tests/fixtures/v4-full.json /tmp/out.json   # migrazione da CLI

# Android (Node ≥ 24, JDK 21, ANDROID_HOME)
npm run android:debug
npm run android:release
$ANDROID_HOME/build-tools/*/apksigner verify --print-certs dist/android/diario-5.0.0-release.apk
```

## ⚠️ Da fare subito: la chiave di firma

La chiave sta in `secrets/diario-release.jks`, con la password in `secrets/keystore.properties`. È esclusa da git e ha permessi 600.
**L'ambiente in cui è stata generata è temporaneo.** Se non la copi altrove, al prossimo rilascio non potrai aggiornare l'app già installata: un APK firmato con un'altra chiave non si installa sopra.
I passi sono in `secrets/README.md`.

## Rischi residui

1. **Promemoria su telefoni con risparmio energetico aggressivo** (Xiaomi, Huawei, Samsung).
   - Le notifiche sono programmate dal sistema, con `allowWhileIdle`, il ripristino al riavvio e il ricalcolo al cambio di fuso.
   - MIUI e HyperOS possono comunque bloccarle finché l'utente non segue la guida.
   - I percorsi delle schermate Xiaomi sono «migliori ipotesi», con ripiego sui dettagli dell'app.
2. **PIN corti.** La cifratura è solida (AES-GCM, PBKDF2 a 600.000 iterazioni), ma un PIN di 4 cifre si indovina offline se qualcuno copia il database. L'app avvisa e suggerisce 6 cifre o una frase.
3. **Dati del browser.** Sul web lo storage può essere svuotato dal browser. La persistenza viene richiesta e spiegata, il backup automatico richiede una cartella (solo Chrome ed Edge), altrove compare un promemoria.
4. **Dettatura.** Dipende dal servizio vocale del sistema, che può essere online. Un avviso lo spiega prima del primo uso (D26).
5. **WebView vecchie.** Android 8 con una WebView non aggiornata potrebbe non bastare: la build richiede la sintassi ES2022 (Chrome 94 o successivo) e usa l’attributo `inert` per isolare gli strati. La WebView si aggiorna dal Play Store, ma la prova è da fare su un dispositivo vecchio.
6. **Tile OpenStreetMap.** La politica d'uso delle tile OSM vieta l'uso intenso. Per un'app distribuita su larga scala servirebbe un fornitore di tile dedicato, oppure tile offline.
7. **Biometria.** La chiave del Keystore viene invalidata quando si registra una nuova impronta: in quel caso si sblocca con il PIN. È voluto, ma può sorprendere.

## Proposte per la versione successiva

1. **Sincronizzazione cifrata end-to-end** tra dispositivi. Il modello è pronto: id stabili, `updatedAt`, record cifrati per giorno. Un server «stupido», che conserva solo blob, oppure una cartella WebDAV.
2. **Mappa offline** con tile vettoriali scaricabili per zona (PMTiles), per eliminare l'unica chiamata di rete.
3. **Dettatura sul dispositivo** con `SpeechRecognizer` e `EXTRA_PREFER_OFFLINE`, quando la lingua è disponibile offline.
4. **Allegati vocali** e note audio, cifrati come le foto.
5. **Web Share Target** per la PWA installata, se l'uso web lo giustifica.
6. **Test su dispositivi reali** automatizzati, con un banco Firebase Test Lab o con dispositivi locali, per notifiche e biometria.
7. **Riconoscimento della scrittura a mano** e foglio da disegno, coerenti con «Carta e inchiostro».
8. **Ricerca per frase esatta** (`"…"`) e per esclusione (`-parola`).

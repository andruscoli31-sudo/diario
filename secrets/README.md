# secrets/

Questa cartella contiene la **chiave di firma di rilascio** dell'app Android. In git entra solo
questo README: `.gitignore` esclude tutto il resto di `secrets/`.

| File | Contenuto | Permessi |
| --- | --- | --- |
| `diario-release.jks` | keystore PKCS12, alias `diario`, RSA 4096, valido 10.000 giorni | `600` |
| `keystore.properties` | percorso, alias e password letti da `android/app/build.gradle` | `600` |

## Perché è importante

Android e Google Play accettano un aggiornamento solo se è firmato con **la stessa chiave**.
Se perdi `diario-release.jks` o la sua password non puoi più pubblicare aggiornamenti con lo
stesso identificativo (`app.diario.personale`): bisognerebbe disinstallare e reinstallare,
perdendo i dati non esportati.

## Cosa fare subito

1. Copia `diario-release.jks` e `keystore.properties` in **due** posti sicuri fuori da questo
   computer (per esempio un disco cifrato e un gestore di password che accetta file).
2. Non metterli mai in git, non inviarli per email, non incollarli in una chat.
3. Se aderisci a Play App Signing, Google conserva la chiave di firma dell'app e questa diventa
   la *chiave di caricamento*: se la perdi si può reimpostare dalla Play Console.

## Compilare senza la chiave

Senza `keystore.properties`, `npm run android:release` produce un rilascio **non firmato**
(`app-release-unsigned.apk`), che non si può installare finché non viene firmato.

## Rigenerarla (solo per una app nuova, mai per gli aggiornamenti)

```sh
keytool -genkeypair -keystore secrets/diario-release.jks -storetype PKCS12 \
  -alias diario -keyalg RSA -keysize 4096 -validity 10000
chmod 600 secrets/*
```

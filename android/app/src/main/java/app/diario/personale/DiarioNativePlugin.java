package app.diario.personale;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.RecognizerIntent;
import android.util.Base64;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Locale;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;

/**
 * Tutto il nativo che serve al Diario, in un solo plugin locale (DECISIONS D15):
 * schermo protetto, avvio da condivisione/scorciatoie/widget, impostazioni di sistema,
 * widget, colori dinamici, dettatura, cassaforte biometrica.
 */
@CapacitorPlugin(name = "DiarioNative")
public class DiarioNativePlugin extends Plugin {

    static final String PREFS = "diario_native";
    private static final String VAULT_ALIAS = "diario_vault";
    private static final String VAULT_KEY = "vault_ct";
    private static final String VAULT_IV = "vault_iv";

    /* ---------------- Schermo protetto (FLAG_SECURE) ---------------- */

    @PluginMethod
    public void setSecure(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        prefs(getContext()).edit().putBoolean("secure", on).apply();
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            if (on) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }

    /* ---------------- Avvio: condivisione, scorciatoie, widget ---------------- */

    @PluginMethod
    public void consumeLaunch(PluginCall call) {
        JSObject data = MainActivity.takeLaunch();
        call.resolve(data == null ? new JSObject() : data);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject data = MainActivity.launchData(intent);
        if (data != null) notifyListeners("launch", data, true);
    }

    /* ---------------- Impostazioni di sistema (guida Xiaomi, allarmi precisi) ---------------- */

    @PluginMethod
    public void openSettings(PluginCall call) {
        String target = call.getString("target", "app");
        Context ctx = getContext();
        String pkg = ctx.getPackageName();
        ArrayList<Intent> tries = new ArrayList<>();
        switch (target) {
            case "autostart":
                tries.add(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")));
                tries.add(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.appmanager.ApplicationsDetailsActivity")).putExtra("package_name", pkg));
                break;
            case "battery":
                tries.add(new Intent().setComponent(new ComponentName("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity")).putExtra("package_name", pkg).putExtra("package_label", "Diario"));
                tries.add(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                break;
            case "notifications":
                tries.add(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg));
                break;
            case "exactAlarm":
                if (Build.VERSION.SDK_INT >= 31) tries.add(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pkg)));
                break;
            default:
                break;
        }
        tries.add(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)));
        // `opened` è vero solo se si è aperta la schermata richiesta, non la scheda generica dell'app
        boolean opened = false;
        for (int k = 0; k < tries.size(); k++) {
            Intent i = tries.get(k);
            try {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
                opened = target.equals("app") || k < tries.size() - 1;
                break;
            } catch (Exception ignored) {
                // prova la successiva
            }
        }
        JSObject r = new JSObject();
        r.put("opened", opened);
        call.resolve(r);
    }

    /** Apre un link https nel browser o nell'app che lo gestisce (canzone del giorno, punto 7). */
    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) {
            call.reject("solo https");
            return;
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("nessuna app per aprire il link");
        }
    }

    @PluginMethod
    public void deviceInfo(PluginCall call) {
        String m = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER;
        String low = m.toLowerCase(Locale.ROOT);
        JSObject r = new JSObject();
        r.put("manufacturer", m);
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("xiaomi", low.contains("xiaomi") || low.contains("redmi") || low.contains("poco"));
        call.resolve(r);
    }

    /* ---------------- Widget ---------------- */

    @PluginMethod
    public void updateWidget(PluginCall call) {
        JSArray lines = call.getArray("lines", new JSArray());
        prefs(getContext())
            .edit()
            .putString("w_title", call.getString("title", ""))
            .putString("w_lines", lines.toString())
            .putString("w_empty", call.getString("empty", ""))
            .putString("w_write", call.getString("write", ""))
            .apply();
        DiarioWidget.refreshAll(getContext());
        call.resolve();
    }

    /* ---------------- Colori dinamici (Android 12+) ---------------- */

    @PluginMethod
    public void dynamicColors(PluginCall call) {
        JSObject r = new JSObject();
        if (Build.VERSION.SDK_INT >= 31) {
            Context c = getContext();
            r.put("available", true);
            r.put("light", hex(ContextCompat.getColor(c, android.R.color.system_accent1_700)));
            r.put("dark", hex(ContextCompat.getColor(c, android.R.color.system_accent1_200)));
        } else r.put("available", false);
        call.resolve(r);
    }

    private static String hex(int color) {
        return String.format("#%06X", 0xFFFFFF & color);
    }

    /* ---------------- Dettatura (riconoscimento vocale di sistema) ---------------- */

    @PluginMethod
    public void dictate(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language", "it-IT"));
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        try {
            startActivityForResult(call, i, "onDictation");
        } catch (Exception e) {
            call.reject("unavailable");
        }
    }

    @ActivityCallback
    private void onDictation(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null) {
            call.reject("cancelled");
            return;
        }
        ArrayList<String> list = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        JSObject r = new JSObject();
        r.put("text", list != null && !list.isEmpty() ? list.get(0) : "");
        call.resolve(r);
    }

    /* ---------------- Cassaforte biometrica (Keystore + BiometricPrompt) ---------------- */

    @PluginMethod
    public void vaultStatus(PluginCall call) {
        int can = BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        JSObject r = new JSObject();
        r.put("available", can == BiometricManager.BIOMETRIC_SUCCESS);
        r.put("stored", prefs(getContext()).contains(VAULT_KEY));
        call.resolve(r);
    }

    @PluginMethod
    public void vaultStore(PluginCall call) {
        String key = call.getString("key");
        if (key == null) {
            call.reject("missing key");
            return;
        }
        try {
            SecretKey sk = vaultKey(true);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, sk);
            authenticate(call, c, (cipher) -> {
                byte[] ct = cipher.doFinal(Base64.decode(key, Base64.NO_WRAP));
                prefs(getContext())
                    .edit()
                    .putString(VAULT_KEY, Base64.encodeToString(ct, Base64.NO_WRAP))
                    .putString(VAULT_IV, Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
                    .apply();
                call.resolve();
            });
        } catch (Exception e) {
            call.reject("vault: " + e.getMessage());
        }
    }

    @PluginMethod
    public void vaultLoad(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        String ct = p.getString(VAULT_KEY, null);
        String iv = p.getString(VAULT_IV, null);
        if (ct == null || iv == null) {
            call.reject("empty");
            return;
        }
        try {
            SecretKey sk = vaultKey(false);
            if (sk == null) {
                call.reject("empty");
                return;
            }
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, sk, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
            authenticate(call, c, (cipher) -> {
                byte[] raw = cipher.doFinal(Base64.decode(ct, Base64.NO_WRAP));
                JSObject r = new JSObject();
                r.put("key", Base64.encodeToString(raw, Base64.NO_WRAP));
                java.util.Arrays.fill(raw, (byte) 0);
                call.resolve(r);
            });
        } catch (android.security.keystore.KeyPermanentlyInvalidatedException e) {
            clearVault();
            call.reject("invalidated");
        } catch (Exception e) {
            call.reject("vault: " + e.getMessage());
        }
    }

    @PluginMethod
    public void vaultClear(PluginCall call) {
        clearVault();
        call.resolve();
    }

    private void clearVault() {
        prefs(getContext()).edit().remove(VAULT_KEY).remove(VAULT_IV).apply();
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            ks.deleteEntry(VAULT_ALIAS);
        } catch (Exception ignored) {
            // nessuna chiave
        }
    }

    private SecretKey vaultKey(boolean create) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(VAULT_ALIAS)) {
            if (create) ks.deleteEntry(VAULT_ALIAS);
            else return (SecretKey) ks.getKey(VAULT_ALIAS, null);
        } else if (!create) return null;
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(VAULT_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= 30) b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        kg.init(b.build());
        return kg.generateKey();
    }

    private interface CipherUse {
        void run(Cipher c) throws Exception;
    }

    private void authenticate(PluginCall call, Cipher cipher, CipherUse use) {
        FragmentActivity act = (FragmentActivity) getActivity();
        act.runOnUiThread(() -> {
            BiometricPrompt prompt = new BiometricPrompt(act, ContextCompat.getMainExecutor(act), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    try {
                        BiometricPrompt.CryptoObject co = result.getCryptoObject();
                        use.run(co != null && co.getCipher() != null ? co.getCipher() : cipher);
                    } catch (Exception e) {
                        call.reject("vault: " + e.getMessage());
                    }
                }

                @Override
                public void onAuthenticationError(int code, CharSequence msg) {
                    call.reject("cancelled");
                }
            });
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(call.getString("title", "Diario"))
                .setNegativeButtonText(call.getString("cancel", "Cancel"))
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .build();
            prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
        });
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static ArrayList<String> widgetLines(Context c) {
        ArrayList<String> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString("w_lines", "[]"));
            for (int i = 0; i < a.length(); i++) out.add(a.getString(i));
        } catch (Exception ignored) {
            // nessuna riga
        }
        return out;
    }

    static void refreshWidget(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, DiarioWidget.class));
        if (ids.length > 0) new DiarioWidget().onUpdate(c, m, ids);
    }
}

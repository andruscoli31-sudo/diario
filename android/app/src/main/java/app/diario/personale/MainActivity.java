package app.diario.personale;

import android.content.Intent;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;

public class MainActivity extends BridgeActivity {

    private static JSObject pendingLaunch;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DiarioNativePlugin.class);
        // Schermo protetto attivo per impostazione predefinita, prima ancora che la pagina sia caricata (B8)
        if (DiarioNativePlugin.prefs(this).getBoolean("secure", true)) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        pendingLaunch = launchData(getIntent());
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Dati di avvio: testo condiviso (G2), scorciatoia o widget (G1, G3). */
    static JSObject launchData(Intent intent) {
        if (intent == null) return null;
        JSObject d = new JSObject();
        boolean any = false;
        if (Intent.ACTION_SEND.equals(intent.getAction()) && "text/plain".equals(intent.getType())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            if (text != null && !text.trim().isEmpty()) {
                d.put("sharedText", subject != null && !subject.isEmpty() && !text.contains(subject) ? subject + "\n" + text : text);
                any = true;
            }
        }
        String action = intent.getStringExtra("diario_action");
        if (action != null) {
            d.put("action", action);
            any = true;
        }
        return any ? d : null;
    }

    static JSObject takeLaunch() {
        JSObject d = pendingLaunch;
        pendingLaunch = null;
        return d;
    }
}

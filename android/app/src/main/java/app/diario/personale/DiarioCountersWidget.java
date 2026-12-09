package app.diario.personale;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.util.List;
import org.json.JSONObject;

/**
 * Widget «Contatori» (punto 10). − e + funzionano ad app chiusa: il tocco va nella coda nativa,
 * il widget si ridisegna subito, l'app applica la coda al diario alla prossima apertura.
 */
public class DiarioCountersWidget extends AppWidgetProvider {

    static final String ACTION_STEP = "app.diario.personale.COUNTER_STEP";
    private static final int[] ROWS = {R.id.ct_row0, R.id.ct_row1, R.id.ct_row2, R.id.ct_row3};
    private static final int[] NAMES = {R.id.ct_name0, R.id.ct_name1, R.id.ct_name2, R.id.ct_name3};
    private static final int[] VALUES = {R.id.ct_value0, R.id.ct_value1, R.id.ct_value2, R.id.ct_value3};
    private static final int[] MINUS = {R.id.ct_minus0, R.id.ct_minus1, R.id.ct_minus2, R.id.ct_minus3};
    private static final int[] PLUS = {R.id.ct_plus0, R.id.ct_plus1, R.id.ct_plus2, R.id.ct_plus3};

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ACTION_STEP.equals(intent.getAction())) {
            String id = intent.getStringExtra("id");
            double step = intent.getDoubleExtra("step", 1);
            int sign = intent.getIntExtra("sign", 1);
            if (id != null && step > 0) {
                String date = WidgetStore.today();
                JSONObject p = WidgetStore.payload(context);
                double cur = WidgetStore.counterValue(context, p, date, id);
                // − sotto zero: ignorato (come nell'app)
                if (sign > 0 || cur - step >= -1e-9) WidgetStore.addDelta(context, date, id, sign * step);
            }
            WidgetStore.refreshAll(context);
            return;
        }
        super.onReceive(context, intent);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews v = views(context);
        for (int id : ids) manager.updateAppWidget(id, v);
    }

    private static RemoteViews views(Context c) {
        JSONObject p = WidgetStore.payload(c);
        String date = WidgetStore.today();
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_counters);
        v.setTextViewText(R.id.ct_title, WidgetStore.text(p, "countersTitle", c.getString(R.string.widget_counters)));
        v.setOnClickPendingIntent(R.id.ct_title, WidgetStore.openApp(c, "today", 4));
        List<JSONObject> list = WidgetStore.counters(p, ROWS.length);
        v.setViewVisibility(R.id.ct_empty, list.isEmpty() ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.ct_empty, WidgetStore.text(p, "countersEmpty", ""));
        for (int i = 0; i < ROWS.length; i++) {
            if (i >= list.size()) {
                v.setViewVisibility(ROWS[i], View.GONE);
                continue;
            }
            JSONObject ct = list.get(i);
            String id = ct.optString("id");
            String name = ct.optString("name");
            double step = ct.optDouble("step", 1);
            if (!(step > 0)) step = 1;
            v.setViewVisibility(ROWS[i], View.VISIBLE);
            v.setTextViewText(NAMES[i], name);
            v.setTextViewText(VALUES[i], WidgetStore.fmt(WidgetStore.counterValue(c, p, date, id), ct.optString("unit")));
            v.setContentDescription(MINUS[i], String.format(WidgetStore.text(p, "minus", "− %s"), name));
            v.setContentDescription(PLUS[i], String.format(WidgetStore.text(p, "plus", "+ %s"), name));
            v.setOnClickPendingIntent(MINUS[i], step(c, id, step, -1, 100 + i * 2));
            v.setOnClickPendingIntent(PLUS[i], step(c, id, step, 1, 101 + i * 2));
            v.setOnClickPendingIntent(NAMES[i], WidgetStore.openApp(c, "today", 4));
        }
        return v;
    }

    private static PendingIntent step(Context c, String id, double step, int sign, int req) {
        Intent i = new Intent(c, DiarioCountersWidget.class)
            .setAction(ACTION_STEP)
            .putExtra("id", id)
            .putExtra("step", step)
            .putExtra("sign", sign);
        return PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}

package app.diario.personale;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget «Agenda» (punto 10): impegni del giorno corrente, letti dai 14 giorni inviati dall'app. */
public class DiarioWidget extends AppWidgetProvider {

    @Override
    public void onReceive(Context context, Intent intent) {
        String a = intent.getAction();
        if (WidgetStore.ACTION_TICK.equals(a)) {
            WidgetStore.refreshAll(context);
            return;
        }
        super.onReceive(context, intent);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews v = views(context);
        for (int id : ids) manager.updateAppWidget(id, v);
        WidgetStore.scheduleMidnight(context);
    }

    /** Compatibilità con la prima mandata. */
    static void refreshAll(Context c) {
        WidgetStore.refreshAll(c);
    }

    private static RemoteViews views(Context c) {
        JSONObject p = WidgetStore.payload(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_today);
        v.setTextViewText(R.id.widget_title, WidgetStore.text(p, "agendaTitle", c.getString(R.string.widget_agenda)));
        v.setTextViewText(R.id.widget_date, WidgetStore.formatToday(p));
        String body;
        if (p.optBoolean("locked", false)) {
            body = WidgetStore.text(p, "locked", "");
        } else {
            ArrayList<String> lines = new ArrayList<>();
            JSONObject agenda = p.optJSONObject("agenda");
            JSONArray today = agenda == null ? null : agenda.optJSONArray(WidgetStore.today());
            if (today != null) for (int i = 0; i < today.length() && i < 6; i++) lines.add(today.optString(i));
            body = lines.isEmpty() ? WidgetStore.text(p, "agendaEmpty", "") : String.join("\n", lines);
        }
        v.setTextViewText(R.id.widget_lines, body);
        v.setTextViewText(R.id.widget_write, WidgetStore.text(p, "write", c.getString(R.string.widget_write)));
        v.setOnClickPendingIntent(R.id.widget_root, WidgetStore.openApp(c, "today", 1));
        v.setOnClickPendingIntent(R.id.widget_write, WidgetStore.openApp(c, "new-note", 2));
        return v;
    }
}

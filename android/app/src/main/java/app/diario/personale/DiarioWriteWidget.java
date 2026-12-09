package app.diario.personale;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget «Scrivi una nota» (punto 10): un tocco apre l'editor del giorno corrente. */
public class DiarioWriteWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        JSONObject p = WidgetStore.payload(context);
        String label = WidgetStore.text(p, "write", context.getString(R.string.widget_write));
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_write);
        v.setTextViewText(R.id.write_label, label);
        v.setContentDescription(R.id.write_root, label);
        v.setOnClickPendingIntent(R.id.write_root, WidgetStore.openApp(context, "new-note", 3));
        for (int id : ids) manager.updateAppWidget(id, v);
    }
}

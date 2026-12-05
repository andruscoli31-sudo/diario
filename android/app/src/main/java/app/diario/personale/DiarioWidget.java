package app.diario.personale;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;

/** Widget «Oggi» (G1): agenda del giorno e pulsante per scrivere. I testi arrivano già tradotti dall'app. */
public class DiarioWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, views(context));
    }

    static void refreshAll(Context c) {
        DiarioNativePlugin.refreshWidget(c);
    }

    private static RemoteViews views(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_today);
        String title = DiarioNativePlugin.prefs(c).getString("w_title", "");
        String empty = DiarioNativePlugin.prefs(c).getString("w_empty", "");
        String write = DiarioNativePlugin.prefs(c).getString("w_write", "");
        ArrayList<String> lines = DiarioNativePlugin.widgetLines(c);
        v.setTextViewText(R.id.widget_title, title.isEmpty() ? c.getString(R.string.app_name) : title);
        v.setTextViewText(R.id.widget_lines, lines.isEmpty() ? empty : String.join("\n", lines));
        if (!write.isEmpty()) v.setTextViewText(R.id.widget_write, write);
        v.setViewVisibility(R.id.widget_lines, View.VISIBLE);
        v.setOnClickPendingIntent(R.id.widget_root, open(c, "today", 1));
        v.setOnClickPendingIntent(R.id.widget_write, open(c, "new-note", 2));
        return v;
    }

    private static PendingIntent open(Context c, String action, int req) {
        Intent i = new Intent(c, MainActivity.class).putExtra("diario_action", action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}

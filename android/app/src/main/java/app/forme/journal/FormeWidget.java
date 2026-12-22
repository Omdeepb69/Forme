package app.forme.journal;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.graphics.ColorUtils;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class FormeWidget extends AppWidgetProvider {
    static final String STORE = "forme_widget";
    private static final int[] LINES = { R.id.line_1, R.id.line_2, R.id.line_3 };

    /** The day turns at four in the morning, as it does in the app. */
    static String today() {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.HOUR_OF_DAY, -4);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, FormeWidget.class));
        if (ids.length > 0) manager.updateAppWidget(ids, build(context));
    }

    private static int colour(String hex, int fallback) {
        try {
            return Color.parseColor(hex);
        } catch (IllegalArgumentException | StringIndexOutOfBoundsException e) {
            return fallback;
        }
    }

    private static RemoteViews build(Context context) {
        SharedPreferences p = context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
        int paper = colour(p.getString("paper", ""), 0xFFF2A7B5);
        int ink = colour(p.getString("ink", ""), 0xFF123329);
        int raised = ColorUtils.blendARGB(paper, ink, 0.45f);
        boolean current = today().equals(p.getString("day", ""));
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.forme_widget);
        views.setInt(R.id.sheet, "setBackgroundColor", paper);

        JSONArray lines = new JSONArray();
        try {
            if (current) lines = new JSONArray(p.getString("lines", "[]"));
        } catch (JSONException ignored) {}

        for (int i = 0; i < LINES.length; i++) {
            JSONObject line = lines.optJSONObject(i);
            views.setViewVisibility(LINES[i], line == null ? View.GONE : View.VISIBLE);
            if (line == null) continue;
            views.setTextViewText(LINES[i], line.optString("text"));
            views.setTextColor(LINES[i], line.optBoolean("done") ? ink : raised);
        }
        views.setViewVisibility(R.id.empty, lines.length() == 0 ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.empty, current ? p.getString("empty", "") : context.getString(R.string.widget_empty));
        views.setTextColor(R.id.empty, ink);
        views.setTextViewText(R.id.date, current ? p.getString("title", "") : context.getString(R.string.app_name));
        views.setTextColor(R.id.date, ink);

        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.sheet, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return views;
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, build(context));
    }
}

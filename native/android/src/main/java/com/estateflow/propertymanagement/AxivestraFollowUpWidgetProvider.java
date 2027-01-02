package com.estateflow.propertymanagement;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.Locale;

public class AxivestraFollowUpWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) updateOne(context, manager, id);
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, AxivestraFollowUpWidgetProvider.class));
        new AxivestraFollowUpWidgetProvider().onUpdate(context, manager, ids);
    }

    private void updateOne(Context context, AppWidgetManager manager, int id) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.axivestra_followup_widget);
        String raw = context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .getString(AxivestraFollowUpBridgePlugin.SNAPSHOT_KEY, "[]");
        ArrayList<JSONObject> items = new ArrayList<>();
        int overdue = 0, today = 0, upcoming = 0;
        String now = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        try {
            JSONArray array = new JSONArray(raw);
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.optJSONObject(i);
                if (item == null) continue;
                String status = item.optString("status", "Open");
                if ("Completed".equalsIgnoreCase(status) || "Cancelled".equalsIgnoreCase(status)) continue;
                String date = item.optString("date", "");
                if (date.compareTo(now) < 0) overdue++;
                else if (date.equals(now)) today++;
                else upcoming++;
                items.add(item);
            }
        } catch (Exception ignored) { }
        Collections.sort(items, Comparator.comparing(item -> item.optString("date", "9999-12-31") + " " + item.optString("time", "10:00")));
        views.setTextViewText(R.id.ax_followup_widget_counts, overdue + " overdue   ·   " + today + " today   ·   " + upcoming + " upcoming");
        setItem(views, R.id.ax_followup_widget_item_1, items, 0);
        setItem(views, R.id.ax_followup_widget_item_2, items, 1);
        setItem(views, R.id.ax_followup_widget_item_3, items, 2);
        views.setOnClickPendingIntent(R.id.ax_followup_widget_open, actionIntent(context, "registry", id * 10 + 1));
        views.setOnClickPendingIntent(R.id.ax_followup_widget_quick_add, actionIntent(context, "quickAdd", id * 10 + 2));
        manager.updateAppWidget(id, views);
    }

    private void setItem(RemoteViews views, int viewId, ArrayList<JSONObject> items, int index) {
        if (index >= items.size()) {
            views.setTextViewText(viewId, index == 0 ? "No follow-ups scheduled" : "");
            return;
        }
        JSONObject item = items.get(index);
        String record = item.optString("recordTitle", "Record");
        String title = item.optString("title", "Follow-up");
        String date = item.optString("date", "");
        String time = item.optString("time", "");
        views.setTextViewText(viewId, "• " + title + " — " + record + (date.isEmpty() ? "" : " · " + date) + (time.isEmpty() ? "" : " " + time));
    }

    private PendingIntent actionIntent(Context context, String action, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("axivestra_widget_action", action);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, requestCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}

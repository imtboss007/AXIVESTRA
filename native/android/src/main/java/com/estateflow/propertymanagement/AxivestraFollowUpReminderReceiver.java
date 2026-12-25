package com.estateflow.propertymanagement;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class AxivestraFollowUpReminderReceiver extends BroadcastReceiver {
    static final String CHANNEL_ID = "axivestra_followup_reminders";
    static final String ACTION_SNOOZE = "com.estateflow.propertymanagement.FOLLOWUP_SNOOZE";
    private static final long SNOOZE_MILLIS = 24L * 60L * 60L * 1000L;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String id = intent.getStringExtra("followup_id");
        if (id == null || id.isEmpty()) return;
        JSONObject item = findItem(context, id);
        if (item == null) return;
        if (ACTION_SNOOZE.equals(intent.getAction())) {
            long snoozeUntil = System.currentTimeMillis() + SNOOZE_MILLIS;
            saveSnooze(context, id, snoozeUntil);
            schedule(context, item, snoozeUntil);
            return;
        }
        showNotification(context, item);
    }

    static void cancelSnapshot(Context context, String raw) {
        try {
            JSONArray items = new JSONArray(raw == null ? "[]" : raw);
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item != null) cancel(context, item.optString("id", ""));
            }
        } catch (Exception ignored) { }
    }

    static void scheduleSnapshot(Context context, String raw) {
        try {
            JSONArray items = new JSONArray(raw == null ? "[]" : raw);
            org.json.JSONObject snoozes = readSnoozes(context);
            org.json.JSONObject activeSnoozes = new org.json.JSONObject();
            long now = System.currentTimeMillis();
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;
                String id = item.optString("id", "");
                long snoozedUntil = snoozes.optLong(id, 0L);
                long when = snoozedUntil > now
                    ? snoozedUntil
                    : parseDateTime(item.optString("date", ""), item.optString("time", ""));
                if (snoozedUntil > now && !id.isEmpty()) activeSnoozes.put(id, snoozedUntil);
                if (when > now + 30000L) schedule(context, item, when);
            }
            context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
                .edit().putString("snoozes", activeSnoozes.toString()).apply();
        } catch (Exception ignored) { }
    }

    static void cancelRemoved(Context context, String previousRaw, String nextRaw) {
        try {
            JSONArray previous = new JSONArray(previousRaw == null ? "[]" : previousRaw);
            JSONArray next = new JSONArray(nextRaw == null ? "[]" : nextRaw);
            java.util.HashSet<String> active = new java.util.HashSet<>();
            for (int i = 0; i < next.length(); i++) {
                JSONObject item = next.optJSONObject(i);
                if (item != null) active.add(item.optString("id", ""));
            }
            for (int i = 0; i < previous.length(); i++) {
                JSONObject item = previous.optJSONObject(i);
                if (item == null) continue;
                String id = item.optString("id", "");
                if (!id.isEmpty() && !active.contains(id)) {
                    NotificationManagerCompat.from(context).cancel(requestCode(id));
                    clearSnooze(context, id);
                }
            }
        } catch (Exception ignored) { }
    }

    private static org.json.JSONObject readSnoozes(Context context) {
        String raw = context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .getString("snoozes", "{}");
        try { return new org.json.JSONObject(raw == null ? "{}" : raw); }
        catch (Exception ignored) { return new org.json.JSONObject(); }
    }

    private static void saveSnooze(Context context, String id, long until) {
        org.json.JSONObject snoozes = readSnoozes(context);
        try { snoozes.put(id, until); } catch (Exception ignored) { }
        context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .edit().putString("snoozes", snoozes.toString()).apply();
    }

    private static void clearSnooze(Context context, String id) {
        org.json.JSONObject snoozes = readSnoozes(context);
        snoozes.remove(id);
        context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .edit().putString("snoozes", snoozes.toString()).apply();
    }

    static void schedule(Context context, JSONObject item, long when) {
        String id = item.optString("id", "");
        if (id.isEmpty() || when <= System.currentTimeMillis()) return;
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        Intent intent = new Intent(context, AxivestraFollowUpReminderReceiver.class);
        intent.putExtra("followup_id", id);
        PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(id), intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
        else alarms.set(AlarmManager.RTC_WAKEUP, when, pending);
    }

    static void cancel(Context context, String id) {
        if (id == null || id.isEmpty()) return;
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        Intent intent = new Intent(context, AxivestraFollowUpReminderReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(id), intent,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pending != null) {
            alarms.cancel(pending);
            pending.cancel();
        }
    }

    private static int requestCode(String id) {
        return id.hashCode() & 0x7fffffff;
    }

    private JSONObject findItem(Context context, String id) {
        String raw = context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .getString(AxivestraFollowUpBridgePlugin.SNAPSHOT_KEY, "[]");
        try {
            JSONArray items = new JSONArray(raw);
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item != null && id.equals(item.optString("id"))) return item;
            }
        } catch (Exception ignored) { }
        return null;
    }

    private void showNotification(Context context, JSONObject item) {
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL_ID, "AXIVESTRA follow-ups", NotificationManager.IMPORTANCE_DEFAULT));
        }
        String title = item.optString("title", "Follow-up reminder");
        String record = item.optString("recordTitle", "");
        String module = item.optString("module", "");
        String content = (record.isEmpty() ? title : title + " · " + record) + (module.isEmpty() ? "" : " · " + module);

        Intent open = new Intent(context, MainActivity.class);
        open.putExtra("axivestra_widget_action", "registry");
        open.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(context, requestCode(item.optString("id", "")), open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent snooze = new Intent(context, AxivestraFollowUpReminderReceiver.class);
        snooze.setAction(ACTION_SNOOZE);
        snooze.putExtra("followup_id", item.optString("id", ""));
        PendingIntent snoozeIntent = PendingIntent.getBroadcast(context, requestCode(item.optString("id", "")) + 1, snooze,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("AXIVESTRA · Follow-up due")
            .setContentText(content)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(content))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(contentIntent)
            .addAction(android.R.drawable.ic_menu_recent_history, "Snooze 1 day", snoozeIntent);
        try {
            NotificationManagerCompat.from(context).notify(requestCode(item.optString("id", "")), builder.build());
        } catch (SecurityException ignored) {
            // Notification permission is optional; the in-app registry and widget remain available.
        }
    }

    private static long parseDateTime(String date, String time) {
        if (date == null || date.trim().isEmpty()) return -1L;
        String value = date.trim() + " " + (time == null || time.trim().isEmpty() ? "10:00" : time.trim());
        try {
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
            format.setLenient(false);
            Date parsed = format.parse(value);
            return parsed == null ? -1L : parsed.getTime();
        } catch (Exception ignored) {
            return -1L;
        }
    }
}

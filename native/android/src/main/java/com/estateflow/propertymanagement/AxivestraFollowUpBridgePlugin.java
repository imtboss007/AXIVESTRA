package com.estateflow.propertymanagement;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;

@CapacitorPlugin(
    name = "AxivestraFollowUpBridge",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class AxivestraFollowUpBridgePlugin extends Plugin {
    static final String PREFS = "axivestra_followup_native";
    static final String SNAPSHOT_KEY = "snapshot";
    private static volatile AxivestraFollowUpBridgePlugin activePlugin;

    @Override
    public void load() {
        super.load();
        activePlugin = this;
        refreshWidget();
    }

    static void dispatchWidgetAction(Intent intent) {
        String action = intent == null ? "" : intent.getStringExtra("axivestra_widget_action");
        AxivestraFollowUpBridgePlugin plugin = activePlugin;
        if (plugin == null || action == null || action.trim().isEmpty()) return;
        JSObject event = new JSObject();
        event.put("action", action);
        plugin.notifyListeners("widgetAction", event, true);
    }

    @PluginMethod
    public void getPendingWidgetAction(PluginCall call) {
        String action = "";
        if (getActivity() != null && getActivity().getIntent() != null) {
            Intent intent = getActivity().getIntent();
            action = intent.getStringExtra("axivestra_widget_action");
            intent.removeExtra("axivestra_widget_action");
        }
        JSObject result = new JSObject();
        result.put("action", action == null ? "" : action);
        call.resolve(result);
    }

    @PluginMethod
    public void syncSnapshot(PluginCall call) {
        JSONArray items = call.getData().optJSONArray("items");
        if (items == null) items = new JSONArray();
        Context context = getContext();
        String previous = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SNAPSHOT_KEY, "[]");
        AxivestraFollowUpReminderReceiver.cancelRemoved(context, previous, items.toString());
        AxivestraFollowUpReminderReceiver.cancelSnapshot(context, previous);
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(SNAPSHOT_KEY, items.toString()).apply();
        AxivestraFollowUpReminderReceiver.scheduleSnapshot(context, items.toString());
        refreshWidget();
        call.resolve();
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
    }

    @PermissionCallback
    private void notificationPermissionCallback(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
        call.resolve(result);
    }

    private void refreshWidget() {
        if (getContext() == null) return;
        Intent update = new Intent(getContext(), AxivestraFollowUpWidgetProvider.class);
        update.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        int[] ids = android.appwidget.AppWidgetManager.getInstance(getContext())
            .getAppWidgetIds(new android.content.ComponentName(getContext(), AxivestraFollowUpWidgetProvider.class));
        update.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        getContext().sendBroadcast(update);
    }
}

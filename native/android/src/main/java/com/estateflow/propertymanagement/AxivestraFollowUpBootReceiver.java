package com.estateflow.propertymanagement;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AxivestraFollowUpBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
            && !Intent.ACTION_TIME_CHANGED.equals(action)
            && !Intent.ACTION_TIMEZONE_CHANGED.equals(action)) return;
        String snapshot = context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .getString(AxivestraFollowUpBridgePlugin.SNAPSHOT_KEY, "[]");
        AxivestraFollowUpReminderReceiver.cancelSnapshot(context, snapshot);
        AxivestraFollowUpReminderReceiver.scheduleSnapshot(context, snapshot);
    }
}

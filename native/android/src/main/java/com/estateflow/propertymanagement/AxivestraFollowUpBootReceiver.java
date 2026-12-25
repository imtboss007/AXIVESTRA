package com.estateflow.propertymanagement;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AxivestraFollowUpBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        String snapshot = context.getSharedPreferences(AxivestraFollowUpBridgePlugin.PREFS, Context.MODE_PRIVATE)
            .getString(AxivestraFollowUpBridgePlugin.SNAPSHOT_KEY, "[]");
        AxivestraFollowUpReminderReceiver.scheduleSnapshot(context, snapshot);
    }
}

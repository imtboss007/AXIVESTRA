package com.estateflow.propertymanagement;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AxivestraShareReceiverPlugin.class);
        registerPlugin(AxivestraFollowUpBridgePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        AxivestraShareReceiverPlugin.dispatchIntent(intent);
        AxivestraFollowUpBridgePlugin.dispatchWidgetAction(intent);
    }
}

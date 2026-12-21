package com.gvhrws.societyportal;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class UserPresentReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_USER_PRESENT.equals(action)) return;
        String pendJson = SessionStore.getPendingUnlockPendencyJson(context);
        if (pendJson == null || pendJson.isEmpty()) return;
        try {
            Intent launch = new Intent(context, MainActivity.class);
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            launch.putExtra("pushType", "PENDENCY");
            launch.putExtra("pendencyJson", pendJson);
            context.startActivity(launch);
        } catch (Exception ignored) {}
    }
}

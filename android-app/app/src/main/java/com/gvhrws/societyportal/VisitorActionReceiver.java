package com.gvhrws.societyportal;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import org.json.JSONObject;

public class VisitorActionReceiver extends BroadcastReceiver {
    public static final String ACTION_APPROVE = "com.gvhrws.societyportal.ACTION_APPROVE";
    public static final String ACTION_REJECT = "com.gvhrws.societyportal.ACTION_REJECT";
    public static final String ACTION_MUTE = "com.gvhrws.societyportal.ACTION_MUTE";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String requestId = intent.getStringExtra("requestId");

        VisitorRingManager.stopRinging();

        if (ACTION_MUTE.equals(action)) return;

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR);

        if (requestId == null || requestId.isEmpty()) return;
        final String decision = ACTION_APPROVE.equals(action) ? "Approved" : "Rejected";
        final PendingResult pr = goAsync();

        new Thread(() -> {
            try {
                JSONObject res = ApiHelper.respondVisitorRequest(context, requestId, decision);
                String msg = res.optBoolean("ok")
                    ? res.optString("message", "Visitor " + decision)
                    : res.optString("error", "Could not update gate decision");
                new Handler(Looper.getMainLooper()).post(() ->
                    Toast.makeText(context.getApplicationContext(), msg, Toast.LENGTH_LONG).show()
                );
            } finally {
                pr.finish();
            }
        }).start();
    }
}

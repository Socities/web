package com.gvhrws.societyportal;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;

import org.json.JSONObject;

public class CallActionReceiver extends BroadcastReceiver {
    public static final String ACTION_CALL_HANGUP = "com.gvhrws.societyportal.ACTION_CALL_HANGUP";
    public static final String ACTION_CALL_ANSWER = "com.gvhrws.societyportal.ACTION_CALL_ANSWER";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String callId = intent.getStringExtra("callId");
        if (callId == null) callId = "";

        VisitorRingManager.stopAllRingingAndNotification(context);
        SessionStore.clearActiveIncomingCall(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);
        IncomingCallActivity.dismissIfActive(callId);

        if (ACTION_CALL_HANGUP.equals(action)) {
            MainActivity.dispatchPushToWebIfAlive("CALL_ENDED", callId);
            final String cid = callId;
            final Context appCtx = context.getApplicationContext();
            final PendingResult pr = goAsync();
            new Thread(() -> {
                try {
                    ApiHelper.respondVoiceCall(appCtx, cid, "Rejected", "");
                } finally {
                    pr.finish();
                }
            }).start();
            Toast.makeText(context.getApplicationContext(), "📵 Call disconnected", Toast.LENGTH_SHORT).show();
            return;
        }

        if (ACTION_CALL_ANSWER.equals(action)) {
            String callType = intent.getStringExtra("callType");
            boolean isVideo = "video".equalsIgnoreCase(callType);
            String pushType = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";
            String payloadJson = "";
            try {
                JSONObject obj = new JSONObject();
                obj.put("callId", callId);
                obj.put("callType", isVideo ? "video" : "voice");
                obj.put("callerKey", intent.getStringExtra("callerKey"));
                obj.put("callerName", intent.getStringExtra("callerName"));
                obj.put("callerRole", intent.getStringExtra("callerRole"));
                obj.put("callerFlat", intent.getStringExtra("callerFlat"));
                obj.put("callAction", "ANSWER");
                payloadJson = obj.toString();
            } catch (Exception ignored) {}

            Intent i = new Intent(context, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            i.putExtra("pushType", pushType);
            i.putExtra("pendencyJson", payloadJson);
            context.startActivity(i);
        }
    }
}

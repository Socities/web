package com.gvhrws.societyportal;

import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.concurrent.atomic.AtomicBoolean;

public class IncomingCallActivity extends AppCompatActivity {
    private static WeakReference<IncomingCallActivity> activeRef = null;
    private static String activeCallIdStatic = "";

    private String callId = "";
    private String callType = "voice";
    private String callerKey = "";
    private String callerName = "";
    private String callerRole = "";
    private String callerFlat = "";

    private final AtomicBoolean callClosed = new AtomicBoolean(false);
    private Button btnReceive, btnHangup, btnHangupMsgToggle, btnSendCustom;
    private LinearLayout layoutQuickReplyBox;
    private EditText etCustomDeclineMsg;
    private TextView tvCallStatusHint;

    public static void dismissIfActive(String targetCallId) {
        IncomingCallActivity act = activeRef != null ? activeRef.get() : null;
        if (act == null || act.isFinishing() || act.isDestroyed()) return;
        if (targetCallId == null || targetCallId.isEmpty() || targetCallId.equals(activeCallIdStatic)) {
            act.runOnUiThread(() -> act.forceCloseFromRemoteHangup());
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        if (!SessionStore.isScreenshotAllowed(this) || "Admin".equalsIgnoreCase(SessionStore.getRole(this))) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        );

        setContentView(R.layout.activity_incoming_call);
        activeRef = new WeakReference<>(this);

        btnReceive = findViewById(R.id.btnCallReceive);
        btnHangup = findViewById(R.id.btnCallHangup);
        btnHangupMsgToggle = findViewById(R.id.btnCallHangupMsgToggle);
        btnSendCustom = findViewById(R.id.btnSendCustomDeclineMsg);
        layoutQuickReplyBox = findViewById(R.id.layoutQuickReplyBox);
        etCustomDeclineMsg = findViewById(R.id.etCustomDeclineMsg);
        tvCallStatusHint = findViewById(R.id.tvCallStatusHint);

        populateFromIntent(getIntent());

        btnReceive.setOnClickListener(v -> answerCallAndOpenApp());
        btnHangup.setOnClickListener(v -> declineCallNow(""));
        btnHangupMsgToggle.setOnClickListener(v -> {
            if (layoutQuickReplyBox != null) {
                layoutQuickReplyBox.setVisibility(
                    layoutQuickReplyBox.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE
                );
            }
        });

        Button b1 = findViewById(R.id.btnPresetMsg1);
        Button b2 = findViewById(R.id.btnPresetMsg2);
        Button b3 = findViewById(R.id.btnPresetMsg3);
        if (b1 != null) b1.setOnClickListener(v -> declineCallNow("Can't talk right now. I'll call you back."));
        if (b2 != null) b2.setOnClickListener(v -> declineCallNow("I'm in a meeting. Please message me."));
        if (b3 != null) b3.setOnClickListener(v -> declineCallNow("Busy right now. Will call you shortly."));
        if (btnSendCustom != null) {
            btnSendCustom.setOnClickListener(v -> {
                String txt = etCustomDeclineMsg != null ? etCustomDeclineMsg.getText().toString().trim() : "";
                if (txt.isEmpty()) {
                    Toast.makeText(this, "Type a message or tap a quick reply above.", Toast.LENGTH_SHORT).show();
                    return;
                }
                declineCallNow(txt);
            });
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        populateFromIntent(intent);
    }

    private void populateFromIntent(Intent intent) {
        if (intent == null) return;
        callClosed.set(false);
        callId = safe(intent.getStringExtra("callId"));
        activeCallIdStatic = callId;
        callType = safe(intent.getStringExtra("callType"));
        if (callType.isEmpty()) callType = "voice";
        callerKey = safe(intent.getStringExtra("callerKey"));
        callerName = safe(intent.getStringExtra("callerName"));
        callerRole = safe(intent.getStringExtra("callerRole"));
        callerFlat = safe(intent.getStringExtra("callerFlat"));

        boolean isVideo = "video".equalsIgnoreCase(callType);

        try {
            JSONObject supObj = new JSONObject();
            supObj.put("callId", callId);
            supObj.put("callAction", "SUPPRESS_RING");
            MainActivity.dispatchPushToWebIfAlive(isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL", supObj.toString());
        } catch (Exception ignored) {}
        VisitorRingManager.startRinging(this);

        TextView tvBadge = findViewById(R.id.tvCallTypeBadge);
        TextView tvAvatar = findViewById(R.id.tvCallAvatarInitials);
        TextView tvName = findViewById(R.id.tvCallerName);
        TextView tvSub = findViewById(R.id.tvCallerRoleFlat);

        if (tvBadge != null) {
            tvBadge.setText(isVideo ? "📹 INCOMING HD VIDEO CALL • DIXIT CONNECT" : "📞 INCOMING VOICE CALL • DIXIT CONNECT");
        }
        if (btnReceive != null) {
            btnReceive.setText(isVideo ? "📹" : "📞");
        }
        String callerPhotoUrl = safe(intent.getStringExtra("callerPhotoUrl"));
        ImageView ivFull = findViewById(R.id.ivCallerFullPhoto);
        if (ivFull != null && !callerPhotoUrl.isEmpty()) {
            new Thread(() -> {
                Bitmap bmp = ApiHelper.downloadBitmap(callerPhotoUrl);
                if (bmp != null && !callClosed.get()) {
                    runOnUiThread(() -> {
                        ivFull.setImageBitmap(bmp);
                        ivFull.setVisibility(View.VISIBLE);
                        if (tvAvatar != null) tvAvatar.setVisibility(View.GONE);
                    });
                }
            }).start();
        }
        if (tvName != null) {
            tvName.setText(callerName.isEmpty() ? "Society Member" : callerName);
        }
        if (tvAvatar != null) {
            String ini = buildInitials(callerName);
            tvAvatar.setText(ini.isEmpty() ? (isVideo ? "📹" : "📞") : ini);
        }
        if (tvSub != null) {
            String sub = callerRole;
            if (!callerFlat.isEmpty()) {
                sub = sub.isEmpty() ? ("Flat " + callerFlat) : (sub + " • Flat " + callerFlat);
            }
            tvSub.setText(sub.isEmpty() ? "Dixit Connect Encrypted Call" : sub);
        }

        // Start fast 1.2s backup watcher so if caller hangs up (even if FCM CALL_ENDED is delayed), ring stops immediately!
        startCallerHangupWatcher(callId);
    }

    private void startCallerHangupWatcher(final String watchedCallId) {
        if (watchedCallId == null || watchedCallId.isEmpty()) return;
        final Context appCtx = getApplicationContext();
        new Thread(() -> {
            int checks = 0;
            while (!callClosed.get() && watchedCallId.equals(callId) && checks < 45) {
                try { Thread.sleep(1100); } catch (InterruptedException ignored) { break; }
                if (callClosed.get() || !watchedCallId.equals(callId)) break;
                checks++;
                try {
                    JSONObject res = ApiHelper.pollCallStatus(appCtx, watchedCallId);
                    if (res != null && res.optBoolean("ok", false)) {
                        JSONObject c = res.optJSONObject("call");
                        if (c != null) {
                            String st = c.optString("status", "");
                            if ("Ended".equalsIgnoreCase(st) || "Missed".equalsIgnoreCase(st) || "Rejected".equalsIgnoreCase(st) || "Answered".equalsIgnoreCase(st)) {
                                runOnUiThread(this::forceCloseFromRemoteHangup);
                                break;
                            }
                        }
                    }
                } catch (Exception ignored) {}
            }
        }).start();
    }

    private void forceCloseFromRemoteHangup() {
        if (!callClosed.compareAndSet(false, true)) return;
        SessionStore.clearActiveIncomingCall(this);
        VisitorRingManager.stopAllRingingAndNotification(this);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);
        MainActivity.dispatchPushToWebIfAlive("CALL_ENDED", callId);
        finishAndRemoveTask();
    }

    private void answerCallAndOpenApp() {
        if (!callClosed.compareAndSet(false, true)) return;
        SessionStore.clearActiveIncomingCall(this);
        VisitorRingManager.stopAllRingingAndNotification(this);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) {
                km.requestDismissKeyguard(this, null);
            }
        }

        boolean isVideo = "video".equalsIgnoreCase(callType);
        String pushType = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";
        String payloadJson = "";
        try {
            JSONObject obj = new JSONObject();
            obj.put("callId", callId);
            obj.put("callType", callType);
            obj.put("callerKey", callerKey);
            obj.put("callerName", callerName);
            obj.put("callerRole", callerRole);
            obj.put("callerFlat", callerFlat);
            obj.put("callAction", "ANSWER");
            payloadJson = obj.toString();
        } catch (Exception ignored) {}

        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("pushType", pushType);
        i.putExtra("pendencyJson", payloadJson);
        startActivity(i);
        finish();
    }

    private void declineCallNow(String declineMessage) {
        if (!callClosed.compareAndSet(false, true)) return;
        SessionStore.clearActiveIncomingCall(this);
        // 1. Cut off ringtone, vibration & notification IMMEDIATELY on tap!
        VisitorRingManager.stopAllRingingAndNotification(this);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);

        // 2. Tell WebView immediately so no second caller screen ever appears!
        final String cidNow = callId;
        final String msgNow = declineMessage == null ? "" : declineMessage.trim();
        MainActivity.dispatchPushToWebIfAlive("CALL_ENDED", cidNow);

        // 3. Fire server rejection in background and close screen IMMEDIATELY!
        final Context appCtx = getApplicationContext();
        new Thread(() -> {
            ApiHelper.respondVoiceCall(appCtx, cidNow, "Rejected", msgNow);
        }).start();

        Toast.makeText(appCtx, msgNow.isEmpty() ? "📵 Call disconnected" : ("💬 Sent & Hung Up: " + msgNow), Toast.LENGTH_SHORT).show();
        finishAndRemoveTask();
    }

    @Override
    public void onBackPressed() {
        if (!callClosed.get()) {
            Toast.makeText(this, "Tap Receive, Hang Up, or Message to respond to the call.", Toast.LENGTH_SHORT).show();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (!callClosed.get()) {
            try {
                Intent relaunch = new Intent(this, IncomingCallActivity.class);
                relaunch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                relaunch.putExtra("callId", callId);
                relaunch.putExtra("callType", callType);
                relaunch.putExtra("callerKey", callerKey);
                relaunch.putExtra("callerName", callerName);
                relaunch.putExtra("callerRole", callerRole);
                relaunch.putExtra("callerFlat", callerFlat);
                startActivity(relaunch);
            } catch (Exception ignored) {}
        }
    }

    @Override
    protected void onDestroy() {
        callClosed.set(true);
        VisitorRingManager.stopRinging();
        if (activeRef != null && activeRef.get() == this) {
            activeRef = null;
            activeCallIdStatic = "";
        }
        super.onDestroy();
    }

    private String buildInitials(String name) {
        if (name == null || name.trim().isEmpty()) return "";
        String[] parts = name.trim().split("\s+");
        if (parts.length == 1) return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        return (parts[0].substring(0, 1) + parts[parts.length - 1].substring(0, 1)).toUpperCase();
    }

    private String safe(String s) {
        return s == null ? "" : s.trim();
    }
}

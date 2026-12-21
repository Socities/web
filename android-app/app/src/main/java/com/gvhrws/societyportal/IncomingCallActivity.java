package com.gvhrws.societyportal;

import android.app.KeyguardManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.graphics.Bitmap;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;

public class IncomingCallActivity extends AppCompatActivity {
    private String callId = "";
    private String callType = "voice";
    private String callerKey = "";
    private String callerName = "";
    private String callerRole = "";
    private String callerFlat = "";

    private Button btnReceive, btnHangup, btnHangupMsgToggle, btnSendCustom;
    private LinearLayout layoutQuickReplyBox;
    private EditText etCustomDeclineMsg;
    private TextView tvCallStatusHint;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        if (!SessionStore.isScreenshotAllowed(this)) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON
            | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        );

        setContentView(R.layout.activity_incoming_call);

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
        callId = safe(intent.getStringExtra("callId"));
        callType = safe(intent.getStringExtra("callType"));
        if (callType.isEmpty()) callType = "voice";
        callerKey = safe(intent.getStringExtra("callerKey"));
        callerName = safe(intent.getStringExtra("callerName"));
        callerRole = safe(intent.getStringExtra("callerRole"));
        callerFlat = safe(intent.getStringExtra("callerFlat"));

        boolean isVideo = "video".equalsIgnoreCase(callType);

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);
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
                if (bmp != null) {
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
    }

    private void answerCallAndOpenApp() {
        VisitorRingManager.stopRinging();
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
        VisitorRingManager.stopRinging();
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);

        if (btnReceive != null) btnReceive.setEnabled(false);
        if (btnHangup != null) btnHangup.setEnabled(false);
        if (btnHangupMsgToggle != null) btnHangupMsgToggle.setEnabled(false);
        if (tvCallStatusHint != null) {
            tvCallStatusHint.setText(declineMessage.isEmpty() ? "📵 Hanging up call..." : "💬 Sending message & hanging up...");
        }

        new Thread(() -> {
            JSONObject res = ApiHelper.respondVoiceCall(this, callId, "Rejected", declineMessage);
            String toastMsg = declineMessage.isEmpty()
                ? "📵 Call declined"
                : (res.optBoolean("ok", false) ? ("💬 Sent: " + declineMessage) : res.optString("error", "Call declined"));
            runOnUiThread(() -> {
                Toast.makeText(getApplicationContext(), toastMsg, Toast.LENGTH_LONG).show();
                finishAndRemoveTask();
            });
        }).start();
    }

    @Override
    protected void onDestroy() {
        VisitorRingManager.stopRinging();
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

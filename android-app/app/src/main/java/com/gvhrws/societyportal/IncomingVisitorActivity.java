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
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;

public class IncomingVisitorActivity extends AppCompatActivity {
    private String requestId = "";
    private Button btnApprove, btnReject, btnMute;
    private TextView tvActionProgress, tvRingStatus;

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

        setContentView(R.layout.activity_incoming_visitor);

        btnApprove = findViewById(R.id.btnApprove);
        btnReject = findViewById(R.id.btnReject);
        btnMute = findViewById(R.id.btnMute);
        tvActionProgress = findViewById(R.id.tvActionProgress);
        tvRingStatus = findViewById(R.id.tvRingStatus);

        populateFromIntent(getIntent());

        btnApprove.setOnClickListener(v -> sendDecision("Approved"));
        btnReject.setOnClickListener(v -> sendDecision("Rejected"));
        btnMute.setOnClickListener(v -> {
            VisitorRingManager.stopAllRingingAndNotification(this);
            tvRingStatus.setText("Ringtone muted — Please Approve or Reject entry");
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        populateFromIntent(intent);
    }

    private void populateFromIntent(Intent intent) {
        if (intent == null) return;
        requestId = safe(intent.getStringExtra("requestId"));
        String flatNo = safe(intent.getStringExtra("flatNo"));
        String visitorName = safe(intent.getStringExtra("visitorName"));
        String category = safe(intent.getStringExtra("category"));
        String idType = safe(intent.getStringExtra("idType"));
        String idNumber = safe(intent.getStringExtra("idNumber"));
        String vehicleNo = safe(intent.getStringExtra("vehicleNo"));
        String purpose = safe(intent.getStringExtra("purpose"));
        String photoUrl = safe(intent.getStringExtra("photoUrl"));

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR);
        if (!VisitorRingManager.isMutedFor(requestId)) {
            VisitorRingManager.startRinging(this);
        }

        TextView tvFlatHeader = findViewById(R.id.tvFlatHeader);
        TextView tvVisitorName = findViewById(R.id.tvVisitorName);
        TextView tvVisitorCategory = findViewById(R.id.tvVisitorCategory);
        TextView tvVisitorDetails = findViewById(R.id.tvVisitorDetails);
        ImageView ivPhoto = findViewById(R.id.ivVisitorPhoto);

        tvFlatHeader.setText(flatNo.isEmpty() ? "Golden Valley Heights" : ("Flat " + flatNo + " • Main Gate"));
        tvVisitorName.setText(visitorName.isEmpty() ? "Unknown Visitor" : visitorName);
        tvVisitorCategory.setText(category.isEmpty() ? "Visitor" : category);

        StringBuilder details = new StringBuilder();
        if (!idNumber.isEmpty()) {
            details.append("ID Proof: ").append(idType.isEmpty() ? "ID" : idType).append(" — ").append(idNumber).append("\n");
        }
        if (!vehicleNo.isEmpty()) {
            details.append("Vehicle: ").append(vehicleNo).append("\n");
        }
        if (!purpose.isEmpty()) {
            details.append("Purpose: ").append(purpose).append("\n");
        }
        if (details.length() == 0) {
            details.append("Waiting at Main Gate for your approval.");
        }
        tvVisitorDetails.setText(details.toString().trim());

        if (!photoUrl.isEmpty()) {
            new Thread(() -> {
                Bitmap bmp = ApiHelper.downloadBitmap(photoUrl);
                if (bmp != null) {
                    runOnUiThread(() -> {
                        ivPhoto.setImageBitmap(bmp);
                        ivPhoto.setVisibility(View.VISIBLE);
                    });
                }
            }).start();
        } else {
            ivPhoto.setVisibility(View.GONE);
        }
    }

    private void sendDecision(String decision) {
        VisitorRingManager.stopAllRingingAndNotification(this);

        btnApprove.setEnabled(false);
        btnReject.setEnabled(false);
        tvActionProgress.setVisibility(View.VISIBLE);
        tvActionProgress.setText("Sending " + decision.toUpperCase() + " to Security...");

        if (!SessionStore.isLoggedIn(this)) {
            Toast.makeText(this, "Please open Dixit Society App and log in first.", Toast.LENGTH_LONG).show();
            openMainAppAndFinish();
            return;
        }

        new Thread(() -> {
            JSONObject res = ApiHelper.respondVisitorRequest(this, requestId, decision);
            boolean ok = res.optBoolean("ok", false);
            String msg = ok
                ? res.optString("message", "Visitor " + decision + "! Security notified.")
                : res.optString("error", "Could not submit decision.");
            runOnUiThread(() -> {
                Toast.makeText(getApplicationContext(), msg, Toast.LENGTH_LONG).show();
                finishAndRemoveTask();
            });
        }).start();
    }

    private void openMainAppAndFinish() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) {
                km.requestDismissKeyguard(this, null);
            }
        }
        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        startActivity(i);
        finish();
    }

    @Override
    protected void onDestroy() {
        VisitorRingManager.stopRinging();
        super.onDestroy();
    }

    private String safe(String s) {
        return s == null ? "" : s.trim();
    }
}

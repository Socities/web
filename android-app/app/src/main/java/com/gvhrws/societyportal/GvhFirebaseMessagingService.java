package com.gvhrws.societyportal;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.PowerManager;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

public class GvhFirebaseMessagingService extends FirebaseMessagingService {

    @Override
    public void onNewToken(@NonNull String token) {
        super.onNewToken(token);
        SessionStore.saveFcmToken(this, token);
        ApiHelper.registerPushDeviceAsync(this, token);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);
        ensureChannels(this);

        Map<String, String> data = remoteMessage.getData();
        String type = safe(data.get("type")).toUpperCase();
        String title = safe(data.get("title"));
        String body = safe(data.get("body"));
        if (title.isEmpty() && remoteMessage.getNotification() != null) {
            title = safe(remoteMessage.getNotification().getTitle());
        }
        if (body.isEmpty() && remoteMessage.getNotification() != null) {
            body = safe(remoteMessage.getNotification().getBody());
        }
        if (title.isEmpty()) title = "Dixit Society App — Golden Valley Heights";

        if ("VISITOR_ENTRY".equals(type)) {
            handleIncomingVisitorRing(data, title, body);
        } else if ("INCOMING_VOICE_CALL".equals(type) || "INCOMING_VIDEO_CALL".equals(type)) {
            handleIncomingVoiceCallPush(data, title, body, "INCOMING_VIDEO_CALL".equals(type));
        } else {
            String pendencyJson = safe(data.get("pendencyJson"));
            showGeneralSocietyAlert(title, body, type, pendencyJson);
            if ("PENDENCY".equals(type) || "SECURE_CHAT".equals(type)) {
                MainActivity.dispatchPushToWebIfAlive(type, pendencyJson);
            }
        }
    }

    private void handleIncomingVisitorRing(Map<String, String> data, String title, String body) {
        String targetRole = safe(data.get("targetRole"));
        String targetResident = safe(data.get("targetResident"));
        String targetFlat = safe(data.get("flatNo")).replaceFirst("(?i)^flat\\s*", "").trim();
        String loggedRole = safe(SessionStore.getRole(this));
        String loggedFlat = safe(SessionStore.getFlatNo(this)).replaceFirst("(?i)^flat\\s*", "").trim();
        String loggedName = safe(SessionStore.getUserName(this));

        if (!loggedRole.isEmpty()) {
            if ("Securities".equalsIgnoreCase(loggedRole)) return;
            if (!targetFlat.isEmpty() && !loggedFlat.isEmpty() && !targetFlat.equalsIgnoreCase(loggedFlat)) {
                return;
            }
            if (!targetRole.isEmpty() && !targetRole.equalsIgnoreCase(loggedRole)) {
                return;
            }
            if ("Tenant".equalsIgnoreCase(loggedRole) && !targetResident.isEmpty() && !loggedName.isEmpty()
                    && !targetResident.equalsIgnoreCase(loggedName)) {
                return;
            }
        }

        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "GVHSociety:VisitorRingWakeLock"
                );
                wl.acquire(20000);
            }
        } catch (Exception e) {
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "GVHSociety:VisitorPartialWL");
                    wl.acquire(15000);
                }
            } catch (Exception ignored) {}
        }

        String requestId = safe(data.get("requestId"));
        String flatNo = safe(data.get("flatNo"));
        String visitorName = safe(data.get("visitorName"));
        String category = safe(data.get("category"));
        String idType = safe(data.get("idType"));
        String idNumber = safe(data.get("idNumber"));
        String vehicleNo = safe(data.get("vehicleNo"));
        String purpose = safe(data.get("purpose"));
        String photoUrl = safe(data.get("photoUrl"));

        VisitorRingManager.markNewRequest(requestId);

        Intent fullScreenIntent = new Intent(this, IncomingVisitorActivity.class);
        fullScreenIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        fullScreenIntent.putExtra("requestId", requestId);
        fullScreenIntent.putExtra("flatNo", flatNo);
        fullScreenIntent.putExtra("visitorName", visitorName);
        fullScreenIntent.putExtra("category", category);
        fullScreenIntent.putExtra("idType", idType);
        fullScreenIntent.putExtra("idNumber", idNumber);
        fullScreenIntent.putExtra("vehicleNo", vehicleNo);
        fullScreenIntent.putExtra("purpose", purpose);
        fullScreenIntent.putExtra("photoUrl", photoUrl);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent fullScreenPi = PendingIntent.getActivity(this, 1001, fullScreenIntent, piFlags);

        Intent approveIntent = new Intent(this, VisitorActionReceiver.class);
        approveIntent.setAction(VisitorActionReceiver.ACTION_APPROVE);
        approveIntent.putExtra("requestId", requestId);
        PendingIntent approvePi = PendingIntent.getBroadcast(this, 1002, approveIntent, piFlags);

        Intent rejectIntent = new Intent(this, VisitorActionReceiver.class);
        rejectIntent.setAction(VisitorActionReceiver.ACTION_REJECT);
        rejectIntent.putExtra("requestId", requestId);
        PendingIntent rejectPi = PendingIntent.getBroadcast(this, 1003, rejectIntent, piFlags);

        Intent muteIntent = new Intent(this, VisitorActionReceiver.class);
        muteIntent.setAction(VisitorActionReceiver.ACTION_MUTE);
        muteIntent.putExtra("requestId", requestId);
        PendingIntent mutePi = PendingIntent.getBroadcast(this, 1004, muteIntent, piFlags);

        String displayBody = body.isEmpty() ? (visitorName + " (" + category + ") at Main Gate") : body;

        // Post IMMEDIATELY (0ms delay) with FLAG_INSISTENT + TYPE_RINGTONE channel so Android SystemUI rings continuously!
        NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_GATE_RING)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(displayBody)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(false)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
            .setVibrate(new long[]{0, 500, 250, 500, 250, 700, 300})
            .setContentIntent(fullScreenPi)
            .setFullScreenIntent(fullScreenPi, true)
            .setDeleteIntent(mutePi)
            .addAction(0, "✅ Approve", approvePi)
            .addAction(0, "❌ Reject", rejectPi)
            .addAction(0, "🔇 Mute", mutePi);

        Notification ringingNotif = nb.build();
        ringingNotif.flags |= Notification.FLAG_INSISTENT;

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(AppConfig.NOTIF_ID_VISITOR, ringingNotif);
        }

        // Download photo asynchronously (never blocks ringing!)
        if (!photoUrl.isEmpty() && nm != null) {
            final Context appCtx = getApplicationContext();
            new Thread(() -> {
                try {
                    Bitmap bmp = ApiHelper.downloadBitmap(photoUrl);
                    if (bmp != null && !VisitorRingManager.isMutedFor(requestId)) {
                        NotificationCompat.Builder updated = new NotificationCompat.Builder(appCtx, AppConfig.CHANNEL_GATE_SILENT)
                            .setSmallIcon(R.drawable.ic_notification)
                            .setContentTitle(title)
                            .setContentText(displayBody)
                            .setPriority(NotificationCompat.PRIORITY_MAX)
                            .setCategory(NotificationCompat.CATEGORY_CALL)
                            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                            .setOngoing(true)
                            .setAutoCancel(false)
                            .setOnlyAlertOnce(true)
                            .setLargeIcon(bmp)
                            .setStyle(new NotificationCompat.BigPictureStyle().bigPicture(bmp).bigLargeIcon((Bitmap) null))
                            .setContentIntent(fullScreenPi)
                            .setFullScreenIntent(fullScreenPi, true)
                            .setDeleteIntent(mutePi)
                            .addAction(0, "✅ Approve", approvePi)
                            .addAction(0, "❌ Reject", rejectPi)
                            .addAction(0, "🔇 Mute", mutePi);
                        if (!VisitorRingManager.isMutedFor(requestId)) {
                            nm.notify(AppConfig.NOTIF_ID_VISITOR, updated.build());
                        }
                    }
                } catch (Exception ignored) {}
            }).start();
        }
    }

    private void handleIncomingVoiceCallPush(Map<String, String> data, String title, String body, boolean isVideo) {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "GVHSociety:VoiceCallWakeLock"
                );
                wl.acquire(20000);
            }
        } catch (Exception ignored) {}

        String callId = safe(data.get("callId"));
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        String pushKind = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";
        openIntent.putExtra("pushType", pushKind);
        openIntent.putExtra("pendencyJson", callId);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent fullScreenPi = PendingIntent.getActivity(this, 2001, openIntent, piFlags);

        NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_GATE_RING)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title.isEmpty() ? (isVideo ? "📹 Incoming HD Video Call" : "📞 Incoming Secure Voice Call") : title)
            .setContentText(body.isEmpty() ? (isVideo ? "Encrypted HD in-app video call (No SIM). Tap to Answer." : "Encrypted in-app voice call (No SIM). Tap to Answer.") : body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
            .setVibrate(new long[]{0, 500, 250, 500, 250})
            .setContentIntent(fullScreenPi)
            .setFullScreenIntent(fullScreenPi, true);

        Notification notif = nb.build();
        notif.flags |= Notification.FLAG_INSISTENT;

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(AppConfig.NOTIF_ID_VISITOR + 1, notif);
        }
        MainActivity.dispatchPushToWebIfAlive(pushKind, callId);
    }

    private void showGeneralSocietyAlert(String title, String body, String type, String pendencyJson) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (!type.isEmpty()) openIntent.putExtra("pushType", type);
        if (pendencyJson != null && !pendencyJson.isEmpty()) openIntent.putExtra("pendencyJson", pendencyJson);

        PendingIntent pi = PendingIntent.getActivity(
            this, (int) (System.currentTimeMillis() & 0x7fff), openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_ALERTS)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(pi);

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify((int) (System.currentTimeMillis() & 0x7fffffff), nb.build());
        }
    }

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        try { nm.deleteNotificationChannel("gvh_gate_ring_v1"); } catch (Exception ignored) {}

        NotificationChannel gateChannel = new NotificationChannel(
            AppConfig.CHANNEL_GATE_RING,
            "Gate Visitor Ringing Approvals",
            NotificationManager.IMPORTANCE_HIGH
        );
        gateChannel.setDescription("Loud incoming gate visitor approval rings over lock screen");
        gateChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        gateChannel.enableVibration(true);
        gateChannel.setVibrationPattern(new long[]{0, 500, 250, 500, 250, 700, 300});
        try { gateChannel.setBypassDnd(true); } catch (Exception ignored) {}
        gateChannel.setSound(
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        );
        nm.createNotificationChannel(gateChannel);

        NotificationChannel silentGateChannel = new NotificationChannel(
            AppConfig.CHANNEL_GATE_SILENT,
            "Gate Visitor Active Card (Silent)",
            NotificationManager.IMPORTANCE_HIGH
        );
        silentGateChannel.setDescription("Silent status notification while Gate Approval screen is open or muted");
        silentGateChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        silentGateChannel.enableVibration(false);
        silentGateChannel.setSound(null, null);
        nm.createNotificationChannel(silentGateChannel);

        NotificationChannel alertChannel = new NotificationChannel(
            AppConfig.CHANNEL_ALERTS,
            "Society Notices & Maintenance Alerts",
            NotificationManager.IMPORTANCE_HIGH
        );
        alertChannel.setDescription("Maintenance pendency alerts, notices, polls, and guest arrivals");
        alertChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        alertChannel.enableVibration(true);
        alertChannel.setSound(
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        );
        nm.createNotificationChannel(alertChannel);
    }

    private String safe(String s) {
        return s == null ? "" : s.trim();
    }
}

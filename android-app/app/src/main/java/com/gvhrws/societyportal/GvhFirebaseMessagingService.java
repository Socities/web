package com.gvhrws.societyportal;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.PowerManager;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import androidx.core.graphics.drawable.IconCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class GvhFirebaseMessagingService extends FirebaseMessagingService {

    private static final LinkedHashMap<String, String> RECENT_LINES = new LinkedHashMap<String, String>(12, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, String> eldest) {
            return size() > 8;
        }
    };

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
        String sender = safe(data.get("sentBy"));
        String notifId = safe(data.get("notifId"));
        if (notifId.isEmpty()) notifId = safe(data.get("msgId"));
        if (title.isEmpty() && remoteMessage.getNotification() != null) {
            title = safe(remoteMessage.getNotification().getTitle());
        }
        if (body.isEmpty() && remoteMessage.getNotification() != null) {
            body = safe(remoteMessage.getNotification().getBody());
        }
        if (title.isEmpty()) title = SessionStore.getAppName(this);

        if ("VISITOR_ENTRY".equals(type)) {
            handleIncomingVisitorRing(data, title, body);
        } else if ("CALL_ENDED".equals(type)) {
            String endedCallId = safe(data.get("callId"));
            String decMsg = safe(data.get("declineMessage"));
            String endStatus = safe(data.get("status"));
            String endedByName = safe(data.get("endedByName"));
            VisitorRingManager.stopAllRingingAndNotification(this);
            SessionStore.clearActiveIncomingCall(this);
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR + 1);
            IncomingCallActivity.dismissIfActive(endedCallId);
            String endPayload = endedCallId;
            try {
                org.json.JSONObject obj = new org.json.JSONObject();
                obj.put("callId", endedCallId);
                obj.put("status", endStatus);
                obj.put("endedByName", endedByName);
                obj.put("declineMessage", decMsg);
                endPayload = obj.toString();
            } catch (Exception ignored) {}
            MainActivity.dispatchPushToWebIfAlive("CALL_ENDED", endPayload);
            if (!decMsg.isEmpty()) {
                postWhatsAppStyleNotification(this, "DECL_" + endedCallId, title, decMsg, "SECURE_CHAT", sender, "");
            }
        } else if ("INCOMING_VOICE_CALL".equals(type) || "INCOMING_VIDEO_CALL".equals(type)) {
            handleIncomingVoiceCallPush(data, title, body, "INCOMING_VIDEO_CALL".equals(type));
        } else if ("PENDENCY".equals(type)) {
            handlePendencyWakeAndNotify(data, notifId, title, body, sender);
        } else {
            String pendencyJson = safe(data.get("pendencyJson"));
            postWhatsAppStyleNotification(this, notifId, title, body, type, sender, pendencyJson);
            if ("SECURE_CHAT".equals(type)) {
                MainActivity.dispatchPushToWebIfAlive(type, pendencyJson);
            }
        }
    }

    private void handlePendencyWakeAndNotify(Map<String, String> data, String notifId, String title, String body, String sender) {
        String pendencyJson = safe(data.get("pendencyJson"));
        String targetFlat = safe(data.get("flatNo")).replaceFirst("(?i)^flat\\s*", "").trim();
        String loggedRole = safe(SessionStore.getRole(this));
        String loggedFlat = safe(SessionStore.getFlatNo(this)).replaceFirst("(?i)^flat\\s*", "").trim();
        if (!loggedRole.isEmpty() && !"Member".equalsIgnoreCase(loggedRole) && !"Tenant".equalsIgnoreCase(loggedRole)) {
            return;
        }
        if (!targetFlat.isEmpty() && !loggedFlat.isEmpty() && !targetFlat.equalsIgnoreCase(loggedFlat)) {
            return;
        }

        SessionStore.savePendingUnlockPendency(this, title, pendencyJson);

        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "SOCITIES:PendencyWakeLock"
                );
                wl.acquire(10000);
            }
        } catch (Exception ignored) {}

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        openIntent.putExtra("pushType", "PENDENCY");
        openIntent.putExtra("pendencyJson", pendencyJson);

        int reqCode = ("PEND_" + notifId).hashCode();
        PendingIntent fullPi = PendingIntent.getActivity(
            this, reqCode, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_ALERTS)
                    .setSmallIcon(R.drawable.ic_notification)
                    .setColor(0xFFDC2626)
                    .setContentTitle(title.isEmpty() ? "Maintenance Pendency Alert" : title)
                    .setContentText(body)
                    .setStyle(new NotificationCompat.BigTextStyle().setBigContentTitle(title).bigText(body))
                    .setPriority(NotificationCompat.PRIORITY_MAX)
                    .setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setAutoCancel(true)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setContentIntent(fullPi)
                    .setFullScreenIntent(fullPi, true);
                nm.notify(Math.abs(reqCode) + 2000, nb.build());
            }
        } catch (Exception ignored) {}

        try {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            boolean isLocked = km != null && km.isKeyguardLocked();
            if (!isLocked) {
                startActivity(openIntent);
                MainActivity.dispatchPushToWebIfAlive("PENDENCY", pendencyJson);
            }
        } catch (Exception ignored) {
            MainActivity.dispatchPushToWebIfAlive("PENDENCY", pendencyJson);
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
            if (!targetFlat.isEmpty() && !loggedFlat.isEmpty() && !targetFlat.equalsIgnoreCase(loggedFlat)) return;
            if (!targetRole.isEmpty() && !targetRole.equalsIgnoreCase(loggedRole)) return;
            if ("Tenant".equalsIgnoreCase(loggedRole) && !targetResident.isEmpty() && !loggedName.isEmpty()
                    && !targetResident.equalsIgnoreCase(loggedName)) return;
        }

        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "SOCITIES:VisitorRingWakeLock"
                );
                wl.acquire(20000);
            }
        } catch (Exception e) {
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SOCITIES:VisitorPartialWL");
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

        NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_GATE_RING)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0xFF16A34A)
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

        if (!photoUrl.isEmpty() && nm != null) {
            final Context appCtx = getApplicationContext();
            new Thread(() -> {
                try {
                    Bitmap bmp = ApiHelper.downloadBitmap(photoUrl);
                    if (bmp != null && !VisitorRingManager.isMutedFor(requestId)) {
                        NotificationCompat.Builder updated = new NotificationCompat.Builder(appCtx, AppConfig.CHANNEL_GATE_SILENT)
                            .setSmallIcon(R.drawable.ic_notification)
                            .setColor(0xFF16A34A)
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
                    "SOCITIES:VoiceCallWakeLock"
                );
                wl.acquire(20000);
            }
        } catch (Exception ignored) {}

        String callId = safe(data.get("callId"));
        String callerKey = safe(data.get("callerKey"));
        String callerName = safe(data.get("callerName"));
        String callerRole = safe(data.get("callerRole"));
        String callerFlat = safe(data.get("callerFlat"));
        String callerPhotoUrl = safe(data.get("callerPhotoUrl"));
        String callType = isVideo ? "video" : "voice";
        String pushKind = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";

        String callMetaJson = "";
        try {
            org.json.JSONObject obj = new org.json.JSONObject();
            obj.put("callId", callId);
            obj.put("callType", callType);
            obj.put("callerKey", callerKey);
            obj.put("callerName", callerName);
            obj.put("callerRole", callerRole);
            obj.put("callerFlat", callerFlat);
            obj.put("callerPhotoUrl", callerPhotoUrl);
            callMetaJson = obj.toString();
        } catch (Exception ignored) {}
        SessionStore.saveActiveIncomingCall(this, callMetaJson);

        Intent callIntent = new Intent(this, IncomingCallActivity.class);
        callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        callIntent.putExtra("callId", callId);
        callIntent.putExtra("callType", callType);
        callIntent.putExtra("callerKey", callerKey);
        callIntent.putExtra("callerName", callerName);
        callIntent.putExtra("callerRole", callerRole);
        callIntent.putExtra("callerFlat", callerFlat);
        callIntent.putExtra("callerPhotoUrl", callerPhotoUrl);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent fullScreenPi = PendingIntent.getActivity(this, 2001, callIntent, piFlags);

        Intent ansInt = new Intent(this, CallActionReceiver.class);
        ansInt.setAction(CallActionReceiver.ACTION_CALL_ANSWER);
        ansInt.putExtra("callId", callId);
        ansInt.putExtra("callType", callType);
        ansInt.putExtra("callerKey", callerKey);
        ansInt.putExtra("callerName", callerName);
        ansInt.putExtra("callerRole", callerRole);
        ansInt.putExtra("callerFlat", callerFlat);
        PendingIntent ansPi = PendingIntent.getBroadcast(this, 2002, ansInt, piFlags);

        Intent hangInt = new Intent(this, CallActionReceiver.class);
        hangInt.setAction(CallActionReceiver.ACTION_CALL_HANGUP);
        hangInt.putExtra("callId", callId);
        PendingIntent hangPi = PendingIntent.getBroadcast(this, 2003, hangInt, piFlags);

        // Launch from foreground MainActivity first (works 100% when unlocked on Android 10-15!), else Service startActivity
        boolean launchedFromFg = MainActivity.launchIncomingCallFromForeground(callIntent);
        if (!launchedFromFg) {
            try {
                startActivity(callIntent);
            } catch (Exception ignored) {}
        }

        NotificationCompat.Builder nb = new NotificationCompat.Builder(this, AppConfig.CHANNEL_GATE_RING)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0xFF16A34A)
            .setContentTitle(title.isEmpty() ? (isVideo ? "📹 Incoming HD Video Call" : "📞 Incoming Voice Call") : title)
            .setContentText(body.isEmpty() ? "SOCITIES by Dixit — Answer, Hang Up, or Reply" : body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
            .setVibrate(new long[]{0, 500, 250, 500, 250})
            .setContentIntent(fullScreenPi)
            .setFullScreenIntent(fullScreenPi, true)
            .addAction(0, isVideo ? "📹 Receive" : "✅ Receive", ansPi)
            .addAction(0, "📵 Hang Up", hangPi)
            .addAction(0, "💬 Message", fullScreenPi);

        Notification notif = nb.build();
        notif.flags |= Notification.FLAG_INSISTENT | Notification.FLAG_NO_CLEAR;

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(AppConfig.NOTIF_ID_VISITOR + 1, notif);
        }
        if (!launchedFromFg) {
            MainActivity.dispatchPushToWebIfAlive(pushKind, callMetaJson);
        }
    }

    /**
     * WhatsApp-style persistent, prompt, heads-up notification with MessagingStyle / BigTextStyle,
     * 3D Home Logo / Avatar, Emerald/Indigo brand accent, timestamp, and stacked Group Summary
     * so every alert STAYS visible in the mobile notification tray until opened or swiped away!
     */
    public static void postWhatsAppStyleNotification(
        Context ctx, String notifId, String title, String body, String type, String senderName, String extraPayload
    ) {
        if (ctx == null) return;
        ensureChannels(ctx);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        String cleanType = type == null ? "" : type.trim().toUpperCase();
        String cleanTitle = (title == null || title.trim().isEmpty()) ? "SOCITIES by Dixit" : title.trim();
        String cleanBody = (body == null || body.trim().isEmpty()) ? "You have a new update." : body.trim();
        String cleanSender = (senderName == null || senderName.trim().isEmpty()) ? cleanTitle : senderName.trim();
        String cleanKey = (notifId != null && !notifId.trim().isEmpty())
            ? notifId.trim()
            : (cleanType + "_" + System.currentTimeMillis());

        int uniqueNotifId = 12000 + Math.abs(cleanKey.hashCode() % 50000);
        boolean isChat = "SECURE_CHAT".equals(cleanType) || "CHAT".equals(cleanType);
        String channelId = isChat ? AppConfig.CHANNEL_CHATS : AppConfig.CHANNEL_ALERTS;

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (!cleanType.isEmpty()) openIntent.putExtra("pushType", cleanType);
        if (extraPayload != null && !extraPayload.isEmpty()) openIntent.putExtra("pendencyJson", extraPayload);

        PendingIntent pi = PendingIntent.getActivity(
            ctx, uniqueNotifId, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Bitmap largeIcon = null;
        try {
            if (isChat) {
                largeIcon = createAvatarBitmap(cleanSender, 0xFF075E54);
            } else {
                largeIcon = BitmapFactory.decodeResource(ctx.getResources(), R.drawable.ic_socities_logo);
            }
        } catch (Exception ignored) {}

        int accentColor = isChat ? 0xFF25D366 : (cleanType.contains("PENDENCY") ? 0xFFD97706 : 0xFF1E1B4B);
        String badgeLabel = isChat ? "Dixit Connect" : (cleanType.isEmpty() ? "SOCITIES by Dixit" : cleanType.replace("_", " "));

        NotificationCompat.Builder nb = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(accentColor)
            .setContentTitle(cleanTitle)
            .setContentText(cleanBody)
            .setSubText(badgeLabel)
            .setShowWhen(true)
            .setWhen(System.currentTimeMillis())
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(isChat ? NotificationCompat.CATEGORY_MESSAGE : NotificationCompat.CATEGORY_SOCIAL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(NotificationCompat.DEFAULT_SOUND | NotificationCompat.DEFAULT_LIGHTS)
            .setVibrate(new long[]{0, 180, 90, 180})
            .setAutoCancel(true)
            .setOnlyAlertOnce(false)
            .setGroup(AppConfig.NOTIF_GROUP_KEY)
            .setContentIntent(pi)
            .addAction(0, isChat ? "💬 Open Chat" : "📱 View Details", pi);

        if (largeIcon != null) {
            nb.setLargeIcon(largeIcon);
        }

        if (isChat) {
            Person.Builder pb = new Person.Builder().setName(cleanSender);
            if (largeIcon != null) pb.setIcon(IconCompat.createWithBitmap(largeIcon));
            NotificationCompat.MessagingStyle ms = new NotificationCompat.MessagingStyle(
                new Person.Builder().setName("You").build()
            );
            ms.setConversationTitle(cleanTitle);
            ms.addMessage(cleanBody, System.currentTimeMillis(), pb.build());
            nb.setStyle(ms);
        } else {
            nb.setStyle(new NotificationCompat.BigTextStyle()
                .setBigContentTitle(cleanTitle)
                .bigText(cleanBody)
                .setSummaryText("SOCITIES by Dixit"));
        }

        nm.notify(uniqueNotifId, nb.build());

        // Maintain a WhatsApp-style stacked Group Summary so multiple notifications stay neatly grouped in tray!
        synchronized (RECENT_LINES) {
            RECENT_LINES.put(cleanKey, cleanTitle + ": " + cleanBody);
            if (RECENT_LINES.size() >= 2) {
                NotificationCompat.InboxStyle inbox = new NotificationCompat.InboxStyle()
                    .setBigContentTitle("SOCITIES by Dixit")
                    .setSummaryText(RECENT_LINES.size() + " new notifications");
                List<String> lines = new ArrayList<>(RECENT_LINES.values());
                for (int i = lines.size() - 1; i >= 0; i--) {
                    inbox.addLine(lines.get(i));
                }
                Bitmap appLogo = null;
                try { appLogo = BitmapFactory.decodeResource(ctx.getResources(), R.drawable.ic_socities_logo); } catch (Exception ignored) {}
                NotificationCompat.Builder sumB = new NotificationCompat.Builder(ctx, channelId)
                    .setSmallIcon(R.drawable.ic_notification)
                    .setColor(0xFF1E1B4B)
                    .setContentTitle("SOCITIES by Dixit")
                    .setContentText(RECENT_LINES.size() + " new updates")
                    .setStyle(inbox)
                    .setGroup(AppConfig.NOTIF_GROUP_KEY)
                    .setGroupSummary(true)
                    .setAutoCancel(true)
                    .setOnlyAlertOnce(true)
                    .setContentIntent(pi);
                if (appLogo != null) sumB.setLargeIcon(appLogo);
                nm.notify(AppConfig.NOTIF_ID_SUMMARY, sumB.build());
            }
        }
    }

    private static Bitmap createAvatarBitmap(String name, int bgColor) {
        int sz = 128;
        Bitmap bmp = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(bgColor);
        c.drawCircle(sz / 2f, sz / 2f, sz / 2f, p);
        String ini = "S";
        if (name != null) {
            String t = name.replaceAll("[^A-Za-z0-9 ]", "").trim();
            if (!t.isEmpty()) {
                String[] parts = t.split("\\s+");
                ini = parts.length >= 2
                    ? ("" + parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase()
                    : t.substring(0, Math.min(2, t.length())).toUpperCase();
            }
        }
        p.setColor(Color.WHITE);
        p.setTextSize(46f);
        p.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        p.setTextAlign(Paint.Align.CENTER);
        Paint.FontMetrics fm = p.getFontMetrics();
        float y = sz / 2f - (fm.ascent + fm.descent) / 2f;
        c.drawText(ini, sz / 2f, y, p);
        return bmp;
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
            "SOCITIES by Dixit — Alerts & Notices",
            NotificationManager.IMPORTANCE_HIGH
        );
        alertChannel.setDescription("Prompt heads-up notices, maintenance, accounts, polls & election alerts");
        alertChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        alertChannel.enableVibration(true);
        alertChannel.setVibrationPattern(new long[]{0, 180, 90, 180});
        alertChannel.enableLights(true);
        alertChannel.setLightColor(0xFF22C55E);
        alertChannel.setShowBadge(true);
        alertChannel.setSound(
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        );
        nm.createNotificationChannel(alertChannel);

        NotificationChannel chatChannel = new NotificationChannel(
            AppConfig.CHANNEL_CHATS,
            "SOCITIES by Dixit — Direct Chat Messages",
            NotificationManager.IMPORTANCE_HIGH
        );
        chatChannel.setDescription("WhatsApp-style direct chat notifications");
        chatChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        chatChannel.enableVibration(true);
        chatChannel.setVibrationPattern(new long[]{0, 160, 80, 160});
        chatChannel.enableLights(true);
        chatChannel.setLightColor(0xFF25D366);
        chatChannel.setShowBadge(true);
        chatChannel.setSound(
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_COMMUNICATION_INSTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        );
        nm.createNotificationChannel(chatChannel);
    }

    private String safe(String s) {
        return s == null ? "" : s.trim();
    }
}

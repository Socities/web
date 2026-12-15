package com.gvhrws.societyportal;

import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

public final class VisitorRingManager {
    private static MediaPlayer mediaPlayer;
    private static Ringtone fallbackRingtone;
    private static Vibrator vibrator;
    private static AudioManager audioManager;
    private static AudioFocusRequest audioFocusRequest;
    private static volatile String activeRequestId = "";
    private static volatile boolean mutedForActive = false;

    private static final Handler mainHandler = new Handler(Looper.getMainLooper());
    private static final Runnable autoStopTask = VisitorRingManager::stopRinging;

    private VisitorRingManager() {}

    public static void markNewRequest(String reqId) {
        activeRequestId = reqId != null ? reqId : "";
        mutedForActive = false;
    }

    public static boolean isMutedFor(String reqId) {
        if (reqId == null || reqId.isEmpty()) return mutedForActive;
        return mutedForActive && reqId.equals(activeRequestId);
    }

    public static synchronized void startRinging(Context ctx) {
        stopRingingOnly();
        Context appCtx = ctx.getApplicationContext();

        try {
            audioManager = (AudioManager) appCtx.getSystemService(Context.AUDIO_SERVICE);
            if (audioManager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .setWillPauseWhenDucked(false)
                    .build();
                audioManager.requestAudioFocus(audioFocusRequest);
            }
        } catch (Exception ignored) {}

        try {
            Uri ringUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            if (ringUri == null) ringUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (ringUri == null) ringUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);

            if (ringUri != null) {
                boolean started = tryStartMediaPlayer(appCtx, ringUri, AudioAttributes.USAGE_NOTIFICATION_RINGTONE);
                if (!started) {
                    started = tryStartMediaPlayer(appCtx, ringUri, AudioAttributes.USAGE_ALARM);
                }
                if (!started) {
                    fallbackRingtone = RingtoneManager.getRingtone(appCtx, ringUri);
                    if (fallbackRingtone != null) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                            fallbackRingtone.setLooping(true);
                        }
                        fallbackRingtone.play();
                    }
                }
            }
        } catch (Exception ignored) {}

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) appCtx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                vibrator = vm != null ? vm.getDefaultVibrator() : null;
            } else {
                vibrator = (Vibrator) appCtx.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibrator != null && vibrator.hasVibrator()) {
                long[] pattern = new long[]{0, 500, 250, 500, 250, 700, 300};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    vibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}

        mainHandler.removeCallbacks(autoStopTask);
        mainHandler.postDelayed(autoStopTask, 65000);
    }

    private static boolean tryStartMediaPlayer(Context appCtx, Uri ringUri, int usage) {
        try {
            releasePlayer();
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(usage)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
            mediaPlayer.setDataSource(appCtx, ringUri);
            mediaPlayer.setLooping(true);
            mediaPlayer.prepare();
            mediaPlayer.start();
            return true;
        } catch (Exception e) {
            releasePlayer();
            return false;
        }
    }

    public static synchronized void stopRinging() {
        mutedForActive = true;
        stopRingingOnly();
    }

    public static synchronized void stopAllRingingAndNotification(Context ctx) {
        mutedForActive = true;
        stopRingingOnly();
        try {
            NotificationManager nm = (NotificationManager) ctx.getApplicationContext().getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(AppConfig.NOTIF_ID_VISITOR);
        } catch (Exception ignored) {}
    }

    private static synchronized void stopRingingOnly() {
        mainHandler.removeCallbacks(autoStopTask);
        releasePlayer();
        try {
            if (fallbackRingtone != null) {
                if (fallbackRingtone.isPlaying()) fallbackRingtone.stop();
                fallbackRingtone = null;
            }
        } catch (Exception ignored) {}
        try {
            if (vibrator != null) {
                vibrator.cancel();
                vibrator = null;
            }
        } catch (Exception ignored) {}
        try {
            if (audioManager != null && audioFocusRequest != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioManager.abandonAudioFocusRequest(audioFocusRequest);
                audioFocusRequest = null;
            }
        } catch (Exception ignored) {}
    }

    private static void releasePlayer() {
        if (mediaPlayer != null) {
            try { if (mediaPlayer.isPlaying()) mediaPlayer.stop(); } catch (Exception ignored) {}
            try { mediaPlayer.release(); } catch (Exception ignored) {}
            mediaPlayer = null;
        }
    }
}

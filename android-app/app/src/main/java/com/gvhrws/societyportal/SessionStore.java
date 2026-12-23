package com.gvhrws.societyportal;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONObject;

public final class SessionStore {
    private static final String PREFS = "gvh_native_session";
    private static final String K_API = "api_url";
    private static final String K_TOKEN = "token";
    private static final String K_ROLE = "role";
    private static final String K_FLAT = "flat_no";
    private static final String K_NAME = "user_name";
    private static final String K_USER_JSON = "user_json";
    private static final String K_EXPIRES_AT = "expires_at_ms";
    private static final String K_FCM = "fcm_token";
    private static final String K_UNLOCK_PENDENCY_JSON = "unlock_pendency_json";
    private static final String K_UNLOCK_PENDENCY_TITLE = "unlock_pendency_title";
    private static final String K_UNLOCK_PENDENCY_TS = "unlock_pendency_ts";
    private static final String K_APP_NAME = "custom_app_name";
    private static final String K_APP_LOGO_URL = "custom_app_logo_url";
    private static final String K_SCREENSHOT_ALLOWED = "screenshot_allowed";
    private static final String K_ACTIVE_CALL_JSON = "active_incoming_call_json";
    private static final String K_ACTIVE_CALL_TS = "active_incoming_call_ts";
    private static final long DEFAULT_90D_MS = 90L * 24L * 60L * 60L * 1000L;

    private SessionStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void saveSession(Context ctx, String apiUrl, String token, String role, String flatNo, String userName) {
        long existingExp = prefs(ctx).getLong(K_EXPIRES_AT, 0L);
        long expMs = existingExp > System.currentTimeMillis() ? existingExp : (System.currentTimeMillis() + DEFAULT_90D_MS);
        prefs(ctx).edit()
            .putString(K_API, (apiUrl != null && !apiUrl.isEmpty()) ? apiUrl : AppConfig.DEFAULT_API_URL)
            .putString(K_TOKEN, token != null ? token : "")
            .putString(K_ROLE, role != null ? role : "")
            .putString(K_FLAT, flatNo != null ? flatNo : "")
            .putString(K_NAME, userName != null ? userName : "")
            .putLong(K_EXPIRES_AT, expMs)
            .apply();
    }

    public static void saveSessionFull(Context ctx, String apiUrl, String token, String userJson, long expiresAtMs) {
        if (token == null || token.trim().isEmpty()) return;
        long exp = expiresAtMs > System.currentTimeMillis() ? expiresAtMs : (System.currentTimeMillis() + DEFAULT_90D_MS);
        String role = "", flatNo = "", userName = "";
        try {
            if (userJson != null && !userJson.trim().isEmpty()) {
                JSONObject u = new JSONObject(userJson);
                role = u.optString("role", "");
                flatNo = u.optString("flatNo", "");
                userName = u.optString("name", "");
            }
        } catch (Exception ignored) {}
        prefs(ctx).edit()
            .putString(K_API, (apiUrl != null && !apiUrl.isEmpty()) ? apiUrl : AppConfig.DEFAULT_API_URL)
            .putString(K_TOKEN, token.trim())
            .putString(K_ROLE, role)
            .putString(K_FLAT, flatNo)
            .putString(K_NAME, userName)
            .putString(K_USER_JSON, userJson != null ? userJson : "")
            .putLong(K_EXPIRES_AT, exp)
            .apply();
    }

    public static String getSavedSessionJson(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String tok = p.getString(K_TOKEN, "");
        String uJson = p.getString(K_USER_JSON, "");
        long exp = p.getLong(K_EXPIRES_AT, 0L);
        if (tok == null || tok.isEmpty() || uJson == null || uJson.isEmpty()) return "";
        if (exp > 0L && System.currentTimeMillis() >= exp) {
            clearSession(ctx);
            return "";
        }
        try {
            JSONObject obj = new JSONObject();
            obj.put("token", tok);
            obj.put("user", new JSONObject(uJson));
            obj.put("expiresAt", exp);
            return obj.toString();
        } catch (Exception e) {
            return "";
        }
    }

    public static void clearSession(Context ctx) {
        prefs(ctx).edit()
            .remove(K_TOKEN)
            .remove(K_ROLE)
            .remove(K_FLAT)
            .remove(K_NAME)
            .remove(K_USER_JSON)
            .remove(K_EXPIRES_AT)
            .apply();
    }

    public static void saveFcmToken(Context ctx, String fcmToken) {
        if (fcmToken != null && !fcmToken.isEmpty()) {
            prefs(ctx).edit().putString(K_FCM, fcmToken).apply();
        }
    }

    public static String getFcmToken(Context ctx) {
        return prefs(ctx).getString(K_FCM, "");
    }

    public static String getApiUrl(Context ctx) {
        String u = prefs(ctx).getString(K_API, AppConfig.DEFAULT_API_URL);
        return (u != null && !u.isEmpty()) ? u : AppConfig.DEFAULT_API_URL;
    }

    public static String getToken(Context ctx) {
        long exp = prefs(ctx).getLong(K_EXPIRES_AT, 0L);
        if (exp > 0L && System.currentTimeMillis() >= exp) return "";
        return prefs(ctx).getString(K_TOKEN, "");
    }

    public static String getRole(Context ctx) {
        return prefs(ctx).getString(K_ROLE, "");
    }

    public static String getFlatNo(Context ctx) {
        return prefs(ctx).getString(K_FLAT, "");
    }

    public static String getUserName(Context ctx) {
        return prefs(ctx).getString(K_NAME, "");
    }

    public static void savePendingUnlockPendency(Context ctx, String title, String pendencyJson) {
        prefs(ctx).edit()
            .putString(K_UNLOCK_PENDENCY_TITLE, title != null ? title : "Maintenance Pendency Alert")
            .putString(K_UNLOCK_PENDENCY_JSON, pendencyJson != null ? pendencyJson : "{}")
            .putLong(K_UNLOCK_PENDENCY_TS, System.currentTimeMillis())
            .apply();
    }

    public static String getPendingUnlockPendencyJson(Context ctx) {
        long ts = prefs(ctx).getLong(K_UNLOCK_PENDENCY_TS, 0L);
        if (ts == 0L || (System.currentTimeMillis() - ts) > 24L * 60L * 60L * 1000L) {
            return "";
        }
        return prefs(ctx).getString(K_UNLOCK_PENDENCY_JSON, "");
    }

    public static void clearPendingUnlockPendency(Context ctx) {
        prefs(ctx).edit()
            .remove(K_UNLOCK_PENDENCY_JSON)
            .remove(K_UNLOCK_PENDENCY_TITLE)
            .remove(K_UNLOCK_PENDENCY_TS)
            .apply();
    }

    public static void saveAppBranding(Context ctx, String appName, String appLogoUrl) {
        prefs(ctx).edit()
            .putString(K_APP_NAME, appName != null && !appName.trim().isEmpty() ? appName.trim() : "SOCITIES by Dixit")
            .putString(K_APP_LOGO_URL, appLogoUrl != null ? appLogoUrl.trim() : "")
            .apply();
    }

    public static String getAppName(Context ctx) {
        String n = prefs(ctx).getString(K_APP_NAME, "SOCITIES by Dixit");
        return (n != null && !n.trim().isEmpty()) ? n.trim() : "SOCITIES by Dixit";
    }

    public static String getAppLogoUrl(Context ctx) {
        return prefs(ctx).getString(K_APP_LOGO_URL, "");
    }

    public static void setScreenshotAllowed(Context ctx, boolean allowed) {
        prefs(ctx).edit().putBoolean(K_SCREENSHOT_ALLOWED, allowed).apply();
    }

    public static boolean isScreenshotAllowed(Context ctx) {
        return prefs(ctx).getBoolean(K_SCREENSHOT_ALLOWED, false);
    }

    public static void saveActiveIncomingCall(Context ctx, String callJson) {
        prefs(ctx).edit()
            .putString(K_ACTIVE_CALL_JSON, callJson != null ? callJson : "")
            .putLong(K_ACTIVE_CALL_TS, System.currentTimeMillis())
            .apply();
    }

    public static String getActiveIncomingCallJson(Context ctx) {
        long ts = prefs(ctx).getLong(K_ACTIVE_CALL_TS, 0L);
        if (ts == 0L || (System.currentTimeMillis() - ts) > 45000L) {
            return "";
        }
        return prefs(ctx).getString(K_ACTIVE_CALL_JSON, "");
    }

    public static void clearActiveIncomingCall(Context ctx) {
        prefs(ctx).edit()
            .remove(K_ACTIVE_CALL_JSON)
            .remove(K_ACTIVE_CALL_TS)
            .apply();
    }

    public static boolean isLoggedIn(Context ctx) {
        return !getToken(ctx).isEmpty();
    }
}

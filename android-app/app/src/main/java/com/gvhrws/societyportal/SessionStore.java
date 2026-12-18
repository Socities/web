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

    public static boolean isLoggedIn(Context ctx) {
        return !getToken(ctx).isEmpty();
    }
}

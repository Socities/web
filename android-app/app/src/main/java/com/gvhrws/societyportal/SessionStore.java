package com.gvhrws.societyportal;

import android.content.Context;
import android.content.SharedPreferences;

public final class SessionStore {
    private static final String PREFS = "gvh_native_session";
    private static final String K_API = "api_url";
    private static final String K_TOKEN = "token";
    private static final String K_ROLE = "role";
    private static final String K_FLAT = "flat_no";
    private static final String K_NAME = "user_name";
    private static final String K_FCM = "fcm_token";

    private SessionStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void saveSession(Context ctx, String apiUrl, String token, String role, String flatNo, String userName) {
        prefs(ctx).edit()
            .putString(K_API, (apiUrl != null && !apiUrl.isEmpty()) ? apiUrl : AppConfig.DEFAULT_API_URL)
            .putString(K_TOKEN, token != null ? token : "")
            .putString(K_ROLE, role != null ? role : "")
            .putString(K_FLAT, flatNo != null ? flatNo : "")
            .putString(K_NAME, userName != null ? userName : "")
            .apply();
    }

    public static void clearSession(Context ctx) {
        prefs(ctx).edit()
            .remove(K_TOKEN)
            .remove(K_ROLE)
            .remove(K_FLAT)
            .remove(K_NAME)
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

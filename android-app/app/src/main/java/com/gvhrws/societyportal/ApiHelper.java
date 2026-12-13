package com.gvhrws.societyportal;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public final class ApiHelper {
    private ApiHelper() {}

    public static JSONObject postJson(String apiUrl, JSONObject body) {
        try {
            byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
            HttpURLConnection conn = (HttpURLConnection) new URL(apiUrl).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(15000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "text/plain; charset=utf-8");

            try (OutputStream os = conn.getOutputStream()) {
                os.write(payload);
            }

            int code = conn.getResponseCode();
            int hops = 0;
            while ((code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307 || code == 308) && hops < 5) {
                String loc = conn.getHeaderField("Location");
                conn.disconnect();
                if (loc == null || loc.isEmpty()) break;
                conn = (HttpURLConnection) new URL(loc).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                code = conn.getResponseCode();
                hops++;
            }

            InputStream is = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
            StringBuilder sb = new StringBuilder();
            if (is != null) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                }
            }
            conn.disconnect();
            return new JSONObject(sb.toString());
        } catch (Exception e) {
            JSONObject err = new JSONObject();
            try {
                err.put("ok", false);
                err.put("error", e.getMessage() != null ? e.getMessage() : "Network error");
            } catch (Exception ignored) {}
            return err;
        }
    }

    public static JSONObject respondVisitorRequest(Context ctx, String requestId, String decision) {
        String token = SessionStore.getToken(ctx);
        String apiUrl = SessionStore.getApiUrl(ctx);
        JSONObject req = new JSONObject();
        try {
            req.put("action", "respondVisitorRequest");
            req.put("requestId", requestId);
            req.put("decision", decision);
            req.put("token", token);
        } catch (Exception ignored) {}
        return postJson(apiUrl, req);
    }

    public static void registerPushDeviceAsync(Context ctx, String fcmToken) {
        String token = SessionStore.getToken(ctx);
        if (token.isEmpty() || fcmToken == null || fcmToken.length() < 20) return;
        new Thread(() -> {
            try {
                JSONObject req = new JSONObject();
                req.put("action", "registerPushDevice");
                req.put("fcmToken", fcmToken);
                req.put("platform", "android-native");
                req.put("token", token);
                postJson(SessionStore.getApiUrl(ctx), req);
            } catch (Exception ignored) {}
        }).start();
    }

    public static Bitmap downloadBitmap(String imageUrl) {
        if (imageUrl == null || imageUrl.trim().isEmpty()) return null;
        try {
            HttpURLConnection conn = (HttpURLConnection) new URL(imageUrl).openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            if (conn.getResponseCode() == 200) {
                try (InputStream is = conn.getInputStream()) {
                    return BitmapFactory.decodeStream(is);
                }
            }
            conn.disconnect();
        } catch (Exception ignored) {}
        return null;
    }
}

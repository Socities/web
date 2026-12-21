package com.gvhrws.societyportal;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ApiHelper {
    private static final String USER_AGENT = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";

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

    public static JSONObject pollCallStatus(Context ctx, String callId) {
        String token = SessionStore.getToken(ctx);
        String apiUrl = SessionStore.getApiUrl(ctx);
        JSONObject req = new JSONObject();
        try {
            req.put("action", "pollVoiceCallSignal");
            req.put("callId", callId);
            req.put("token", token);
        } catch (Exception ignored) {}
        return postJson(apiUrl, req);
    }

    public static JSONObject respondVoiceCall(Context ctx, String callId, String status, String declineMessage) {
        String token = SessionStore.getToken(ctx);
        String apiUrl = SessionStore.getApiUrl(ctx);
        JSONObject req = new JSONObject();
        try {
            req.put("action", "endVoiceCall");
            req.put("callId", callId);
            req.put("status", status);
            if (declineMessage != null && !declineMessage.trim().isEmpty()) {
                req.put("declineMessage", declineMessage.trim());
            }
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
        String cleanUrl = imageUrl.trim();

        List<String> candidates = new ArrayList<>();
        String fileId = extractDriveFileId(cleanUrl);
        if (fileId != null && !fileId.isEmpty()) {
            candidates.add("https://drive.google.com/uc?export=download&id=" + fileId);
            candidates.add("https://lh3.googleusercontent.com/d/" + fileId + "=w800");
            candidates.add("https://drive.google.com/thumbnail?id=" + fileId + "&sz=w800");
        }
        if (!candidates.contains(cleanUrl)) {
            candidates.add(cleanUrl);
        }

        for (int attempt = 0; attempt < 2; attempt++) {
            for (String urlStr : candidates) {
                Bitmap bmp = fetchBitmapFollowingRedirects(urlStr);
                if (bmp != null) return bmp;
            }
            if (attempt == 0) {
                try { Thread.sleep(1500); } catch (InterruptedException ignored) {}
            }
        }
        return null;
    }

    private static String extractDriveFileId(String url) {
        Matcher m1 = Pattern.compile("[?&]id=([a-zA-Z0-9_-]+)").matcher(url);
        if (m1.find()) return m1.group(1);
        Matcher m2 = Pattern.compile("/file/d/([a-zA-Z0-9_-]+)").matcher(url);
        if (m2.find()) return m2.group(1);
        Matcher m3 = Pattern.compile("googleusercontent\\.com/d/([a-zA-Z0-9_-]+)").matcher(url);
        if (m3.find()) return m3.group(1);
        return null;
    }

    private static Bitmap fetchBitmapFollowingRedirects(String startUrl) {
        HttpURLConnection conn = null;
        try {
            String currentUrl = startUrl;
            for (int hop = 0; hop < 6; hop++) {
                conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(12000);
                conn.setRequestProperty("User-Agent", USER_AGENT);
                conn.setRequestProperty("Accept", "image/*,*/*;q=0.8");

                int code = conn.getResponseCode();
                if (code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    conn = null;
                    if (loc == null || loc.trim().isEmpty()) return null;
                    currentUrl = new URL(new URL(currentUrl), loc).toString();
                    continue;
                }

                if (code == HttpURLConnection.HTTP_OK) {
                    String contentType = conn.getContentType();
                    if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                        conn.disconnect();
                        return null;
                    }
                    try (InputStream is = conn.getInputStream();
                         ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = is.read(buf)) != -1) {
                            baos.write(buf, 0, n);
                        }
                        byte[] imgBytes = baos.toByteArray();
                        if (imgBytes.length > 0) {
                            return BitmapFactory.decodeByteArray(imgBytes, 0, imgBytes.length);
                        }
                    }
                }
                break;
            }
        } catch (Exception ignored) {
        } finally {
            if (conn != null) conn.disconnect();
        }
        return null;
    }
}

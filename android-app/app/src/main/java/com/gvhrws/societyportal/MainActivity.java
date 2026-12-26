package com.gvhrws.societyportal;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.content.IntentFilter;
import android.view.WindowManager;
import com.google.android.gms.auth.api.phone.SmsRetriever;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Status;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.PowerManager;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import android.speech.RecognizerIntent;
import android.telephony.SubscriptionInfo;
import android.telephony.SubscriptionManager;
import android.telephony.TelephonyManager;
import org.json.JSONArray;
import android.location.Location;
import android.location.LocationManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.google.firebase.messaging.FirebaseMessaging;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {
    private static WeakReference<MainActivity> activeInstance = new WeakReference<>(null);
    private WebView webView;
    private String pendingPushType = "";
    private String pendingPushPayload = "";
    private String pendingVehQrToken = "";
    private boolean pageLoadedOnce = false;
    private Boolean lastAppliedScreenshotAllowed = null;
    private UserPresentReceiver unlockPendencyReceiver = null;
    private File pendingUpdateApkFile = null;
    private boolean waitingForInstallPermission = false;
    private volatile boolean apkUpdateInProgress = false;
    private TextToSpeech nativeTts;
    private boolean nativeTtsReady = false;
    private WebView activePrintWebView;
    private long lastTokenSyncMs = 0L;
    private ProgressBar loadingBar;
    private View externalBackBar;
    private ValueCallback<Uri[]> filePathCallback;
    private Uri cameraImageUri;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
        registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (result.getResultCode() == Activity.RESULT_OK) {
                Intent data = result.getData();
                if (data != null && data.getData() != null) {
                    results = new Uri[]{data.getData()};
                } else if (cameraImageUri != null) {
                    results = new Uri[]{cameraImageUri};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            cameraImageUri = null;
        });

    private boolean smsReceiverRegistered = false;
    private String pendingVoiceReqId = "";

    private final ActivityResultLauncher<Intent> voiceSpeechLauncher =
        registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            String reqId = pendingVoiceReqId != null ? pendingVoiceReqId : "";
            pendingVoiceReqId = "";
            if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                String spoken = (matches != null && !matches.isEmpty() && matches.get(0) != null) ? matches.get(0).trim() : "";
                deliverVoiceResultToWeb(reqId, spoken, spoken.isEmpty() ? "No speech detected. Please speak again." : "");
            } else {
                deliverVoiceResultToWeb(reqId, "", "Voice input cancelled.");
            }
        });

    private final ActivityResultLauncher<Intent> smsConsentLauncher =
        registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                String message = result.getData().getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE);
                if (message != null && !message.isEmpty()) {
                    Matcher m = Pattern.compile("(?<!\\d)(\\d{6})(?!\\d)").matcher(message);
                    if (m.find()) {
                        final String otp = m.group(1);
                        runOnUiThread(() -> {
                            try {
                                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                                if (cm != null) {
                                    cm.setPrimaryClip(ClipData.newPlainText("OTP", otp));
                                }
                                Toast.makeText(getApplicationContext(), "✅ OTP " + otp + " copied & pasted!", Toast.LENGTH_SHORT).show();
                                if (webView != null) {
                                    webView.evaluateJavascript("window.onGvhAutoOtpReceived && window.onGvhAutoOtpReceived('" + otp + "');", null);
                                }
                            } catch (Exception ignored) {}
                        });
                    }
                }
            }
            unregisterSmsConsentReceiver();
        });

    private final BroadcastReceiver smsConsentReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (SmsRetriever.SMS_RETRIEVED_ACTION.equals(intent.getAction())) {
                Bundle extras = intent.getExtras();
                if (extras == null) return;
                Status status = (Status) extras.get(SmsRetriever.EXTRA_STATUS);
                if (status != null && status.getStatusCode() == CommonStatusCodes.SUCCESS) {
                    Intent consentIntent = extras.getParcelable(SmsRetriever.EXTRA_CONSENT_INTENT);
                    if (consentIntent != null) {
                        try {
                            smsConsentLauncher.launch(consentIntent);
                        } catch (Exception ignored) {}
                    }
                }
            }
        }
    };

    private void startSmsUserConsentListener() {
        runOnUiThread(() -> {
            try {
                unregisterSmsConsentReceiver();
                IntentFilter filter = new IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION);
                ContextCompat.registerReceiver(this, smsConsentReceiver, filter, SmsRetriever.SEND_PERMISSION, null, ContextCompat.RECEIVER_EXPORTED);
                smsReceiverRegistered = true;
                SmsRetriever.getClient(this).startSmsUserConsent(null);
            } catch (Exception ignored) {}
        });
    }

    private void unregisterSmsConsentReceiver() {
        if (smsReceiverRegistered) {
            try { unregisterReceiver(smsConsentReceiver); } catch (Exception ignored) {}
            smsReceiverRegistered = false;
        }
    }


    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        activeInstance = new WeakReference<>(this);
        // Hardware-level screenshot & screen-recording protection ON by default for ALL users (including Admin)
        boolean initShotAllowed = SessionStore.isLoggedIn(this) && !"Admin".equalsIgnoreCase(SessionStore.getRole(this)) && SessionStore.isScreenshotAllowed(this);
        applyScreenshotProtection(initShotAllowed);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            } else {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            }
        } catch (Exception ignored) {}
        setContentView(R.layout.activity_main);
        try {
            unlockPendencyReceiver = new UserPresentReceiver();
            IntentFilter uf = new IntentFilter(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(unlockPendencyReceiver, uf, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(unlockPendencyReceiver, uf);
            }
        } catch (Exception ignored) {}

        GvhFirebaseMessagingService.ensureChannels(this);

        webView = findViewById(R.id.portalWebView);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        loadingBar = findViewById(R.id.webLoadingBar);
        externalBackBar = findViewById(R.id.externalBackBar);
        View btnBackPortal = findViewById(R.id.btnNativeBackToPortal);
        if (btnBackPortal != null) {
            btnBackPortal.setOnClickListener(v -> {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else if (webView != null) {
                    webView.loadUrl(AppConfig.PORTAL_URL + "?appVer=2.1.8&t=" + System.currentTimeMillis());
                }
            });
        }

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setGeolocationEnabled(true);
        try { ws.setGeolocationDatabasePath(getFilesDir().getPath()); } catch (Exception ignored) {}
        boolean onlineNow = isNetworkAvailable();
        if (onlineNow) {
            webView.clearCache(true);
            ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
        } else {
            ws.setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        }
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new NativeBridge(), "GvhAndroid");

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            if (url == null || url.isEmpty()) return;
            if (url.startsWith("http://") || url.startsWith("https://")) {
                try {
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    String guessedName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                    req.setMimeType(mimeType);
                    req.addRequestHeader("User-Agent", userAgent);
                    req.setTitle(guessedName);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, guessedName);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(req);
                        Toast.makeText(this, "Downloading " + guessedName + "...", Toast.LENGTH_LONG).show();
                        return;
                    }
                } catch (Exception ignored) {}
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {}
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String url = uri != null ? uri.toString() : "";
                if (request != null && !request.isForMainFrame()) {
                    return false;
                }
                if (url.startsWith("https://socities.github.io")
                        || url.startsWith("https://www.youtube.com/embed/")
                        || url.startsWith("https://www.youtube-nocookie.com/embed/")
                        || url.startsWith("https://drive.google.com/file/")) {
                    return false;
                }
                if (url.startsWith("tel:")) {
                    try {
                        startActivity(new Intent(Intent.ACTION_DIAL, uri));
                    } catch (Exception ignored) {}
                    return true;
                }
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                loadingBar.setVisibility(View.GONE);
                pageLoadedOnce = true;
                if (externalBackBar != null) {
                    boolean isExternal = url != null && !url.isEmpty() && !url.startsWith("https://socities.github.io") && !url.startsWith("about:");
                    externalBackBar.setVisibility(isExternal ? View.VISIBLE : View.GONE);
                }
                pushFcmTokenToWeb();
                flushPendingPushToWeb();
                flushPendingVehQrToWeb();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(final String origin, final GeolocationPermissions.Callback callback) {
                runOnUiThread(() -> {
                    try {
                        boolean hasLoc = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                            || ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                        if (!hasLoc) {
                            ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 205);
                        }
                        if (origin != null && origin.contains("socities.github.io")) {
                            callback.invoke(origin, true, true);
                        } else {
                            callback.invoke(origin, hasLoc, false);
                        }
                    } catch (Exception e) {
                        try { callback.invoke(origin, true, false); } catch (Exception ignored) {}
                    }
                });
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    try {
                        Uri origin = request.getOrigin();
                        String host = origin != null ? origin.getHost() : "";
                        if (host != null && host.endsWith("socities.github.io")) {
                            request.grant(request.getResources());
                        } else {
                            request.deny();
                        }
                    } catch (Exception e) {
                        try { request.deny(); } catch (Exception ignored) {}
                    }
                });
            }

            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                loadingBar.setVisibility(newProgress < 100 ? View.VISIBLE : View.GONE);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;

                Intent takePictureIntent = null;
                try {
                    File photoFile = File.createTempFile("gvh_visitor_", ".jpg", getCacheDir());
                    cameraImageUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        photoFile
                    );
                    takePictureIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    takePictureIntent.putExtra(MediaStore.EXTRA_OUTPUT, cameraImageUri);
                    takePictureIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (Exception ignored) {
                    cameraImageUri = null;
                }

                boolean captureDirect = params != null && params.isCaptureEnabled();
                if (captureDirect && takePictureIntent != null) {
                    fileChooserLauncher.launch(takePictureIntent);
                    return true;
                }

                Intent contentIntent = new Intent(Intent.ACTION_GET_CONTENT);
                contentIntent.addCategory(Intent.CATEGORY_OPENABLE);
                contentIntent.setType("*/*");
                String[] accept = params != null ? params.getAcceptTypes() : null;
                boolean allowCameraExtra = true;
                if (accept != null && accept.length > 0) {
                    java.util.ArrayList<String> validMimes = new java.util.ArrayList<>();
                    for (String raw : accept) {
                        if (raw == null) continue;
                        for (String part : raw.split(",")) {
                            String m = part.trim();
                            if (m.contains("/")) {
                                validMimes.add(m);
                            } else if (m.equalsIgnoreCase(".pdf")) {
                                validMimes.add("application/pdf");
                            }
                        }
                    }
                    if (validMimes.size() == 1) {
                        String singleMime = validMimes.get(0);
                        contentIntent.setType(singleMime);
                        if (singleMime.startsWith("audio/") || singleMime.equals("application/pdf")) {
                            allowCameraExtra = false;
                        }
                    } else if (validMimes.size() > 1) {
                        contentIntent.setType("*/*");
                        contentIntent.putExtra(Intent.EXTRA_MIME_TYPES, validMimes.toArray(new String[0]));
                    }
                }

                Intent chooser = new Intent(Intent.ACTION_CHOOSER);
                chooser.putExtra(Intent.EXTRA_INTENT, contentIntent);
                chooser.putExtra(Intent.EXTRA_TITLE, "Choose File or Capture Photo");
                if (allowCameraExtra && takePictureIntent != null) {
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{takePictureIntent});
                }
                fileChooserLauncher.launch(chooser);
                return true;
            }
        });

        initNativeTextToSpeech();
        requestRequiredPermissions();
        fetchFirebaseToken();

        String startUrl = AppConfig.PORTAL_URL + "?appVer=2.1.8&t=" + System.currentTimeMillis();
        String pushType = getIntent() != null ? getIntent().getStringExtra("pushType") : null;
        String pushPayload = getIntent() != null ? getIntent().getStringExtra("pendencyJson") : null;
        if (pushType != null && !pushType.isEmpty()) {
            pendingPushType = pushType;
            pendingPushPayload = pushPayload != null ? pushPayload : "";
            startUrl += "&pushType=" + Uri.encode(pushType);
        }
        String launchVehQr = extractVehQrFromIntent(getIntent());
        if (launchVehQr != null && !launchVehQr.isEmpty()) {
            startUrl += "&vehQr=" + Uri.encode(launchVehQr);
        }
        webView.loadUrl(startUrl);
    }

    private boolean isNetworkAvailable() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception ignored) {
            return true;
        }
    }

    private void initNativeTextToSpeech() {
        try {
            nativeTts = new TextToSpeech(this, status -> {
                if (status == TextToSpeech.SUCCESS && nativeTts != null) {
                    int r = nativeTts.setLanguage(new Locale("en", "IN"));
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        nativeTts.setLanguage(Locale.US);
                    }
                    nativeTtsReady = true;
                    nativeTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String utteranceId) {}
                        @Override public void onError(String utteranceId) { notifyWebTtsDone(); }
                        @Override public void onDone(String utteranceId) { notifyWebTtsDone(); }
                    });
                }
            });
        } catch (Exception ignored) {}
    }

    private void notifyWebTtsDone() {
        if (webView == null) return;
        runOnUiThread(() -> webView.evaluateJavascript(
            "if (window.onGvhNativeTtsDone) window.onGvhNativeTtsDone();", null
        ));
    }

    private void requestRequiredPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                    || ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED
                    || ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS, Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 201);
            }
        } else if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
                || ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED
                || ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 202);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && !nm.canUseFullScreenIntent()) {
                new AlertDialog.Builder(this)
                    .setTitle("Enable Lock-Screen Gate Ringing")
                    .setMessage("Allow SOCITIES by Dixit to show full-screen Gate Visitor approval alerts when your phone is locked.")
                    .setPositiveButton("Allow Now", (d, w) -> {
                        try {
                            Intent i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                            i.setData(Uri.parse("package:" + getPackageName()));
                            startActivity(i);
                        } catch (Exception ignored) {}
                    })
                    .setNegativeButton("Later", null)
                    .show();
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                try {
                    Intent bi = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    bi.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(bi);
                } catch (Exception ignored) {}
            }
        }
    }

    private void fetchFirebaseToken() {
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
            if (!task.isSuccessful()) return;
            String tok = task.getResult();
            if (tok != null && !tok.isEmpty()) {
                SessionStore.saveFcmToken(this, tok);
                ApiHelper.registerPushDeviceAsync(this, tok);
                pushFcmTokenToWeb();
            }
        });
    }

    private void pushFcmTokenToWeb() {
        String tok = SessionStore.getFcmToken(this);
        if (tok.isEmpty() || webView == null) return;
        String safeTok = tok.replace("'", "\\'");
        runOnUiThread(() -> webView.evaluateJavascript(
            "if (window.onGvhNativeFcmToken) window.onGvhNativeFcmToken('" + safeTok + "');", null
        ));
    }

    private String saveFileToChatBackupFolderInternal(String rawFileName, String mimeType, String base64Data) {
        try {
            String safeName = (rawFileName != null && !rawFileName.trim().isEmpty())
                ? rawFileName.trim().replaceAll("[^a-zA-Z0-9._ -]", "_")
                : ("chat_backup_" + System.currentTimeMillis() + ".txt");
            String safeMime = (mimeType != null && !mimeType.trim().isEmpty()) ? mimeType.trim() : "text/plain";
            String cleanB64 = base64Data == null ? "" : base64Data;
            int commaIdx = cleanB64.indexOf(',');
            if (commaIdx != -1) cleanB64 = cleanB64.substring(commaIdx + 1);
            byte[] bytes = Base64.decode(cleanB64, Base64.DEFAULT);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/SOCIETY CHAT BACKUP");
                ContentResolver resolver = getContentResolver();
                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri != null) {
                    try (OutputStream os = resolver.openOutputStream(uri)) {
                        if (os != null) os.write(bytes);
                    }
                    return "Downloads/SOCIETY CHAT BACKUP/" + safeName;
                }
            } else {
                File dlRoot = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                File sub = new File(dlRoot, "SOCIETY CHAT BACKUP");
                if (!sub.exists()) sub.mkdirs();
                File outFile = new File(sub, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                return outFile.getAbsolutePath();
            }
        } catch (Exception ignored) {}
        return "";
    }

    private void saveFileToDownloads(String rawFileName, String mimeType, String base64Data) {
        new Thread(() -> {
            try {
                String safeName = (rawFileName != null && !rawFileName.trim().isEmpty())
                    ? rawFileName.trim().replaceAll("[^a-zA-Z0-9._-]", "_")
                    : ("SOCITIES_Export_" + System.currentTimeMillis() + ".xlsx");
                String safeMime = (mimeType != null && !mimeType.trim().isEmpty())
                    ? mimeType.trim()
                    : "application/octet-stream";

                String cleanB64 = base64Data == null ? "" : base64Data;
                int commaIdx = cleanB64.indexOf(',');
                if (commaIdx != -1) cleanB64 = cleanB64.substring(commaIdx + 1);
                byte[] bytes = Base64.decode(cleanB64, Base64.DEFAULT);

                Uri savedUri = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    ContentResolver resolver = getContentResolver();
                    savedUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (savedUri != null) {
                        try (OutputStream os = resolver.openOutputStream(savedUri)) {
                            if (os != null) os.write(bytes);
                        }
                    }
                } else {
                    File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!dir.exists()) dir.mkdirs();
                    File outFile = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                    }
                    savedUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", outFile);
                }

                File cacheCopy = new File(getCacheDir(), safeName);
                try (FileOutputStream fos = new FileOutputStream(cacheCopy)) {
                    fos.write(bytes);
                }
                Uri viewUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", cacheCopy);

                final Uri finalUri = savedUri != null ? savedUri : viewUri;
                runOnUiThread(() -> {
                    Toast.makeText(getApplicationContext(), "✅ Saved to Downloads: " + safeName, Toast.LENGTH_LONG).show();
                    try {
                        Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                        viewIntent.setDataAndType(viewUri, safeMime);
                        viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(viewIntent, "Open " + safeName));
                    } catch (Exception e) {
                        try {
                            Intent shareIntent = new Intent(Intent.ACTION_SEND);
                            shareIntent.setType(safeMime);
                            shareIntent.putExtra(Intent.EXTRA_STREAM, finalUri);
                            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(Intent.createChooser(shareIntent, "Share / Open " + safeName));
                        } catch (Exception ignored) {}
                    }
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(
                    getApplicationContext(),
                    "Download failed: " + (e.getMessage() != null ? e.getMessage() : "Error"),
                    Toast.LENGTH_LONG
                ).show());
            }
        }).start();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void launchNativePdfPrint(String htmlContent, String jobName) {
        runOnUiThread(() -> {
            try {
                final String safeJob = (jobName != null && !jobName.trim().isEmpty()) ? jobName.trim() : "SOCITIES_Document";
                WebView printWv = new WebView(MainActivity.this);
                printWv.getSettings().setJavaScriptEnabled(true);
                printWv.getSettings().setAllowFileAccess(true);
                printWv.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (pm != null) {
                            PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeJob);
                            pm.print(safeJob, adapter, new PrintAttributes.Builder()
                                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                .build());
                        } else {
                            Toast.makeText(getApplicationContext(), "Print service unavailable on this device.", Toast.LENGTH_LONG).show();
                        }
                    }
                });
                activePrintWebView = printWv;
                printWv.loadDataWithBaseURL(AppConfig.PORTAL_URL, htmlContent, "text/html", "UTF-8", null);
            } catch (Exception e) {
                Toast.makeText(getApplicationContext(), "PDF Print Error: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        });
    }

    public static void dispatchPushToWebIfAlive(String pushType, String payloadJson) {
        MainActivity act = activeInstance != null ? activeInstance.get() : null;
        if (act == null || act.isFinishing() || act.isDestroyed()) return;
        act.runOnUiThread(() -> act.deliverPushToWeb(pushType, payloadJson));
    }

    public static boolean launchIncomingCallFromForeground(Intent callIntent) {
        MainActivity act = activeInstance != null ? activeInstance.get() : null;
        if (act == null || act.isFinishing() || act.isDestroyed()) return false;
        try {
            act.runOnUiThread(() -> {
                try {
                    callIntent.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                    act.startActivity(callIntent);
                } catch (Exception ignored) {}
            });
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void deliverPushToWeb(String pushType, String payloadJson) {
        if (pushType == null || pushType.trim().isEmpty()) return;
        pendingPushType = pushType.trim();
        pendingPushPayload = payloadJson != null ? payloadJson : "";
        if (pageLoadedOnce && webView != null) {
            flushPendingPushToWeb();
        }
    }

    private void flushPendingPushToWeb() {
        if (pendingPushType == null || pendingPushType.isEmpty() || webView == null) return;
        final String jsType = JSONObject.quote(pendingPushType);
        final String jsPayload = JSONObject.quote(pendingPushPayload != null ? pendingPushPayload : "");
        pendingPushType = "";
        pendingPushPayload = "";
        runOnUiThread(() -> webView.evaluateJavascript(
            "if (window.onGvhNativePushEvent) window.onGvhNativePushEvent(" + jsType + "," + jsPayload + ");",
            null
        ));
    }

    private String extractVehQrFromIntent(Intent intent) {
        try {
            if (intent == null) return null;
            String extraTok = intent.getStringExtra("vehQr");
            if (extraTok != null && !extraTok.trim().isEmpty()) return extraTok.trim();
            if (intent.getData() != null) {
                Uri data = intent.getData();
                String q = data.getQueryParameter("vehQr");
                if (q != null && !q.trim().isEmpty()) return q.trim();
                String seg = data.getLastPathSegment();
                if (seg != null && seg.toUpperCase().startsWith("VQR1-")) return seg.trim();
            }
        } catch (Exception ignored) {}
        return null;
    }

    private void deliverVehicleQrToWeb(String qrToken) {
        if (qrToken == null || qrToken.trim().isEmpty()) return;
        String clean = qrToken.trim();
        if (webView == null || !pageLoadedOnce) {
            pendingVehQrToken = clean;
            return;
        }
        pendingVehQrToken = "";
        String safeTok = clean.replace("\\", "\\\\").replace("'", "\\'");
        runOnUiThread(() -> webView.evaluateJavascript(
            "window.handleScannedVehicleQr && window.handleScannedVehicleQr('" + safeTok + "');",
            null
        ));
    }

    private void flushPendingVehQrToWeb() {
        if (pendingVehQrToken != null && !pendingVehQrToken.isEmpty() && pageLoadedOnce) {
            String tok = pendingVehQrToken;
            pendingVehQrToken = "";
            deliverVehicleQrToWeb(tok);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null) {
            String pushType = intent.getStringExtra("pushType");
            String payloadJson = intent.getStringExtra("pendencyJson");
            if (pushType != null && !pushType.isEmpty()) {
                deliverPushToWeb(pushType, payloadJson);
            }
            String qrTok = extractVehQrFromIntent(intent);
            if (qrTok != null && !qrTok.isEmpty()) {
                deliverVehicleQrToWeb(qrTok);
            }
        }
    }

    private void resetAndroidAudioRouting() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                try { am.clearCommunicationDevice(); } catch (Exception ignored) {}
            }
            am.setSpeakerphoneOn(false);
            am.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception ignored) {}
    }

    @Override
    protected void onDestroy() {
        if (unlockPendencyReceiver != null) {
            try { unregisterReceiver(unlockPendencyReceiver); } catch (Exception ignored) {}
            unlockPendencyReceiver = null;
        }
        unregisterSmsConsentReceiver();
        resetAndroidAudioRouting();
        if (nativeTts != null) {
            try { nativeTts.stop(); nativeTts.shutdown(); } catch (Exception ignored) {}
            nativeTts = null;
            nativeTtsReady = false;
        }
        if (activeInstance != null && activeInstance.get() == this) {
            activeInstance = new WeakReference<>(null);
        }
        super.onDestroy();
    }

    private void deliverVoiceResultToWeb(String reqId, String spokenText, String errorMsg) {
        runOnUiThread(() -> {
            if (webView == null) return;
            String sReq = (reqId != null ? reqId : "").replace("\\", "\\\\").replace("'", "\\'");
            String sTxt = (spokenText != null ? spokenText : "").replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ");
            String sErr = (errorMsg != null ? errorMsg : "").replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ");
            String js = "if (typeof window.onGvhNativeVoiceResult === 'function') { window.onGvhNativeVoiceResult('" + sReq + "', '" + sTxt + "', '" + sErr + "'); }";
            try { webView.evaluateJavascript(js, null); } catch (Exception ignored) {}
        });
    }

    private void launchNativeVoiceRecognizer(String reqId) {
        runOnUiThread(() -> {
            try {
                pendingVoiceReqId = reqId != null ? reqId : "";
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                // Use device/Indian multi-language speech recognition (handles Hindi, regional & English smoothly)
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN");
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak your reason in any language (auto-converts to English)...");
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                voiceSpeechLauncher.launch(intent);
            } catch (Exception ex) {
                deliverVoiceResultToWeb(reqId, "", "Speech recognizer not available on this device.");
            }
        });
    }

    @SuppressLint("MissingPermission")
    private String readDeviceSimNumbersJsonInternal() {
        JSONArray arr = new JSONArray();
        try {
            boolean hasNumPerm = ContextCompat.checkSelfPermission(this, Manifest.permission.READ_PHONE_NUMBERS) == PackageManager.PERMISSION_GRANTED;
            boolean hasStatePerm = ContextCompat.checkSelfPermission(this, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED;
            if (!hasNumPerm && !hasStatePerm) return "[]";

            java.util.LinkedHashSet<String> found = new java.util.LinkedHashSet<>();
            try {
                SubscriptionManager sm = (SubscriptionManager) getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE);
                if (sm != null) {
                    List<SubscriptionInfo> subs = sm.getActiveSubscriptionInfoList();
                    if (subs != null) {
                        for (SubscriptionInfo info : subs) {
                            if (info == null) continue;
                            String num = "";
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                try { num = sm.getPhoneNumber(info.getSubscriptionId()); } catch (Exception ignored) {}
                            }
                            if (num == null || num.trim().isEmpty()) {
                                try { num = info.getNumber(); } catch (Exception ignored) {}
                            }
                            if (num != null) {
                                String digits = num.replaceAll("[^0-9]", "");
                                if (digits.length() >= 10) found.add(digits.substring(digits.length() - 10));
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}

            try {
                TelephonyManager tm = (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);
                if (tm != null) {
                    String line1 = tm.getLine1Number();
                    if (line1 != null) {
                        String digits = line1.replaceAll("[^0-9]", "");
                        if (digits.length() >= 10) found.add(digits.substring(digits.length() - 10));
                    }
                }
            } catch (Exception ignored) {}

            for (String d : found) arr.put(d);
        } catch (Exception ignored) {}
        return arr.toString();
    }

    private void deliverSimNumbersToWeb(String jsonArr) {
        runOnUiThread(() -> {
            if (webView == null) return;
            String safe = (jsonArr != null ? jsonArr : "[]").replace("\\", "\\\\").replace("'", "\\'");
            String js = "if (typeof window.onGvhSimNumbersDetected === 'function') { window.onGvhSimNumbersDetected('" + safe + "'); }";
            try { webView.evaluateJavascript(js, null); } catch (Exception ignored) {}
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 209 || requestCode == 201) {
            String nums = readDeviceSimNumbersJsonInternal();
            if (!"[]".equals(nums)) {
                deliverSimNumbersToWeb(nums);
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        activeInstance = new WeakReference<>(this);
        boolean initShotAllowed = SessionStore.isLoggedIn(this) && !"Admin".equalsIgnoreCase(SessionStore.getRole(this)) && SessionStore.isScreenshotAllowed(this);
        applyScreenshotProtection(initShotAllowed);
        long now = System.currentTimeMillis();
        if (now - lastTokenSyncMs > 30000L) {
            lastTokenSyncMs = now;
            fetchFirebaseToken();
        }
        String activeCallJson = SessionStore.getActiveIncomingCallJson(this);
        if (activeCallJson != null && !activeCallJson.isEmpty()) {
            try {
                JSONObject cj = new JSONObject(activeCallJson);
                String cid = cj.optString("callId", "");
                if (!cid.isEmpty()) {
                    Intent ci = new Intent(this, IncomingCallActivity.class);
                    ci.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    ci.putExtra("callId", cid);
                    ci.putExtra("callType", cj.optString("callType", "voice"));
                    ci.putExtra("callerKey", cj.optString("callerKey", ""));
                    ci.putExtra("callerName", cj.optString("callerName", ""));
                    ci.putExtra("callerRole", cj.optString("callerRole", ""));
                    ci.putExtra("callerFlat", cj.optString("callerFlat", ""));
                    ci.putExtra("callerPhotoUrl", cj.optString("callerPhotoUrl", ""));
                    startActivity(ci);
                    return;
                }
            } catch (Exception ignored) {}
        }
        String savedPend = SessionStore.getPendingUnlockPendencyJson(this);
        if (savedPend != null && !savedPend.isEmpty()) {
            SessionStore.clearPendingUnlockPendency(this);
            deliverPushToWeb("PENDENCY", savedPend);
        }
        if (waitingForInstallPermission && pendingUpdateApkFile != null && pendingUpdateApkFile.exists()) {
            boolean canInst = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getPackageManager().canRequestPackageInstalls();
            if (canInst) {
                waitingForInstallPermission = false;
                launchApkInstaller(pendingUpdateApkFile);
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        String curUrl = webView.getUrl();
        boolean isExternal = curUrl != null && !curUrl.isEmpty() && !curUrl.startsWith("https://socities.github.io");
        if (isExternal) {
            if (webView.canGoBack()) {
                webView.goBack();
            } else {
                webView.loadUrl(AppConfig.PORTAL_URL + "?appVer=2.1.8&t=" + System.currentTimeMillis());
            }
            return;
        }
        webView.evaluateJavascript(
            "(function(){ return (typeof window.handleGvhBackPress === 'function' && window.handleGvhBackPress()) ? 'handled' : 'exit'; })()",
            result -> {
                if (result != null && result.contains("handled")) {
                    return;
                }
                runOnUiThread(MainActivity.super::onBackPressed);
            }
        );
    }

    private void deliverNativeLocationToWeb(String reqId, boolean ok, double lat, double lng, float acc, String errMsg) {
        if (webView == null) return;
        final String jsId = JSONObject.quote(reqId != null ? reqId : "");
        final String jsErr = JSONObject.quote(errMsg != null ? errMsg : "");
        runOnUiThread(() -> webView.evaluateJavascript(
            "window.onGvhNativeLocationResult && window.onGvhNativeLocationResult(" + jsId + "," + (ok ? "true" : "false") + "," + lat + "," + lng + "," + acc + "," + jsErr + ");",
            null
        ));
    }

    @SuppressLint("MissingPermission")
    private void fetchNativeAndroidLocation(String reqId) {
        runOnUiThread(() -> {
            try {
                boolean hasFine = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                boolean hasCoarse = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                if (!hasFine && !hasCoarse) {
                    ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 205);
                    deliverNativeLocationToWeb(reqId, false, 0, 0, 0, "Please tap Allow on the Location permission popup and tap Refresh GPS again.");
                    return;
                }
                LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                if (lm == null) {
                    deliverNativeLocationToWeb(reqId, false, 0, 0, 0, "Location service unavailable.");
                    return;
                }
                Location best = null;
                for (String prov : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER}) {
                    try {
                        Location l = lm.getLastKnownLocation(prov);
                        if (l != null && (best == null || l.getAccuracy() < best.getAccuracy() || l.getTime() > best.getTime())) {
                            best = l;
                        }
                    } catch (Exception ignored) {}
                }
                if (best != null) {
                    deliverNativeLocationToWeb(reqId, true, best.getLatitude(), best.getLongitude(), best.getAccuracy(), "");
                } else {
                    deliverNativeLocationToWeb(reqId, false, 0, 0, 0, "Turn ON phone GPS / Location in Quick Settings and tap Refresh GPS.");
                }
            } catch (Exception e) {
                deliverNativeLocationToWeb(reqId, false, 0, 0, 0, e.getMessage() != null ? e.getMessage() : "Location error.");
            }
        });
    }

    private boolean checkDeviceBiometricAvailable() {
        try {
            BiometricManager bm = BiometricManager.from(this);
            int authenticators = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? (BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                : (BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
            int res = bm.canAuthenticate(authenticators);
            return res == BiometricManager.BIOMETRIC_SUCCESS;
        } catch (Exception e) {
            return false;
        }
    }

    private void deliverBiometricResultToWeb(String reqId, boolean ok, String errMsg) {
        if (webView == null) return;
        final String jsId = JSONObject.quote(reqId != null ? reqId : "");
        final String jsMsg = JSONObject.quote(errMsg != null ? errMsg : "");
        runOnUiThread(() -> webView.evaluateJavascript(
            "window.onGvhBiometricResult && window.onGvhBiometricResult(" + jsId + "," + (ok ? "true" : "false") + "," + jsMsg + ");",
            null
        ));
    }

    private void runNativeBiometricPrompt(String title, String subtitle, String reqId) {
        runOnUiThread(() -> {
            try {
                if (!checkDeviceBiometricAvailable()) {
                    deliverBiometricResultToWeb(reqId, false, "Biometric / Screen Lock is not set up on this phone. Please enable Fingerprint or Face Unlock in Android Settings.");
                    return;
                }
                BiometricPrompt prompt = new BiometricPrompt(
                    MainActivity.this,
                    ContextCompat.getMainExecutor(MainActivity.this),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@androidx.annotation.NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            deliverBiometricResultToWeb(reqId, true, "");
                        }
                        @Override
                        public void onAuthenticationError(int errorCode, @androidx.annotation.NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            deliverBiometricResultToWeb(reqId, false, errString != null ? errString.toString() : "Biometric verification cancelled.");
                        }
                        @Override
                        public void onAuthenticationFailed() {
                            super.onAuthenticationFailed();
                        }
                    }
                );
                BiometricPrompt.PromptInfo.Builder pb = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title != null && !title.trim().isEmpty() ? title.trim() : "SOCITIES by Dixit")
                    .setSubtitle(subtitle != null && !subtitle.trim().isEmpty() ? subtitle.trim() : "Verify your fingerprint or face")
                    .setConfirmationRequired(false);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    pb.setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG
                        | BiometricManager.Authenticators.BIOMETRIC_WEAK
                        | BiometricManager.Authenticators.DEVICE_CREDENTIAL
                    );
                } else {
                    pb.setDeviceCredentialAllowed(true);
                }
                prompt.authenticate(pb.build());
            } catch (Exception e) {
                deliverBiometricResultToWeb(reqId, false, e.getMessage() != null ? e.getMessage() : "Biometric error.");
            }
        });
    }

    private void notifyUpdateProgressToWeb(int pct, String message, boolean isError) {
        runOnUiThread(() -> {
            if (webView == null) return;
            String safeMsg = (message != null ? message : "").replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ");
            String js = "if (typeof window.onGvhUpdateProgress === 'function') { window.onGvhUpdateProgress(" + pct + ", '" + safeMsg + "', " + (isError ? "true" : "false") + "); }";
            try { webView.evaluateJavascript(js, null); } catch (Exception ignored) {}
        });
    }

    private void startNativeApkDownloadAndAutoInstall(String apkUrl, String latestVersion) {
        if (apkUpdateInProgress) return;
        if (apkUrl == null || apkUrl.trim().isEmpty()) {
            notifyUpdateProgressToWeb(0, "APK download link is missing.", true);
            return;
        }
        apkUpdateInProgress = true;
        notifyUpdateProgressToWeb(2, "Connecting to update server...", false);

        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            try {
                String currentUrl = apkUrl.trim();
                int redirects = 0;
                while (redirects < 7) {
                    URL u = new URL(currentUrl);
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(25000);
                    conn.setReadTimeout(60000);
                    conn.setRequestProperty("User-Agent", "SOCITIES-by-Dixit-Android-Updater");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_TEMP || code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_SEE_OTHER || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.trim().isEmpty()) break;
                        currentUrl = new URL(u, loc).toString();
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null || conn.getResponseCode() >= 400) {
                    int rc = conn != null ? conn.getResponseCode() : -1;
                    notifyUpdateProgressToWeb(0, "Download failed (HTTP " + rc + "). Tap direct link below.", true);
                    apkUpdateInProgress = false;
                    return;
                }

                long totalLen = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                        ? conn.getContentLengthLong()
                        : conn.getContentLength();

                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) {
                    dir = new File(getFilesDir(), "updates");
                }
                if (!dir.exists()) dir.mkdirs();

                File outFile = new File(dir, "SOCITIES-by-Dixit-update.apk");
                if (outFile.exists()) outFile.delete();

                in = conn.getInputStream();
                fos = new FileOutputStream(outFile);
                byte[] buf = new byte[16384];
                long downloaded = 0L;
                int lastPct = 2;
                int read;
                while ((read = in.read(buf)) != -1) {
                    fos.write(buf, 0, read);
                    downloaded += read;
                    if (totalLen > 0) {
                        int pct = (int) Math.min(99L, Math.max(5L, (downloaded * 100L) / totalLen));
                        if (pct >= lastPct + 3 || pct == 99) {
                            lastPct = pct;
                            notifyUpdateProgressToWeb(pct, "Downloading update... " + pct + "% (" + (downloaded / 1024) + " KB)", false);
                        }
                    } else if (downloaded % (256 * 1024) < 16384) {
                        notifyUpdateProgressToWeb(50, "Downloading update... " + (downloaded / 1024) + " KB", false);
                    }
                }
                fos.flush();
                fos.close();
                fos = null;
                in.close();
                in = null;

                if (!outFile.exists() || outFile.length() < 100000L) {
                    notifyUpdateProgressToWeb(0, "Downloaded file was incomplete. Please try again.", true);
                    apkUpdateInProgress = false;
                    return;
                }

                pendingUpdateApkFile = outFile;
                apkUpdateInProgress = false;
                notifyUpdateProgressToWeb(100, "Download complete! Launching auto-installer...", false);
                runOnUiThread(() -> launchApkInstaller(outFile));
            } catch (Exception ex) {
                apkUpdateInProgress = false;
                notifyUpdateProgressToWeb(0, "Download error: " + (ex.getMessage() != null ? ex.getMessage() : "Network error"), true);
            } finally {
                try { if (fos != null) fos.close(); } catch (Exception ignored) {}
                try { if (in != null) in.close(); } catch (Exception ignored) {}
                try { if (conn != null) conn.disconnect(); } catch (Exception ignored) {}
            }
        }).start();
    }

    private void launchApkInstaller(File apkFile) {
        if (apkFile == null || !apkFile.exists()) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                waitingForInstallPermission = true;
                notifyUpdateProgressToWeb(100, "Allow 'Install unknown apps' for SOCITIES by Dixit — installation will start automatically when you return!", false);
                Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(permIntent);
                return;
            }
            Uri apkUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apkFile);
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(installIntent);
            notifyUpdateProgressToWeb(100, "Installer opened! Tap 'Update' / 'Install' to complete.", false);
        } catch (Exception ex) {
            notifyUpdateProgressToWeb(100, "Could not launch installer automatically: " + ex.getMessage(), true);
        }
    }

    private void applyScreenshotProtection(boolean allowed) {
        try {
            // Admin accounts are strictly blocked from screenshots at the Android hardware compositor level
            boolean effectiveAllowed = allowed && SessionStore.isLoggedIn(this) && !"Admin".equalsIgnoreCase(SessionStore.getRole(this));
            Boolean prev = lastAppliedScreenshotAllowed;
            lastAppliedScreenshotAllowed = effectiveAllowed;
            if (effectiveAllowed) {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            } else {
                getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
            }
            View decor = getWindow().getDecorView();
            if (decor != null && decor.isAttachedToWindow()) {
                try {
                    getWindowManager().updateViewLayout(decor, getWindow().getAttributes());
                } catch (Exception ignored) {}
                decor.invalidate();
                // On Android 12-15 (Samsung OneUI / Realme / Oppo / Pixel), transitioning from allowed -> blocked
                // requires recreating the Activity surface so SurfaceFlinger locks FLAG_SECURE immediately!
                if (prev != null && prev && !effectiveAllowed && !isFinishing() && !isDestroyed()) {
                    recreate();
                }
            }
        } catch (Exception ignored) {}
    }

    public class NativeBridge {
        @JavascriptInterface
        public boolean isNativeApp() {
            return true;
        }

        @JavascriptInterface
        public String getAppVersionName() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "2.1.8";
            }
        }

        @JavascriptInterface
        public int getAppVersionCode() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    return (int) pi.getLongVersionCode();
                }
                return pi.versionCode;
            } catch (Exception e) {
                return 39;
            }
        }

        @JavascriptInterface
        public void downloadAndInstallApk(String apkUrl, String latestVersion) {
            runOnUiThread(() -> {
                try {
                    String safeUrl = (apkUrl != null && !apkUrl.trim().isEmpty())
                        ? apkUrl.trim()
                        : "https://github.com/socities/web/releases/latest/download/SOCITIES-by-Dixit.apk";
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl)));
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void triggerPendingApkInstall() {
            if (pendingUpdateApkFile != null && pendingUpdateApkFile.exists()) {
                runOnUiThread(() -> launchApkInstaller(pendingUpdateApkFile));
            }
        }

        @JavascriptInterface
        public void startVoiceToEnglish(String reqId) {
            launchNativeVoiceRecognizer(reqId);
        }

        @JavascriptInterface
        public String getDeviceSimNumbersJson() {
            return readDeviceSimNumbersJsonInternal();
        }

        @JavascriptInterface
        public void requestSimPhoneDetection() {
            // Play Protect Clean: avoid requesting READ_PHONE_NUMBERS / READ_PHONE_STATE on sideloaded builds
            deliverSimNumbersToWeb("[]");
        }

        @JavascriptInterface
        public void saveSession(String apiUrl, String token, String role, String flatNo, String userName) {
            SessionStore.saveSession(MainActivity.this, apiUrl, token, role, flatNo, userName);
            String tok = SessionStore.getFcmToken(MainActivity.this);
            if (!tok.isEmpty()) {
                ApiHelper.registerPushDeviceAsync(MainActivity.this, tok);
            } else {
                fetchFirebaseToken();
            }
        }

        @JavascriptInterface
        public void saveSessionFull(String apiUrl, String token, String userJson, String expiresAtMsStr) {
            long expMs = 0L;
            try { expMs = Long.parseLong(expiresAtMsStr != null ? expiresAtMsStr.trim() : "0"); } catch (Exception ignored) {}
            SessionStore.saveSessionFull(MainActivity.this, apiUrl, token, userJson, expMs);
            try { CookieManager.getInstance().flush(); } catch (Exception ignored) {}
            String tok = SessionStore.getFcmToken(MainActivity.this);
            if (!tok.isEmpty()) {
                ApiHelper.registerPushDeviceAsync(MainActivity.this, tok);
            } else {
                fetchFirebaseToken();
            }
        }

        @JavascriptInterface
        public String getSavedSessionJson() {
            return SessionStore.getSavedSessionJson(MainActivity.this);
        }

        @JavascriptInterface
        public void saveAppBranding(String appName, String appLogoUrl) {
            SessionStore.saveAppBranding(MainActivity.this, appName, appLogoUrl);
            runOnUiThread(() -> {
                try {
                    String cleanName = SessionStore.getAppName(MainActivity.this);
                    setTitle(cleanName);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        setTaskDescription(new android.app.ActivityManager.TaskDescription(cleanName));
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void setScreenshotAllowed(boolean allowed) {
            SessionStore.setScreenshotAllowed(MainActivity.this, allowed);
            runOnUiThread(() -> applyScreenshotProtection(allowed));
        }

        @JavascriptInterface
        public void clearSession() {
            SessionStore.setScreenshotAllowed(MainActivity.this, false);
            SessionStore.clearSession(MainActivity.this);
            VisitorRingManager.stopRinging();
            runOnUiThread(() -> applyScreenshotProtection(false));
        }

        @JavascriptInterface
        public String getFcmToken() {
            return SessionStore.getFcmToken(MainActivity.this);
        }

        @JavascriptInterface
        public void stopRinging() {
            VisitorRingManager.stopRinging();
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> {
                requestRequiredPermissions();
                fetchFirebaseToken();
            });
        }

        @JavascriptInterface
        public void saveBase64File(String fileName, String mimeType, String base64Data) {
            saveFileToDownloads(fileName, mimeType, base64Data);
        }

        @JavascriptInterface
        public String saveChatBackupFile(String fileName, String mimeType, String base64Data) {
            return saveFileToChatBackupFolderInternal(fileName, mimeType, base64Data);
        }

        @JavascriptInterface
        public void printHtmlAsPdf(String htmlContent, String jobName) {
            launchNativePdfPrint(htmlContent, jobName);
        }

        @JavascriptInterface
        public void speakText(String text, float rate) {
            runOnUiThread(() -> {
                if (nativeTts != null && nativeTtsReady && text != null && !text.trim().isEmpty()) {
                    try {
                        nativeTts.setSpeechRate(rate > 0.3f && rate < 2.5f ? rate : 1.0f);
                        Bundle params = new Bundle();
                        nativeTts.speak(text, TextToSpeech.QUEUE_FLUSH, params, "HB_" + System.currentTimeMillis());
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void setAudioSpeakerMode(boolean useLoudSpeaker) {
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                    if (am == null) return;
                    am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        int desiredType = useLoudSpeaker
                            ? AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
                            : AudioDeviceInfo.TYPE_BUILTIN_EARPIECE;
                        List<AudioDeviceInfo> devices = am.getAvailableCommunicationDevices();
                        AudioDeviceInfo matched = null;
                        if (devices != null) {
                            for (AudioDeviceInfo dev : devices) {
                                if (dev.getType() == desiredType) {
                                    matched = dev;
                                    break;
                                }
                            }
                        }
                        if (matched != null) {
                            am.setCommunicationDevice(matched);
                        }
                    }
                    am.setSpeakerphoneOn(useLoudSpeaker);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void resetAudioMode() {
            runOnUiThread(() -> resetAndroidAudioRouting());
        }

        @JavascriptInterface
        public void setKeepScreenOn(boolean keepOn) {
            runOnUiThread(() -> {
                try {
                    if (keepOn) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void stopSpeech() {
            runOnUiThread(() -> {
                if (nativeTts != null) {
                    try { nativeTts.stop(); } catch (Exception ignored) {}
                }
            });
        }


        @JavascriptInterface
        public void copyText(String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null && text != null) {
                        cm.setPrimaryClip(ClipData.newPlainText("SOCITIES by Dixit", text));
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public String readClipboard() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip()) {
                    ClipData clip = cm.getPrimaryClip();
                    if (clip != null && clip.getItemCount() > 0) {
                        CharSequence cs = clip.getItemAt(0).coerceToText(MainActivity.this);
                        return cs != null ? cs.toString() : "";
                    }
                }
            } catch (Exception ignored) {}
            return "";
        }

        @JavascriptInterface
        public void startSmsOtpListener() {
            startSmsUserConsentListener();
        }

        @JavascriptInterface
        public void showNativeAlert(String notifId, String title, String body, String type, String senderName) {
            runOnUiThread(() -> {
                try {
                    GvhFirebaseMessagingService.postWhatsAppStyleNotification(
                        MainActivity.this, notifId, title, body, type, senderName, ""
                    );
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void requestNativeLocation(String reqId) {
            fetchNativeAndroidLocation(reqId);
        }

        @JavascriptInterface
        public boolean isBiometricAvailable() {
            return checkDeviceBiometricAvailable();
        }

        @JavascriptInterface
        public void authenticateBiometric(String title, String subtitle, String reqId) {
            runNativeBiometricPrompt(title, subtitle, reqId);
        }

        @JavascriptInterface
        public void stopSmsOtpListener() {
            runOnUiThread(() -> unregisterSmsConsentReceiver());
        }

        @JavascriptInterface
        public void openDialer(String phoneNumber) {
            runOnUiThread(() -> {
                try {
                    String digits = phoneNumber == null ? "" : phoneNumber.replaceAll("[^0-9+]", "");
                    if (!digits.isEmpty()) {
                        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        if (cm != null) {
                            cm.setPrimaryClip(ClipData.newPlainText("Contact Number", digits));
                        }
                        Toast.makeText(getApplicationContext(), "📋 Copied " + digits + " — Opening Dialer...", Toast.LENGTH_SHORT).show();
                        Intent dial = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + digits));
                        startActivity(dial);
                    }
                } catch (Exception e) {
                    Toast.makeText(getApplicationContext(), "Unable to open dialer: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }
    }
}

# Golden Valley Heights — Native Android App (Locked-Screen Ringing) & Web Download Prompt Guide

This package includes:
- `Code.gs` — Updated backend (`2026.12.13-v6-native-ring`) that sends **data-only HIGH-priority FCM payloads** to native Android app devices so locked phones wake up and ring continuously like an incoming call.
- `web/` — Updated web portal (`index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.json`) with an automatic **Mobile App Download Prompt Banner** on Android & iOS browsers and full native bridge sync.
- `android-app/` — Complete lightweight native Android project (`com.gvhrws.societyportal`, ~5 MB APK) with full locked-screen ringing (`IncomingVisitorActivity`), rear-camera capture for Securities, and direct Approve/Reject from the lock screen.
- `.github/workflows/build-android-apk.yml` — Free cloud APK builder on GitHub Actions (no Android Studio needed on your PC).

---

## Step 1 — Update & Redeploy `Code.gs` (1 Minute)
1. Open your Google Sheet → **Extensions → Apps Script**, paste the new `Code.gs` from this ZIP, and press **`Ctrl + S`**.
2. Click **Deploy → Manage deployments → ✏️ Edit** on your active `...DBHWNkfq/exec` deployment → **Version: New version → Deploy**.
3. Open your `/exec` URL in an Incognito tab and confirm it shows `"backendVersion":"2026.12.13-v6-native-ring"`.

## Step 2 — Add Your `FIREBASE_VAPID_KEY` in `web/app.js` (30 Seconds)
1. Open `web/app.js` (your `API_URL`, `FIREBASE_WEB_CONFIG`, and `ANDROID_APK_DOWNLOAD_URL` are already filled in).
2. Paste your **Web Push certificate key** into `FIREBASE_VAPID_KEY` on line 34 and save (`Ctrl + S`).
3. *(Optional for iOS)* Leave `IOS_APP_DOWNLOAD_URL` blank to automatically show the free Safari **Add to Home Screen** install prompt on iPhone/iPad, or paste an Apple App Store / TestFlight link later.

## Step 3 — Download `google-services.json` from Firebase Console (1 Minute)
1. Open [Firebase Console](https://console.firebase.google.com/) → select **`gvh-society`**.
2. Click the gear icon (⚙️) → **Project settings** → scroll to **Your apps** → click **Add app** → choose the **Android** icon.
3. Enter Android package name: **`com.gvhrws.societyportal`**.
4. Enter App nickname: **`GVH Society`** → click **Register app**.
5. Click **Download `google-services.json`** and place it inside **`android-app/app/google-services.json`**.

## Step 4 — Upload to GitHub & Build `GVH-Society.apk` in the Cloud (3 Minutes)
1. Upload these folders/files to your **`socities.github.io`** GitHub repository:
   - `web/` (replacing `index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.json`)
   - `android-app/` (with `android-app/app/google-services.json` inside!)
   - `.github/workflows/build-android-apk.yml`
   *(Never upload `Code.gs` or your Firebase Admin SDK private `.json` key to GitHub.)*
2. In GitHub, click **Actions → Build GVH Society Android APK → Run workflow**.
3. Wait ~3 minutes for the green checkmark. GitHub automatically publishes **`GVH-Society.apk`** to:
   `https://github.com/socities/socities.github.io/releases/latest/download/GVH-Society.apk`

## Step 5 — Install & Test Locked-Screen Ringing on Android
1. Open **`https://socities.github.io/web/`** in Chrome on Android — the dark top banner automatically prompts **⬇️ Download APK**.
2. Install **GVH Society**, allow **Notifications**, **Lock-Screen Full-Screen Alerts** (Android 14+), and **Unrestricted Battery**.
3. Log in as a **Member** or **Tenant** — your phone automatically registers as **`android-native`** in `Push_Devices` (**✓ Lock-Screen Ring ON**).
4. Lock the phone screen completely (even swipe the app closed) and submit a test visitor from **Securities (Gate Entry)** — the locked phone wakes up, displays the visitor photo & details full-screen, rings continuously, and lets the resident tap **✅ APPROVE** or **❌ REJECT**.

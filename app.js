/* ==================== CONFIGURATION ==================== */
const API_URL = "https://script.google.com/macros/s/AKfycbwKDohXiOIzPAIbOfKkdrY920wj5-8P4ICNXSOb1SmLLjeK9cdg0E4bmwM0bZOyX7Tu/exec"; // Deployed Apps Script Web App URL

let CHARTS_READY = false;
let CHARTS_LOADING = false;
const PENDING_APPROVALS = new Set();
let LOCAL_KYSM_DIR_HANDLE = null;
let DEFERRED_PWA_PROMPT = null;
let NOTIF_POLL_TIMER = null;
let SECURITY_POLL_TIMER = null;
let SESSION_WATCH_TIMER = null;
let VISITOR_RING_INTERVAL = null;
let VISITOR_AUDIO_CTX = null;
let ACTIVE_VISITOR_MODAL_REQ = null;
let CAPTURED_VISITOR_PHOTO_B64 = "";
let LAST_GUARD_STATUS_MAP = {};
let FORCE_PW_STATE = null;
let VISITOR_BG_NOTIF_TIMER = null;
let TAB_TITLE_FLASH_TIMER = null;
let ORIGINAL_DOC_TITLE = document.title || "Golden Valley Heights — Society Management Portal";
let LAST_TAB_BADGE_SIG = "";

const SESSION_DURATION_MS = 90 * 24 * 60 * 60 * 1000; // 90 days persistent login

// Mobile App Download Links (Auto-prompted when opened on Android / iOS browsers)
const ANDROID_APK_DOWNLOAD_URL = "https://github.com/socities/web/releases/latest/download/GVH-Society.apk";
let ACTIVE_DOC_PREVIEW_HTML = "";
let ACTIVE_DOC_PREVIEW_TITLE = "GVH_Document";
const TAB_HISTORY = [];
let PENDING_NATIVE_FCM_TOKEN = "";
const IOS_MOBILECONFIG_B64 = "PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPCFET0NUWVBFIHBsaXN0IFBVQkxJQyAiLS8vQXBwbGUvL0RURCBQTElTVCAxLjAvL0VOIiAiaHR0cDovL3d3dy5hcHBsZS5jb20vRFREcy9Qcm9wZXJ0eUxpc3QtMS4wLmR0ZCI+CjxwbGlzdCB2ZXJzaW9uPSIxLjAiPgo8ZGljdD4KICA8a2V5PlBheWxvYWRDb250ZW50PC9rZXk+CiAgPGFycmF5PgogICAgPGRpY3Q+CiAgICAgIDxrZXk+RnVsbFNjcmVlbjwva2V5PgogICAgICA8dHJ1ZS8+CiAgICAgIDxrZXk+SWNvbjwva2V5PgogICAgICA8ZGF0YT5pVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBTFFBQUFDMENBSUFBQUN5cjVGbEFBQUhKMGxFUVZSNDJ1MmQyMDhVVnh6SDUyejJ5ZlFQYU5JRWpFalN4Rll1UzErYWdta2lJRFFWRWVTeVhBcVJsMXJnclkyMkJibG9HdHMzdWZoQzQ2VkNzWXE2TkVVdWt2MExGR2xMWDNqcVcvOEE0M01mN0dXZDJWbDNaODQ1YzJiMjg4MjhzT3p1blBQN2ZlWjNPWE5aVWZMV1J4WkMyUlREQk1oTmNjc1NXQUVCQnlLdElGbVJReEE1RUdrRkZRNEhiQ0FpQndJT1JFR0thR1VSYVFVWjJxMEFCeUt0SUFwU1JNMkJnQU5SY3lDNmxYejErOFRQeGVhSmR5WStObTFJNGxCSnR3bmorRzFpbFNNMVUrOU9uQ3gyT0dEQ1pFckVvWkprUUZpa2NId2hpTFFFQWtlUGRpd2U0bXl2aUp6U0RFZXZSaXdlNUcyRjFtSnp2SUhHRVdXbG11RDQ5ZUpySm45MHNwWFlZSlN0UkZscG41YlozbmVmNTJsb01OTnVvcXkwWC9IMFZ0eW4xNGI3VGJhaFdqamNaZ1VXb1RCbXpMS0VvczE5TXUzcWRocmg3ZWhrdXpzMFN2WW9EcGNPcUlCdTkrSmQ1NHNWazJjSUFDR3lyVGg4VUQ0Y3UrUFpSajhGR1NHenNQeTA0akx1RHZLQ3hLMWlxc09GR0psN1VWRnpPTW5veEowSytPak1tZ3BrMWh6bEI4OUtERVRQeHBkdHIxUk9kWkVGMUVtcHdXT1FFV281TGV6MFF2QTFSell5dWduK0dyYktxZTVzZkVqNFpxWFhrSEoxYW9BU01pS0hESHlmalMvWnc4WjBrcU5hMjFZNW5YUUVqeVgvWDZ2a3ZwV3E2UjZDaG1aVlRmZnNqQzIrR2pxRTc4amhHekRibUtRM1ZHemVGaEYyeGhaTldPZXdJZHlIbndMWnFxYjc1QjZsZmx2Wm5iRWZDT25HeXFkM1lyTERSajlIY0tEQm8xOWk4SWdMcVRjMUNSN29ZRnBINjhNanZ0TEswNjl2WW4zRDVjZEhNWWs1cGZyU0FJRTk4SzM2MG9Dc3pDSjNoWlNjRXFuVlV1QUFEbmM0UUFNMFhELzRkdG1vdDA4Kytlcjd6RDhUbDgvaUJuTWt4VHNTMDRvd3owQUxlbmFVdUR3VXlmREJrMzFRVVVhT01LUjFvMGNvN1pSOU1UK3kwdnk1ZXhzaGtZUElrUU1PMklBTklnZDBBQWR3eUN4SW8yT2V2ZjN2TXY5OGNmMmFudjMrOGVwK2o1Ui9IZzE0b3hNNTl2YS90YjF5WVBCNVVJd2VLZjhpQW5qRVpKMnZEL1k4dFpNTUEwZzE2R0pqcjllUWhwK052ZjByQmliNXZmMHJJV2VEUmJEaVdCeGpFWXd1aGxZV09EUVdwQWdST1lnY0JTK0NTYnJUaER0V1RMYUp0NUhFSSsraDZvcXBIUDk5dWp1dTlPT2tGZElLM1Fwd0FBZHdBTWUvQlNsb2dBYVJBendLaDBOV3UwVXJhN0pOQkN1a2lGYVd0S0t0SU9XVXZUcUhjTXJlN01qaGN4SFQzOGM1SzRzaVczUFFyZEN0VUpCU2tIb29TRUVETkl5SkhLbjBCYmt6Ly9Ndnk3S3MwamNOd3VMbGtGTHBMK1YrYmN1SDMyZ3VTTFZlL1M2ZERKcy96Q0ZEaFZMcEMzcnZXOUVJUnlwOVBxUmVNV2NNcWZSNWJYQkUveEVNRWJ3U1RHanlEaXVrWWF4emhSN3YwTW9XU1J2RUNpbVNLaUlIa1lPYWc1ckRTK1FnY0JBNFNDdlFBUnpBQVJ6QW9hVWdqVGdhZ1Y0SkZ1cVNnOGhCNU1qWnJYQWxXT2pZRUhxOHd3b3BJcTJRVmp3VnBLeVFoZzROenNxaW9DTUhOUWNxNG00bGlsZUNhZXBXU0N1a2xWd0ZLV2lBQnBFRFBJQURPSUFET0dobFVZQ3RMTTgrRDEvY0tOelVnbGFXdEVKYVFiclNDczhFVS9weHVoWFNTa1RoNEpSOUNOSGdwaVlVY09BZ3JVQUhjRGoxNHZvYitiLzV3T0R6NHF3NWlCdkVEU0lIZUFBSGNNaURBelpnZzhnQkhSNEtVaGJCUW9jRzk2MmdvQ01IWjJVUmtZUEk0YWxiNFJFTW9XTkQxeU1ZUEQ4Vy8valZoY3d2Mmg0ZEt2Ulo3Y2h6M01pOWJZOE9aYjcvK05VRmJ5Nk9TL1VhQUppWlZqejZCVGlBQXppQUk5aFc5dkhvSUg0TFhCSzlFQk0rVkQ5encxRVU1eEtlazlTc0ZHRGsrcGtibnYzcjUyZThDdjY1cUdUemlsS3JtZkFiZ0tySGtHeGUwZkFEWGk4MzhYN1ZQVDlqM1JyNXhJSHF6ZHh2UUxKa00zVSs3aWkwNXZBVk9lcG5icjBPVmFSenljTkd4aTAvenZXZlZvUUQzbjdnQ0FTT3JaRitpVG5Gc2tSTVdNTG4xakJ6MnpHaS8vK0xBMVdpSVhLWXVtSG10ay9QeGlRRURnY0FteU85QkE3TmdXTnpwRmRxMUxBc1lVbEpLNkpoZHRIT3gzQXZkR2lqWTNQWVRrYkQ3S0ovdDhaVitrOVlsdFV3dTRRUEErTEc5eUtZckxFNElkZ2NUdUlpRFhMYVdkWUJLVDZvWHBVNDBJM2hidHNyamJNLzRqOTFVbXB3T1RYSGYxdmo3SEsyMFFzMkZWczJNcFlsZm45TXdhQ2RkSGZoU0FWa2RPVzNMT1lIRHRuRGJweTdrNDJQVGh3cWNkc1k3blFhdVhIdWp0eTlpTnJFTHlweTRmcG5IYzRYVDh6OVJKVVFJdHVLMnNTYXNqbWN5ZnI2aWJtN09EZ1VKbFY0MzRyYmlOMW1pRXc3MkVSdDRwSGlLYlc3MDNNUGw1dHNRMUdiV05jeXZUYjM2YTNnZmpQdEp1cHExdlhNODlHNXR0eHZhSnFIRXJOc0plcHFOalRPK1hTZTcyeWF2MTk4UUJobkhGRlhzNm5kQ3EzRUJtOXFtbitnYzNlaXJtWXJvQVBsRk00dUJJdUgrbmNhR0J3Z1lqSVcvOEJ4ck9heENTWllPOWNDQjVscW5rOEZQZ1p4N0wxdEEwMno5dW5Kb3FQaDJxcHBReklVRG1TQzRsem1pWUFERlE0SHQ1WWdOL0UwUVpRanJmQmtCRVROZ1VncmlJSVVrVllRY0NCRHV4V01nSWdjaUlJVTBjb2kwZ29DRG1Sa3pjRzVGZVNpdndFUk1uWVNUcnFhZkFBQUFBQkpSVTVFcmtKZ2dnPT08L2RhdGE+CiAgICAgIDxrZXk+SWdub3JlTWFuaWZlc3RTY29wZTwva2V5PgogICAgICA8ZmFsc2UvPgogICAgICA8a2V5PklzUmVtb3ZhYmxlPC9rZXk+CiAgICAgIDx0cnVlLz4KICAgICAgPGtleT5MYWJlbDwva2V5PgogICAgICA8c3RyaW5nPkRpeGl0IFNvY2lldHk8L3N0cmluZz4KICAgICAgPGtleT5QYXlsb2FkRGVzY3JpcHRpb248L2tleT4KICAgICAgPHN0cmluZz5JbnN0YWxscyBEaXhpdCBTb2NpZXR5IEFwcCAoRnVsbC1TY3JlZW4gaVBob25lIEFwcCkgZGlyZWN0bHkgdG8geW91ciBIb21lIFNjcmVlbi48L3N0cmluZz4KICAgICAgPGtleT5QYXlsb2FkRGlzcGxheU5hbWU8L2tleT4KICAgICAgPHN0cmluZz5EaXhpdCBTb2NpZXR5IEFwcDwvc3RyaW5nPgogICAgICA8a2V5PlBheWxvYWRJZGVudGlmaWVyPC9rZXk+CiAgICAgIDxzdHJpbmc+Y29tLmd2aHJ3cy5zb2NpZXR5cG9ydGFsLndlYmNsaXA8L3N0cmluZz4KICAgICAgPGtleT5QYXlsb2FkVHlwZTwva2V5PgogICAgICA8c3RyaW5nPmNvbS5hcHBsZS53ZWJDbGlwLm1hbmFnZWQ8L3N0cmluZz4KICAgICAgPGtleT5QYXlsb2FkVVVJRDwva2V5PgogICAgICA8c3RyaW5nPkQxWDE3QTAxLTlCNEMtNEYyQS04RTU1LTIwMjYxMjE2MDAwMTwvc3RyaW5nPgogICAgICA8a2V5PlBheWxvYWRWZXJzaW9uPC9rZXk+CiAgICAgIDxpbnRlZ2VyPjE8L2ludGVnZXI+CiAgICAgIDxrZXk+UHJlY29tcG9zZWQ8L2tleT4KICAgICAgPHRydWUvPgogICAgICA8a2V5PlVSTDwva2V5PgogICAgICA8c3RyaW5nPmh0dHBzOi8vc29jaXRpZXMuZ2l0aHViLmlvL3dlYi88L3N0cmluZz4KICAgIDwvZGljdD4KICA8L2FycmF5PgogIDxrZXk+UGF5bG9hZERlc2NyaXB0aW9uPC9rZXk+CiAgPHN0cmluZz5PZmZpY2lhbCBpUGhvbmUgLyBpUGFkIEFwcCBQcm9maWxlIGZvciBEaXhpdCBTb2NpZXR5IEFwcCAoYnkgRGl4aXQgU29mdHdhcmVzIC0gS2FwaWwgRGl4aXQpLjwvc3RyaW5nPgogIDxrZXk+UGF5bG9hZERpc3BsYXlOYW1lPC9rZXk+CiAgPHN0cmluZz5EaXhpdCBTb2NpZXR5IEFwcCAoaU9TKTwvc3RyaW5nPgogIDxrZXk+UGF5bG9hZElkZW50aWZpZXI8L2tleT4KICA8c3RyaW5nPmNvbS5ndmhyd3Muc29jaWV0eXBvcnRhbC5pb3Nwcm9maWxlPC9zdHJpbmc+CiAgPGtleT5QYXlsb2FkT3JnYW5pemF0aW9uPC9rZXk+CiAgPHN0cmluZz5EaXhpdCBTb2Z0d2FyZXMgLSBLYXBpbCBEaXhpdDwvc3RyaW5nPgogIDxrZXk+UGF5bG9hZFJlbW92YWxEaXNhbGxvd2VkPC9rZXk+CiAgPGZhbHNlLz4KICA8a2V5PlBheWxvYWRUeXBlPC9rZXk+CiAgPHN0cmluZz5Db25maWd1cmF0aW9uPC9zdHJpbmc+CiAgPGtleT5QYXlsb2FkVVVJRDwva2V5PgogIDxzdHJpbmc+RDFYMTdBMDAtOUI0Qy00RjJBLThFNTUtMjAyNjEyMTYwMDAwPC9zdHJpbmc+CiAgPGtleT5QYXlsb2FkVmVyc2lvbjwva2V5PgogIDxpbnRlZ2VyPjE8L2ludGVnZXI+CjwvZGljdD4KPC9wbGlzdD4K";
const IOS_PROFILE_DOWNLOAD_URL = "./Dixit-Society-iOS.mobileconfig";
const IOS_APP_DOWNLOAD_URL = ""; // Optional: paste Apple App Store / TestFlight / signed .ipa OTA link

// Firebase Web App config (Firebase Console -> Project Settings -> Web App)
const FIREBASE_WEB_CONFIG = {
  apiKey: "AIzaSyC7-TCYLbD2cL7ZUknmg4F5--TV-laYBTk",
  authDomain: "gvh-society.firebaseapp.com",
  projectId: "gvh-society",
  storageBucket: "gvh-society.firebasestorage.app",
  messagingSenderId: "30756769888",
  appId: "1:30756769888:web:d29b3a6b7226166678b305"
};
// PASTE your Web Push Certificate Key Pair here (Firebase Console -> Project Settings -> Cloud Messaging -> Web Push certificates)
const FIREBASE_VAPID_KEY = "BKYUhTGpCdV2YdmF8e9DpKoqC76vBBxeYqO5k1WxiINx-0o341rnvU1nz7uJEppano-6SDfAdqAQGsJPGPMyzVI";

function initGoogleCharts() {
  if (CHARTS_READY || CHARTS_LOADING || typeof google === "undefined" || !google.charts) return;
  CHARTS_LOADING = true;
  google.charts.load("current", { packages: ["corechart"] });
  google.charts.setOnLoadCallback(() => {
    CHARTS_READY = true;
    CHARTS_LOADING = false;
    if (STATE.dashData && STATE.activeTab === "overview") drawDashboardCharts();
  });
}
initGoogleCharts();

function loadPersistentAuth() {
  try {
    const tok = localStorage.getItem("gvh_token") || sessionStorage.getItem("soc_token") || "";
    const usrRaw = localStorage.getItem("gvh_user") || sessionStorage.getItem("soc_user") || "null";
    const expRaw = localStorage.getItem("gvh_expires_at") || "";
    if (!tok || !usrRaw || usrRaw === "null") return { token: "", user: null, expiresAt: 0 };
    const expMs = Number(expRaw) || (Date.parse(expRaw) || 0);
    if (expMs && Date.now() >= expMs) {
      localStorage.removeItem("gvh_token");
      localStorage.removeItem("gvh_user");
      localStorage.removeItem("gvh_expires_at");
      sessionStorage.removeItem("soc_token");
      sessionStorage.removeItem("soc_user");
      return { token: "", user: null, expiresAt: 0, expiredOnBoot: true };
    }
    return { token: tok, user: JSON.parse(usrRaw), expiresAt: expMs };
  } catch (e) {
    return { token: "", user: null, expiresAt: 0 };
  }
}

const BOOT_AUTH = loadPersistentAuth();

let STATE = {
  token: BOOT_AUTH.token,
  user: BOOT_AUTH.user,
  sessionExpiresAt: BOOT_AUTH.expiresAt,
  sessionExpiredOnBoot: Boolean(BOOT_AUTH.expiredOnBoot),
  publicData: null,
  dashData: null,
  activeTab: "overview",
  justLoggedIn: false,
  loginPendency: null,
  dashPromise: null,
  prevPendMonths: new Set(),
  editingPendency: null,
  kysmPage: 1,
  kysmDraft: null,
  allSheetsData: null,
  selectedSheetName: ""
};

/* ==================== HELPERS ==================== */
const $ = id => document.getElementById(id);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function enforce10Digits(el) {
  el.value = String(el.value || "").replace(/\D/g, "").slice(0, 10);
  const len = el.value.length;
  const errEl = document.getElementById(el.id + "_err");
  if (len > 0 && len < 10) {
    el.style.borderColor = "#dc2626";
    if (errEl) errEl.textContent = `Enter all 10 digits (${len}/10 entered)`;
  } else {
    el.style.borderColor = len === 10 ? "#16a34a" : "";
    if (errEl) errEl.textContent = "";
  }
}

function formatYMShort(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || "").trim());
  if (!m) return String(ym || "");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

function formatMonthRanges(monthsArr) {
  const valid = [...new Set(
    (monthsArr || []).map(m => String(m || "").trim()).filter(m => /^\d{4}-\d{2}$/.test(m))
  )].sort();
  if (!valid.length) return [];
  const toIdx = ym => {
    const [y, m] = ym.split("-").map(Number);
    return y * 12 + (m - 1);
  };
  const ranges = [];
  let start = valid[0], prev = valid[0];
  for (let i = 1; i < valid.length; i++) {
    const cur = valid[i];
    if (toIdx(cur) === toIdx(prev) + 1) {
      prev = cur;
    } else {
      ranges.push(start === prev ? formatYMShort(start) : `${formatYMShort(start)} to ${formatYMShort(prev)}`);
      start = cur;
      prev = cur;
    }
  }
  ranges.push(start === prev ? formatYMShort(start) : `${formatYMShort(start)} to ${formatYMShort(prev)}`);
  return ranges;
}

function sanitizeExcelCell(v) {
  const s = String(v ?? "");
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function showApiBanner(msg) {
  const el = $("apiErrorBanner");
  if (!el) return;
  if (!msg) { el.classList.add("hidden"); el.innerHTML = ""; return; }
  el.innerHTML = `<strong>⚠️ Connection Notice:</strong> ${msg}`;
  el.classList.remove("hidden");
}

async function apiCall(payload) {
  if (!API_URL || API_URL.includes("YOUR_APPS_SCRIPT_WEB_APP_URL")) {
    showApiBanner('Set your deployed Apps Script Web App URL in <code>app.js</code> (line 2) and refresh.');
    return { ok: false, error: "API_URL is not configured in app.js." };
  }
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, token: payload.token || STATE.token })
    });
    const text = await res.text();
    try {
      const json = JSON.parse(text);
      showApiBanner("");
      if (json && json.ok === false && STATE.token && payload.action !== "login" && payload.action !== "logout" && payload.action !== "getPublicData") {
        const errStr = String(json.error || "").toLowerCase();
        if (errStr.includes("session") && (errStr.includes("expired") || errStr.includes("invalid") || errStr.includes("unauthorized") || errStr.includes("log in"))) {
          if (!window._GVH_FORCE_LOGOUT_RUNNING) {
            window._GVH_FORCE_LOGOUT_RUNNING = true;
            setTimeout(() => {
              window._GVH_FORCE_LOGOUT_RUNNING = false;
              logout("🔒 You have been logged out from this device (by Admin or session expiry). Please log in again.");
            }, 80);
          }
        }
      }
      return json;
    } catch (e) {
      showApiBanner("Backend returned HTML instead of JSON. Redeploy as New version with Access = Anyone.");
      return { ok: false, error: "Invalid JSON response from Apps Script." };
    }
  } catch (err) {
    showApiBanner("Could not reach Apps Script API: " + esc(err.message));
    return { ok: false, error: err.message };
  }
}

function readRawFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => resolve(r.result);
    r.readAsDataURL(file);
  });
}

function fileToBase64(file, maxW = 900, q0 = 0.72) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = ev => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const sc = Math.min(1, maxW / img.width);
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * sc);
        c.height = Math.round(img.height * sc);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        let q = q0;
        let url = c.toDataURL("image/jpeg", q);
        while (url.length > 45000 && q > 0.25) {
          q -= 0.1;
          url = c.toDataURL("image/jpeg", q);
        }
        resolve(url);
      };
      img.src = ev.target.result;
    };
    r.readAsDataURL(file);
  });
}

/* ==================== INDIA STATES, CITIES & PIN CODE AUTO-FILL ==================== */
const INDIA_STATES_CITIES = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati", "Kurnool", "Rajahmundry"],
  "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Pasighat", "Tawang"],
  "Assam": ["Guwahati", "Silchar", "Dibrugarh", "Jorhat", "Tezpur"],
  "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga", "Purnia"],
  "Chhattisgarh": ["Raipur", "Bhilai", "Bilaspur", "Korba", "Durg"],
  "Delhi": ["New Delhi", "Delhi", "Dwarka", "Rohini", "Saket"],
  "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar", "Gandhinagar", "Jamnagar"],
  "Haryana": ["Gurugram", "Faridabad", "Panipat", "Ambala", "Hisar", "Rohtak", "Karnal", "Panchkula"],
  "Himachal Pradesh": ["Shimla", "Dharamshala", "Manali", "Solan", "Mandi"],
  "Jammu and Kashmir": ["Srinagar", "Jammu", "Anantnag", "Udhampur"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Hazaribagh"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi", "Kalaburagi"],
  "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam", "Kannur"],
  "Ladakh": ["Leh", "Kargil"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Rewa"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik", "Aurangabad", "Solapur", "Kolhapur"],
  "Manipur": ["Imphal", "Thoubal", "Churachandpur"],
  "Meghalaya": ["Shillong", "Tura", "Jowai"],
  "Mizoram": ["Aizawl", "Lunglei", "Champhai"],
  "Nagaland": ["Kohima", "Dimapur", "Mokokchung"],
  "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Puri", "Sambalpur"],
  "Puducherry": ["Puducherry", "Karaikal"],
  "Punjab": ["Chandigarh", "Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda", "Mohali"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner", "Alwar", "Bhilwara", "Sikar", "Bharatpur", "Sri Ganganagar", "Pali"],
  "Sikkim": ["Gangtok", "Namchi"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Vellore", "Erode"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam"],
  "Tripura": ["Agartala", "Udaipur"],
  "Uttar Pradesh": ["Lucknow", "Noida", "Ghaziabad", "Kanpur", "Agra", "Varanasi", "Prayagraj", "Meerut", "Bareilly", "Aligarh", "Gorakhpur", "Mathura"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Roorkee", "Haldwani", "Nainital", "Rishikesh"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Siliguri", "Asansol", "Kharagpur"],
  "Chandigarh": ["Chandigarh"],
  "Andaman and Nicobar Islands": ["Port Blair"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Daman", "Silvassa"],
  "Lakshadweep": ["Kavaratti"]
};

const ALL_INDIA_CITIES = [...new Set(Object.values(INDIA_STATES_CITIES).flat())].sort();

function populateKysmCityDropdown(selectedState, selectedCity = "") {
  const citySel = $("kyCity");
  if (!citySel) return;
  let cities = selectedState && INDIA_STATES_CITIES[selectedState]
    ? [...INDIA_STATES_CITIES[selectedState]]
    : [...ALL_INDIA_CITIES];

  if (selectedCity && !cities.some(c => c.toLowerCase() === selectedCity.toLowerCase())) {
    cities.unshift(selectedCity);
  }
  citySel.innerHTML = `<option value="">-- Select City --</option>` +
    cities.map(c => `<option value="${esc(c)}" ${c.toLowerCase() === String(selectedCity).toLowerCase() ? "selected" : ""}>${esc(c)}</option>`).join("");
}

function onKysmStateChange() {
  const st = $("kyState")?.value || "";
  populateKysmCityDropdown(st, "");
}

async function onKysmPinInput(el) {
  el.value = String(el.value || "").replace(/\D/g, "").slice(0, 6);
  const pin = el.value;
  const hint = $("kyPinHint");
  if (pin.length < 6) {
    if (hint) hint.textContent = "";
    return;
  }
  if (hint) hint.textContent = "⏳ Looking up PIN code...";
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    const data = await res.json();
    const po = data?.[0]?.PostOffice?.[0];
    if (!po) {
      if (hint) hint.textContent = "PIN code not found — select State & City manually.";
      return;
    }
    const rawState = String(po.State || "").trim();
    const city = String(po.District || po.Block || po.Name || "").trim();
    const matchedState = Object.keys(INDIA_STATES_CITIES).find(s => s.toLowerCase() === rawState.toLowerCase()) || rawState;

    const stateSel = $("kyState");
    if (stateSel) {
      if (![...stateSel.options].some(o => o.value === matchedState)) {
        stateSel.add(new Option(matchedState, matchedState));
      }
      stateSel.value = matchedState;
    }
    populateKysmCityDropdown(matchedState, city);
    if (hint) hint.textContent = `✓ Auto-filled: ${city}, ${matchedState}`;
  } catch (err) {
    if (hint) hint.textContent = "Could not lookup PIN — select State & City manually.";
  }
}

/* ==================== BOOTSTRAP ==================== */
async function init() {
  const cachedPub = localStorage.getItem("gvh_public_cache");
  if (cachedPub) {
    try {
      const p = JSON.parse(cachedPub);
      if (p && ((Number(p.flatCount || 0) > 0) || (Array.isArray(p.committee) && p.committee.length > 0))) {
        STATE.publicData = p;
        applySiteSettings(p.settings);
        renderCommittee(p.committee, p.flatCount);
      } else {
        localStorage.removeItem("gvh_public_cache");
      }
    } catch (e) {
      localStorage.removeItem("gvh_public_cache");
    }
  }

  syncSecuritiesLoginOption();
  initMobileAppDownloadPrompt();

  if (STATE.sessionExpiredOnBoot) {
    STATE.sessionExpiredOnBoot = false;
    setTimeout(() => alert("Your 90-day login session has expired. Please log in again."), 300);
  }

  try {
    const bootParams = new URLSearchParams(window.location.search);
    const scannedQr = String(bootParams.get("vehQr") || "").trim();
    const skipIntent = bootParams.get("noApp") === "1";
    if (scannedQr) {
      sessionStorage.setItem("gvh_pending_veh_qr", scannedQr);
      const isAndroidExtBrowser = /android/i.test(navigator.userAgent || "") && !isInsideNativeMobileApp() && !skipIntent;
      if (isAndroidExtBrowser && !sessionStorage.getItem("gvh_qr_intent_tried_" + scannedQr)) {
        sessionStorage.setItem("gvh_qr_intent_tried_" + scannedQr, "1");
        const fallbackUrl = `${window.location.origin}${window.location.pathname}?vehQr=${encodeURIComponent(scannedQr)}&noApp=1`;
        const intentUri = `intent://socities.github.io/web/?vehQr=${encodeURIComponent(scannedQr)}#Intent;scheme=https;package=com.gvhrws.societyportal;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`;
        window.location.href = intentUri;
      }
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  } catch (e) {}

  const isReturningUser = Boolean(STATE.token && STATE.user);
  const pubPromise = apiCall({ action: "getPublicData" }).then(pubRes => {
    if (pubRes && pubRes.ok) {
      const hasLiveData = Number(pubRes.flatCount || 0) > 0 || (Array.isArray(pubRes.committee) && pubRes.committee.length > 0);
      STATE.publicData = pubRes;
      if (hasLiveData) {
        try { localStorage.setItem("gvh_public_cache", JSON.stringify(pubRes)); } catch (e) {}
      } else {
        try { localStorage.removeItem("gvh_public_cache"); } catch (e) {}
        showApiBanner("Connected to Apps Script, but 0 Flats / Committee rows were returned. Verify Code.gs is deployed from your main populated Google Sheet (not an empty copy) and click Refresh.");
      }
      applySiteSettings(pubRes.settings);
      renderCommittee(pubRes.committee, pubRes.flatCount);
      syncSecuritiesLoginOption();
      if ($("authModal") && !$("authModal").classList.contains("hidden")) {
        onLoginRoleChange();
      }
      if ($("forgotPwdModal") && !$("forgotPwdModal").classList.contains("hidden")) {
        onForgotRoleChange();
      }
    }
    return pubRes;
  });

  if (isReturningUser) {
    await enterPortal();
    return;
  }
  await pubPromise;
  const pendingQrOnLanding = sessionStorage.getItem("gvh_pending_veh_qr") || "";
  if (pendingQrOnLanding) {
    openAuthModal("login");
  }
}

function syncSecuritiesLoginOption() {
  const sel = $("loginRole");
  if (!sel) return;
  const enabled = STATE.publicData ? Boolean(STATE.publicData.securitiesEnabled ?? true) : true;
  const opt = $("loginRoleSecuritiesOpt");
  if (opt) {
    opt.hidden = !enabled;
    opt.disabled = !enabled;
  }
  if (!enabled && sel.value === "Securities") {
    sel.value = "Member";
    onLoginRoleChange();
  }
}


/* ==================== DYNAMIC MULTI-SOCIETY BRANDING & ATTACHMENT HELPERS ==================== */
function getSocietyBrand() {
  const s = STATE.publicData?.settings || {};
  const siteTitle = String(s.siteTitle || "").trim() || "GOLDEN VALLEY HEIGHTS";
  const headerSubtitle = String(s.headerSubtitle || "").trim() || "Residential Welfare Society";
  const footerAddress = String(s.footerAddress || "").trim() || "Plot No 101-103, Rodu Ram Nagar, Patrakar Colony, Mansarovar, Jaipur, Rajasthan. 302020";
  const footerEmail = String(s.footerEmail || "").trim() || "Email at: gvhrw.society.jpr@gmail.com";
  const footerReg = String(s.footerReg || "").trim() || "Society Registration Number: COOP/2024/JAIPUR/500098";
  const rawShort = String(s.societyShortCode || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").toUpperCase();
  const autoShort = siteTitle.split(/\s+/).filter(Boolean).map(w => w[0]).join("").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "SOC";
  const shortCode = rawShort || (siteTitle.toUpperCase() === "GOLDEN VALLEY HEIGHTS" ? "GVHRWS" : autoShort);
  const fullName = headerSubtitle && !siteTitle.toLowerCase().includes(headerSubtitle.toLowerCase())
    ? `${siteTitle} ${headerSubtitle}`
    : siteTitle;
  const rulesBookletRef = String(s.rulesBookletRef || "").trim() || (shortCode === "GVHRWS" ? "GVHS/2024-25/INFO-L/003" : `${shortCode}/RULES/001`);
  const useImageHeaderFooter = String(s.useImageHeaderFooter ?? "true").trim().toLowerCase() !== "false";
  const primaryColor = String(s.primaryColor || "#b45309").trim();
  const headerBgColor = String(s.headerBgColor || "#ffffff").trim();
  const headerTextColor = String(s.headerTextColor || "#0f172a").trim();
  const footerBgColor = String(s.footerBgColor || "#f8fafc").trim();
  const footerTextColor = String(s.footerTextColor || "#111827").trim();
  const logoDataUrl = String(s.logoDataUrl || "").trim();
  const headerImageDataUrl = String(s.headerImageDataUrl || "").trim();
  const footerImageDataUrl = String(s.footerImageDataUrl || "").trim();
  return {
    siteTitle, headerSubtitle, fullName, shortCode,
    footerAddress, footerEmail, footerReg, rulesBookletRef,
    useImageHeaderFooter, primaryColor,
    headerBgColor, headerTextColor, footerBgColor, footerTextColor,
    logoDataUrl, headerImageDataUrl, footerImageDataUrl
  };
}

function buildPdfBrandHeaderHtml(brand, extraRightHtml = "") {
  const b = brand || getSocietyBrand();
  const base = window.location.href.replace(/[^/]*$/, "");
  const resU = (u, fb) => u ? (u.startsWith("data:") || u.startsWith("http") ? u : base + u) : base + fb;
  const textLogoBlock = `
    <div style="display:flex;align-items:center;justify-content:center;gap:14px;padding:4px 0;">
      ${b.logoDataUrl ? `<img style="height:62px;max-width:90px;object-fit:contain;" src="${b.logoDataUrl}" alt="Logo" />` : ""}
      <div style="text-align:${b.logoDataUrl ? "left" : "center"};">
        <h1 style="color:${esc(b.primaryColor)};font-size:21px;margin:0;letter-spacing:0.02em;">${esc(b.siteTitle)}</h1>
        <p style="font-size:12.5px;font-weight:700;color:${esc(b.headerTextColor)};margin:2px 0 0;">${esc(b.headerSubtitle)}</p>
      </div>
    </div>`;

  if (!b.useImageHeaderFooter) {
    return `<div class="pdf-hdr" style="background:${esc(b.headerBgColor)};border-bottom:3px solid ${esc(b.primaryColor)};padding:12px 18px;text-align:center;">
      ${textLogoBlock}${extraRightHtml}
    </div>`;
  }
  const hImg = resU(b.headerImageDataUrl, "Head.jpg");
  return `<div class="pdf-hdr" style="background:${esc(b.headerBgColor)};border-bottom:3px solid ${esc(b.primaryColor)};padding:12px 18px;text-align:center;">
    <img class="b h-ban" src="${hImg}" onerror="if(!this.dataset.t){this.dataset.t=1;this.src='${base}Header.jpg';}else{this.style.display='none';this.nextElementSibling.style.display='block';}" />
    <div style="display:none;">${textLogoBlock}</div>
    ${extraRightHtml}
  </div>`;
}

function buildPdfBrandFooterHtml(brand, extraBottomHtml = "") {
  const b = brand || getSocietyBrand();
  const base = window.location.href.replace(/[^/]*$/, "");
  const resU = (u, fb) => u ? (u.startsWith("data:") || u.startsWith("http") ? u : base + u) : base + fb;
  const textFooterBlock = `
    <div style="font-size:10.5px;line-height:1.45;color:${esc(b.footerTextColor)};">
      <div>${esc(b.footerAddress)}</div>
      <div>${esc(b.footerEmail)}${b.footerReg ? ` &nbsp;|&nbsp; ${esc(b.footerReg)}` : ""}</div>
    </div>`;

  const sigLine = `<div style="font-size:9.5px;color:#475569;margin-top:4px;">Dixit Society App &bull; Dixit Softwares - Kapil Dixit</div>`;
  if (!b.useImageHeaderFooter) {
    return `<div class="pdf-ftr" style="background:${esc(b.footerBgColor)};border-top:2px solid #0f172a;padding:10px 18px;text-align:center;">
      ${textFooterBlock}${sigLine}${extraBottomHtml}
    </div>`;
  }
  const fImg = resU(b.footerImageDataUrl, "Foot.jpg");
  return `<div class="pdf-ftr" style="background:${esc(b.footerBgColor)};border-top:2px solid #0f172a;padding:10px 18px;text-align:center;">
    <img class="f-ban" src="${fImg}" onerror="if(!this.dataset.t){this.dataset.t=1;this.src='${base}Footer.jpg';}else{this.style.display='none';this.nextElementSibling.style.display='block';}" />
    <div style="display:none;">${textFooterBlock}</div>
    ${sigLine}${extraBottomHtml}
  </div>`;
}

function extractDriveFileIdClient(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  let m = u.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  m = u.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  m = u.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  return "";
}

function getRecordAttachmentMeta(rec) {
  const url = String(rec?.["Attachment URL"] || rec?.attachmentUrl || "").trim();
  const name = String(rec?.["Attachment Name"] || rec?.attachmentName || "").trim();
  if (!url || !url.startsWith("http")) return null;
  const isPdf = /\.pdf$/i.test(name) || /\.pdf($|\?)/i.test(url);
  const fileId = extractDriveFileIdClient(url);
  const thumbUrl = (!isPdf && fileId)
    ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`
    : (!isPdf ? url : "");
  return { url, name: name || "Attached Document", isPdf, fileId, thumbUrl };
}

function buildPdfAttachmentSectionHtml(attMeta) {
  if (!attMeta || !attMeta.url) return "";
  if (attMeta.isPdf) {
    return `
      <div style="margin-top:16px;padding:12px 14px;border:1.5px solid #f59e0b;background:#fffbeb;border-radius:8px;page-break-inside:avoid;">
        <div style="font-size:12px;font-weight:800;color:#92400e;margin-bottom:4px;">📎 ATTACHED BILL / RECEIPT DOCUMENT (PDF)</div>
        <div style="font-size:12px;font-weight:700;color:#0f172a;">${esc(attMeta.name)}</div>
        <div style="font-size:10.5px;margin-top:4px;word-break:break-all;">
          Link: <a href="${esc(attMeta.url)}" target="_blank" rel="noopener" style="color:#1d4ed8;">${esc(attMeta.url)}</a>
        </div>
      </div>`;
  }
  return `
    <div style="margin-top:16px;padding:12px 14px;border:1.5px solid #cbd5e1;background:#f8fafc;border-radius:8px;text-align:center;page-break-inside:avoid;">
      <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;text-align:left;">📎 ATTACHED PROOF / BILL / RECEIPT: ${esc(attMeta.name)}</div>
      <img src="${esc(attMeta.thumbUrl || attMeta.url)}" alt="${esc(attMeta.name)}" style="max-width:100%;max-height:460px;object-fit:contain;border:1px solid #cbd5e1;border-radius:6px;background:#fff;" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />
      <div style="display:none;padding:10px;background:#fef3c7;border-radius:6px;font-size:11px;font-weight:700;">Preview unavailable offline — Open link below to view image</div>
      <div style="font-size:10px;margin-top:5px;word-break:break-all;color:#475569;">
        <a href="${esc(attMeta.url)}" target="_blank" rel="noopener" style="color:#1d4ed8;">${esc(attMeta.url)}</a>
      </div>
    </div>`;
}

function applySiteSettings(s = {}) {
  const r = document.documentElement.style;
  if (s.fontFamily) r.setProperty("--font-family", s.fontFamily);
  if (s.primaryColor) r.setProperty("--primary", s.primaryColor);
  if (s.textColor) r.setProperty("--text", s.textColor);
  if (s.headerBgColor) r.setProperty("--header-bg", s.headerBgColor);
  if (s.headerTextColor) r.setProperty("--header-text", s.headerTextColor);
  if (s.footerBgColor) r.setProperty("--footer-bg", s.footerBgColor);
  if (s.footerTextColor) r.setProperty("--footer-text", s.footerTextColor);

  const b = getSocietyBrand();
  $("siteTitle").textContent = b.siteTitle;
  $("headerSubtitle").textContent = b.headerSubtitle;
  $("footerAddress").textContent = b.footerAddress;
  $("footerEmail").textContent = b.footerEmail;
  $("footerReg").textContent = b.footerReg;
  $("welcomeHeading").textContent = s.welcomeHeading || "Current Managing Committee";
  $("welcomeSubtext").textContent = s.welcomeSubtext || "";
  document.title = `${b.siteTitle} — Society Management Portal`;
  ORIGINAL_DOC_TITLE = document.title;
  const authSub = document.querySelector("#authModal .auth-subtitle");
  if (authSub) authSub.textContent = `${b.siteTitle} Society Portal`;
  if ($("kysmModalSub")) $("kysmModalSub").textContent = b.fullName;

  const useImg = String(s.useImageHeaderFooter ?? "true") === "true";
  const loadB = (imgId, wId, tId, src, fbs) => {
    const im = $(imgId), wr = $(wId), tx = $(tId);
    if (!useImg) { wr.classList.add("hidden"); tx.classList.remove("hidden"); return; }
    const cands = [src, ...fbs].filter(Boolean);
    let i = 0;
    const next = () => {
      if (i >= cands.length) { wr.classList.add("hidden"); tx.classList.remove("hidden"); return; }
      im.src = cands[i++];
    };
    im.onload = () => { wr.classList.remove("hidden"); tx.classList.add("hidden"); };
    im.onerror = next;
    next();
  };
  const hDel = String(s.headerImageDeleted || "false") === "true";
  const fDel = String(s.footerImageDeleted || "false") === "true";
  loadB("headerBanner", "headerImageMode", "headerTextMode", s.headerImageDataUrl, hDel ? [] : ["Head.jpg", "Header.jpg", "Photos/Header.jpg", "Header.png"]);
  loadB("footerBanner", "footerImageMode", "footerTextMode", s.footerImageDataUrl, fDel ? [] : ["Foot.jpg", "Footer.jpg", "Photos/Footer.jpg", "Footer.png"]);

  const logoEl = $("siteLogo");
  if (s.logoDataUrl) { logoEl.src = s.logoDataUrl; logoEl.classList.remove("hidden"); }
  else logoEl.classList.add("hidden");
}

function buildCommitteeAvatarFallback(name) {
  const initials = String(name || "M")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || "")
    .join("")
    .toUpperCase() || "GV";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#b45309"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="bold" fill="#ffffff">${initials}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function cycleCommitteePhoto(imgEl, rawName) {
  const step = Number(imgEl.dataset.photoStep || 0) + 1;
  imgEl.dataset.photoStep = String(step);
  const encName = encodeURIComponent(rawName);
  const lowerName = encodeURIComponent(String(rawName || "").toLowerCase());
  const candidates = [
    `./Photos/${encName}.jpg`,
    `./Photos/${encName}.JPG`,
    `./Photos/${encName}.jpeg`,
    `./Photos/${encName}.JPEG`,
    `./Photos/${encName}.png`,
    `./Photos/${encName}.PNG`,
    `./Photos/${encName}.webp`,
    `./Photos/${lowerName}.jpg`,
    `./Photos/${lowerName}.jpeg`,
    `./Photos/${lowerName}.png`
  ];
  if (step < candidates.length) {
    imgEl.src = candidates[step];
  } else {
    imgEl.onerror = null;
    imgEl.src = buildCommitteeAvatarFallback(rawName);
  }
}

function renderCommittee(list = [], flatCount = 0) {
  $("flatCountBadge").textContent = `Total Registered Flats: ${flatCount}`;
  $("committeeGrid").innerHTML = list.map(m => {
    const isH = String(m.service || "").toLowerCase().includes("head") || String(m.position || "").toLowerCase() === "president";
    const safeRawName = String(m.name || "").trim();
    const pUrl = String(m.photoUrl || "").trim();
    let imgHtml = "";
    if (pUrl === "NONE") {
      imgHtml = `<img src="${buildCommitteeAvatarFallback(safeRawName)}" alt="${esc(safeRawName)}" />`;
    } else if (pUrl && (pUrl.startsWith("http") || pUrl.startsWith("data:"))) {
      imgHtml = `<img src="${esc(pUrl)}" data-photo-step="-1" alt="${esc(safeRawName)}" onerror="cycleCommitteePhoto(this, '${esc(safeRawName.replace(/'/g, "\'"))}')" />`;
    } else {
      imgHtml = `<img src="./Photos/${encodeURIComponent(safeRawName)}.jpg" data-photo-step="0" alt="${esc(safeRawName)}" onerror="cycleCommitteePhoto(this, '${esc(safeRawName.replace(/'/g, "\'"))}')" />`;
    }
    return `
      <div class="member-card-modern ${isH ? "is-head" : ""}">
        <div class="member-card-banner"></div>
        <div class="member-avatar-wrap">${imgHtml}</div>
        <div class="member-card-body">
          <h3>${esc(safeRawName)}</h3>
          <div><span class="member-role-pill">${isH ? "★ " : ""}${esc(m.position)}</span></div>
          <div class="member-flat-chip">🏠 Flat No. ${esc(m.flatNo)}</div>
        </div>
      </div>`;
  }).join("");
}

/* ==================== AUTH MODAL ==================== */
function onLoginRoleChange() {
  const role = $("loginRole")?.value || "Member";
  const lbl = $("loginIdLabel"), sel = $("loginIdSelect"), inp = $("loginIdInput"), pub = STATE.publicData || {};
  if ($("loginMsg")) $("loginMsg").textContent = "";
  if (role === "Admin") {
    lbl.textContent = "Admin Username";
    sel.classList.add("hidden"); sel.required = false;
    inp.classList.remove("hidden"); inp.required = true; inp.value = "";
    return;
  }
  inp.classList.add("hidden"); inp.required = false;
  sel.classList.remove("hidden"); sel.required = true;

  if (role === "Member") {
    lbl.textContent = "Select Flat No. (Member)";
    sel.innerHTML = `<option value="">-- Select Flat No. --</option>` +
      (pub.publicFlats || []).map(f => `<option value="${esc(f.flatNo)}">${esc(f.flatNo)} — ${esc(f.ownerName)}</option>`).join("");
  } else if (role === "Society") {
    lbl.textContent = "Select Committee Position";
    sel.innerHTML = `<option value="">-- Select Position --</option>` +
      (pub.publicPositions || pub.committee || []).map(p => `<option value="${esc(p.position)}">${esc(p.position)} (${esc(p.name)})</option>`).join("");
  } else if (role === "Securities") {
    lbl.textContent = "Select Security Username";
    const list = pub.publicSecurities || [];
    const renderSecOpts = arr => {
      sel.innerHTML = arr.length
        ? `<option value="">-- Select Security Username --</option>` +
          arr.map(s => `<option value="${esc(s.username)}">${esc(s.username)}${s.name && s.name !== s.username ? " — " + esc(s.name) : ""}${s.gate ? " (" + esc(s.gate) + ")" : ""}</option>`).join("")
        : `<option value="">-- No Active Securities Configured --</option>`;
    };

    if (list.length) {
      renderSecOpts(list);
      if ($("loginMsg")) $("loginMsg").innerHTML = "";
    } else {
      sel.innerHTML = `<option value="">⏳ Loading Security Usernames from Sheet...</option>`;
    }

    // Always pull fresh live Securities list directly from Column A of "Securities" sheet
    if (!sel.dataset.secRefreshing) {
      sel.dataset.secRefreshing = "1";
      apiCall({ action: "getSecuritiesList" }).then(res => {
        delete sel.dataset.secRefreshing;
        if ($("loginRole")?.value !== "Securities") return;

        if (res && res.ok && Array.isArray(res.publicSecurities)) {
          (STATE.publicData ||= {}).securitiesEnabled = res.securitiesEnabled;
          STATE.publicData.publicSecurities = res.publicSecurities;
          localStorage.setItem("gvh_public_cache", JSON.stringify(STATE.publicData));
          syncSecuritiesLoginOption();
          renderSecOpts(res.publicSecurities);

          if ($("loginMsg")) {
            if (!res.securitiesEnabled) {
              $("loginMsg").textContent = "Securities portal is currently disabled by Admin.";
            } else if (!res.publicSecurities.length) {
              $("loginMsg").textContent = res.sheetFound
                ? `Sheet "${res.sheetFound}" has no active usernames in Column A (Row 2+).`
                : `Sheet "Securities" was not found in the connected Google Spreadsheet.`;
            } else {
              $("loginMsg").textContent = "";
            }
          }
          return;
        }

        // Fallback check: old Apps Script deployment does not support getSecuritiesList!
        renderSecOpts(STATE.publicData?.publicSecurities || []);
        if ($("loginMsg")) {
          $("loginMsg").innerHTML =
            `⚠️ <b>Your live Apps Script Web App deployment is still running an older version of Code.gs.</b><br>` +
            `In Google Apps Script, click <b>Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy</b> ` +
            `(and verify the deployed Web App URL matches <code>API_URL</code> on line 2 of <code>app.js</code>).`;
        }
      }).catch(err => {
        delete sel.dataset.secRefreshing;
        if ($("loginRole")?.value === "Securities") {
          renderSecOpts(STATE.publicData?.publicSecurities || []);
          if ($("loginMsg")) $("loginMsg").textContent = "Could not load Securities list: " + (err?.message || err);
        }
      });
    }
  } else {
    lbl.textContent = "Select Registered Tenant";
    const list = pub.publicTenants || [];
    sel.innerHTML = list.length
      ? `<option value="">-- Select Tenant --</option>` + list.map(t => `<option value="${esc(t.tenantName)}">${esc(t.tenantName)} (Flat ${esc(t.flatNo)})</option>`).join("")
      : `<option value="">-- No Registered Tenants Yet --</option>`;
  }
}

function populateSignupFlats() {
  const sel = $("suFlatNo");
  if (!sel) return;
  sel.innerHTML = `<option value="">-- Select Flat --</option>` +
    (STATE.publicData?.publicFlats || []).map(f => `<option value="${esc(f.flatNo)}">${esc(f.flatNo)} (${esc(f.ownerName)})</option>`).join("");
}

function onSignupRoleChange() {
  const isT = ($("suRole")?.value || "Member") === "Tenant";
  const h = $("suApprovalHint"), b = $("suSubmitLabel");
  if (h) h.textContent = isT ? "Requires Flat Owner approval first, followed by Admin approval." : "Requires Admin approval to activate login.";
  if (b) b.textContent = isT ? "Request Owner & Admin Approval" : "Request Admin Approval";
}

function resetAuthForms() {
  $("loginForm")?.reset();
  $("signupForm")?.reset();
  ["loginIdInput", "loginPassword", "suName", "suMobile", "suPassword", "loginMsg", "signupMsg"].forEach(id => {
    const el = $(id);
    if (el) { if ("value" in el) el.value = ""; else el.textContent = ""; }
  });
}

function openAuthModal(tab = "login") {
  resetAuthForms();
  syncSecuritiesLoginOption();
  onLoginRoleChange();
  populateSignupFlats();
  onSignupRoleChange();
  const pendingQr = sessionStorage.getItem("gvh_pending_veh_qr") || "";
  const qrBanner = $("qrLoginBanner");
  if (qrBanner) {
    qrBanner.classList.toggle("hidden", !pendingQr);
    const appLnk = $("qrOpenInAppLink");
    if (appLnk && pendingQr) {
      const isAndroidMob = /android/i.test(navigator.userAgent || "");
      const fbUrl = `${window.location.origin}${window.location.pathname}?vehQr=${encodeURIComponent(pendingQr)}&noApp=1`;
      appLnk.href = isAndroidMob
        ? `intent://socities.github.io/web/?vehQr=${encodeURIComponent(pendingQr)}#Intent;scheme=https;package=com.gvhrws.societyportal;S.browser_fallback_url=${encodeURIComponent(fbUrl)};end`
        : `dixitsociety://veh?vehQr=${encodeURIComponent(pendingQr)}`;
      appLnk.classList.toggle("hidden", isInsideNativeMobileApp());
    }
  }
  $("authModal").classList.remove("hidden");
  switchAuthTab(tab);
}
function closeAuthModal() { $("authModal").classList.add("hidden"); }

function switchAuthTab(tab) {
  $("loginForm").classList.toggle("hidden", tab !== "login");
  $("signupForm").classList.toggle("hidden", tab !== "signup");
  $("tabLoginBtn").classList.toggle("active", tab === "login");
  $("tabSignupBtn").classList.toggle("active", tab === "signup");
  $("authModalTitle").textContent = tab === "login" ? "Welcome Back" : "New Sign Up";
}

function togglePw(id, btn) {
  const el = $(id);
  if (!el) return;
  const h = el.type === "password";
  el.type = h ? "text" : "password";
  btn.textContent = h ? "🙈" : "👁️";
}

async function submitLogin(e) {
  e.preventDefault();
  const msg = $("loginMsg"), roleType = $("loginRole").value;
  const loginId = roleType === "Admin" ? $("loginIdInput").value.trim() : $("loginIdSelect").value.trim();
  if (!loginId) { msg.textContent = "Please select/enter your login ID."; return; }
  msg.textContent = "Authenticating...";
  const res = await apiCall({ action: "login", roleType, loginId, password: $("loginPassword").value });
  if (!res.ok) {
    if (res.passwordExpired) {
      msg.textContent = "";
      closeAuthModal();
      openForcePasswordChangeModal(res);
      return;
    }
    msg.textContent = res.error;
    if (res.notFound && (roleType === "Member" || roleType === "Tenant")) setTimeout(() => switchAuthTab("signup"), 1400);
    return;
  }
  const expiresAtMs = res.expiresAt ? Date.parse(res.expiresAt) : (Date.now() + SESSION_DURATION_MS);
  STATE.token = res.token;
  STATE.user = res.user;
  STATE.sessionExpiresAt = expiresAtMs;
  STATE.justLoggedIn = true;
  STATE.loginPendency = res.myPendency || null;
  localStorage.setItem("gvh_token", res.token);
  localStorage.setItem("gvh_user", JSON.stringify(res.user));
  localStorage.setItem("gvh_expires_at", String(expiresAtMs));
  sessionStorage.setItem("soc_token", res.token);
  sessionStorage.setItem("soc_user", JSON.stringify(res.user));
  resetAuthForms();
  closeAuthModal();
  await enterPortal();
}

async function submitSignup(e) {
  e.preventDefault();
  const mob = $("suMobile").value.replace(/\D/g, "");
  if (mob.length !== 10) return alert("Please enter a valid 10-digit mobile number.");
  const payload = {
    action: "signup",
    requestedRole: $("suRole").value,
    loginId: $("suFlatNo").value,
    fullName: $("suName").value.trim(),
    mobile: mob,
    password: $("suPassword").value
  };
  closeAuthModal();
  resetAuthForms();
  const res = await apiCall(payload);
  alert(res.ok ? res.message : ("Sign-up Error: " + res.error));
}

async function logout(reasonMessage = "") {
  const tok = STATE.token;
  sessionStorage.clear();
  localStorage.removeItem("gvh_token");
  localStorage.removeItem("gvh_user");
  localStorage.removeItem("gvh_expires_at");
  STATE.token = "";
  STATE.user = null;
  STATE.sessionExpiresAt = 0;
  STATE.dashData = null;
  STATE.activeTab = "overview";
  STATE.justLoggedIn = false;
  STATE.loginPendency = null;
  STATE.dashPromise = null;
  STATE.prevPendMonths = new Set();
  STATE.editingPendency = null;
  STATE.kysmPage = 1;
  STATE.kysmDraft = null;
  STATE.allSheetsData = null;
  STATE.selectedSheetName = "";
  ACTIVE_VISITOR_MODAL_REQ = null;
  TAB_HISTORY.length = 0;
  $("docPreviewModal")?.classList.add("hidden");
  CAPTURED_VISITOR_PHOTO_B64 = "";
  LAST_GUARD_STATUS_MAP = {};
  stopVisitorRingtone();
  stopBackgroundVisitorAlertLoop();
  clearNativeAndroidSession();
  if (NOTIF_POLL_TIMER) { clearInterval(NOTIF_POLL_TIMER); NOTIF_POLL_TIMER = null; }
  stopHandbookAudio();
  stopCommPolling();
  cleanupVoiceCallResources();
  cleanupGroupCallResources();
  if (SECURITY_POLL_TIMER) { clearInterval(SECURITY_POLL_TIMER); SECURITY_POLL_TIMER = null; }
  if (SESSION_WATCH_TIMER) { clearInterval(SESSION_WATCH_TIMER); SESSION_WATCH_TIMER = null; }
  if (typeof DASH_AUTO_REFRESH_TIMER !== "undefined" && DASH_AUTO_REFRESH_TIMER) { clearInterval(DASH_AUTO_REFRESH_TIMER); DASH_AUTO_REFRESH_TIMER = null; }
  if (typeof DASH_LIVE_META !== "undefined" && DASH_LIVE_META.clockTimer) { clearInterval(DASH_LIVE_META.clockTimer); DASH_LIVE_META.clockTimer = null; }
  if (typeof stopElectionTimers === "function") stopElectionTimers();
  if (typeof stopForgotPwdOtpAutoReader === "function") stopForgotPwdOtpAutoReader();
  if (typeof closeChatMsgDropdown === "function") closeChatMsgDropdown();
  if (typeof COMM_STATE !== "undefined" && COMM_STATE.selectedMsgIds) { COMM_STATE.selectedMsgIds.clear(); COMM_STATE.selectMode = false; }
  ["portalTabs", "portalContent", "portalWelcome", "portalRoleBadge"].forEach(id => $(id).innerHTML = "");
  $("pendencyModal")?.classList.add("hidden");
  $("kysmModal")?.classList.add("hidden");
  $("visitorCallModal")?.classList.add("hidden");
  $("forcePwChangeModal")?.classList.add("hidden");
  $("parkingStickerModal")?.classList.add("hidden");
  $("scannedVehicleModal")?.classList.add("hidden");
  LAST_VEHICLE_LOOKUP_MATCHES = null;
  LAST_VEHICLE_LOOKUP_QUERY = "";
  if (reasonMessage) setTimeout(() => alert(reasonMessage), 150);
  resetAuthForms();
  $("portalView").classList.add("hidden");
  $("publicView").classList.remove("hidden");
  $("authControls").innerHTML = `<button class="btn" type="button" onclick="openAuthModal('login')">Login / Sign Up</button>`;
  if (tok) apiCall({ action: "logout", token: tok }).catch(() => {});
}

/* ==================== INSTANT LOGIN PENDENCY POPUP & PORTAL ROUTING ==================== */
async function enterPortal() {
  STATE.dashData = null;
  STATE.activeTab = "overview";
  $("portalTabs").innerHTML = "";
  $("authControls").innerHTML = `<span style="font-size:0.9rem;">Logged in: <b>${esc(STATE.user.name)}</b></span>`;
  $("portalWelcome").textContent = `Welcome, ${STATE.user.name}`;
  $("portalRoleBadge").textContent = STATE.user.role === "Securities"
    ? `🛡️ Security Gate Desk${STATE.user.gate ? " • " + STATE.user.gate : ""}${STATE.user.shift ? " (" + STATE.user.shift + ")" : ""}`
    : `${STATE.user.role}${STATE.user.subRole && STATE.user.subRole !== STATE.user.role ? " • " + STATE.user.subRole : ""} (Flat: ${STATE.user.flatNo})`;
  $("notifBellBtn")?.classList.toggle("hidden", STATE.user.role === "Securities");
  startSessionExpiryWatch();
  syncSessionToNativeAndroidApp();
  initMobileAppDownloadPrompt();

  const isMemberOrTenant = STATE.user.role === "Member" || STATE.user.role === "Tenant";
  const cacheKey = "gvh_dash_v132_" + STATE.user.role + "_" + STATE.user.loginId;
  const cachedStr = localStorage.getItem(cacheKey) || sessionStorage.getItem(cacheKey);
  let cachedObj = null;
  if (cachedStr) {
    try { cachedObj = JSON.parse(cachedStr); } catch (e) {}
  }

  STATE.dashPromise = apiCall({ action: "getDashboardData", forceRefresh: false }).then(res => {
    if (res && res.ok) {
      if (res.publicSettings) {
        (STATE.publicData ||= { settings: {} }).settings = res.publicSettings;
        applySiteSettings(res.publicSettings);
      }
      STATE.dashData = res;
      try { localStorage.setItem(cacheKey, JSON.stringify(res)); } catch (e) {}
      try { sessionStorage.setItem(cacheKey, JSON.stringify(res)); } catch (e) {}
    }
    return res;
  });

  const applyExpiredTenantLockIfNeeded = (dashRes) => {
    if (!dashRes || !dashRes.tenantTenureExpired) return false;
    STATE.dashData = dashRes;
    STATE.justLoggedIn = false;
    $("publicView")?.classList.add("hidden");
    $("portalView")?.classList.remove("hidden");
    $("portalTabs").innerHTML = "";
    $("notifBellBtn")?.classList.add("hidden");
    $("enablePushBtn")?.classList.add("hidden");
    const info = dashRes.tenantExpiryInfo || {};
    const ownerMob = String(info.ownerMobile || "").replace(/\D/g, "");
    $("portalContent").innerHTML = `
      <div class="tenant-expired-lock-card">
        <div style="font-size:3rem;margin-bottom:0.5rem;">🔒⏳</div>
        <h2 style="margin:0;color:#991b1b;">Rent Tenure Ended — Portal Access Paused</h2>
        <p style="font-size:0.95rem;color:#334155;margin:0.75rem 0 1rem;line-height:1.6;">
          Hello <b>${esc(info.tenantName || STATE.user?.name || "Tenant")}</b> (Flat <b>${esc(info.flatNo || STATE.user?.flatNo || "")}</b>),<br>
          your registered Rent Deed tenure ended on <b style="color:#dc2626;">${esc(info.endDate || "—")}</b>.
        </p>
        <div style="background:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;padding:0.9rem 1rem;margin-bottom:1.1rem;text-align:left;font-size:0.86rem;color:#7f1d1d;">
          <b>Portal pages (including Home Dashboard) are locked</b> until your Flat Owner (<b>${esc(info.ownerName || "Owner")}</b>) extends your Rent Deed End Date in their Member Portal (or Admin updates your tenure).
        </div>
        ${ownerMob ? `<button type="button" class="dial-copy-btn" style="margin-bottom:0.9rem;padding:0.6rem 1rem;font-size:0.88rem;white-space:normal;max-width:100%;text-align:center;" onclick="copyAndDialPhone('${esc(ownerMob)}','${esc(info.ownerName || "Flat Owner")}')">📞 Contact Flat Owner (${esc(ownerMob)})</button><br>` : ""}
        <div style="display:flex;gap:0.65rem;justify-content:center;flex-wrap:wrap;margin-top:0.5rem;">
          <button type="button" class="btn btn-outline" onclick="refreshDashboard(true, this)">🔄 Check Again</button>
          <button type="button" class="btn btn-danger" onclick="logout()">Logout</button>
        </div>
      </div>`;
    return true;
  };

  const startDeferredBackgroundWatchers = () => {
    setTimeout(() => {
      if (!STATE.token || !STATE.user || STATE.dashData?.tenantTenureExpired) return;
      startNotificationPolling();
      startSecurityLivePolling();
      startDashboardLiveAutoRefresh();
      tryAutoSyncNativePush();
      initE2eeKeyAndCommWatch();
    }, 1600);
  };

  const finishPortalHydration = async (alreadyRenderedFromCache) => {
    const res = await STATE.dashPromise;
    if (!res || !res.ok) {
      if (!alreadyRenderedFromCache) {
        alert(res?.error || "Session expired.");
        return logout();
      }
      if (String(res?.error || "").toLowerCase().includes("session")) return logout();
      showApiBanner("Could not sync latest data from server: " + esc(res?.error || "Check Apps Script deployment"));
      return;
    }
    if (applyExpiredTenantLockIfNeeded(res)) return;
    updateNotifBellUI(false);
    buildTabs();
    if (!$("docPreviewModal") || $("docPreviewModal").classList.contains("hidden")) {
      renderActiveTab();
    }
    checkPendingVisitorsFromState();
    handleLaunchPushParams();
    startDeferredBackgroundWatchers();
  };

  if (STATE.justLoggedIn && isMemberOrTenant) {
    $("publicView").classList.add("hidden");
    $("portalView").classList.add("hidden");

    if (STATE.loginPendency !== null) {
      const mp = STATE.loginPendency;
      STATE.loginPendency = null;
      if (mp && mp.hasPendency && Number(mp.flatPendingTotal || 0) > 0) {
        showPendencyLoginPopup(mp);
        return;
      }
      STATE.justLoggedIn = false;
      $("portalView").classList.remove("hidden");
      if (cachedObj) {
        STATE.dashData = cachedObj;
        buildTabs();
        renderActiveTab();
      } else {
        $("portalContent").innerHTML = `<div class="card" style="text-align:center;padding:2.2rem;color:#64748b;"><strong>Loading ${esc(STATE.user.role)} Portal...</strong></div>`;
      }
      await finishPortalHydration(Boolean(cachedObj));
      return;
    }

    const res = await STATE.dashPromise;
    if (!res || !res.ok) { alert(res?.error || "Unable to load account data."); return logout(); }
    if (applyExpiredTenantLockIfNeeded(res)) return;
    const mp = res.accounts?.myPendency;
    if (mp && mp.hasPendency && Number(mp.flatPendingTotal || 0) > 0) {
      showPendencyLoginPopup(mp);
      return;
    }
    STATE.justLoggedIn = false;
    $("portalView").classList.remove("hidden");
    updateNotifBellUI(false);
    startNotificationPolling();
    startSecurityLivePolling();
    tryAutoSyncNativePush();
    initE2eeKeyAndCommWatch();
    buildTabs();
    renderActiveTab();
    checkPendingVisitorsFromState();
    handleLaunchPushParams();
    return;
  }

  $("publicView").classList.add("hidden");
  $("portalView").classList.remove("hidden");
  if (cachedObj) {
    STATE.dashData = cachedObj;
    buildTabs();
    renderActiveTab();
    updateNotifBellUI(false);
    startNotificationPolling();
    startSecurityLivePolling();
    tryAutoSyncNativePush();
    handleLaunchPushParams();
  } else {
    $("portalContent").innerHTML = `<div class="card" style="text-align:center;padding:2.2rem;color:#64748b;"><strong>Loading ${esc(STATE.user.role)} Portal...</strong></div>`;
  }
  await finishPortalHydration(Boolean(cachedObj));
}

function showPendencyLoginPopup(mp) {
  const unpaidRanges = formatMonthRanges(mp.unpaidMonths || []);
  const roleLabel = STATE.user.role === "Tenant" ? "Tenant" : "Flat Owner";

  $("pendencyModalSubtitle").textContent = `Flat No. ${mp.flatNo} (${mp.flatType || ""}${mp.isClosed ? " • Closed/Half Rate" : ""})`;
  $("pendencyModalGreeting").innerHTML = `Dear <b>${esc(STATE.user.name)}</b> (${esc(roleLabel)} — Flat <b>${esc(mp.flatNo)}</b>), your flat has pending maintenance dues:`;

  $("pendencyModalAmountBox").innerHTML = `
    <div class="amt-label">Total Pending Maintenance</div>
    <div class="amt-val">₹${Number(mp.flatPendingTotal || 0).toLocaleString("en-IN")}</div>`;

  const lines = [];
  if (mp.unpaidMonthsCount > 0) {
    lines.push(`<div><b>Pending Period (${mp.unpaidMonthsCount} Month${mp.unpaidMonthsCount > 1 ? "s" : ""}):</b> ${unpaidRanges.map(m => `<span class="badge" style="background:#fee2e2;color:#991b1b;margin:2px;">${esc(m)}</span>`).join(" ")}</div>`);
    lines.push(`<div><b>Maintenance Due:</b> ${mp.unpaidMonthsCount} × ₹${Number(mp.monthlyRate || 0).toLocaleString("en-IN")} = <b>₹${Number(mp.monthsPendingAmount || 0).toLocaleString("en-IN")}</b></div>`);
  }
  if (Number(mp.oldPending || 0) > 0) {
    const oldRanges = formatMonthRanges(mp.oldPendingMonths || []);
    lines.push(`<div><b>Previous Committee Dues:</b> <b style="color:#dc2626;">₹${Number(mp.oldPending).toLocaleString("en-IN")}</b>${oldRanges.length ? `<div style="margin-top:4px;">${oldRanges.map(m => `<span class="badge" style="background:#fef3c7;color:#92400e;margin:2px;">${esc(m)}</span>`).join(" ")}</div>` : ""}</div>`);
  }
  lines.push(`<div style="margin-top:0.4rem;font-size:0.78rem;color:#64748b;">Please clear your pending maintenance at the earliest and download your receipt from the portal.</div>`);

  $("pendencyModalDetails").innerHTML = lines.join("");
  $("pendencyModal").classList.remove("hidden");
}

async function acknowledgePendencyModal() {
  $("pendencyModal").classList.add("hidden");
  STATE.justLoggedIn = false;
  $("portalView").classList.remove("hidden");

  if (STATE.dashData) {
    updateNotifBellUI(false);
    startNotificationPolling();
    startSecurityLivePolling();
    tryAutoSyncNativePush();
    initE2eeKeyAndCommWatch();
    buildTabs();
    renderActiveTab();
    checkPendingVisitorsFromState();
    return;
  }

  $("portalContent").innerHTML = `<div class="card" style="text-align:center;padding:2.5rem;color:#64748b;"><strong>Opening Home Page...</strong></div>`;
  const res = await STATE.dashPromise;
  if (!res || !res.ok) { alert(res?.error || "Unable to load dashboard."); return logout(); }
  updateNotifBellUI(false);
  startNotificationPolling();
  startSecurityLivePolling();
  tryAutoSyncNativePush();
  buildTabs();
  renderActiveTab();
  checkPendingVisitorsFromState();
}

async function refreshDashboard(forceRefresh = false, btnEl = null) {
  const btn = btnEl || $("refreshDataBtn");
  const key = "gvh_dash_v132_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");

  if (forceRefresh) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
    STATE.allSheetsData = null;
    if (btn) { btn.disabled = true; btn.textContent = "⏳ Refreshing..."; }
  } else {
    const cached = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (cached && !STATE.dashData) {
      try { STATE.dashData = JSON.parse(cached); buildTabs(); renderActiveTab(); } catch (e) {}
    }
  }

  try {
    const res = await apiCall({ action: "getDashboardData", forceRefresh });
    if (!res.ok) {
      alert(res.error || "Failed to refresh data.");
      if (String(res.error || "").toLowerCase().includes("session")) return logout();
      return;
    }

    if (res.publicSettings) {
      (STATE.publicData ||= { settings: {} }).settings = res.publicSettings;
      applySiteSettings(res.publicSettings);
    }

    STATE.dashData = res;
    if (res.tenantTenureExpired) {
      return enterPortal();
    }
    try { localStorage.setItem(key, JSON.stringify(res)); } catch (e) {}
    try { sessionStorage.setItem(key, JSON.stringify(res)); } catch (e) {}
    updateNotifBellUI(true);
    startNotificationPolling();
    buildTabs();
    renderActiveTab();

    if (forceRefresh && btn) {
      btn.textContent = "✓ Refreshed!";
      setTimeout(() => { btn.disabled = false; btn.textContent = "🔄 Refresh Data"; }, 1200);
    }
  } catch (err) {
    alert("Refresh failed: " + err.message);
    if (btn) { btn.disabled = false; btn.textContent = "🔄 Refresh Data"; }
  }
}

function getNormalizedCommBadges() {
  const b = STATE.dashData?.commBadges || {};
  const mapUnread = Object.values(COMM_STATE?.unreadByPeer || {}).reduce((s, n) => s + Number(n || 0), 0);
  const unreadChats = Math.max(Number(b.unreadChats || 0), mapUnread);
  const missedVoiceCalls = Number(b.missedVoiceCalls || 0);
  const missedVideoCalls = Number(b.missedVideoCalls || 0);
  const totalMissedCalls = missedVoiceCalls + missedVideoCalls;
  return {
    unreadChats,
    missedVoiceCalls,
    missedVideoCalls,
    totalMissedCalls,
    total: unreadChats + totalMissedCalls
  };
}

function buildCommTabBadgeHtml() {
  const b = getNormalizedCommBadges();
  if (!b.total) return "";
  const pills = [];
  if (b.unreadChats > 0) pills.push(`<span class="comm-tab-mini-pill pill-chat" title="${b.unreadChats} Unread Chat(s)">💬 ${b.unreadChats}</span>`);
  if (b.missedVoiceCalls > 0) pills.push(`<span class="comm-tab-mini-pill pill-missed" title="${b.missedVoiceCalls} Missed Audio Call(s)">📞 ${b.missedVoiceCalls}</span>`);
  if (b.missedVideoCalls > 0) pills.push(`<span class="comm-tab-mini-pill pill-missed" title="${b.missedVideoCalls} Missed Video Call(s)">📹 ${b.missedVideoCalls}</span>`);
  const cap = b.total > 99 ? "99+" : String(b.total);
  return `${pills.join("")}<span class="comm-tab-float-badge" aria-label="${b.total} unread or missed notifications">${cap}</span>`;
}

function updateCommTabBadgeUI() {
  const tabBtn = document.querySelector('#portalTabs button[data-tab-id="secureComm"]');
  if (tabBtn) {
    const badgeWrap = tabBtn.querySelector(".comm-tab-badge-slot");
    if (badgeWrap) badgeWrap.innerHTML = buildCommTabBadgeHtml();
    const b = getNormalizedCommBadges();
    const parts = [];
    if (b.unreadChats > 0) parts.push(`${b.unreadChats} unread chat(s)`);
    if (b.missedVoiceCalls > 0) parts.push(`${b.missedVoiceCalls} missed voice call(s)`);
    if (b.missedVideoCalls > 0) parts.push(`${b.missedVideoCalls} missed video call(s)`);
    tabBtn.title = parts.length ? parts.join(" • ") : "";
  }
  const b = getNormalizedCommBadges();
  const chatsTab = $("dcTabChats");
  if (chatsTab) {
    chatsTab.innerHTML = `💬 Chats${b.unreadChats > 0 ? ` <span class="dc-tab-pill">${b.unreadChats}</span>` : ""}`;
  }
  const callsTab = $("dcTabCalls");
  if (callsTab) {
    callsTab.innerHTML = `📞 Calls${b.totalMissedCalls > 0 ? ` <span class="dc-tab-pill pill-missed">${b.totalMissedCalls}</span>` : ""}`;
  }
}

function applyIncomingCommBadges(badges) {
  if (!badges || typeof badges !== "object") return;
  if (!STATE.dashData) return;
  STATE.dashData.commBadges = {
    unreadChats: Number(badges.unreadChats || 0),
    missedVoiceCalls: Number(badges.missedVoiceCalls || 0),
    missedVideoCalls: Number(badges.missedVideoCalls || 0),
    totalMissedCalls: Number(badges.totalMissedCalls ?? (Number(badges.missedVoiceCalls || 0) + Number(badges.missedVideoCalls || 0))),
    total: Number(badges.total ?? (Number(badges.unreadChats || 0) + Number(badges.missedVoiceCalls || 0) + Number(badges.missedVideoCalls || 0)))
  };
  updateCommTabBadgeUI();
}

function buildTabs() {
  const u = STATE.user;
  const renderTabButton = t => {
    if (t.id === "secureComm") {
      return `<button class="tab-btn ${STATE.activeTab === t.id ? "active" : ""}" data-tab-id="secureComm" type="button" onclick="switchPortalTab('secureComm')"><span>${esc(t.label)}</span><span class="comm-tab-badge-slot">${buildCommTabBadgeHtml()}</span></button>`;
    }
    return `<button class="tab-btn ${STATE.activeTab === t.id ? "active" : ""}" data-tab-id="${esc(t.id)}" type="button" onclick="switchPortalTab('${t.id}')">${esc(t.label)}</button>`;
  };

  if (u.role === "Securities") {
    const pendingVis = (STATE.dashData?.visitorRequests || []).filter(v => v.status === "Pending").length;
    const expectedGuests = (STATE.dashData?.preapprovedGuests || []).filter(g => g.status === "Expected").length;
    const secAcc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false, canVideo: false };
    const secCommLabel = secAcc.canVideo ? "📹 Video, Call & Chat" : (secAcc.canChat && secAcc.canCall ? "💬 Call & Chat" : (secAcc.canCall ? "📞 Secure Calls" : "💬 Secure Chat"));
    const secVis = STATE.dashData?.secTabVisibility || { showRules: true, showMaint: true };
    const secTabs = [
      { id: "secEntry", label: "🚧 Unknown Visitor Entry" },
      ...((secAcc.canChat || secAcc.canCall || secAcc.canVideo) ? [{ id: "secureComm", label: secCommLabel }] : []),
      { id: "secLog", label: `📋 Gate Log & Prior Guests (${pendingVis} Pending / ${expectedGuests} Expected)` },
      ...(secVis.showMaint ? [{ id: "maintenanceHub", label: "🛠️ Maintenance & Guidelines" }] : []),
      ...(secVis.showRules ? [{ id: "rulesHandbook", label: "📘 Rules & Handbook" }] : []),
      { id: "contactDirectory", label: "📞 Contact Directory" },
      { id: "vehicleSearch", label: "🚗 Vehicle Search" }
    ];
    if (!secTabs.some(t => t.id === STATE.activeTab)) STATE.activeTab = "secEntry";
    $("portalTabs").innerHTML = secTabs.map(renderTabButton).join("");
    updateCommTabBadgeUI();
    return;
  }

  const tabs = [{ id: "overview", label: "🏠 Dashboard, Notices & Polls" }];

  // Always place Call & Chat immediately next to "Dashboard, Notices & Polls" whenever enabled for this user!
  const myComm = STATE.dashData?.myCommAccess || (u.role === "Admin" ? { canChat: true, canCall: true, canVideo: true, mode: "VIDEO_CALL_CHAT" } : { canChat: false, canCall: false, canVideo: false, mode: "NONE" });
  if (myComm.canChat || myComm.canCall || myComm.canVideo) {
    const cLabel = myComm.canVideo ? "📹 Video, Call & Chat" : (myComm.canChat && myComm.canCall ? "💬 Call & Chat" : (myComm.canCall ? "📞 Secure Calls" : "💬 Secure Chat"));
    tabs.push({ id: "secureComm", label: cLabel });
  }
  const elInfo = STATE.dashData?.election;
  if (u.role !== "Admin" && elInfo && elInfo.enabled && elInfo.canAccessPage) {
    const elBadge = elInfo.phase === "LIVE" ? " (LIVE)" : (elInfo.phase === "ENDED" ? " (🏆 Results)" : "");
    tabs.push({ id: "electionPortal", label: `🗳️ Society Election${elBadge}` });
  }

  if ((u.role === "Member" || u.role === "Tenant") && (STATE.dashData?.securitiesEnabled ?? true)) {
    const pCnt = (STATE.dashData?.myPendingVisitors || []).length;
    tabs.push({ id: "guestPreapprove", label: `🚪 Pre-Approve Guest${pCnt ? ` (🔔 ${pCnt})` : ""}` });
  }
  if (u.role === "Member" || u.role === "Tenant") {
    tabs.push({ id: "receiptsReport", label: `📊 My Receipts (Flat ${u.flatNo})` });
  }
  tabs.push({ id: "accounts", label: "Accounts & Excel Export" });
  if (u.role !== "Tenant" && u.role !== "Member") {
    tabs.push({ id: "receiptsReport", label: "📊 Receipts Query & Report" });
  }
  if (u.role !== "Tenant") {
    tabs.push({ id: "expensesReport", label: "📑 Expenses Query & Report" });
  }
  if (u.role === "Admin" || u.subRole === "Head") tabs.push({ id: "headTools", label: "📢 Notices, Events & Polls" });
  if (u.role === "Admin" || u.subRole === "Account") tabs.push({ id: "accountEntry", label: "Account Entries" });
  if (u.role === "Admin" || u.subRole === "Head" || u.subRole === "Account") {
    tabs.push({ id: "prevPendency", label: "📌 Previous Pendency" });
  }
  if (u.role === "Admin" || u.subRole === "Head") {
    const submittedCnt = (STATE.dashData?.kysmRoster || []).filter(r => r.status === "Submitted").length;
    const totalCnt = (STATE.dashData?.kysmRoster || []).length;
    tabs.push({ id: "kysmAdmin", label: `📋 KYSM Forms (${submittedCnt}/${totalCnt})` });
    const gateTotal = (STATE.dashData?.gateVisitorEntries || []).length + (STATE.dashData?.gateGuestEntries || []).length;
    tabs.push({ id: "gateEntriesReport", label: `🛡️ Visitor List & Gate Entries (${gateTotal})` });
  }
  tabs.push({ id: "maintenanceHub", label: (u.role === "Admin" || u.subRole === "Ment") ? "🛠️ Maintenance Control (Ment)" : "🛠️ Maintenance & Guidelines" });
  if (u.role === "Society" || u.role === "Admin") { const pendCl = (STATE.dashData?.pocketClaims || []).filter(c => c.status === "Pending Approval" || c.status === "Re-Check Requested").length; tabs.push({ id: "pocketClaims", label: `💳 Pocket Claims${pendCl ? ` (${pendCl})` : ""}` }); }
  tabs.push({ id: "rulesHandbook", label: "📘 Rules & Handbook" });
  tabs.push({ id: "contactDirectory", label: "📞 Contact Directory" });
  tabs.push({ id: "vehicleSearch", label: (u.role === "Member" || u.role === "Tenant") ? "🚗 Vehicle Lookup & QR" : "🚗 Vehicle Search" });
  if (u.role === "Member" || u.role === "Admin" || u.subRole === "Head") {
    const oc = (STATE.dashData?.ownerPendingTenants || []).length;
    tabs.push({ id: "tenants", label: `Tenant & Police Verification${oc ? ` (${oc})` : ""}` });
  }
  if (u.role === "Admin") {
    tabs.push({ id: "residentManager", label: "👥 Members & Tenants" });
    tabs.push({ id: "electionPortal", label: "🗳️ Election Control" });
    tabs.push({ id: "commAccessAdmin", label: "🔐 Call & Chat Access" });
    tabs.push({ id: "committeePositions", label: "🏛️ Committee Positions" });
    tabs.push({ id: "adminCms", label: "Admin CMS & Styling" });
    tabs.push({ id: "adminApprovals", label: `Approvals (${(STATE.dashData?.pendingSignups || []).length})` });
  }
  if (u.isElevated) {
    tabs.push({ id: "allSheetsViewer", label: "🗂️ All Google Sheets" });
  }
  tabs.push({ id: "passwords", label: u.role === "Admin" ? "🔑 Manage Passwords" : "🔑 Change Password" });

  if (!tabs.some(t => t.id === STATE.activeTab)) STATE.activeTab = "overview";
  $("portalTabs").innerHTML = tabs.map(renderTabButton).join("");
  updateCommTabBadgeUI();
}

function renderActiveTab() {
  const el = $("portalContent");
  switch (STATE.activeTab) {
    case "overview": el.innerHTML = viewOverview(); setTimeout(drawDashboardCharts, 60); initLiveDashMetaBar(); break;
    case "accounts": el.innerHTML = viewAccounts(); break;
    case "receiptsReport": el.innerHTML = viewReceiptsReport(); renderReceiptsTable(); break;
    case "expensesReport": el.innerHTML = viewExpensesReport(); renderExpensesTable(); break;
    case "headTools": el.innerHTML = viewHeadTools(); onNoticeTargetChange(); onEventTargetChange(); buildPollQuestionsUI(); break;
    case "accountEntry": el.innerHTML = viewAccountEntry(); onReceiptSourceChange(); onReceiptFlatChange(); onReceiptScenarioChange(); onReceiptModeChange(); onReceiptReceivedInChange(); onExpensePayTypeChange(); onBankModeChange(); onCashBankTypeChange(); break;
    case "prevPendency": el.innerHTML = viewPrevPendency(); onPrevPendFlatChange(true); break;
    case "kysmAdmin": el.innerHTML = viewKysmAdmin(); renderKysmAdminTable(); break;
    case "gateEntriesReport": el.innerHTML = viewGateEntriesReport(); toggleGateFilterInputs(); renderGateEntriesTable(); autoRefreshGateEntriesIfNeeded(); break;
    case "tenants": el.innerHTML = viewTenants(); break;
    case "committeePositions": el.innerHTML = viewCommitteePositions(); break;
    case "adminCms": el.innerHTML = viewAdminCms(); break;
    case "adminApprovals": el.innerHTML = viewAdminApprovals(); break;
    case "allSheetsViewer":
      el.innerHTML = viewAllSheetsViewer();
      if (!STATE.allSheetsData) loadAllSheetsRaw(false);
      else renderAllSheetsGrid();
      break;
    case "secEntry": el.innerHTML = renderLiveDashMetaBarHtml() + viewSecuritiesEntry(); initLiveDashMetaBar(); break;
    case "secLog": el.innerHTML = viewSecuritiesLog(); break;
    case "rulesHandbook": el.innerHTML = viewRulesHandbook(); initHandbookAudioVoices(); break;
    case "secureComm": el.innerHTML = viewSecureComm(); initSecureCommTab(); break;
    case "commAccessAdmin": el.innerHTML = viewCommAccessAdmin(); renderCommUserOverridesTable(); autoSyncCommAdminUsersIfNeeded(); break;
    case "electionPortal": el.innerHTML = viewElectionPortal(); initElectionPortalTab(); break;
    case "maintenanceHub": el.innerHTML = viewMaintenanceHub(); break;
    case "pocketClaims": el.innerHTML = viewPocketClaimsTab(); break;
    case "residentManager": el.innerHTML = viewResidentManager(); renderResidentManagerContent(); autoLoadResidentHistoryIfNeeded(); break;
    case "contactDirectory": el.innerHTML = viewContactDirectory(); renderContactDirectoryTable(); autoRefreshContactsIfNeeded(); break;
    case "vehicleSearch": el.innerHTML = viewVehicleSearch(); renderVehicleSearchTable(); autoRefreshVehiclesIfNeeded(); break;
    case "guestPreapprove": el.innerHTML = viewGuestPreapprove(); break;
    case "passwords":
      if (STATE.user.role === "Securities") { STATE.activeTab = "secEntry"; el.innerHTML = viewSecuritiesEntry(); break; }
      el.innerHTML = viewPasswords(); if (STATE.user.role === "Admin") onAdminPwRoleChange(); break;
  }
}

/* ==================== FILTERED GRAPHS (TOTAL FUNDS AVAILABLE VS. EXPENDITURES) ==================== */
const CHART_COLORS = ["#16a34a", "#dc2626", "#2563eb", "#b45309", "#7c3aed", "#0891b2"];

function toggleDashChartFilters() {
  const m = $("dashChartMode")?.value || "all";
  $("dcFromWrap")?.classList.toggle("hidden", m !== "date");
  $("dcToWrap")?.classList.toggle("hidden", m !== "date");
  $("dcMonthWrap")?.classList.toggle("hidden", m !== "month");
  $("dcYearWrap")?.classList.toggle("hidden", m !== "year");
}

function getFilteredChartSeries() {
  const a = STATE.dashData?.accounts || {};
  const mode = $("dashChartMode")?.value || "all";
  const from = $("dashChartFrom")?.value || "";
  const to = $("dashChartTo")?.value || "";
  const month = $("dashChartMonth")?.value || "";
  const year = String($("dashChartYear")?.value || "").trim();
  const incOpening = $("dashIncOpening") ? $("dashIncOpening").checked : true;

  const matchDate = dStr => {
    const d = String(dStr || "").slice(0, 10);
    if (mode === "all") return true;
    if (!d) return false;
    if (mode === "date") return (!from || d >= from) && (!to || d <= to);
    if (mode === "month") return !month || d.startsWith(month);
    if (mode === "year") return !year || d.startsWith(year);
    return true;
  };

  const recs = (a.chartReceipts || a.receives || []).filter(r => matchDate(r.date || r.Date));
  const exps = (a.chartExpenses || a.expenses || []).filter(e => matchDate(e.date || e.Date));

  const opening = incOpening ? Number(a.openingBalance || 0) : 0;
  const recSum = recs.reduce((s, r) => s + Number(r.amount ?? r.Amount ?? 0), 0);
  const expSum = exps.reduce((s, e) => s + Number(e.amount ?? e.Amount ?? 0), 0);
  const totalFunds = opening + recSum;

  const allDates = [
    ...recs.map(r => String(r.date || r.Date || "").slice(0, 10)),
    ...exps.map(e => String(e.date || e.Date || "").slice(0, 10))
  ].filter(Boolean);
  const uniqueMonths = new Set(allDates.map(d => d.slice(0, 7)));
  const useDaily = uniqueMonths.size <= 1;

  const bucketMap = {};
  recs.forEach(r => {
    const k = useDaily ? String(r.date || r.Date || "").slice(0, 10) : String(r.date || r.Date || "").slice(0, 7);
    if (!k) return;
    if (!bucketMap[k]) bucketMap[k] = { label: k, rec: 0, exp: 0 };
    bucketMap[k].rec += Number(r.amount ?? r.Amount ?? 0);
  });
  exps.forEach(e => {
    const k = useDaily ? String(e.date || e.Date || "").slice(0, 10) : String(e.date || e.Date || "").slice(0, 7);
    if (!k) return;
    if (!bucketMap[k]) bucketMap[k] = { label: k, rec: 0, exp: 0 };
    bucketMap[k].exp += Number(e.amount ?? e.Amount ?? 0);
  });

  const sortedKeys = Object.keys(bucketMap).sort();
  let runFunds = opening, runExp = 0;
  const trend = [];
  if (opening > 0 && sortedKeys.length) {
    trend.push({ label: "Opening", funds: opening, expenses: 0 });
  }
  sortedKeys.forEach(k => {
    runFunds += bucketMap[k].rec;
    runExp += bucketMap[k].exp;
    trend.push({ label: k, funds: runFunds, expenses: runExp });
  });

  return { totalFunds, expSum, trend };
}

function renderSvgPieFallback(el, items) {
  const total = items.reduce((s, c) => s + Number(c.amount || 0), 0);
  if (!total) { el.innerHTML = `<p class="muted-text" style="text-align:center;padding-top:5rem;">No transactions match this filter.</p>`; return; }
  let cum = 0;
  const cx = 120, cy = 125, rx = 96, ry = 76;
  const slices = items.map((c, idx) => {
    const val = Number(c.amount || 0), start = (cum / total) * Math.PI * 2;
    cum += val;
    const end = (cum / total) * Math.PI * 2, large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + rx * Math.cos(start), y1 = cy + ry * Math.sin(start);
    const x2 = cx + rx * Math.cos(end), y2 = cy + ry * Math.sin(end);
    const col = CHART_COLORS[idx % CHART_COLORS.length];
    const path = items.length === 1
      ? `<ellipse cx="${cx}" cy="${cy + 14}" rx="${rx}" ry="${ry}" fill="${col}" opacity="0.55"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col}"/>`
      : `<path d="M${cx},${cy + 14} L${x1},${y1 + 14} A${rx},${ry} 0 ${large},1 ${x2},${y2 + 14} Z" fill="${col}" opacity="0.5"/><path d="M${cx},${cy} L${x1},${y1} A${rx},${ry} 0 ${large},1 ${x2},${y2} Z" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
    return { path, label: c.category, val, pct: Math.round((val / total) * 100), col };
  });
  const legend = slices.map(s =>
    `<div style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:6px;"><span style="width:11px;height:11px;border-radius:3px;background:${s.col};flex-shrink:0;"></span><span><b>${esc(s.label)}</b>: ₹${s.val.toLocaleString("en-IN")} (${s.pct}%)</span></div>`
  ).join("");
  el.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-around;flex-wrap:wrap;height:100%;"><svg width="245" height="250" viewBox="0 0 245 250">${slices.map(s => s.path).join("")}</svg><div style="max-width:220px;">${legend}</div></div>`;
}

function renderSvgLineFallback(el, trend) {
  if (!trend.length) { el.innerHTML = `<p class="muted-text" style="text-align:center;padding-top:5rem;">No transactions match this filter.</p>`; return; }
  const W = 460, H = 260, padL = 62, padR = 20, padT = 24, padB = 38;
  const maxVal = Math.max(100, ...trend.flatMap(t => [Number(t.funds || 0), Number(t.expenses || 0)]));
  const xAt = i => trend.length === 1 ? (padL + (W - padL - padR) / 2) : padL + (i / (trend.length - 1)) * (W - padL - padR);
  const yAt = v => H - padB - (Number(v || 0) / maxVal) * (H - padT - padB);
  const fPts = trend.map((t, i) => `${xAt(i)},${yAt(t.funds)}`).join(" ");
  const ePts = trend.map((t, i) => `${xAt(i)},${yAt(t.expenses)}`).join(" ");
  const grids = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const y = yAt(maxVal * f), v = Math.round(maxVal * f);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0"/><text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">₹${v.toLocaleString("en-IN")}</text>`;
  }).join("");
  const xLabels = trend.map((t, i) => `<text x="${xAt(i)}" y="${H - 12}" text-anchor="middle" font-size="10" fill="#334155">${esc(t.label.length === 10 ? t.label.slice(5) : t.label)}</text>`).join("");
  const dots = trend.map((t, i) => `
    <circle cx="${xAt(i)}" cy="${yAt(t.funds)}" r="5" fill="#16a34a"><title>${esc(t.label)} Total Funds: ₹${Number(t.funds).toLocaleString("en-IN")}</title></circle>
    <circle cx="${xAt(i)}" cy="${yAt(t.expenses)}" r="5" fill="#dc2626"><title>${esc(t.label)} Expenditures: ₹${Number(t.expenses).toLocaleString("en-IN")}</title></circle>`).join("");
  el.innerHTML = `<div style="display:flex;gap:14px;justify-content:center;font-size:12px;margin-bottom:4px;"><span style="color:#16a34a;font-weight:700;">● Total Funds Available (₹)</span><span style="color:#dc2626;font-weight:700;">● Total Expenditures (₹)</span></div><svg width="100%" height="265" viewBox="0 0 ${W} ${H}">${grids}${trend.length > 1 ? `<polyline fill="none" stroke="#16a34a" stroke-width="3" points="${fPts}"/><polyline fill="none" stroke="#dc2626" stroke-width="3" points="${ePts}"/>` : ""}${dots}${xLabels}</svg>`;
}

function drawDashboardCharts() {
  if (!STATE.dashData?.accounts) return;
  const pieEl = $("dashPieChart"), lineEl = $("dashLineChart");
  if (!pieEl && !lineEl) return;

  const { totalFunds, expSum, trend } = getFilteredChartSeries();
  const pieItems = [
    { category: "Total Funds Available", amount: Math.max(0, totalFunds) },
    { category: "Total Expenditures Done", amount: Math.max(0, expSum) }
  ].filter(x => x.amount > 0);

  if (pieEl) renderSvgPieFallback(pieEl, pieItems);
  if (lineEl) renderSvgLineFallback(lineEl, trend);

  if (typeof google === "undefined" || !google.charts) return;
  if (!CHARTS_READY || !google.visualization) { initGoogleCharts(); return; }

  try {
    if (pieEl && pieItems.length) {
      const dt = google.visualization.arrayToDataTable([
        ["Metric", "Amount (₹)"],
        ["Total Funds Available (₹" + totalFunds.toLocaleString("en-IN") + ")", Math.max(0, totalFunds)],
        ["Total Expenditures Done (₹" + expSum.toLocaleString("en-IN") + ")", Math.max(0, expSum)]
      ]);
      new google.visualization.PieChart(pieEl).draw(dt, {
        is3D: true,
        backgroundColor: "transparent",
        width: pieEl.clientWidth || 450,
        height: 300,
        chartArea: { left: 10, top: 14, width: "94%", height: "84%" },
        legend: { position: "bottom", textStyle: { fontSize: 12, color: "#1e293b" } },
        colors: ["#16a34a", "#dc2626"]
      });
    }
    if (lineEl && trend.length) {
      const dt = google.visualization.arrayToDataTable([
        ["Period", "Total Funds Available (₹)", "Total Expenditures (₹)"],
        ...trend.map(t => [t.label.length === 10 ? t.label.slice(5) : t.label, Number(t.funds || 0), Number(t.expenses || 0)])
      ]);
      new google.visualization.LineChart(lineEl).draw(dt, {
        curveType: trend.length > 2 ? "function" : "none",
        backgroundColor: "transparent",
        width: lineEl.clientWidth || 450,
        height: 300,
        legend: { position: "top" },
        chartArea: { left: 66, top: 34, width: "82%", height: "72%" },
        colors: ["#16a34a", "#dc2626"],
        lineWidth: 3,
        pointSize: 6,
        vAxis: { format: "₹#,###", minValue: 0, gridlines: { color: "#e2e8f0" } }
      });
    }
  } catch (err) {}
}
window.addEventListener("resize", () => { if (STATE.activeTab === "overview" && STATE.dashData) drawDashboardCharts(); });

/* ==================== HOME DASHBOARD ==================== */
function viewOverview() {
  const d = STATE.dashData;
  const a = d.accounts || {
    currentYM: new Date().toISOString().slice(0, 7),
    openingBalance: 0, totalReceived: 0, totalExpenses: 0, currentMonthExpensesTotal: 0,
    totalFundsInflow: 0, bankBalance: 0, totalCashInHand: 0, totalFundAvailable: 0,
    totalCurrentTenurePending: 0, totalOldCommitteePending: 0,
    pendingMaintenanceAmount: 0, expensesPlusPending: 0, projectedFundWithPending: 0,
    profitLoss: 0, profitLossPercent: 0, cashHoldings: [], currentMonthExpenses: [], pendingList: []
  };

  const activeNotices = d.notices || [];
  const activeEvents = d.events || [];
  const isProfit = Number(a.profitLoss || 0) >= 0;

  // 1. Blinking Personal Pendency Flash Banner (Top of Home Page for Members & Tenants)
  const mp = a.myPendency;
  const showPersonalPendency = (STATE.user.role === "Member" || STATE.user.role === "Tenant") && mp && mp.hasPendency && Number(mp.flatPendingTotal || 0) > 0;
  const allMyMonths = (mp?.allPendingMonths && mp.allPendingMonths.length) ? mp.allPendingMonths : (mp?.unpaidMonths || []);

  const myPendencyFlashBanner = showPersonalPendency ? `
    <div class="pendency-flash-banner">
      <div>
        <span class="pendency-blink-badge">🚨 MAINTENANCE PENDENCY ALERT — FLAT ${esc(mp.flatNo)}</span>
        <div style="font-size:0.9rem;margin-top:0.45rem;line-height:1.45;">
          ${mp.unpaidMonthsCount > 0
            ? `<b>${mp.unpaidMonthsCount} Month${mp.unpaidMonthsCount > 1 ? "s" : ""} Maintenance Pending</b> (₹${Number(mp.monthlyRate || 0).toLocaleString("en-IN")}/mo = ₹${Number(mp.monthsPendingAmount || 0).toLocaleString("en-IN")})`
            : ""}
          ${Number(mp.oldPending || 0) > 0
            ? `${mp.unpaidMonthsCount > 0 ? " &nbsp;+&nbsp; " : ""}<b>Previous Committee Dues: ₹${Number(mp.oldPending).toLocaleString("en-IN")}</b>`
            : ""}
        </div>
        ${(() => {
          const myRanges = formatMonthRanges(allMyMonths);
          const hasUnmappedOld = Number(mp.oldPending || 0) > 0 && !(mp.oldPendingMonths && mp.oldPendingMonths.length);
          if (!myRanges.length && !hasUnmappedOld) return "";
          return `<div class="pendency-month-chips">
            ${myRanges.map(r => `<span class="pendency-month-chip">📅 ${esc(r)}</span>`).join("")}
            ${hasUnmappedOld ? `<span class="pendency-month-chip">📌 + Old Dues ₹${Number(mp.oldPending).toLocaleString("en-IN")}</span>` : ""}
          </div>`;
        })()}
      </div>
      <div style="text-align:right;">
        <div style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.9;">Total Pending Payable</div>
        <div class="pendency-flash-amount">₹${Number(mp.flatPendingTotal || 0).toLocaleString("en-IN")}</div>
      </div>
    </div>` : "";

  // 2. KYSM Form Prompt Banner (Shown on Member & Tenant Home Pages until Submitted)
  const mk = d.myKysm;
  const isTenUser = STATE.user.role === "Tenant";
  const isPendingOwnerKysm = isTenUser && mk && mk.status === "Pending Owner Approval";
  const showKysmPrompt = (STATE.user.role === "Member" || isTenUser) && mk && mk.status !== "Submitted";

  const kysmPromptBanner = showKysmPrompt ? (
    isPendingOwnerKysm ? `
      <div class="kysm-prompt-banner" style="background:linear-gradient(135deg,#0f766e 0%,#115e59 100%);border-color:#fde047;">
        <div>
          <span class="kysm-prompt-badge" style="background:#fde047;color:#0f172a;">⏳ WAITING FOR FLAT OWNER APPROVAL (PAGE 8)</span>
          <div style="font-size:0.9rem;margin-top:0.42rem;line-height:1.45;">
            Your KYSM Form (Pages 1–7) has been submitted! Waiting for your <b>Flat ${esc(STATE.user.flatNo)} Owner</b> to approve Page 8 (automated reminders are sent twice daily until approved).
          </div>
        </div>
      </div>` : `
      <div class="kysm-prompt-banner">
        <div>
          <span class="kysm-prompt-badge">${mk.status === "Refill Requested" ? "🔁 KYSM RE-FILL REQUESTED" : mk.status === "Draft" ? `📝 KYSM DRAFT SAVED (PAGE ${mk.currentPage}/7)` : "📋 ACTION REQUIRED — KYSM FORM PENDING"}</span>
          <div style="font-size:0.9rem;margin-top:0.42rem;line-height:1.45;">
            ${mk.status === "Refill Requested"
              ? `<b>Remark:</b> ${esc(mk.refillRemark || "Please review and re-submit your KYSM form.")}`
              : `Please complete your <b>Know Your Society Member (KYSM) Form</b> (${isTenUser ? "7 pages — Flat Owner approves Page 8" : "7 pages"}) with family, support system, vehicle, pet &amp; ID details.`}
          </div>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button class="btn" style="background:#fde047;color:#1e1b4b;font-weight:800;white-space:nowrap;" type="button" onclick="openKysmModal()">
            ${mk.status === "Draft" ? "▶ Continue KYSM Form" : mk.status === "Refill Requested" ? "🔁 Re-Fill KYSM Form" : "📝 Fill KYSM Form Now"}
          </button>
          ${mk.formData ? `<button class="btn btn-outline" style="background:#ffffff;color:#1e1b4b;font-weight:800;white-space:nowrap;" type="button" onclick="openMyFormattedKysmPopup()">👁️ View Filled Form</button>` : ""}
        </div>
      </div>`
  ) : "";

  const pendingTenKysms = (STATE.user.role === "Member") ? (d.ownerPendingTenantKysms || []) : [];
  const ownerKysmFlashBanner = pendingTenKysms.length ? `
    <div class="kysm-owner-flash">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;align-items:center;">
        <div style="flex:1;min-width:220px;">
          <span class="badge" style="background:#fde047;color:#1e1b4b;font-weight:900;">🚨 ACTION REQUIRED — TENANT KYSM PAGE 8 OWNER APPROVAL</span>
          <div style="font-size:0.92rem;margin-top:0.4rem;">
            Your tenant <b>${esc(pendingTenKysms[0].applicantName || "Tenant")}</b> (Flat ${esc(STATE.user.flatNo)}) submitted KYSM Pages 1–7. Please review and complete <b>Page 8 Owner Approval</b> or send back to re-fill.
          </div>
        </div>
        <button type="button" class="btn" style="background:#fde047;color:#1e1b4b;font-weight:900;" onclick="openOwnerKysmReviewModal(0)">📋 Review &amp; Approve (Page 8)</button>
      </div>
    </div>` : "";

  const mJobsAll = d.maintenanceJobs || [];
  const mOngoing = mJobsAll.filter(j => j.stage === "Ongoing");
  const mUpcoming = mJobsAll.filter(j => j.stage === "Upcoming");
  const maintHomeStrip = (mOngoing.length || mUpcoming.length) ? `
    <div class="ment-home-strip">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;">
        <div>
          <strong style="color:#1e1b4b;font-size:0.92rem;">🛠️ Society Maintenance Updates</strong>
          <div style="font-size:0.82rem;color:#334155;margin-top:3px;">
            ${mOngoing.length ? `<b>${mOngoing.length} Ongoing:</b> ${esc(mOngoing[0].title)}${mOngoing[0].endDate ? ` (Ends ${esc(mOngoing[0].endDate)} • ${esc(mOngoing[0].endPrecision)})` : ""}` : ""}
            ${mOngoing.length && mUpcoming.length ? " &nbsp;|&nbsp; " : ""}
            ${mUpcoming.length ? `<b>${mUpcoming.length} Upcoming:</b> ${esc(mUpcoming[0].title)}${mUpcoming[0].startDate ? ` (Starts ${esc(mUpcoming[0].startDate)})` : ""}` : ""}
          </div>
        </div>
        <button type="button" class="btn btn-outline" style="padding:0.32rem 0.72rem;font-size:0.78rem;" onclick="switchPortalTab('maintenanceHub')">View Maintenance Details →</button>
      </div>
    </div>` : "";

  const bankInAfter = Number(a.bankReceiptsAfter || 0) + Number(a.bankDepositsAfter || 0);
  const bankOutAfter = Number(a.bankExpensesAfter || 0) + Number(a.bankWithdrawalsAfter || 0);
  const bankFlashBanner = `
    <div class="bank-flash-banner">
      <div>
        <span class="bank-live-pill">🏦 LIVE SOCIETY BANK BALANCE</span>
        <div style="font-size:0.86rem;opacity:0.92;margin-top:0.4rem;">
          ${a.hasSharedBank
            ? `Verified Base: <b>₹${Number(a.publishedBankBalance || 0).toLocaleString("en-IN")}</b> (${esc(a.bankUpdatedBy)} • ${esc(a.bankUpdatedAt)})${(bankInAfter > 0 || bankOutAfter > 0) ? ` &nbsp;|&nbsp; Auto-Synced: <b>+₹${bankInAfter.toLocaleString("en-IN")}</b> In / <b>−₹${bankOutAfter.toLocaleString("en-IN")}</b> Out` : ""}${a.bankNote ? ` • ${esc(a.bankNote)}` : ""}`
            : "Synced live from Society Accounts (Update anytime from Account Entries)"}
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.85;">Current Balance in Bank Account</div>
        <div class="bank-flash-amount">₹${Number(a.bankBalance || 0).toLocaleString("en-IN")}</div>
      </div>
    </div>`;

  if (activeNotices.length) {
    setTimeout(() => trackActiveNoticesSeen(activeNotices), 400);
  }
  if (activeEvents.length) {
    setTimeout(() => trackActiveEventsSeen(activeEvents), 550);
  }

  const renderNoticeAttBtn = n => {
    const u = n.attachmentUrl || n["Attachment URL"] || "";
    const nm = n.attachmentName || n["Attachment Name"] || "View Attachment";
    if (!u || !String(u).startsWith("http")) return "";
    return `<div style="margin-top:0.5rem;"><a class="btn btn-outline" style="padding:0.3rem 0.7rem;font-size:0.8rem;text-decoration:none;display:inline-flex;align-items:center;gap:0.35rem;" href="${esc(u)}" target="_blank" rel="noopener">📎 ${esc(nm)}</a></div>`;
  };

  const spotlight = activeNotices.length ? `
    <div class="notice-spotlight">
      <div class="notice-spotlight-header">
        <span class="notice-pulse-badge">🔔 IMPORTANT NOTICE</span>
        <span class="badge">${esc(activeNotices[0]["Target Portal"])} • ${esc(activeNotices[0].Date)}</span>
      </div>
      <h3 style="color:#78350f;margin-bottom:0.35rem;">${esc(activeNotices[0].Title)}</h3>
      <p>${esc(activeNotices[0].Message)}</p>
      ${renderNoticeAttBtn(activeNotices[0])}
      <small style="color:#92400e;font-weight:600;display:block;margin-top:0.45rem;">Issued by: ${esc(activeNotices[0]["Posted By"])}</small>
    </div>` : "";

  const eventSpotlight = activeEvents.length ? `
    <div class="event-spotlight">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.45rem;margin-bottom:0.45rem;">
        <span class="event-badge-pill">📅 UPCOMING SOCIETY EVENT</span>
        <span class="badge">${esc(activeEvents[0]["Target Portal"])} • Posted ${esc(activeEvents[0].Date)}</span>
      </div>
      <h3 style="color:#1e1b4b;margin:0 0 0.35rem;">${esc(activeEvents[0].Title)}</h3>
      <div class="event-meta-row">
        ${activeEvents[0]["Event Date"] ? `<span class="event-meta-chip">📆 ${esc(activeEvents[0]["Event Date"])}</span>` : ""}
        ${activeEvents[0]["Event Time"] ? `<span class="event-meta-chip">⏰ ${esc(activeEvents[0]["Event Time"])}</span>` : ""}
        ${activeEvents[0]["Venue"] ? `<span class="event-meta-chip">📍 ${esc(activeEvents[0]["Venue"])}</span>` : ""}
      </div>
      <p style="margin:0.35rem 0 0;color:#1e293b;">${esc(activeEvents[0].Message)}</p>
      ${renderNoticeAttBtn(activeEvents[0])}
      <small style="color:#3730a3;font-weight:700;display:block;margin-top:0.45rem;">Shared by: ${esc(activeEvents[0]["Posted By"])}</small>
    </div>` : "";

  const cashHoldersHtml = (a.cashHoldings || []).length
    ? `<div class="holder-pill-grid">${a.cashHoldings.map(h => `<div class="holder-pill"><span>👤 ${esc(h.name)}</span><span class="holder-amt">₹${Number(h.amount).toLocaleString("en-IN")}</span></div>`).join("")}</div>`
    : `<p class="muted-text">No cash currently held by any society member.</p>`;

  const curExpRows = (a.currentMonthExpenses || []).slice().reverse().map(r => `
    <tr>
      <td>${esc(String(r.Date || "").slice(0, 10))}</td>
      <td><span class="badge">${esc(r.Category)}</span></td>
      <td>${esc(r["Expense Description"] || r.Remarks || "—")}</td>
      <td>${esc(r["Payment Mode"])}</td>
      <td style="font-weight:700;color:#dc2626;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
    </tr>`).join("");

  const upList = a.upcomingExpenses || [];
  const upRows = upList.map(u => `
    <tr>
      <td><span class="badge" style="background:${u.expenseType === "Regular" ? "#dbeafe;color:#1e40af" : "#f3e8ff;color:#6b21a8"};">${esc(u.expenseType)}</span></td>
      <td><b>${esc(u.title)}</b>${u.remarks ? `<br><small class="muted-text">${esc(u.remarks)}</small>` : ""}</td>
      <td><span class="badge" style="background:${u.isPastDue ? "#fee2e2;color:#991b1b" : "#fef3c7;color:#92400e"};">${u.isPastDue ? "⚠️ Overdue: " : ""}${esc(formatYMShort(u.month))}</span></td>
      <td>${esc(u.dueDate || "—")}</td>
      <td style="font-weight:700;color:#b45309;">₹${Number(u.amount || 0).toLocaleString("en-IN")}</td>
    </tr>`).join("");

  const upcomingExpensesCard = `
    <div class="card">
      <div class="flex-between">
        <h3>📅 Upcoming &amp; Regular Unpaid Expenses (Total: ₹${Number(a.totalUpcomingExpenses || 0).toLocaleString("en-IN")})</h3>
        <span class="badge" style="background:#fef3c7;color:#92400e;">${upList.length} Unpaid • Auto-clears when paid</span>
      </div>
      <div class="dash-scroll-table">
        <table>
          <thead><tr><th>Type</th><th>Expense Head / Details</th><th>Month</th><th>Expected Date</th><th>Est. Amount (₹)</th></tr></thead>
          <tbody>${upRows || "<tr><td colspan='5'>🎉 No unpaid upcoming expenses right now!</td></tr>"}</tbody>
        </table>
      </div>
    </div>`;

  const pendingRows = (a.pendingList || []).map(p => {
    const monthsList = (p.allPendingMonths && p.allPendingMonths.length) ? p.allPendingMonths : (p.unpaidMonths || []);
    const groupedRanges = formatMonthRanges(monthsList);
    const hasUnmappedOld = Number(p.oldPending || 0) > 0 && !(p.oldPendingMonths && p.oldPendingMonths.length);
    const rangeBadges = groupedRanges.map(r => `<span class="badge" style="background:#fee2e2;color:#991b1b;margin:2px;">${esc(r)}</span>`).join("");
    const oldBadge = hasUnmappedOld ? `<span class="badge" style="background:#fef3c7;color:#92400e;margin:2px;">+ Old Dues ₹${Number(p.oldPending).toLocaleString("en-IN")}</span>` : "";
    return `
      <tr>
        <td><b>${esc(p.flatNo)}</b><br><small class="muted-text">${esc(p.flatType)} • ${p.isClosed ? "Closed (Half)" : esc(p.flatStatus)}</small></td>
        <td>${esc(p.ownerName)}${p.tenantName ? `<br><small class="muted-text">Tenant: ${esc(p.tenantName)}</small>` : ""}</td>
        <td>₹${Number(p.monthlyRate || 0).toLocaleString("en-IN")}/mo</td>
        <td style="font-weight:700;color:#dc2626;">₹${Number(p.flatPendingTotal || 0).toLocaleString("en-IN")}</td>
        <td>${rangeBadges}${oldBadge || (!rangeBadges ? `<span class="badge" style="background:#fee2e2;color:#991b1b;">Old Dues Pending</span>` : "")}</td>
        ${(STATE.user.role === "Admin" || STATE.user.subRole === "Head" || STATE.user.subRole === "Account")
          ? `<td><button type="button" class="btn btn-outline" style="padding:0.22rem 0.5rem;font-size:0.74rem;" onclick="publishMaintenancePendencyNotification('${esc(p.flatNo)}', this)">🔔 Notify</button></td>` : ""}
      </tr>`;
  }).join("");

  const noticesHtml = activeNotices.length
    ? activeNotices.map(n => `<div class="notice-item-card"><div class="flex-between"><h4>📢 ${esc(n.Title)}</h4><span class="badge">${esc(n["Target Portal"])} • ${esc(n.Date)}</span></div><p style="margin-top:0.35rem;">${esc(n.Message)}</p>${renderNoticeAttBtn(n)}<small class="muted-text" style="display:block;margin-top:0.35rem;">By: ${esc(n["Posted By"])}</small></div>`).join("")
    : "<p class='muted-text'>No active notices.</p>";

  const canVote = STATE.user.role === "Member" || STATE.user.role === "Tenant";
  const pollsHtml = (d.polls || []).length ? d.polls.map(pl => {
    const resHtml = (pl.results || []).map((r, ri) => {
      const bars = Object.entries(r.counts).map(([ch, cnt]) => {
        const pct = r.totalVotes ? Math.round((cnt / r.totalVotes) * 100) : 0;
        const vs = r.votersByChoice?.[ch] || [];
        return `
          <div class="poll-result-row">
            <div class="poll-result-meta"><span><strong>${esc(ch)}</strong></span><span><b>${cnt}</b> (${pct}%)</span></div>
            <div class="poll-bar-bg"><div class="poll-bar-fill" style="width:${pct}%"></div></div>
            ${vs.length ? `<div class="voter-chips">${vs.map(v => `<span class="voter-chip">👤 ${esc(v)}</span>`).join("")}</div>` : ""}
          </div>`;
      }).join("");
      return `<div style="margin-bottom:0.85rem;"><div style="font-weight:700;font-size:0.9rem;margin-bottom:0.35rem;">Q${ri + 1}. ${esc(r.question)}</div>${bars}</div>`;
    }).join("");

    const vForm = !canVote ? "" : !pl.userVoted ? `
      <form onsubmit="submitPollVote(event,'${esc(pl.pollId)}',${pl.questions.length})">
        ${pl.questions.map((q, qi) => `
          <div class="poll-question-block">
            <div class="poll-question-title">${qi + 1}. ${esc(q.text)}</div>
            ${(q.choices || []).map(c => `<label class="poll-option-label"><input type="radio" name="q_${qi}" value="${esc(c)}" required /><span>${esc(c)}</span></label>`).join("")}
          </div>`).join("")}
        <button class="btn btn-success full-width" type="submit">✓ Cast My Vote</button>
      </form>` : `<div class="poll-voted-banner">✓ Your vote has been recorded.</div>`;

    return `
      <div class="poll-card">
        <div class="poll-card-header">
          <div><h4>${esc(pl.title)}</h4><div class="poll-meta">By ${esc(pl.createdBy || "Committee")} • ${esc(pl.createdAt)}</div></div>
          <span class="poll-pill">${esc(pl.target)} • ${pl.totalVotes || 0} Votes</span>
        </div>
        <div class="poll-body">
          ${vForm}
          <div class="poll-results-box">
            <div class="poll-results-title"><span>Live Poll Results</span><span>Total: ${pl.totalVotes || 0}</span></div>
            ${resHtml}
          </div>
        </div>
      </div>`;
  }).join("") : "<p class='muted-text'>No active polls right now.</p>";

  const expPlusPend = Number(a.expensesPlusPending ?? (Number(a.totalExpenses || 0) + Number(a.pendingMaintenanceAmount || 0)));

  return `
    ${renderLiveDashMetaBarHtml()}
    ${renderMyReceiptMonthPromptsHtml()}
    ${myPendencyFlashBanner}
    ${kysmPromptBanner}
    ${ownerKysmFlashBanner}
    ${maintHomeStrip}
    ${bankFlashBanner}
    ${buildHomeElectionBannerHtml()}
    ${spotlight}
    ${eventSpotlight}
    <div class="dash-kpi-grid">
      <div class="dash-kpi-card kpi-bank">
        <div class="dash-kpi-label">🏦 Society Bank Account</div>
        <div class="dash-kpi-value">₹${Number(a.bankBalance || 0).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">Base ₹${Number(a.publishedBankBalance ?? a.openingBalance ?? 0).toLocaleString("en-IN")} + In ₹${bankInAfter.toLocaleString("en-IN")}${Number(a.bankWithdrawalsAfter || 0) > 0 ? ` − Handover ₹${Number(a.bankWithdrawalsAfter).toLocaleString("en-IN")}` : ""}${Number(a.bankExpensesAfter || 0) > 0 ? ` − Bank Exp ₹${Number(a.bankExpensesAfter).toLocaleString("en-IN")}` : ""}</div>
      </div>
      <div class="dash-kpi-card kpi-cash">
        <div class="dash-kpi-label">💵 Society Cash in Hand</div>
        <div class="dash-kpi-value">₹${Number(a.totalCashInHand || 0).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">Held by ${(a.cashHoldings || []).length} society member(s)</div>
      </div>
      <div class="dash-kpi-card kpi-expense">
        <div class="dash-kpi-label">🧾 Total Expenses</div>
        <div class="dash-kpi-value">₹${Number(a.totalExpenses || 0).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">This Month (${esc(a.currentYM)}): ₹${Number(a.currentMonthExpensesTotal || 0).toLocaleString("en-IN")} (${(a.currentMonthExpenses || []).length} entries)</div>
      </div>
      <div class="dash-kpi-card kpi-pending">
        <div class="dash-kpi-label">⏳ Total Pending Dues</div>
        <div class="dash-kpi-value">₹${Number(a.pendingMaintenanceAmount || 0).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">Current: ₹${Number(a.totalCurrentTenurePending || 0).toLocaleString("en-IN")} + Old Committee: ₹${Number(a.totalOldCommitteePending || 0).toLocaleString("en-IN")}</div>
      </div>
      <div class="dash-kpi-card ${isProfit ? "kpi-profit" : "kpi-loss"}">
        <div class="dash-kpi-label">📈 Net ${isProfit ? "Surplus (Profit)" : "Deficit (Loss)"}</div>
        <div class="dash-kpi-value">${isProfit ? "+" : "-"}₹${Math.abs(Number(a.profitLoss || 0)).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">${a.profitLossPercent}% • Avail ₹${Number(a.totalFundAvailable || 0).toLocaleString("en-IN")} vs Exp+Pend ₹${expPlusPend.toLocaleString("en-IN")}</div>
      </div>
      <div class="dash-kpi-card kpi-net">
        <div class="dash-kpi-label">🏛️ Total Fund Available</div>
        <div class="dash-kpi-value">₹${Number(a.totalFundAvailable || 0).toLocaleString("en-IN")}</div>
        <div class="dash-kpi-sub">Bank ₹${Number(a.bankBalance || 0).toLocaleString("en-IN")} + Cash ₹${Number(a.totalCashInHand || 0).toLocaleString("en-IN")}${Number(a.generalCashNetAfter || 0) !== 0 ? ` ${Number(a.generalCashNetAfter) > 0 ? "+" : "−"} Gen.Cash ₹${Math.abs(Number(a.generalCashNetAfter)).toLocaleString("en-IN")}` : ""} • +Pend = ₹${Number(a.projectedFundWithPending || 0).toLocaleString("en-IN")}</div>
      </div>
    </div>

    <div class="card">
      <div class="flex-between"><h3>🤝 Society Cash Holding by Members</h3><span class="badge">Live Cash Accountability</span></div>
      ${cashHoldersHtml}
    </div>

    <!-- INTERACTIVE GRAPH FILTER BAR -->
    <div class="card" style="padding:0.95rem 1.15rem;">
      <div class="flex-between" style="margin-bottom:0.55rem;">
        <h3 style="font-size:0.98rem;">📊 Funds Available vs. Expenditures — Graph Filters</h3>
        <label style="display:inline-flex;align-items:center;gap:0.4rem;margin:0;font-size:0.82rem;cursor:pointer;">
          <input type="checkbox" id="dashIncOpening" checked onchange="drawDashboardCharts()" style="width:auto;margin:0;" />
          Include Opening Balance (₹${Number(a.openingBalance || 0).toLocaleString("en-IN")})
        </label>
      </div>
      <div class="report-filter-bar" style="margin-bottom:0;">
        <div>
          <label>Filter Mode</label>
          <select id="dashChartMode" onchange="toggleDashChartFilters();drawDashboardCharts();" style="margin:0;">
            <option value="all">All Time</option>
            <option value="date">Date Range</option>
            <option value="month">Month Wise</option>
            <option value="year">Year Wise</option>
          </select>
        </div>
        <div id="dcFromWrap" class="hidden"><label>From Date</label><input type="date" id="dashChartFrom" onchange="drawDashboardCharts()" style="margin:0;" /></div>
        <div id="dcToWrap" class="hidden"><label>To Date</label><input type="date" id="dashChartTo" onchange="drawDashboardCharts()" style="margin:0;" /></div>
        <div id="dcMonthWrap" class="hidden"><label>Select Month</label><input type="month" id="dashChartMonth" value="${esc(a.currentYM)}" onchange="drawDashboardCharts()" style="margin:0;" /></div>
        <div id="dcYearWrap" class="hidden"><label>Select Year</label><input type="number" id="dashChartYear" value="${esc(String(a.currentYM || "2026").slice(0, 4))}" min="2020" max="2035" onchange="drawDashboardCharts()" style="margin:0;" /></div>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:1.25rem;">
      <div class="chart-card"><h3>🥧 Total Funds Available vs. Expenditures (3D Pie)</h3><div id="dashPieChart" class="chart-box"></div></div>
      <div class="chart-card"><h3>📈 Total Funds Available vs. Expenditures (Trend)</h3><div id="dashLineChart" class="chart-box"></div></div>
    </div>

    ${upcomingExpensesCard}

    <div class="grid grid-2" style="margin-bottom:1.25rem;">
      <div class="card">
        <div class="flex-between"><h3>🧾 Current Month Expenses (${esc(a.currentYM)})</h3><span class="badge">${(a.currentMonthExpenses || []).length} Entries</span></div>
        <div class="dash-scroll-table">
          <table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Mode</th><th>Amount</th></tr></thead><tbody>${curExpRows || "<tr><td colspan='5'>No expenses this month.</td></tr>"}</tbody></table>
        </div>
      </div>
      <div class="card">
        <div class="flex-between">
          <h3>⏳ Pending Payments (Total: ₹${Number(a.pendingMaintenanceAmount || 0).toLocaleString("en-IN")})</h3>
          <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
            <span class="badge" style="background:#fee2e2;color:#991b1b;">${(a.pendingList || []).length} Pending</span>
            ${(STATE.user.role === "Admin" || STATE.user.subRole === "Head" || STATE.user.subRole === "Account") && (a.pendingList || []).length
              ? `<button type="button" class="pendency-broadcast-btn" onclick="publishMaintenancePendencyNotification('ALL', this)">📢 Publish Pendency Alert</button>` : ""}
          </div>
        </div>
        <div class="dash-scroll-table">
          <table><thead><tr><th>Flat</th><th>Member / Tenant</th><th>Rate</th><th>Pending (₹)</th><th>Pending Month(s)</th>${(STATE.user.role === "Admin" || STATE.user.subRole === "Head" || STATE.user.subRole === "Account") ? "<th>Alert</th>" : ""}</tr></thead><tbody>${pendingRows || "<tr><td colspan='6'>🎉 All flats up to date!</td></tr>"}</tbody></table>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card"><h3>📢 All Notices</h3>${noticesHtml}</div>
      <div class="card">
        <h3>📅 Society Events</h3>
        ${activeEvents.length ? activeEvents.map(ev => `
          <div class="event-item-card">
            <div class="flex-between" style="flex-wrap:wrap;gap:0.35rem;">
              <h4 style="margin:0;color:#1e1b4b;">📅 ${esc(ev.Title)}</h4>
              <span class="badge">${esc(ev["Target Portal"])}</span>
            </div>
            <div class="event-meta-row">
              ${ev["Event Date"] ? `<span class="event-meta-chip">📆 ${esc(ev["Event Date"])}</span>` : ""}
              ${ev["Event Time"] ? `<span class="event-meta-chip">⏰ ${esc(ev["Event Time"])}</span>` : ""}
              ${ev["Venue"] ? `<span class="event-meta-chip">📍 ${esc(ev["Venue"])}</span>` : ""}
            </div>
            <p style="margin:0.3rem 0 0;">${esc(ev.Message)}</p>
            ${renderNoticeAttBtn(ev)}
            <small class="muted-text" style="display:block;margin-top:0.35rem;">By: ${esc(ev["Posted By"])} • ${esc(ev.Date)}</small>
          </div>`).join("") : "<p class='muted-text'>No active society events.</p>"}
      </div>
    </div>
    <div class="card" style="margin-top:1rem;"><h3>📊 Active Polls &amp; Live Results</h3>${pollsHtml}</div>`;
}

/* ==================== ACCOUNTS & EXCEL STATEMENT VIEW ==================== */
function viewAccounts() {
  const a = STATE.dashData.accounts || {
    openingBalance: 0, totalReceived: 0, totalExpenses: 0, totalFundAvailable: 0,
    profitLoss: 0, profitLossPercent: 0, myTotalPaid: 0, myPendingOld: 0, receives: [], expenses: []
  };
  const isProfit = Number(a.profitLoss || 0) >= 0;
  const isResident = STATE.user.role === "Member" || STATE.user.role === "Tenant";
  const allowReceiptPdf = !isResident;

  const residentSelfReceiptHtml = isResident ? buildResidentSelfReceiptSectionHtml() : "";
  const allReceives = (a.receives || []).slice().reverse();
  const recRows = allReceives.map((r, i) => `
    <tr>
      <td>${esc(String(r.Date || "").slice(0, 10))}</td>
      <td><b>${esc(r["Flat No."])}</b></td>
      <td>${esc(r["Owner Name"])}<br><small class="muted-text">${esc(r["Paid By"] || "Owner")}</small></td>
      <td>${esc(r.Category)}</td>
      <td>${esc(r["Covered Months"] || "—")}</td>
      <td>${esc(r["Payment Mode"])}</td>
      <td style="font-weight:700;color:#16a34a;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
      ${allowReceiptPdf ? `<td><button class="btn btn-outline" type="button" style="padding:0.28rem 0.6rem;font-size:0.78rem;" onclick="downloadReceiptPdf('${esc(r["Receipt ID"] || "")}',${i},true)">📄 PDF</button>${STATE.user?.role === "Admin" && r["Receipt ID"] ? ` <button class="btn btn-danger" type="button" style="padding:0.25rem 0.5rem;font-size:0.72rem;" title="Remove from Portal View (Keep in Sheet)" onclick="adminSoftDeleteUiEntry('RECEIPT','${esc(r["Receipt ID"])}','Receipt ${esc(r["Flat No."])} ₹${Number(r.Amount || 0)}')">🗑️</button>` : ""}</td>` : ""}
    </tr>`).join("");

  const expRows = (a.expenses || []).slice(-30).reverse().map(r => {
    const advTag = renderAdvanceBadgeHtml(r);
    return `
    <tr>
      <td>${esc(String(r.Date || "").slice(0, 10))}</td>
      <td><span class="badge">${esc(r.Category)}</span>${advTag}</td>
      <td>${esc(r["Expense Description"] || r.Remarks || "—")}</td>
      <td>${esc(r["Vendor / Payee"])}</td>
      <td>${esc(r["Payment Mode"])}</td>
      <td>${esc(r["Bill Ref"] || "—")}</td>
      <td style="font-weight:700;color:#dc2626;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
    </tr>`;
  }).join("");

  return `
    ${residentSelfReceiptHtml}
    <div class="grid grid-4" style="margin-bottom:1.25rem;">
      <div class="stat-box"><h4>Total Fund Received</h4><p style="color:#16a34a;">₹${Number(a.totalReceived || 0).toLocaleString("en-IN")}</p></div>
      <div class="stat-box"><h4>Total Expenses</h4><p style="color:#dc2626;">₹${Number(a.totalExpenses || 0).toLocaleString("en-IN")}</p></div>
      <div class="stat-box"><h4>Total Fund Available (incl. Bank)</h4><p>₹${Number(a.totalFundAvailable || 0).toLocaleString("en-IN")}</p></div>
      <div class="stat-box">
        <h4>Net ${isProfit ? "Surplus (Profit)" : "Deficit (Loss)"}</h4>
        <p style="color:${isProfit ? "#16a34a" : "#dc2626"};">
          ${isProfit ? "+" : "-"}₹${Math.abs(Number(a.profitLoss || 0)).toLocaleString("en-IN")}
          <small style="font-size:0.85rem;">(${a.profitLossPercent || 0}%)</small>
        </p>
      </div>
    </div>
    ${isResident ? `<div class="card" style="background:#fffbeb;border:1px solid #fde68a;"><strong>My Flat (${esc(STATE.user.flatNo)}):</strong> Paid: <b>₹${Number(a.myTotalPaid || 0).toLocaleString("en-IN")}</b> | Old Pendency: <b style="color:#dc2626;">₹${Number(a.myPendingOld || 0).toLocaleString("en-IN")}</b> &nbsp; <small class="muted-text">(Download your own flat's PDF receipts from the <b>My Receipts</b> tab)</small></div>` : ""}
    <div class="card">
      <h3>📥 Download Dynamic Excel Financial Statement (.xlsx)</h3>
      <p class="muted-text" style="font-size:0.82rem;margin-bottom:0.5rem;">Generates 5 formula-linked worksheets: Summary, Receipts, Payments, Bank Reconciliation &amp; Pending Maintenance.</p>
      <div class="grid grid-4" style="margin-top:0.5rem;">
        <div><label>Filter Mode</label><select id="expFilterMode" onchange="toggleExportInputs()"><option value="date">Date Range</option><option value="month">Month Wise</option><option value="year">Year Wise</option></select></div>
        <div id="expDateWrap"><label>From Date</label><input type="date" id="expFrom" /></div>
        <div id="expDateWrap2"><label>To Date</label><input type="date" id="expTo" /></div>
        <div id="expMonthWrap" class="hidden"><label>Select Month</label><input type="month" id="expMonth" /></div>
        <div id="expYearWrap" class="hidden"><label>Select Year</label><input type="number" id="expYear" value="${new Date().getFullYear()}" min="2020" max="2035" /></div>
      </div>
      <button class="btn btn-success" type="button" onclick="exportAccountsExcel()">📥 Download Dynamic Excel Statement</button>
    </div>
    <div class="card">
      <div class="flex-between" style="margin-bottom:0.5rem;">
        <h3>All Society Maintenance &amp; Receipts — Members &amp; Tenants (${allReceives.length})</h3>
      </div>
      <div class="dash-scroll-table" style="max-height:460px;">
        <table>
          <thead><tr><th>Date</th><th>Flat</th><th>Owner / Paid By</th><th>Category</th><th>Months</th><th>Mode</th><th>Amount</th>${allowReceiptPdf ? "<th>Receipt</th>" : ""}</tr></thead>
          <tbody>${recRows || `<tr><td colspan='${allowReceiptPdf ? 8 : 7}'>No receipts yet.</td></tr>`}</tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <h3>Recent Expenses (Account-Expences)</h3>
      <div class="dash-scroll-table" style="max-height:420px;">
        <table>
          <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Vendor / Payee</th><th>Mode</th><th>Bill Ref</th><th>Amount</th></tr></thead>
          <tbody>${expRows || "<tr><td colspan='7'>No expenses yet.</td></tr>"}</tbody>
        </table>
      </div>
    </div>`;
}

/* ==================== ACCOUNT ENTRIES ==================== */
const STANDARD_UPI_APPS = [
  "UPI - Google Pay (GPay)",
  "UPI - PhonePe",
  "UPI - Paytm",
  "UPI - BHIM UPI",
  "UPI - Amazon Pay",
  "UPI - CRED Pay",
  "UPI - Navi UPI",
  "UPI - WhatsApp Pay",
  "UPI - Mobikwik",
  "UPI - Freecharge",
  "UPI - Super.money",
  "UPI - Slice / FamPay / Jupiter",
  "UPI - Bank App (SBI YONO / HDFC / ICICI iMobile / Axis / Kotak)",
  "UPI - Other UPI App"
];

function buildPaymentModeOptionsHtml({ defaultMode = "UPI - Google Pay (GPay)", cashHolders = [], includeCashHolders = false, cashLabel = "Cash" } = {}) {
  const sel = v => (v === defaultMode ? "selected" : "");
  const upiOpts = STANDARD_UPI_APPS.map(u => `<option value="${esc(u)}" ${sel(u)}>${esc(u)}</option>`).join("");
  const holderOpts = includeCashHolders && cashHolders.length
    ? `<optgroup label="💵 Member Cash / Fund Holdings">${cashHolders.map(h =>
        `<option value="Cash - ${esc(h.name)}">💵 Cash Held by: ${esc(h.name)} (Bal: ₹${Number(h.amount).toLocaleString("en-IN")})</option>`
      ).join("")}</optgroup>`
    : "";
  return `
    <optgroup label="📱 UPI Apps">
      ${upiOpts}
    </optgroup>
    <optgroup label="🏦 Bank Transfer &amp; Instruments">
      <option value="Bank Transfer (NEFT / RTGS / IMPS)" ${sel("Bank Transfer (NEFT / RTGS / IMPS)")}>Bank Transfer (NEFT / RTGS / IMPS)</option>
      <option value="Cheque" ${sel("Cheque")}>Cheque</option>
      <option value="Demand Draft (DD)" ${sel("Demand Draft (DD)")}>Demand Draft (DD)</option>
    </optgroup>
    <optgroup label="💵 Cash">
      <option value="Cash" ${sel("Cash")}>${esc(cashLabel)}</option>
    </optgroup>
    ${holderOpts}`;
}

function getCommitteeMembersForAccounts() {
  const posList = (STATE.dashData?.allPositions && STATE.dashData.allPositions.length)
    ? STATE.dashData.allPositions
    : (STATE.publicData?.committee || []);
  const seen = new Set();
  const out = [];
  posList.forEach(p => {
    const nm = String(p.name || "").trim();
    const pos = String(p.position || "").trim();
    const flat = String(p.flatNo || "").trim();
    const displayName = nm || pos;
    if (!displayName) return;
    const key = displayName.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ name: displayName, position: pos, flatNo: flat });
  });
  return out;
}

function viewAccountEntry() {
  const a = STATE.dashData.accounts || {};
  const flatOpts = (STATE.dashData.flats || []).map(f => `<option value="${esc(f.flatNo)}" data-owner="${esc(f.ownerName)}">${esc(f.flatNo)} — ${esc(f.ownerName)}</option>`).join("");
  const payCatsRaw = a.paymentCategories || ["Monthly Maintenance", "Dues", "Penalties", "Other"];
  const payCats = payCatsRaw.some(c => /outside|external|donation|interest/i.test(c))
    ? payCatsRaw
    : [...payCatsRaw, "Outside / External Fund"];
  const expCats = a.expenseCategories || [];
  const cashHolders = (a.cashHoldings || []).filter(h => h.amount > 0);
  const today = new Date().toISOString().slice(0, 10), curMonth = today.slice(0, 7);
  const nextMonthDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const nextMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, "0")}`;
  const ratesList = (a.maintenanceRates && a.maintenanceRates.length)
    ? a.maintenanceRates
    : [{ flatType: "2BHK", rate: 1300, closedPct: 50 }, { flatType: "3BHK", rate: 1500, closedPct: 50 }, { flatType: "House", rate: 1500, closedPct: 50 }];

  const defaultRegularHeads = [
    "Guard Salary", "Electricity Bill", "Garbage Box Cleaning",
    "Lift Maintenance", "Sweeper / Housekeeping", "Water / Motor / Other Regular"
  ];
  const upUnpaidList = a.upcomingExpenses || [];
  const upManageRows = upUnpaidList.map(u => `
    <tr>
      <td><span class="badge" style="background:${u.expenseType === "Regular" ? "#dbeafe;color:#1e40af" : "#f3e8ff;color:#6b21a8"};">${esc(u.expenseType)}</span></td>
      <td><b>${esc(u.title)}</b>${u.remarks ? `<br><small class="muted-text">${esc(u.remarks)}</small>` : ""}</td>
      <td><span class="badge" style="background:${u.isPastDue ? "#fee2e2;color:#991b1b" : "#fef3c7;color:#92400e"};">${u.isPastDue ? "⚠️ Overdue: " : ""}${esc(formatYMShort(u.month))}</span></td>
      <td>${esc(u.dueDate || "—")}</td>
      <td style="font-weight:700;color:#b45309;">₹${Number(u.amount || 0).toLocaleString("en-IN")}</td>
      <td style="white-space:nowrap;">
        <button type="button" class="btn btn-success" style="padding:0.26rem 0.55rem;font-size:0.76rem;" onclick="markUpcomingPaid('${esc(u.upcomingId)}','${esc(u.title)}')">✓ Mark Paid</button>
        <button type="button" class="btn btn-danger" style="padding:0.26rem 0.55rem;font-size:0.76rem;" onclick="removeUpcomingExpense('${esc(u.upcomingId)}','${esc(u.title)}')">🗑️</button>
      </td>
    </tr>`).join("");

  const cbRows = (a.cashBankLogs || []).slice(0, 12).map(l => `
    <tr>
      <td>${esc(String(l.Date || "").slice(0, 10))}</td>
      <td><span class="badge">${esc(l["Transaction Type"])}</span>${l["Payment Mode"] ? `<br><small class="muted-text">${esc(l["Payment Mode"])}</small>` : ""}</td>
      <td>${esc(l["From Person"] || "Society Bank")}</td>
      <td>${esc(l["To Person / Holder"] || "Society Bank")}${l["Recipient Role"] ? `<br><small class="muted-text">${esc(l["Recipient Role"])}</small>` : ""}</td>
      <td><b>₹${Number(l.Amount || 0).toLocaleString("en-IN")}</b></td>
      <td>${esc(l["Reference / Slip No."] || "—")}</td>
      <td>${esc(l.Remarks || "—")}</td>
    </tr>`).join("");

  return `${buildAccountV13ActionPanelsHtml()}` + `
    <div class="acct-form-card">
      <div class="acct-card-header acct-header-bank">
        <div class="acct-header-icon">🏦</div>
        <div>
          <h3>Current Balance in Society Bank Account</h3>
          <p>Flashes live on the Home Page of every portal &amp; syncs to the Dynamic Excel Statement</p>
        </div>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitBankBalance(event)">
          <div class="grid grid-4">
            <div>
              <label for="curBankMode">Balance Calculation Mode</label>
              <select id="curBankMode" onchange="onBankModeChange()">
                <option value="ALL_TX" ${(a.bankBalanceMode || "ALL_TX") === "ALL_TX" ? "selected" : ""}>Starting Bank Balance (Apply ALL Sheet Entries)</option>
                <option value="AUTO" ${a.bankBalanceMode === "AUTO" ? "selected" : ""}>Auto from Opening Balance (Full Ledger)</option>
                <option value="SNAPSHOT" ${a.bankBalanceMode === "SNAPSHOT" ? "selected" : ""}>Passbook Snapshot as of Now (Future Entries Only)</option>
              </select>
            </div>
            <div id="curBankBalWrap"><label for="curBankBal">Base / Starting Bank Balance (₹)</label><input type="number" id="curBankBal" step="0.01" value="${Number(a.publishedBankBalance ?? a.openingBalance ?? 0)}" required /></div>
            <div><label for="curBankNote">Bank Statement Date / Note (Optional)</label><input type="text" id="curBankNote" value="${esc(a.bankNote || "")}" placeholder="e.g., Verified as per Society Bank Passbook" /></div>
            <div style="align-self:end;"><button class="btn acct-submit-btn acct-btn-bank" style="margin:0;" type="submit">✓ Save Bank Settings</button></div>
          </div>
          <small class="muted-text" style="display:block;margin-top:0.55rem;">
            Mode: <b>${esc(a.bankBalanceMode || "ALL_TX")}</b> &nbsp;|&nbsp;
            Base: <b>₹${Number(a.publishedBankBalance ?? a.openingBalance ?? 0).toLocaleString("en-IN")}</b>
            + Bank In: <b>₹${(Number(a.bankReceiptsAfter || 0) + Number(a.bankDepositsAfter || 0)).toLocaleString("en-IN")}</b>
            − Handovers: <b>₹${Number(a.bankWithdrawalsAfter || 0).toLocaleString("en-IN")}</b>
            − Bank Exp: <b>₹${Number(a.bankExpensesAfter || 0).toLocaleString("en-IN")}</b>
            = <b style="color:#1e40af;">Live Society Bank: ₹${Number(a.bankBalance || 0).toLocaleString("en-IN")}</b>
          </small>
        </form>
      </div>
    </div>

    <!-- MOVED RIGHT AFTER BANK BALANCE: RECORD RECEIPT & RECORD EXPENSE -->
    <div class="grid grid-2">
      <div class="acct-form-card">
        <div class="acct-card-header acct-header-receipt" style="justify-content:space-between;flex-wrap:wrap;gap:0.5rem;"><div style="display:flex;align-items:center;gap:0.75rem;"><div class="acct-header-icon">💰</div><div><h3>Record Receipt (Account-receive)</h3><p>Member / Tenant Maintenance, Advance, Old Dues &amp; Outside / External Funds</p></div></div><button type="button" class="btn" style="background:rgba(255,255,255,0.2);border:1.5px solid rgba(255,255,255,0.6);color:#fff;padding:0.35rem 0.7rem;font-size:0.76rem;" onclick="openRecordViewer('receipt')">🔍 Browse Records (|&lt; &lt;&lt; &gt;&gt; &gt;|)</button></div>
        <div class="acct-card-body"><form onsubmit="submitReceipt(event)">
          <div id="flatStatusBanner" class="flat-status-strip"></div>
          <div class="acct-field-grid">
            <div class="acct-field-full">
              <label for="rSourceType">Received From Source *</label>
              <select id="rSourceType" onchange="onReceiptSourceChange()">
                <option value="FLAT">🏠 Society Flat (Member / Tenant)</option>
                <option value="EXTERNAL">🌐 Outside / External Fund (Non-Member / Non-Tenant)</option>
              </select>
            </div>
            <div><label>Date</label><input type="date" id="rDate" value="${today}" max="${today}" required /></div>
            <div id="rFlatWrap"><label>Flat No. &amp; Owner</label><select id="rFlat" onchange="onReceiptFlatChange()" required>${flatOpts}</select></div>
            <div id="rPaidByWrap"><label>Paid By</label><select id="rPaidBy"><option value="Owner">Flat Owner</option><option value="Tenant">Tenant</option></select></div>

            <div id="rExtPayerWrap" class="hidden">
              <label for="rExtPayer">External Payer / Organization Name *</label>
              <input id="rExtPayer" placeholder="e.g., SBI Bank Interest, Scrap Buyer, Sponsor..." />
            </div>
            <div id="rExtTypeWrap" class="hidden">
              <label for="rExtType">External Fund Type</label>
              <select id="rExtType">
                <option value="Donation / Contribution">Donation / Contribution</option>
                <option value="Bank Interest / FD Return">Bank Interest / FD Return</option>
                <option value="Scrap / Asset Sale">Scrap / Asset Sale</option>
                <option value="Sponsorship / Advertisement">Sponsorship / Advertisement</option>
                <option value="Builder / Developer Fund">Builder / Developer Fund</option>
                <option value="Refund / Grant / Subsidy">Refund / Grant / Subsidy</option>
                <option value="Non-Resident Fee / Penalty">Non-Resident Fee / Penalty</option>
                <option value="Other External Source">Other External Source</option>
              </select>
            </div>

            <div><label>Payment Category</label><select id="rCat" onchange="onReceiptScenarioChange()" required>${payCats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
            <div id="rMaintTypeWrap" class="acct-field-full"><label>Payment Scenario</label>
              <select id="rMaintType" onchange="onReceiptScenarioChange()">
                <option value="Current Maintenance Only">1. Current Maintenance Only</option>
                <option value="Current + Advance Maintenance">2. Current + Advance Maintenance</option>
                <option value="Advance Maintenance">3. Advance Maintenance (Multiple Months)</option>
                <option value="Old Dues + Current Maintenance">4. Old Dues + Current Maintenance</option>
                <option value="Old Dues + Current + Advance Maintenance">5. Old Dues + Current + Advance Maintenance</option>
                <option value="Old Dues Only">6. Old Dues Only</option>
              </select>
            </div>
            <div id="rCurMonthWrap" class="acct-field-full"><label>Maintenance Month</label><input type="month" id="rCurMonth" value="${curMonth}" max="${curMonth}" /></div>
            <div id="rFromMonthWrap" class="hidden"><label>From Month</label><input type="month" id="rFromMonth" value="${curMonth}" onchange="recalcMaintRangeAmount()" /></div>
            <div id="rToMonthWrap" class="hidden"><label>To Month</label><input type="month" id="rToMonth" value="${nextMonth}" onchange="recalcMaintRangeAmount()" /></div>
            <div id="rOldDuesAmtWrap" class="hidden"><label>Old Dues Amount (₹)</label><input type="number" id="rOldDuesAmt" min="0" step="0.01" value="0" oninput="recalcReceiptTotal()" /></div>
            <div id="rMaintAmtWrap" class="hidden"><label>Maintenance Amount (₹)</label><input type="number" id="rMaintAmt" min="0" step="0.01" value="0" oninput="recalcReceiptTotal()" /></div>
            <div class="acct-field-full"><label>Payment Description</label><input id="rDesc" required placeholder="e.g., Dec 2026 maintenance" /></div>
            <div>
              <label for="rMode">Payment Mode (All UPI Apps / Bank / Cheque / DD / Cash) *</label>
              <select id="rMode" onchange="onReceiptModeChange()" required>
                ${buildPaymentModeOptionsHtml({ defaultMode: "UPI - Google Pay (GPay)", cashLabel: "Cash" })}
              </select>
            </div>
            <div>
              <label for="rReceivedIn">Payment Paid To / Received In *</label>
              <select id="rReceivedIn" onchange="onReceiptReceivedInChange(true)" required>
                <option value="Society Bank Account">🏦 Society Bank Account (Auto-adds to Dashboard Bank Balance)</option>
                ${getCommitteeMembersForAccounts().map(cm =>
                  `<option value="Committee Member: ${esc(cm.name)}">👤 Committee Member: ${esc(cm.name)}${cm.position ? " (" + esc(cm.position) + ")" : ""}</option>`
                ).join("")}
              </select>
              <small id="rReceivedInHint" style="font-size:0.74rem;display:block;margin-top:3px;font-weight:700;color:#15803d;"></small>
            </div>
            <div class="acct-field-full"><label for="rTxRef">Transaction / UPI / Cheque / DD Ref</label><input id="rTxRef" placeholder="Enter UPI Transaction ID / UTR" /></div>
            <div><label>Total Amount (₹)</label><input type="number" id="rAmt" min="1" step="0.01" required placeholder="0.00" /></div>
            <div><label>Remarks</label><input id="rRem" placeholder="Optional notes" /></div>
            <div class="acct-field-full">
              <label for="rAttachment">📎 Upload Payment Receipt / Screenshot / Proof (Optional — PDF or Image, max 8 MB)</label>
              <input id="rAttachment" type="file" accept="image/*,.pdf" />
            </div>
          </div>
          <button class="btn acct-submit-btn acct-btn-receipt" type="submit">✓ Save Receipt Entry</button>
        </form></div>
      </div>

      <div class="acct-form-card">
        <div class="acct-card-header acct-header-expense" style="justify-content:space-between;flex-wrap:wrap;gap:0.5rem;"><div style="display:flex;align-items:center;gap:0.75rem;"><div class="acct-header-icon">🧾</div><div><h3>Record Expense (Account-Expences)</h3><p>Regular Expenses &amp; Advance Payments from Bank or Member Cash Holding</p></div></div><button type="button" class="btn" style="background:rgba(255,255,255,0.2);border:1.5px solid rgba(255,255,255,0.6);color:#fff;padding:0.35rem 0.7rem;font-size:0.76rem;" onclick="openRecordViewer('expense')">🔍 Browse Records (|&lt; &lt;&lt; &gt;&gt; &gt;|)</button></div>
        <div class="acct-card-body"><form onsubmit="submitExpense(event)">
          <div class="acct-field-grid">
            <div class="acct-field-full">
              <label for="ePayType">Payment Type *</label>
              <select id="ePayType" onchange="onExpensePayTypeChange()">
                <option value="Regular">🧾 Regular / Final Payment</option>
                <option value="Advance Payment">⏩ Advance Payment (Prepaid to Vendor / Staff / Contractor)</option>
              </select>
            </div>
            <div id="eAdvanceBox" class="acct-field-full hidden" style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px;padding:0.65rem 0.8rem;">
              <div style="font-size:0.8rem;font-weight:800;color:#92400e;margin-bottom:0.45rem;">⏩ Advance Payment Details (Logged in Account-Expences with Advance tag)</div>
              <div class="grid grid-2" style="gap:0.6rem;">
                <div><label for="eAdvForMonth">Advance For Month / Period</label><input type="month" id="eAdvForMonth" value="${nextMonth}" style="margin:0;" /></div>
                <div><label for="eAdvNote">Adjustment / Balance Note</label><input id="eAdvNote" placeholder="e.g., 50% advance; balance on work completion" style="margin:0;" /></div>
              </div>
            </div>
            <div class="acct-field-full">
              <label>Link &amp; Auto-Clear Upcoming Unpaid Expense (Optional)</label>
              <select id="eUpcomingId" onchange="onSelectUpcomingForExpense()">
                <option value="">-- Not linked to an upcoming expense --</option>
                ${upUnpaidList.map(u => `<option value="${esc(u.upcomingId)}" data-title="${esc(u.title)}" data-amt="${u.amount}">${esc(u.title)} — ${esc(formatYMShort(u.month))} (₹${Number(u.amount).toLocaleString("en-IN")})</option>`).join("")}
              </select>
            </div>
            <div><label>Payment Date</label><input type="date" id="eDate" value="${today}" max="${today}" required /></div>
            <div><label>Expense Category</label><select id="eCat" required>${expCats.length ? `<option value="">-- Select --</option>` + expCats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("") : `<option value="">-- Add category below --</option>`}</select></div>
            <div class="acct-field-full"><label>Expense Description</label><input id="eDesc" required placeholder="Describe the expense or advance work" /></div>
            <div class="acct-field-full"><label>Vendor / Payee</label><input id="eVendor" required placeholder="e.g., JVVNL, Guard, Contractor Name" /></div>
            <div><label>Payment Mode (Bank / UPI Apps / Cheque / Cash Holders)</label>
              <select id="eMode" onchange="updateRefPlaceholder('eMode','eTxRef')">
                ${buildPaymentModeOptionsHtml({ defaultMode: "Bank Transfer (NEFT / RTGS / IMPS)", cashHolders, includeCashHolders: true, cashLabel: "Cash (General)" })}
              </select>
            </div>
            <div><label>Transaction / UPI / Cheque Ref</label><input id="eTxRef" placeholder="Enter Bank Ref / UTR" /></div>
            <div><label>Amount (₹)</label><input type="number" id="eAmt" min="1" step="0.01" required placeholder="0.00" /></div>
            <div><label>Bill / Invoice Ref</label><input id="eRef" placeholder="Invoice / Voucher no." /></div>
            <div class="acct-field-full"><label>Remarks (Optional)</label><input id="eRemarks" placeholder="Optional notes or payment remarks" /></div>
            <div class="acct-field-full">
              <label for="eAttachment">📎 Upload Vendor Bill / Invoice / Payment Receipt (Optional — PDF or Image, max 8 MB)</label>
              <input id="eAttachment" type="file" accept="image/*,.pdf" />
            </div>
          </div>
          <button id="eSubmitBtn" class="btn acct-submit-btn acct-btn-expense" type="submit">✓ Save Expense Entry</button>
        </form></div>
      </div>
    </div>

    ${(() => {
      const openAdvs = (a.expenses || []).filter(r => isAdvanceExpenseRow(r) && getAdvanceStatusOfRow(r) === "Open").reverse();
      const openTot = openAdvs.reduce((s, r) => s + Number(r.Amount || 0), 0);
      const rows = openAdvs.map(r => `
        <tr>
          <td>${esc(String(r.Date || "").slice(0, 10))}</td>
          <td><span class="badge">${esc(r.Category)}</span>${r["Advance For"] ? `<br><small class="muted-text">For: ${esc(formatYMShort(r["Advance For"]))}</small>` : ""}</td>
          <td><b>${esc(r["Vendor / Payee"] || "—")}</b><br><small class="muted-text">${esc(r["Expense Description"] || "—")}</small></td>
          <td>${esc(r["Payment Mode"])}</td>
          <td style="font-weight:700;color:#b45309;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
          <td style="white-space:nowrap;">
            <button type="button" class="btn btn-success" style="padding:0.3rem 0.65rem;font-size:0.78rem;" onclick="openSettleAdvanceModal('${esc(r["Expense ID"] || "")}')">✓ Mark Settled / Adjusted</button>
          </td>
        </tr>`).join("");
      return `
      <div class="acct-form-card">
        <div class="acct-card-header" style="background:linear-gradient(135deg,#b45309 0%,#d97706 100%);color:#fff;">
          <div class="acct-header-icon">⏩</div>
          <div style="flex:1;">
            <h3>Open Society Advance Payments — Pending Final Bill / Adjustment (${openAdvs.length})</h3>
            <p>Total Open Advances: <b>₹${openTot.toLocaleString("en-IN")}</b> • Click <b>Mark Settled / Adjusted</b> once the final vendor bill arrives (optionally record any extra balance paid).</p>
          </div>
        </div>
        <div class="acct-card-body">
          ${openAdvs.length
            ? `<div class="dash-scroll-table"><table><thead><tr><th>Advance Date</th><th>Category &amp; For</th><th>Vendor &amp; Description</th><th>Mode</th><th>Advance Paid</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table></div>`
            : `<p class="muted-text" style="margin:0;">✓ No open society advance payments pending settlement.</p>`}
        </div>
      </div>`;
    })()}

        <div class="acct-form-card">
      <div class="acct-card-header acct-header-old">
        <div class="acct-header-icon">📅</div>
        <div>
          <h3>Upcoming &amp; Regular Unpaid Expenses (Displayed on Everyone's Home Dashboard)</h3>
          <p>6 editable regular monthly expense heads + uncertain near-future expenses. Unpaid past months carry forward automatically until Paid.</p>
        </div>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitRegularUpcoming(event)">
          <div class="flex-between" style="margin-bottom:0.65rem;">
            <strong style="font-size:0.88rem;color:#0f172a;">1. Monthly Regular Expenses (Fill amounts &gt; 0 only for unpaid bills)</strong>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <label style="margin:0;">Billing Month:</label>
              <input type="month" id="upRegMonth" value="${curMonth}" style="width:auto;margin:0;" required />
            </div>
          </div>
          ${defaultRegularHeads.map((head, i) => `
            <div class="grid grid-4 up-reg-row" style="align-items:end;margin-bottom:0.45rem;">
              <div style="grid-column:span 2;"><label>Regular Expense #${i + 1}</label><input class="ur-title" value="${esc(head)}" /></div>
              <div><label>Amount (₹)</label><input type="number" class="ur-amt" min="0" step="0.01" placeholder="0" /></div>
              <div><label>Expected Due Date</label><input type="date" class="ur-due" /></div>
            </div>`).join("")}
          <button type="submit" class="btn acct-btn-old" style="margin-top:0.5rem;">✓ Publish Regular Unpaid Expenses</button>
        </form>

        <hr style="border:none;border-top:1px solid #e2e8f0;margin:1.25rem 0;" />

        <form onsubmit="submitUncertainUpcoming(event)">
          <strong style="font-size:0.88rem;color:#0f172a;display:block;margin-bottom:0.6rem;">2. Add Uncertain / Near-Future Upcoming Expense</strong>
          <div class="grid grid-4">
            <div><label>Expense Title</label><input id="upUncTitle" required placeholder="e.g., Tank Cleaning, Painting" /></div>
            <div><label>Month</label><input type="month" id="upUncMonth" value="${curMonth}" required /></div>
            <div><label>Estimated Amount (₹)</label><input type="number" id="upUncAmt" min="1" step="0.01" required placeholder="0.00" /></div>
            <div><label>Expected Date</label><input type="date" id="upUncDue" /></div>
            <div style="grid-column:span 3;"><label>Remarks</label><input id="upUncRem" placeholder="Optional details" /></div>
            <div style="align-self:end;"><button type="submit" class="btn btn-success full-width">✓ Add Uncertain Expense</button></div>
          </div>
        </form>

        <div style="margin-top:1.15rem;">
          <strong style="font-size:0.86rem;">Currently Unpaid on Dashboard (${upUnpaidList.length})</strong>
          <div class="dash-scroll-table">
            <table><thead><tr><th>Type</th><th>Title</th><th>Month</th><th>Due Date</th><th>Amount</th><th>Action</th></tr></thead><tbody>${upManageRows || "<tr><td colspan='6'>No unpaid upcoming expenses.</td></tr>"}</tbody></table>
          </div>
        </div>
      </div>
    </div>

    <div class="acct-form-card">
      <div class="acct-card-header acct-header-old">
        <div class="acct-header-icon">🏷️</div>
        <div>
          <h3>Maintenance Rates Database (Maintenance_Rates Sheet)</h3>
          <p>Auto-applies rates using Column G (2BHK/3BHK/House) &amp; Column H (Open/Closed → Half Rate) in FLAT Details</p>
        </div>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitMaintenanceRates(event)">
          <div style="max-width:260px;margin-bottom:0.75rem;">
            <label for="maintStartMonth">Pendency Tracking Start Month</label>
            <input type="month" id="maintStartMonth" value="${esc(a.maintenanceStartMonth || curMonth)}" />
          </div>
          <div id="maintRatesRows">
            ${ratesList.map(r => `
              <div class="grid grid-4 maint-rate-row" style="align-items:end;margin-bottom:0.5rem;">
                <div><label>Flat Type (Col G)</label><input class="mr-type" value="${esc(r.flatType)}" required /></div>
                <div><label>Monthly Rate (₹)</label><input type="number" class="mr-rate" value="${Number(r.rate || 0)}" min="0" required /></div>
                <div><label>Closed Flat % (Col H)</label><input type="number" class="mr-pct" value="${Number(r.closedPct ?? 50)}" min="0" max="100" required /></div>
                <div><button type="button" class="btn btn-danger" style="padding:0.55rem 0.8rem;" onclick="this.closest('.maint-rate-row').remove()">Remove</button></div>
              </div>`).join("")}
          </div>
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:0.75rem;">
            <button type="button" class="btn btn-outline" onclick="addMaintRateRow()">+ Add Flat Type</button>
            <button type="submit" class="btn btn-success">✓ Save Rates to Database Sheet</button>
          </div>
        </form>
      </div>
    </div>

    <div class="acct-form-card">
      <div class="acct-card-header acct-header-bank"><div class="acct-header-icon">🤝</div><div><h3>Bank Cash Withdrawal, Deposit &amp; Member Fund Handover</h3><p>Auto-updates Society Bank Account &amp; Cash in Hand live. Select Recipient Role to filter eligible holders and choose the Handover Payment Mode.</p></div></div>
      <div class="acct-card-body">
        <form onsubmit="submitCashBank(event)">
          <div class="grid grid-4">
            <div><label for="cbDate">Date</label><input type="date" id="cbDate" value="${today}" max="${today}" required /></div>
            <div><label for="cbType">Transaction Type</label>
              <select id="cbType" onchange="onCashBankTypeChange()">
                <option value="Bank Withdrawal (Handover Cash)">🏦 Bank Withdrawal / Transfer to Holder</option>
                <option value="Cash Deposit to Bank">🏛️ Deposit Fund / Cash to Society Bank</option>
                ${cashHolders.map(h => `<option value="HANDOVER_FROM::${esc(h.name)}" data-bal="${h.amount}">🤝 Handover from: ${esc(h.name)} (Bal: ₹${Number(h.amount).toLocaleString("en-IN")})</option>`).join("")}
              </select>
            </div>
            <div id="cbFromWrap" class="hidden"><label for="cbFrom">Fund Deposited By</label><select id="cbFrom" onchange="onCashFromChange()"><option value="">-- Select Holder --</option>${cashHolders.map(h => `<option value="${esc(h.name)}" data-bal="${h.amount}">${esc(h.name)} (Bal: ₹${Number(h.amount).toLocaleString("en-IN")})</option>`).join("")}</select></div>
            <div id="cbToRoleWrap">
              <label for="cbToRole">Handover Recipient Role *</label>
              <select id="cbToRole" onchange="onCashRecipientRoleChange()">
                <option value="SOCIETY_BANK" id="cbRoleSocietyBankOpt">🏦 Deposit Back to Society Bank Account</option>
                <option value="Committee" selected>🏛️ Committee Members (Society Positions)</option>
                <option value="Member">🔑 Flat Owners (Members)</option>
                <option value="Tenant">🏠 Active Tenants</option>
                <option value="Securities">🛡️ Securities (Gate Staff)</option>
                <option value="ALL">👥 All Society Members &amp; Staff</option>
              </select>
            </div>
            <div id="cbToWrap"><label for="cbTo">Cash Handed Over To (Holder Name) *</label><select id="cbTo" onchange="onCashToChange()" required></select></div>
            <div>
              <label for="cbMode">Handover Payment Mode *</label>
              <select id="cbMode" onchange="updateRefPlaceholder('cbMode','cbRef')" required>
                ${buildPaymentModeOptionsHtml({ defaultMode: "Cash", cashLabel: "Cash (Physical Handover / ATM Withdrawal)" })}
              </select>
            </div>
            <div><label for="cbAmt">Amount (₹) <span id="cbMaxHint" style="color:#b45309;"></span></label><input type="number" id="cbAmt" min="1" step="0.01" required placeholder="0.00" /></div>
            <div><label for="cbRef">Transaction / Slip / Cheque Ref</label><input id="cbRef" placeholder="Cash Voucher / Slip / UTR Ref" /></div>
            <div><label for="cbRem">Purpose / Remarks</label><input id="cbRem" placeholder="Purpose" /></div>
          </div>
          <button class="btn acct-submit-btn acct-btn-bank" style="max-width:340px;" type="submit">✓ Save Cash / Bank Movement</button>
        </form>
        <div style="margin-top:1.25rem;overflow-x:auto;"><table><thead><tr><th>Date</th><th>Type &amp; Mode</th><th>From</th><th>To / Holder (Role)</th><th>Amount</th><th>Ref</th><th>Remarks</th></tr></thead><tbody>${cbRows || "<tr><td colspan='7'>No movements yet.</td></tr>"}</tbody></table></div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card"><h3>⚙️ Manage Payment Categories</h3><div style="display:flex;gap:0.5rem;margin-top:0.5rem;"><input id="newPayCatInput" placeholder="New Category..." style="margin:0;" /><button class="btn btn-success" type="button" onclick="handleCategoryChange('payment','add')">+ Add</button></div><div class="cat-chip-wrap">${payCatsRaw.map(c => `<span class="cat-chip">${esc(c)} <button type="button" onclick="handleCategoryChange('payment','delete','${esc(c)}')">&times;</button></span>`).join("")}</div></div>
      <div class="card"><h3>⚙️ Manage Expense Categories</h3><div style="display:flex;gap:0.5rem;margin-top:0.5rem;"><input id="newExpCatInput" placeholder="New Category..." style="margin:0;" /><button class="btn btn-danger" type="button" onclick="handleCategoryChange('expense','add')">+ Add</button></div><div class="cat-chip-wrap">${expCats.map(c => `<span class="cat-chip">${esc(c)} <button type="button" onclick="handleCategoryChange('expense','delete','${esc(c)}')">&times;</button></span>`).join("") || "<small class='muted-text'>No categories yet.</small>"}</div></div>
    </div>

    <div class="acct-form-card">
      <div class="acct-card-header acct-header-old"><div class="acct-header-icon">🏛️</div><div><h3>Old Account (Opening Balance &amp; Member Pendency)</h3></div></div>
      <div class="acct-card-body"><form onsubmit="submitOldAccount(event)"><div class="grid grid-4"><div><label>Record Type</label><select id="oType"><option value="MEMBER_PENDENCY">Member Pendency</option><option value="COMMITTEE_OPENING_BALANCE">Last Committee Opening Balance</option></select></div><div><label>Flat No (or ALL)</label><input id="oFlat" placeholder="101 or ALL" required /></div><div><label>Description</label><input id="oDesc" required /></div><div><label>Amount (₹)</label><input type="number" id="oAmt" min="0" step="0.01" required /></div></div><button class="btn acct-submit-btn acct-btn-old" style="max-width:260px;" type="submit">+ Add to Old Account</button></form></div>
    </div>`;
}

function addMaintRateRow() {
  const box = $("maintRatesRows");
  if (!box) return;
  const div = document.createElement("div");
  div.className = "grid grid-4 maint-rate-row";
  div.style.cssText = "align-items:end;margin-bottom:0.5rem;";
  div.innerHTML = `
    <div><label>Flat Type (Col G)</label><input class="mr-type" placeholder="e.g., 4BHK / Penthouse" required /></div>
    <div><label>Monthly Rate (₹)</label><input type="number" class="mr-rate" value="1500" min="0" required /></div>
    <div><label>Closed Flat % (Col H)</label><input type="number" class="mr-pct" value="50" min="0" max="100" required /></div>
    <div><button type="button" class="btn btn-danger" style="padding:0.55rem 0.8rem;" onclick="this.closest('.maint-rate-row').remove()">Remove</button></div>`;
  box.appendChild(div);
}

function getSocietyMemberNames() {
  const a = STATE.dashData?.accounts || {};
  return [...new Set([
    ...(STATE.publicData?.committee || []).map(c => c.name),
    ...(STATE.dashData?.flats || []).map(f => f.ownerName),
    ...(a.cashHoldings || []).map(h => h.name)
  ].map(n => String(n || "").trim()).filter(Boolean))].sort();
}

function getHandoverCandidatesByRole(roleVal) {
  const role = String(roleVal || "Committee").trim();
  const list = [];
  const seen = new Set();
  const pushUnique = (valueName, displayLabel) => {
    const v = String(valueName || "").trim();
    if (!v) return;
    const k = v.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    list.push({ value: v, label: displayLabel || v });
  };

  if (role === "Committee" || role === "ALL") {
    getCommitteeMembersForAccounts().forEach(cm => {
      pushUnique(cm.name, `${cm.name}${cm.position ? " — " + cm.position : ""}${cm.flatNo ? " (Flat " + cm.flatNo + ")" : ""}`);
    });
  }
  if (role === "Member" || role === "ALL") {
    (STATE.dashData?.flats || []).forEach(f => {
      const nm = String(f.ownerName || "").trim();
      const fNo = String(f.flatNo || "").trim();
      if (nm) pushUnique(nm, `Flat ${fNo} — ${nm} (Owner)`);
    });
  }
  if (role === "Tenant" || role === "ALL") {
    const tList = (STATE.dashData?.allTenantsBrief && STATE.dashData.allTenantsBrief.length)
      ? STATE.dashData.allTenantsBrief
      : (STATE.dashData?.contactDirectory || []).filter(c => c.role === "Tenant").map(c => ({ tenantName: c.name, flatNo: c.flatNo }));
    tList.forEach(t => {
      const nm = String(t.tenantName || "").trim();
      const fNo = String(t.flatNo || "").trim();
      if (nm) pushUnique(nm, `Flat ${fNo} — ${nm} (Tenant)`);
    });
  }
  if (role === "Securities" || role === "ALL") {
    const sList = (STATE.dashData?.allSecuritiesBrief && STATE.dashData.allSecuritiesBrief.length)
      ? STATE.dashData.allSecuritiesBrief
      : (STATE.dashData?.allSecurities || []);
    sList.forEach(s => {
      const nm = String(s.name || s.username || "").trim();
      if (nm) pushUnique(nm, `${nm}${s.gate ? " (" + s.gate + ")" : ""} — Security`);
    });
  }
  if (role === "ALL") {
    getSocietyMemberNames().forEach(n => pushUnique(n, n));
  }
  return list;
}

function populateCashToDropdown(ex = "") {
  const s = $("cbTo");
  if (!s) return;
  const txVal = $("cbType")?.value || "";
  const isFromHolder = txVal.startsWith("HANDOVER_FROM::");
  const roleVal = $("cbToRole")?.value || "Committee";

  if (isFromHolder && roleVal === "SOCIETY_BANK") {
    s.innerHTML = `<option value="__SOCIETY_BANK__" selected>🏦 Society Bank Account (Deposit Back to Bank)</option>`;
    return;
  }

  const exL = String(ex || "").trim().toLowerCase();
  const candidates = getHandoverCandidatesByRole(roleVal).filter(c => c.value.toLowerCase() !== exL);
  const roleNames = {
    Committee: "Committee Member",
    Member: "Flat Owner",
    Tenant: "Tenant",
    Securities: "Security Staff",
    ALL: "Member / Staff"
  };
  const bankBackOpt = isFromHolder
    ? `<option value="__SOCIETY_BANK__">🏦 Deposit Back to Society Bank Account</option>`
    : "";
  s.innerHTML = `<option value="">-- Select ${esc(roleNames[roleVal] || "Holder")} (${candidates.length}) --</option>` +
    bankBackOpt +
    candidates.map(c => `<option value="${esc(c.value)}">${esc(c.label)}</option>`).join("");
}

function onCashRecipientRoleChange() {
  const t = $("cbType")?.value || "";
  const ex = t.startsWith("HANDOVER_FROM::") ? t.replace("HANDOVER_FROM::", "") : "";
  populateCashToDropdown(ex);
}

function onCashToChange() {
  const toVal = $("cbTo")?.value || "";
  const roleSel = $("cbToRole");
  if (toVal === "__SOCIETY_BANK__" && roleSel && roleSel.value !== "SOCIETY_BANK") {
    roleSel.value = "SOCIETY_BANK";
    populateCashToDropdown("");
  }
}

function onCashFromChange() {
  const fs = $("cbFrom"), ai = $("cbAmt"), mh = $("cbMaxHint");
  if (!fs) return;
  const bal = Number(fs.options[fs.selectedIndex]?.dataset.bal || 0);
  if (ai) {
    if (bal > 0) ai.max = bal;
    else ai.removeAttribute("max");
  }
  if (mh) {
    mh.textContent = bal > 0 ? `(Max: ₹${bal.toLocaleString("en-IN")})` : "";
  }
}

function onCashBankTypeChange() {
  const ts = $("cbType"), t = ts?.value || "", fw = $("cbFromWrap"), rw = $("cbToRoleWrap"), tw = $("cbToWrap");
  const fs = $("cbFrom"), toS = $("cbTo"), ai = $("cbAmt"), mh = $("cbMaxHint");
  const roleSel = $("cbToRole"), bankRoleOpt = $("cbRoleSocietyBankOpt");
  if (!fw || !tw) return;
  if (mh) mh.textContent = "";
  if (ai) ai.removeAttribute("max");

  const isFromHolder = t.startsWith("HANDOVER_FROM::");
  if (bankRoleOpt) {
    bankRoleOpt.disabled = !isFromHolder;
    bankRoleOpt.hidden = !isFromHolder;
  }
  if (!isFromHolder && roleSel && roleSel.value === "SOCIETY_BANK") {
    roleSel.value = "Committee";
  }

  if (isFromHolder) {
    const h = t.replace("HANDOVER_FROM::", ""), bal = Number(ts.options[ts.selectedIndex]?.dataset.bal || 0);
    fw.classList.add("hidden"); rw?.classList.remove("hidden"); tw.classList.remove("hidden");
    if (fs) fs.required = false; if (toS) toS.required = true;
    populateCashToDropdown(h);
    if (ai && bal > 0) ai.max = bal;
    if (mh && bal > 0) mh.textContent = `(Max: ₹${bal.toLocaleString("en-IN")})`;
  } else if (t === "Cash Deposit to Bank") {
    fw.classList.remove("hidden"); rw?.classList.add("hidden"); tw.classList.add("hidden");
    if (fs) fs.required = true; if (toS) toS.required = false;
    onCashFromChange();
  } else {
    fw.classList.add("hidden"); rw?.classList.remove("hidden"); tw.classList.remove("hidden");
    if (fs) fs.required = false; if (toS) toS.required = true;
    populateCashToDropdown("");
  }
  updateRefPlaceholder("cbMode", "cbRef");
}

function onReceiptModeChange() {
  updateRefPlaceholder("rMode", "rTxRef");
  const mode = String($("rMode")?.value || "").trim();
  const recSel = $("rReceivedIn");
  if (recSel && mode !== "Cash" && !recSel.dataset.userPicked) {
    recSel.value = "Society Bank Account";
  }
  onReceiptReceivedInChange(false);
}

function onReceiptReceivedInChange(fromUser = false) {
  const recSel = $("rReceivedIn");
  const hint = $("rReceivedInHint");
  if (!recSel || !hint) return;
  if (fromUser) recSel.dataset.userPicked = "1";
  const val = String(recSel.value || "Society Bank Account").trim();
  if (val === "Society Bank Account") {
    hint.style.color = "#15803d";
    hint.textContent = "✓ Auto-adds to Society Bank Account & Total Fund Available on Dashboard.";
  } else {
    hint.style.color = "#b45309";
    hint.textContent = `💵 Adds to ${val.replace(/^Committee Member:\s*/i, "")}'s Cash / Fund Holding (Society Cash in Hand) until deposited to Bank.`;
  }
}

function onReceiptSourceChange() {
  const isExt = ($("rSourceType")?.value || "FLAT") === "EXTERNAL";
  $("rFlatWrap")?.classList.toggle("hidden", isExt);
  $("rPaidByWrap")?.classList.toggle("hidden", isExt);
  $("rExtPayerWrap")?.classList.toggle("hidden", !isExt);
  $("rExtTypeWrap")?.classList.toggle("hidden", !isExt);
  if ($("rFlat")) $("rFlat").required = !isExt;
  if ($("rExtPayer")) $("rExtPayer").required = isExt;

  const catEl = $("rCat");
  const descEl = $("rDesc");
  const banner = $("flatStatusBanner");

  if (isExt) {
    if (banner) {
      banner.innerHTML = `<strong style="color:#1e40af;">🌐 Outside / External Fund Entry:</strong> Recorded in <b>Account-receive</b> under <b>OUTSIDE</b> — adds directly to Total Fund Received &amp; Dynamic Excel Statement without affecting any flat's maintenance dues.`;
    }
    if (catEl) {
      const extOpt = [...catEl.options].find(o => /outside|external|other/i.test(o.value));
      if (extOpt) catEl.value = extOpt.value;
    }
    if (descEl) descEl.placeholder = "e.g., Bank FD interest, scrap sale, event sponsorship, donation";
    if ($("rAmt")) $("rAmt").value = "";
  } else {
    if (catEl) {
      const mOpt = [...catEl.options].find(o => /maintenance/i.test(o.value));
      if (mOpt) catEl.value = mOpt.value;
    }
    if (descEl) descEl.placeholder = "e.g., Dec 2026 maintenance";
    onReceiptFlatChange();
  }
  onReceiptScenarioChange();
}

function onReceiptFlatChange() {
  if (($("rSourceType")?.value || "FLAT") === "EXTERNAL") return;
  const f = $("rFlat")?.value, a = STATE.dashData?.accounts || {}, b = $("flatStatusBanner"), pb = $("rPaidBy");
  if (!f || !b) return;
  const pm = a.paidMonthsByFlat?.[f] || [], op = a.oldPendingByFlat?.[f] || 0, at = a.activeTenantByFlat?.[f] || "";
  const ri = a.flatRateMap?.[f] || { flatType: "3BHK", flatStatus: "Open", isClosed: false, applicableRate: 1500 };

  if (pb) pb.innerHTML = `<option value="Owner">Flat Owner (Member)</option><option value="${at ? "Tenant: " + esc(at) : "Tenant"}">Current Tenant${at ? " (" + esc(at) + ")" : ""}</option>`;
  b.innerHTML = `
    <strong>Flat ${esc(f)} (${esc(ri.flatType)} • ${ri.isClosed ? "Closed — Half Rate" : esc(ri.flatStatus)}):</strong>
    Monthly Rate: <b>₹${Number(ri.applicableRate).toLocaleString("en-IN")}</b> |
    Old Dues: <b style="color:${op > 0 ? "#dc2626" : "#16a34a"};">₹${op.toLocaleString("en-IN")}</b>${at ? ` | Tenant: <b>${esc(at)}</b>` : ""}
    <br><strong>Paid Months:</strong> ${pm.length ? pm.map(m => `<span class="badge" style="margin-right:4px;">${esc(m)}</span>`).join("") : "None"}`;

  const oi = $("rOldDuesAmt");
  if (oi) oi.value = op > 0 ? op : 0;
  const amtEl = $("rAmt");
  if (amtEl) amtEl.value = ri.applicableRate;
  recalcMaintRangeAmount();
}

function recalcMaintRangeAmount() {
  if (($("rSourceType")?.value || "FLAT") === "EXTERNAL") return;
  const t = $("rMaintType")?.value || "";
  if (t !== "Current + Advance Maintenance" && t !== "Advance Maintenance" && t !== "Old Dues + Current + Advance Maintenance") return;
  const from = $("rFromMonth")?.value || "";
  const to = $("rToMonth")?.value || "";
  if (!from || !to || to < from) return;
  const months = expandMonthsClient(from, to);
  const f = $("rFlat")?.value || "";
  const ri = STATE.dashData?.accounts?.flatRateMap?.[f] || { applicableRate: 1500 };
  const calcAmt = Math.round(months.length * Number(ri.applicableRate || 0) * 100) / 100;
  if (t === "Old Dues + Current + Advance Maintenance") {
    if ($("rMaintAmt")) $("rMaintAmt").value = calcAmt;
    recalcReceiptTotal();
  } else if ($("rAmt") && calcAmt > 0) {
    $("rAmt").value = calcAmt;
  }
}

function onReceiptScenarioChange() {
  const isExt = ($("rSourceType")?.value || "FLAT") === "EXTERNAL";
  const cat = ($("rCat")?.value || "").toLowerCase();
  const isM = !isExt && (cat.includes("maintenance") || cat === "dues");
  $("rMaintTypeWrap")?.classList.toggle("hidden", !isM);
  const t = $("rMaintType")?.value || "";
  const sS = isM && (t === "Current Maintenance Only" || t === "Old Dues + Current Maintenance");
  const sR = isM && (t === "Current + Advance Maintenance" || t === "Advance Maintenance" || t === "Old Dues + Current + Advance Maintenance");
  const sO = isM && (t.includes("Old Dues") || cat === "dues");
  const sMt = isM && t.includes("Old Dues") && t !== "Old Dues Only";
  $("rCurMonthWrap")?.classList.toggle("hidden", !sS);
  $("rFromMonthWrap")?.classList.toggle("hidden", !sR);
  $("rToMonthWrap")?.classList.toggle("hidden", !sR);
  $("rOldDuesAmtWrap")?.classList.toggle("hidden", !sO);
  $("rMaintAmtWrap")?.classList.toggle("hidden", !sMt);

  if (t === "Current + Advance Maintenance") {
    const curYM = new Date().toISOString().slice(0, 7);
    if ($("rFromMonth")) $("rFromMonth").value = curYM;
    const toEl = $("rToMonth");
    if (toEl && (!toEl.value || toEl.value <= curYM)) {
      const nd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
      toEl.value = `${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, "0")}`;
    }
    recalcMaintRangeAmount();
  } else if (sR) {
    recalcMaintRangeAmount();
  }
  if (sO || sMt) recalcReceiptTotal();
}

function onExpensePayTypeChange() {
  const isAdv = ($("ePayType")?.value || "Regular") === "Advance Payment";
  $("eAdvanceBox")?.classList.toggle("hidden", !isAdv);
  const btn = $("eSubmitBtn");
  if (btn && !btn.disabled) {
    btn.textContent = isAdv ? "✓ Save Advance Payment Entry" : "✓ Save Expense Entry";
  }
}

function recalcReceiptTotal() {
  const v = Number($("rOldDuesAmt")?.value || 0) + Number($("rMaintAmt")?.value || 0);
  const el = $("rAmt");
  if (el && v > 0) el.value = v;
}

function updateRefPlaceholder(mId, rId) {
  const m = String($(mId)?.value || "").trim(), el = $(rId);
  if (!el) return;
  const low = m.toLowerCase();
  if (low.startsWith("upi")) el.placeholder = `Enter ${m.replace(/^UPI\s*-\s*/i, "")} UTR / Ref ID`;
  else if (low.includes("bank transfer")) el.placeholder = "Enter NEFT / RTGS / IMPS UTR Ref";
  else if (low.includes("cheque")) el.placeholder = "Enter Cheque No. & Bank Name";
  else if (low.includes("demand draft") || low === "dd") el.placeholder = "Enter DD No. & Bank Name";
  else if (low.startsWith("cash -")) el.placeholder = "Cash Voucher Ref";
  else if (low.startsWith("cash")) el.placeholder = "Cash Receipt / Deposit Slip No.";
  else el.placeholder = "Transaction / Ref No.";
}

/* ==================== PREVIOUS COMMITTEE PENDENCY (HEAD / ACCOUNT / ADMIN) ==================== */
function expandMonthsClient(fromYM, toYM) {
  if (!fromYM) return [];
  if (!toYM || toYM < fromYM) return [fromYM];
  const [fy, fm] = fromYM.split("-").map(Number);
  const [ty, tm] = toYM.split("-").map(Number);
  const out = [];
  let y = fy, m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) { m = 1; y++; }
    if (out.length > 60) break;
  }
  return out;
}

function viewPrevPendency() {
  const flats = STATE.dashData.flats || [];
  const recs = STATE.dashData.oldPendencyRecords || [];
  const ed = STATE.editingPendency;
  const flatOpts = flats.map(f =>
    `<option value="${esc(f.flatNo)}" data-owner="${esc(f.ownerName)}" ${ed && ed.flatNo === f.flatNo ? "selected" : ""}>${esc(f.flatNo)} — ${esc(f.ownerName)} (${esc(f.flatType || "Flat")})</option>`
  ).join("");

  const curYear = Number(new Date().toISOString().slice(0, 4));
  const yearOpts = [curYear - 3, curYear - 2, curYear - 1, curYear].map(y =>
    `<option value="${y}" ${y === curYear ? "selected" : ""}>${y}</option>`
  ).join("");

  const rowsHtml = recs.map(r => {
    const isCleared = String(r.status || "").trim() === "Cleared";
    const monthsDisplay = (r.pendingMonths || []).length
      ? r.pendingMonths.map(m => `<span class="badge" style="margin:2px;">${esc(formatYMShort(m))}</span>`).join("")
      : "<small class='muted-text'>Lump-sum</small>";
    return `
      <tr>
        <td><b>${esc(r.flatNo)}</b></td>
        <td>${esc(r.ownerName)}</td>
        <td>${monthsDisplay}</td>
        <td>${esc(r.description || "—")}</td>
        <td style="font-weight:700;color:${isCleared ? "#16a34a" : "#dc2626"};">₹${Number(r.amount || 0).toLocaleString("en-IN")}</td>
        <td><span class="badge" style="background:${isCleared ? "#dcfce7" : "#fee2e2"};color:${isCleared ? "#166534" : "#991b1b"};">${esc(r.status)}</span></td>
        <td><small class="muted-text">${esc(r.updatedBy || "—")}<br>${esc(r.updatedAt || "")}</small></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline" type="button" style="padding:0.28rem 0.55rem;font-size:0.76rem;" onclick="editPrevPendency(${Number(r._row)},'${esc(r.pendencyId)}')">✏️ Edit</button>
          ${!isCleared ? `<button class="btn btn-success" type="button" style="padding:0.28rem 0.55rem;font-size:0.76rem;" onclick="quickClearPrevPendency(${Number(r._row)},'${esc(r.pendencyId)}')">✓ Clear</button>` : ""}
          <button class="btn btn-danger" type="button" style="padding:0.28rem 0.55rem;font-size:0.76rem;" onclick="removePrevPendency(${Number(r._row)},'${esc(r.pendencyId)}','${esc(r.flatNo)}')">🗑️</button>
        </td>
      </tr>`;
  }).join("");

  return `
    <div class="acct-form-card">
      <div class="acct-card-header acct-header-old">
        <div class="acct-header-icon">📌</div>
        <div style="flex:1;">
          <h3>${ed ? `Edit Previous Committee Pendency — Flat ${esc(ed.flatNo)}` : "Add / Update Previous Committee Pendency"}</h3>
          <p>Mark continuous unpaid periods OR select individual part-way unpaid months (accessible to Head, Account &amp; Admin)</p>
        </div>
        <button type="button" class="pendency-broadcast-btn" onclick="publishMaintenancePendencyNotification('ALL', this)">📢 Send Pendency Alert to All Pending Flats</button>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitPrevPendency(event)">
          <div id="ppFlatInfo" class="flat-status-strip"></div>

          <div class="acct-field-grid">
            <div>
              <label for="ppFlat">Select Flat No.</label>
              <select id="ppFlat" onchange="onPrevPendFlatChange(false)" required>${flatOpts}</select>
            </div>
            <div>
              <label for="ppStatus">Pendency Status</label>
              <select id="ppStatus">
                <option value="Pending" ${!ed || ed.status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Partially Paid" ${ed && ed.status === "Partially Paid" ? "selected" : ""}>Partially Paid</option>
                <option value="Cleared" ${ed && ed.status === "Cleared" ? "selected" : ""}>Cleared</option>
              </select>
            </div>

            <div>
              <label for="ppFrom">Continuous Range: From Month</label>
              <input type="month" id="ppFrom" value="${curYear}-01" />
            </div>
            <div>
              <label for="ppTo">Continuous Range: To Month</label>
              <div style="display:flex;gap:0.5rem;">
                <input type="month" id="ppTo" value="${new Date().toISOString().slice(0, 7)}" style="flex:1;" />
                <button type="button" class="btn btn-outline" style="white-space:nowrap;" onclick="applyContinuousMonths()">+ Select Range</button>
              </div>
            </div>

            <div>
              <label for="ppYearLoad">Part-Way Picker: Load Full Year</label>
              <div style="display:flex;gap:0.5rem;">
                <select id="ppYearLoad" style="flex:1;">${yearOpts}</select>
                <button type="button" class="btn btn-outline" style="white-space:nowrap;" onclick="loadYearMonthChips()">Load 12 Months</button>
              </div>
            </div>
            <div>
              <label for="ppSingleMonth">Add Single Specific Month</label>
              <div style="display:flex;gap:0.5rem;">
                <input type="month" id="ppSingleMonth" value="${new Date().toISOString().slice(0, 7)}" style="flex:1;" />
                <button type="button" class="btn btn-outline" style="white-space:nowrap;" onclick="addSinglePrevMonth()">+ Add Month</button>
              </div>
            </div>

            <div class="acct-field-full">
              <div class="flex-between">
                <label style="margin:0;">Unpaid Months Selected (<span id="ppMonthCount">0</span>) — Click any month to toggle Paid / Pending</label>
                <button type="button" class="btn btn-outline" style="padding:0.2rem 0.55rem;font-size:0.75rem;" onclick="clearSelectedPrevMonths()">Clear All Months</button>
              </div>
              <div id="ppMonthsGrid" class="month-toggle-grid"></div>
            </div>

            <div>
              <label for="ppRate">Monthly Rate for These Months (₹)</label>
              <input type="number" id="ppRate" min="0" step="1" value="${ed ? Number(ed.ratePerMonth || 0) : 1500}" oninput="recalcPrevPendAmount()" />
            </div>
            <div>
              <label for="ppAmt">Total Pending Amount (₹)</label>
              <input type="number" id="ppAmt" min="0" step="0.01" value="${ed ? Number(ed.amount || 0) : 0}" required />
            </div>

            <div class="acct-field-full">
              <label for="ppDesc">Remarks / Description</label>
              <input id="ppDesc" value="${ed ? esc(ed.description) : ""}" placeholder="e.g., Unpaid maintenance from previous committee (continuous or part-way months)" />
            </div>
          </div>

          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:1rem;">
            <button class="btn acct-btn-old" type="submit" style="min-width:240px;">${ed ? "✓ Update Pendency Record" : "✓ Save Previous Committee Pendency"}</button>
            ${ed ? `<button type="button" class="btn btn-outline" onclick="STATE.editingPendency=null;STATE.prevPendMonths=new Set();renderActiveTab();">Cancel Edit</button>` : ""}
          </div>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="flex-between">
        <h3>📋 Previous Committee Pendency Records (${recs.length})</h3>
        <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="pendency-broadcast-btn" onclick="publishMaintenancePendencyNotification('ALL', this)">📢 Publish Maintenance Pendency Notification</button>
          <span class="badge">Synced to Old Account Sheet &amp; Mobile Push</span>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Flat</th><th>Owner</th><th>Pending Month(s)</th><th>Remarks</th><th>Amount</th><th>Status</th><th>Updated By</th><th>Actions</th></tr></thead>
          <tbody>${rowsHtml || "<tr><td colspan='8'>No previous committee pendency records added yet.</td></tr>"}</tbody>
        </table>
      </div>
    </div>`;
}

function onPrevPendFlatChange(isInitial) {
  const fNo = $("ppFlat")?.value;
  const a = STATE.dashData?.accounts || {};
  const infoEl = $("ppFlatInfo");
  if (!fNo || !infoEl) return;

  const ri = a.flatRateMap?.[fNo] || { flatType: "3BHK", flatStatus: "Open", isClosed: false, applicableRate: 1500 };
  const oldTot = a.oldPendingByFlat?.[fNo] || 0;
  infoEl.innerHTML = `<strong>Flat ${esc(fNo)} (${esc(ri.flatType)} • ${ri.isClosed ? "Closed — Half Rate" : esc(ri.flatStatus)}):</strong> Current Rate: <b>₹${Number(ri.applicableRate).toLocaleString("en-IN")}/mo</b> | Existing Previous Pendency: <b style="color:${oldTot > 0 ? "#dc2626" : "#16a34a"};">₹${oldTot.toLocaleString("en-IN")}</b>`;

  if (!isInitial || !STATE.editingPendency) {
    if ($("ppRate")) $("ppRate").value = ri.applicableRate;
  }
  if (isInitial && STATE.editingPendency) {
    STATE.prevPendMonths = new Set(STATE.editingPendency.pendingMonths || []);
    if (!Number($("ppRate")?.value)) $("ppRate").value = ri.applicableRate;
  }
  renderPrevPendChips();
}

function renderPrevPendChips(extraPool = []) {
  const grid = $("ppMonthsGrid");
  if (!grid) return;
  const pool = [...new Set([...STATE.prevPendMonths, ...extraPool])].sort();
  $("ppMonthCount").textContent = STATE.prevPendMonths.size;

  if (!pool.length) {
    grid.innerHTML = `<small class="muted-text">Use <b>+ Select Range</b> (continuous), <b>Load 12 Months</b> (part-way), or <b>+ Add Month</b> above to mark unpaid months — or enter a lump-sum amount directly below.</small>`;
    return;
  }

  grid.dataset.pool = JSON.stringify(pool);
  grid.innerHTML = pool.map(ym => {
    const sel = STATE.prevPendMonths.has(ym);
    return `<span class="month-toggle-chip ${sel ? "selected" : ""}" onclick="togglePrevPendMonth('${esc(ym)}')">${sel ? "✓ " : ""}${esc(formatYMShort(ym))}</span>`;
  }).join("");
}

function togglePrevPendMonth(ym) {
  if (STATE.prevPendMonths.has(ym)) STATE.prevPendMonths.delete(ym);
  else STATE.prevPendMonths.add(ym);
  let pool = [];
  try { pool = JSON.parse($("ppMonthsGrid")?.dataset.pool || "[]"); } catch (e) {}
  renderPrevPendChips(pool);
  recalcPrevPendAmount();
}

function applyContinuousMonths() {
  const from = $("ppFrom")?.value, to = $("ppTo")?.value;
  if (!from || !to) return alert("Please pick both From Month and To Month.");
  if (to < from) return alert("To Month cannot be earlier than From Month.");
  const list = expandMonthsClient(from, to);
  list.forEach(ym => STATE.prevPendMonths.add(ym));
  renderPrevPendChips(list);
  recalcPrevPendAmount();
}

function loadYearMonthChips() {
  const yr = $("ppYearLoad")?.value || new Date().toISOString().slice(0, 4);
  const yearMonths = Array.from({ length: 12 }, (_, i) => `${yr}-${String(i + 1).padStart(2, "0")}`);
  let pool = [];
  try { pool = JSON.parse($("ppMonthsGrid")?.dataset.pool || "[]"); } catch (e) {}
  renderPrevPendChips([...pool, ...yearMonths]);
}

function addSinglePrevMonth() {
  const ym = $("ppSingleMonth")?.value;
  if (!ym) return;
  STATE.prevPendMonths.add(ym);
  let pool = [];
  try { pool = JSON.parse($("ppMonthsGrid")?.dataset.pool || "[]"); } catch (e) {}
  renderPrevPendChips([...pool, ym]);
  recalcPrevPendAmount();
}

function clearSelectedPrevMonths() {
  STATE.prevPendMonths = new Set();
  const grid = $("ppMonthsGrid");
  if (grid) grid.dataset.pool = "[]";
  renderPrevPendChips([]);
  recalcPrevPendAmount();
}

function recalcPrevPendAmount() {
  const count = STATE.prevPendMonths.size;
  const rate = Number($("ppRate")?.value || 0);
  if (count > 0 && $("ppAmt")) {
    $("ppAmt").value = Math.round(count * rate * 100) / 100;
  }
}

function editPrevPendency(rowIdx, pendencyId) {
  const rec = (STATE.dashData.oldPendencyRecords || []).find(r => (pendencyId && r.pendencyId === pendencyId) || r._row === rowIdx);
  if (!rec) return;
  STATE.editingPendency = rec;
  STATE.prevPendMonths = new Set(rec.pendingMonths || []);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function submitPrevPendency(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const sel = $("ppFlat");
    const ownerName = sel.options[sel.selectedIndex]?.dataset.owner || "";
    const ed = STATE.editingPendency;
    const res = await apiCall({
      action: "savePreviousPendency",
      rowIndex: ed ? ed._row : 0,
      pendencyId: ed ? ed.pendencyId : "",
      flatNo: sel.value,
      ownerName,
      pendingMonths: [...STATE.prevPendMonths].sort(),
      ratePerMonth: Number($("ppRate")?.value || 0),
      amount: Number($("ppAmt")?.value || 0),
      status: $("ppStatus").value,
      description: $("ppDesc").value.trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      STATE.editingPendency = null;
      STATE.prevPendMonths = new Set();
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save Previous Committee Pendency"; }
  }
}

async function quickClearPrevPendency(rowIdx, pendencyId) {
  const rec = (STATE.dashData.oldPendencyRecords || []).find(r => (pendencyId && r.pendencyId === pendencyId) || r._row === rowIdx);
  if (!rec || !confirm(`Mark previous committee pendency for Flat ${rec.flatNo} (₹${Number(rec.amount).toLocaleString("en-IN")}) as Cleared?`)) return;
  const res = await apiCall({
    action: "savePreviousPendency",
    rowIndex: rec._row,
    pendencyId: rec.pendencyId,
    flatNo: rec.flatNo,
    ownerName: rec.ownerName,
    pendingMonths: rec.pendingMonths || [],
    ratePerMonth: rec.ratePerMonth || 0,
    amount: 0,
    status: "Cleared",
    description: rec.description
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function removePrevPendency(rowIdx, pendencyId, flatNo) {
  if (!confirm(`Delete this previous committee pendency record for Flat ${flatNo}?`)) return;
  const res = await apiCall({ action: "deletePreviousPendency", rowIndex: rowIdx, pendencyId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== HEAD TOOLS, TENANTS, PASSWORDS, CMS & APPROVALS ==================== */
function viewHeadTools() {
  const todayIso = getLocalTodayIso();
  const nRows = (STATE.dashData.allNotices || []).map((n, idx) => {
    const h = String(n.Status || "Active").trim() === "Hidden";
    const attUrl = n.attachmentUrl || n["Attachment URL"] || "";
    const attName = n.attachmentName || n["Attachment Name"] || "Attachment";
    const seenCnt = (n.seenBy || []).length;
    return `<tr>
      <td>${esc(n.Date)}</td>
      <td>
        <b>${esc(n.Title)}</b><br>
        <small class="muted-text">${esc(n.Message)}</small>
        ${attUrl ? `<br><a href="${esc(attUrl)}" target="_blank" rel="noopener" style="font-size:0.78rem;color:#1d4ed8;font-weight:700;">📎 ${esc(attName)}</a>` : ""}
      </td>
      <td><span class="badge">${esc(n["Target Portal"])}</span></td>
      <td><span class="badge">${esc(n.Status || "Active")}</span></td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;border-color:#2563eb;color:#1d4ed8;" onclick="openNoticeSeenModal(${idx})">👁️ Seen (${seenCnt})</button>
        <button class="btn ${h ? "btn-success" : "btn-outline"}" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="toggleNotice('${esc(n["Notice ID"])}')">${h ? "Show" : "Hide"}</button>
        <button class="btn btn-danger" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="removeNotice('${esc(n["Notice ID"])}')">Delete</button>
      </td>
    </tr>`;
  }).join("");

  const evRows = (STATE.dashData.allEvents || []).map((ev, idx) => {
    const h = String(ev.Status || "Active").trim() === "Hidden";
    const attUrl = ev.attachmentUrl || ev["Attachment URL"] || "";
    const attName = ev.attachmentName || ev["Attachment Name"] || "Attachment";
    const seenCnt = (ev.seenBy || []).length;
    return `<tr>
      <td><b>${esc(ev["Event Date"] || ev.Date)}</b>${ev["Event Time"] ? `<br><small class="muted-text">${esc(ev["Event Time"])}</small>` : ""}</td>
      <td>
        <b>${esc(ev.Title)}</b>${ev["Venue"] ? ` <span class="badge" style="background:#eef2ff;color:#312e81;">📍 ${esc(ev["Venue"])}</span>` : ""}<br>
        <small class="muted-text">${esc(ev.Message)}</small>
        ${attUrl ? `<br><a href="${esc(attUrl)}" target="_blank" rel="noopener" style="font-size:0.78rem;color:#1d4ed8;font-weight:700;">📎 ${esc(attName)}</a>` : ""}
      </td>
      <td><span class="badge">${esc(ev["Target Portal"])}</span></td>
      <td><span class="badge">${esc(ev.Status || "Active")}</span></td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;border-color:#4338ca;color:#3730a3;" onclick="openEventSeenModal(${idx})">👁️ Seen (${seenCnt})</button>
        <button class="btn ${h ? "btn-success" : "btn-outline"}" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="toggleEvent('${esc(ev["Event ID"])}')">${h ? "Show" : "Hide"}</button>
        <button class="btn btn-danger" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="removeEvent('${esc(ev["Event ID"])}')">Delete</button>
      </td>
    </tr>`;
  }).join("");

  const pRows = (STATE.dashData.allPolls || []).map(pl => {
    const h = pl.status === "Hidden";
    return `<tr><td>${esc(pl.createdAt)}</td><td><b>${esc(pl.title)}</b><br><small class="muted-text">${pl.questions.length} Q • ${pl.totalVotes} Votes</small></td><td><span class="badge">${esc(pl.target)}</span></td><td><span class="badge">${esc(pl.status)}</span></td><td style="white-space:nowrap;"><button class="btn ${h ? "btn-success" : "btn-outline"}" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="togglePoll('${esc(pl.pollId)}')">${h ? "Show" : "Hide"}</button> <button class="btn btn-danger" type="button" style="padding:0.3rem 0.6rem;font-size:0.78rem;" onclick="removePoll('${esc(pl.pollId)}')">Delete</button></td></tr>`;
  }).join("");

  return `
    <div class="grid grid-2">
      <div class="card">
        <h3>📢 Publish Notice</h3>
        <form onsubmit="submitNotice(event)">
          <label for="nTarget">Target Audience</label>
          <select id="nTarget" onchange="onNoticeTargetChange()">
            <option value="All">All Portals (Everyone)</option>
            <option value="Member">Members Only (All Flat Owners)</option>
            <option value="Tenant">Tenants Only (All Tenants)</option>
            <option value="Committee">Committee Members (Excluding Head)</option>
            <option value="Individual">Specific Individual(s) (Committee / Members / Tenants)</option>
          </select>

          <div id="nIndividualWrap" class="notice-recip-box hidden">
            <div class="flex-between" style="gap:0.4rem;">
              <strong style="font-size:0.82rem;color:#0f172a;">Select Individual Recipients (<span id="nSelectedCount">0</span>)</strong>
              <input id="nRecipSearch" placeholder="Filter name or flat..." oninput="filterNoticeRecipients()" style="width:165px;padding:0.3rem 0.5rem;font-size:0.78rem;margin:0;" />
            </div>
            <div id="nRecipList" class="notice-recip-scroll"></div>
          </div>

          <label for="nTitle">Title *</label>
          <input id="nTitle" required placeholder="Enter notice headline" />
          <label for="nMsg">Message *</label>
          <textarea id="nMsg" rows="4" required placeholder="Enter full notice details..."></textarea>
          <label for="nAttachment">📎 Attachment (Optional — PDF or Image, max 8 MB)</label>
          <input id="nAttachment" type="file" accept="image/*,.pdf" />
          <button id="nPublishBtn" class="btn" type="submit">Publish Notice</button>
        </form>
      </div>

      <div class="card" style="border-top:4px solid #4338ca;">
        <h3>📅 Share Society Event (Admin / Master Admin / Head)</h3>
        <form onsubmit="submitEvent(event)">
          <label for="evTarget">Target Audience (Same Conditions as Notice)</label>
          <select id="evTarget" onchange="onEventTargetChange()">
            <option value="All">All Portals (Everyone)</option>
            <option value="Member">Members Only (All Flat Owners)</option>
            <option value="Tenant">Tenants Only (All Tenants)</option>
            <option value="Committee">Committee Members (Excluding Head)</option>
            <option value="Individual">Specific Individual(s) (Committee / Members / Tenants)</option>
          </select>

          <div id="evIndividualWrap" class="notice-recip-box hidden">
            <div class="flex-between" style="gap:0.4rem;">
              <strong style="font-size:0.82rem;color:#0f172a;">Select Individual Recipients (<span id="evSelectedCount">0</span>)</strong>
              <input id="evRecipSearch" placeholder="Filter name or flat..." oninput="filterEventRecipients()" style="width:165px;padding:0.3rem 0.5rem;font-size:0.78rem;margin:0;" />
            </div>
            <div id="evRecipList" class="notice-recip-scroll"></div>
          </div>

          <label for="evTitle">Event Title *</label>
          <input id="evTitle" required placeholder="e.g., Annual General Meeting / Festival Celebration" />

          <div class="grid grid-2" style="gap:0.65rem;">
            <div>
              <label for="evDate">Event Date *</label>
              <input id="evDate" type="date" value="${todayIso}" required />
            </div>
            <div>
              <label for="evTime">Event Time</label>
              <input id="evTime" placeholder="e.g., 6:30 PM – 9:00 PM" />
            </div>
          </div>

          <label for="evVenue">Venue / Location</label>
          <input id="evVenue" placeholder="e.g., Community Hall / Society Lawn" />

          <label for="evMsg">Event Details / Agenda *</label>
          <textarea id="evMsg" rows="3" required placeholder="Enter event invitation details, schedule, or instructions..."></textarea>

          <label for="evAttachment">📎 Event Invitation / Flyer Attachment (Optional — PDF or Image, max 8 MB)</label>
          <input id="evAttachment" type="file" accept="image/*,.pdf" />
          <button id="evPublishBtn" class="btn" style="background:#4338ca;color:#fff;" type="submit">📅 Publish Society Event</button>
        </form>
      </div>
    </div>

    <div class="card"><h3>📅 Manage Society Events &amp; Read Receipts</h3><div style="overflow-x:auto;"><table><thead><tr><th>Event Date</th><th>Event &amp; Attachment</th><th>Target</th><th>Status</th><th>Actions</th></tr></thead><tbody>${evRows || "<tr><td colspan='5'>No society events published yet.</td></tr>"}</tbody></table></div></div>
    <div class="card"><h3>🗂️ Manage Notices &amp; Read Receipts</h3><div style="overflow-x:auto;"><table><thead><tr><th>Date</th><th>Notice &amp; Attachment</th><th>Target</th><th>Status</th><th>Actions</th></tr></thead><tbody>${nRows || "<tr><td colspan='5'>No notices yet.</td></tr>"}</tbody></table></div></div>

    <div class="grid grid-2">
      <div class="card"><h3>📊 Create Poll</h3><form onsubmit="submitCreatePoll(event)"><label>Poll Title</label><input id="pTitle" required /><label>Target Portal</label><select id="pTarget"><option value="All">All Portals</option><option value="Member">Members Only</option><option value="Tenant">Tenants Only</option></select><div class="grid grid-2"><div><label>Questions</label><select id="pNumQ" onchange="buildPollQuestionsUI()">${[1,2,3,4,5].map(n => `<option value="${n}">${n}</option>`).join("")}</select></div><div><label>Choices</label><select id="pNumC" onchange="buildPollQuestionsUI()">${[2,3,4,5,6].map(n => `<option value="${n}">${n}</option>`).join("")}</select></div></div><div id="pollQuestionsContainer"></div><button class="btn btn-success" type="submit">Launch Poll</button></form></div>
      <div class="card"><h3>📊 Manage Polls</h3><div style="overflow-x:auto;"><table><thead><tr><th>Date</th><th>Poll</th><th>Target</th><th>Status</th><th>Actions</th></tr></thead><tbody>${pRows || "<tr><td colspan='5'>No polls yet.</td></tr>"}</tbody></table></div></div>
    </div>`;
}

function getAllIndividualNoticeCandidates() {
  const out = [];
  const positions = STATE.dashData?.allPositions || STATE.publicData?.committee || [];
  positions.forEach(p => {
    const pos = String(p.position || "").trim();
    const nm = String(p.name || "").trim();
    if (!pos || pos.toLowerCase() === "head") return;
    out.push({
      group: "Committee Members (Excluding Head)",
      role: "Society",
      loginId: pos,
      flatNo: String(p.flatNo || "").trim(),
      name: nm || pos,
      label: `${nm ? nm + " — " : ""}${pos}`
    });
  });
  (STATE.dashData?.flats || []).forEach(f => {
    const fNo = String(f.flatNo || "").trim();
    const oName = String(f.ownerName || "").trim();
    if (!fNo) return;
    out.push({
      group: "Members (Flat Owners)",
      role: "Member",
      loginId: fNo,
      flatNo: fNo,
      name: oName || `Flat ${fNo}`,
      label: `Flat ${fNo} — ${oName || "Member"} (Owner)`
    });
  });
  (STATE.dashData?.allTenantsBrief || []).forEach(t => {
    const fNo = String(t.flatNo || "").trim();
    const tName = String(t.tenantName || "").trim();
    if (!fNo || !tName) return;
    out.push({
      group: "Tenants",
      role: "Tenant",
      loginId: `${tName}::${fNo}`,
      flatNo: fNo,
      name: tName,
      label: `Flat ${fNo} — ${tName} (Tenant)`
    });
  });
  return out;
}

function onNoticeTargetChange() {
  const target = $("nTarget")?.value || "All";
  const wrap = $("nIndividualWrap");
  const listEl = $("nRecipList");
  if (!wrap || !listEl) return;
  if (target !== "Individual") {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const candidates = getAllIndividualNoticeCandidates();
  const groups = ["Committee Members (Excluding Head)", "Members (Flat Owners)", "Tenants"];
  let html = "";
  groups.forEach(g => {
    const items = candidates.filter(c => c.group === g);
    if (!items.length) return;
    html += `<div class="notice-recip-group-title">${esc(g)}</div>`;
    items.forEach(c => {
      const payload = esc(JSON.stringify({ role: c.role, loginId: c.loginId, flatNo: c.flatNo, name: c.name, label: c.label }));
      html += `<label class="notice-recip-item" data-search="${esc(c.label.toLowerCase())}">
        <input type="checkbox" class="n-recip-chk" value="${payload}" onchange="updateNoticeSelectedCount()" />
        <span>${esc(c.label)}</span>
      </label>`;
    });
  });
  listEl.innerHTML = html || `<small class="muted-text">No recipients found.</small>`;
  updateNoticeSelectedCount();
}

function filterNoticeRecipients() {
  const q = ($("nRecipSearch")?.value || "").toLowerCase().trim();
  document.querySelectorAll("#nRecipList .notice-recip-item").forEach(el => {
    const hay = el.dataset.search || "";
    el.style.display = (!q || hay.includes(q)) ? "flex" : "none";
  });
}

function updateNoticeSelectedCount() {
  const cnt = document.querySelectorAll(".n-recip-chk:checked").length;
  if ($("nSelectedCount")) $("nSelectedCount").textContent = String(cnt);
}

function openNoticeSeenModal(noticeIdx) {
  const n = (STATE.dashData?.allNotices || [])[noticeIdx];
  if (!n) return;
  const seen = n.seenBy || [];
  $("noticeSeenTitle").textContent = `👁️ Seen By (${seen.length}) — ${n.Title}`;
  $("noticeSeenSub").textContent = `Target: ${n["Target Portal"]} • Issued: ${n.Date}`;
  const body = $("noticeSeenBody");
  if (!body) return;
  if (!seen.length) {
    body.innerHTML = `<p class="muted-text" style="text-align:center;padding:1.5rem;">No one has opened/viewed this notice yet.</p>`;
  } else {
    body.innerHTML = `
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Role / Portal</th><th>Flat No.</th><th>Seen At</th></tr></thead>
        <tbody>
          ${seen.map((s, i) => {
            const dt = s.seenAt ? new Date(s.seenAt).toLocaleString("en-IN") : "—";
            return `<tr>
              <td>${i + 1}</td>
              <td><b>${esc(s.name || s.loginId)}</b></td>
              <td><span class="badge">${esc(s.role)}</span></td>
              <td>${esc(s.flatNo || "—")}</td>
              <td><small>${esc(dt)}</small></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>`;
  }
  $("noticeSeenModal")?.classList.remove("hidden");
}

function closeNoticeSeenModal() {
  $("noticeSeenModal")?.classList.add("hidden");
}

async function trackActiveNoticesSeen(noticesList) {
  if (!STATE.token || !STATE.user || !Array.isArray(noticesList) || !noticesList.length) return;
  const storageKey = `gvh_seen_notices_${STATE.user.role}_${STATE.user.loginId}`;
  let seenSet = new Set();
  try { seenSet = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]")); } catch (e) {}
  const unseenIds = noticesList
    .map(n => String(n["Notice ID"] || "").trim())
    .filter(id => id && !seenSet.has(id));
  if (!unseenIds.length) return;
  unseenIds.forEach(id => seenSet.add(id));
  try { localStorage.setItem(storageKey, JSON.stringify([...seenSet])); } catch (e) {}
  try {
    await apiCall({ action: "markNoticesSeen", noticeIds: unseenIds });
  } catch (e) {}
}


function onEventTargetChange() {
  const target = $("evTarget")?.value || "All";
  const wrap = $("evIndividualWrap");
  const listEl = $("evRecipList");
  if (!wrap || !listEl) return;
  if (target !== "Individual") {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const candidates = getAllIndividualNoticeCandidates();
  const groups = ["Committee Members (Excluding Head)", "Members (Flat Owners)", "Tenants"];
  let html = "";
  groups.forEach(g => {
    const items = candidates.filter(c => c.group === g);
    if (!items.length) return;
    html += `<div class="notice-recip-group-title">${esc(g)}</div>`;
    items.forEach(c => {
      const payload = esc(JSON.stringify({ role: c.role, loginId: c.loginId, flatNo: c.flatNo, name: c.name, label: c.label }));
      html += `<label class="notice-recip-item" data-search="${esc(c.label.toLowerCase())}">
        <input type="checkbox" class="ev-recip-chk" value="${payload}" onchange="updateEventSelectedCount()" />
        <span>${esc(c.label)}</span>
      </label>`;
    });
  });
  listEl.innerHTML = html || `<small class="muted-text">No recipients found.</small>`;
  updateEventSelectedCount();
}

function filterEventRecipients() {
  const q = ($("evRecipSearch")?.value || "").toLowerCase().trim();
  document.querySelectorAll("#evRecipList .notice-recip-item").forEach(el => {
    const hay = el.dataset.search || "";
    el.classList.toggle("hidden", Boolean(q && !hay.includes(q)));
  });
}

function updateEventSelectedCount() {
  const cnt = document.querySelectorAll(".ev-recip-chk:checked").length;
  if ($("evSelectedCount")) $("evSelectedCount").textContent = String(cnt);
}

function openEventSeenModal(evIdx) {
  const ev = (STATE.dashData?.allEvents || [])[evIdx];
  if (!ev) return;
  const seen = ev.seenBy || [];
  $("noticeSeenTitle").textContent = `👁️ Event Seen By (${seen.length}) — ${ev.Title}`;
  $("noticeSeenSub").textContent = `Target: ${ev["Target Portal"]} • Event Date: ${ev["Event Date"] || ev.Date}`;
  const body = $("noticeSeenBody");
  if (!body) return;
  if (!seen.length) {
    body.innerHTML = `<p class="muted-text" style="text-align:center;padding:1.5rem;">No one has viewed this event yet.</p>`;
  } else {
    body.innerHTML = `
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Role / Portal</th><th>Flat No.</th><th>Seen At</th></tr></thead>
        <tbody>
          ${seen.map((s, i) => {
            const dt = s.seenAt ? new Date(s.seenAt).toLocaleString("en-IN") : "—";
            return `<tr>
              <td>${i + 1}</td>
              <td><b>${esc(s.name || s.loginId)}</b></td>
              <td><span class="badge">${esc(s.role)}</span></td>
              <td>${esc(s.flatNo || "—")}</td>
              <td><small>${esc(dt)}</small></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>`;
  }
  $("noticeSeenModal")?.classList.remove("hidden");
}

async function trackActiveEventsSeen(eventsList) {
  if (!STATE.token || !STATE.user || !Array.isArray(eventsList) || !eventsList.length) return;
  const storageKey = `gvh_seen_events_${STATE.user.role}_${STATE.user.loginId}`;
  let seenSet = new Set();
  try { seenSet = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]")); } catch (e) {}
  const unseenIds = eventsList
    .map(ev => String(ev["Event ID"] || "").trim())
    .filter(id => id && !seenSet.has(id));
  if (!unseenIds.length) return;
  unseenIds.forEach(id => seenSet.add(id));
  try { localStorage.setItem(storageKey, JSON.stringify([...seenSet])); } catch (e) {}
  try {
    await apiCall({ action: "markEventsSeen", eventIds: unseenIds });
  } catch (e) {}
}

async function submitEvent(e) {
  e.preventDefault();
  const btn = $("evPublishBtn");
  const targetPortal = $("evTarget").value;
  let targetRecipients = [];
  if (targetPortal === "Individual") {
    targetRecipients = [...document.querySelectorAll(".ev-recip-chk:checked")].map(chk => {
      try { return JSON.parse(chk.value); } catch (err) { return null; }
    }).filter(Boolean);
    if (!targetRecipients.length) {
      alert("Please select at least one recipient.");
      return;
    }
  }

  let attachment = null;
  const f = $("evAttachment")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) {
      alert("Event attachment must be under 8 MB.");
      return;
    }
    const isImg = /^image\//i.test(f.type || "");
    const b64 = isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f);
    attachment = {
      fileName: f.name,
      mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"),
      base64: b64
    };
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Publishing Event..."; }
  try {
    const r = await apiCall({
      action: "publishEvent",
      title: $("evTitle").value,
      eventDate: $("evDate").value,
      eventTime: $("evTime").value,
      venue: $("evVenue").value,
      message: $("evMsg").value,
      targetPortal,
      targetRecipients,
      attachment
    });
    alert(r.ok ? r.message : r.error);
    if (r.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📅 Publish Society Event"; }
  }
}

async function toggleEvent(id) {
  const r = await apiCall({ action: "toggleEventStatus", eventId: id });
  alert(r.ok ? r.message : r.error);
  if (r.ok) refreshDashboard(true);
}

async function removeEvent(id) {
  if (!confirm("Delete this society event permanently?")) return;
  const r = await apiCall({ action: "deleteEvent", eventId: id });
  alert(r.ok ? r.message : r.error);
  if (r.ok) refreshDashboard(true);
}

function buildPollQuestionsUI() {
  const nQ = Number($("pNumQ")?.value || 1), nC = Number($("pNumC")?.value || 2), box = $("pollQuestionsContainer");
  if (!box) return;
  let h = "";
  for (let i = 0; i < nQ; i++) {
    h += `<div style="background:#f8fafc;padding:0.75rem;border-radius:8px;margin-bottom:0.75rem;"><label>Question ${i + 1}</label><input class="pq-text" required placeholder="Question ${i + 1}" />`;
    for (let j = 0; j < nC; j++) h += `<input class="pq-choice-${i}" required placeholder="Choice ${j + 1}" />`;
    h += `</div>`;
  }
  box.innerHTML = h;
}

let MEMBER_EDITING_TENANT = null;

function viewTenants() {
  const isMember = STATE.user.role === "Member";
  const isAdmin = STATE.user.role === "Admin";
  const canAdd = isMember || isAdmin;
  const op = STATE.dashData.ownerPendingTenants || [];
  const tenantsList = STATE.dashData.tenants || [];
  const myFlatObj = isMember
    ? (STATE.dashData?.flats || []).find(f => String(f.flatNo || "").trim().toLowerCase() === String(STATE.user.flatNo || "").trim().toLowerCase())
    : null;
  const isFlatClosed = Boolean(myFlatObj && String(myFlatObj.flatStatus || "Open").toLowerCase().includes("closed"));
  const myActiveTenant = isMember
    ? tenantsList.find(t => String(t["Flat No."] || "").trim().toLowerCase() === String(STATE.user.flatNo || "").trim().toLowerCase())
    : null;
  const ed = MEMBER_EDITING_TENANT;

  const occupancyCard = isMember ? `
    <div class="flat-occupancy-card ${isFlatClosed ? "is-closed" : "is-open"}">
      <div>
        <strong style="font-size:0.95rem;color:${isFlatClosed ? "#991b1b" : "#166534"};">
          ${isFlatClosed ? `🔒 Flat ${esc(STATE.user.flatNo)} Declared CLOSED` : `🏠 Flat ${esc(STATE.user.flatNo)} Status: OPEN ${myActiveTenant ? `(Active Tenant: ${esc(myActiveTenant["Tenant Name"])})` : "(Self-Occupied / Available)"}`}
        </strong>
        <div style="font-size:0.8rem;color:#475569;margin-top:3px;">
          ${isFlatClosed
            ? "While your flat is declared Closed, tenant registration is blocked. Mark as Open first to assign a tenant."
            : (myActiveTenant
              ? "An active tenant is currently registered. You can edit/extend their rent tenure below, or delete/vacate them before declaring the flat Closed or adding a new tenant."
              : "You can either declare your flat as Closed OR register one active tenant below (both cannot be active at the same time).")}
        </div>
      </div>
      <div>
        ${isFlatClosed
          ? `<button type="button" class="btn btn-success" onclick="toggleMyFlatOccupancy('Open')">🔓 Re-Open Flat</button>`
          : `<button type="button" class="btn btn-danger" ${myActiveTenant ? 'disabled title="Remove active tenant first"' : ""} onclick="toggleMyFlatOccupancy('Closed')">🔒 Declare Flat Closed</button>`}
      </div>
    </div>` : "";

  const ownerCard = isMember && op.length ? `
    <div class="card" style="background:#fffbeb;border:2px solid #f59e0b;">
      <h3>🔔 Tenant Sign-Up Requests Awaiting Your Approval (Flat ${esc(STATE.user.flatNo)})</h3>
      <table><thead><tr><th>Tenant Name</th><th>Mobile</th><th>Date</th><th>Action</th></tr></thead><tbody>
        ${op.map(r => `<tr><td><b>${esc(r["Full Name"])}</b></td><td>${esc(r.Mobile)}</td><td>${esc(String(r["Requested At"] || "").slice(0, 10))}</td><td><button class="btn btn-success" type="button" style="padding:0.35rem 0.7rem;font-size:0.8rem;" onclick="decideOwnerTenantSignup('${esc(r["Request ID"])}','Approved',this)">✓ Approve &amp; Send to Admin</button> <button class="btn btn-danger" type="button" style="padding:0.35rem 0.7rem;font-size:0.8rem;" onclick="decideOwnerTenantSignup('${esc(r["Request ID"])}','Rejected',this)">✕ Reject</button></td></tr>`).join("")}
      </tbody></table>
    </div>` : "";

  const todayIso = getLocalTodayIso();
  const rows = tenantsList.map((t, idx) => {
    const tId = String(t["Tenant ID"] || "").trim(), tF = String(t["Flat No."] || "").trim(), tN = String(t["Tenant Name"] || "").trim(), pv = t["PV Doc"] || "";
    const canManage = isAdmin || (isMember && tF.toLowerCase() === String(STATE.user.flatNo || "").trim().toLowerCase());
    const startD = String(t["Rent Deed Start Date"] || "").slice(0, 10) || "—";
    const endD = String(t["Rent Deed End Date"] || "").slice(0, 10) || "Ongoing";
    const isExpired = endD !== "Ongoing" && /^\d{4}-\d{2}-\d{2}$/.test(endD) && endD < todayIso;
    return `<tr>
      <td><b>${esc(tF)}</b></td>
      <td><b>${esc(tN)}</b>${t["Mobile Number"] ? `<br><small class="muted-text">📞 ${esc(t["Mobile Number"])}</small>` : ""}</td>
      <td>${esc(t["Flat Owner"])}</td>
      <td>${esc(startD)} → <b>${esc(endD)}</b>${isExpired ? `<br><span class="badge" style="background:#fee2e2;color:#991b1b;">⚠️ Tenure Expired (Portal Locked)</span>` : ""}</td>
      <td><span class="badge">${esc(t["Police Verification Status"])}</span></td>
      <td>${pv ? `<a class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.78rem;text-decoration:none;" href="${esc(pv)}" target="_blank" rel="noopener">📄 View PV Doc</a>` : "—"}</td>
      <td style="white-space:nowrap;">
        ${canManage ? `
          <button class="btn btn-outline" type="button" style="padding:0.28rem 0.6rem;font-size:0.76rem;" onclick="startMemberEditTenant(${idx})">✏️ Edit / Extend Tenure</button>
          <button class="btn btn-danger" type="button" style="padding:0.28rem 0.6rem;font-size:0.76rem;" onclick="removeTenant(${Number(t._row || 0)},'${esc(tId)}','${esc(tF)}','${esc(tN)}')">🗑️ Delete</button>
        ` : "—"}
      </td>
    </tr>`;
  }).join("");

  let formCardHtml = "";
  if (canAdd) {
    if (ed) {
      formCardHtml = `
        <div class="card" style="border:2px solid #4338ca;background:#eef2ff;">
          <h3 style="color:#1e1b4b;">✏️ Edit Tenant Details &amp; Extend Rent Tenure — ${esc(ed["Tenant Name"])} (Flat ${esc(ed["Flat No."])})</h3>
          <form onsubmit="submitMemberEditTenant(event)" class="grid grid-2" style="margin-top:0.75rem;">
            <div><label>Tenant Full Name *</label><input id="etName" required value="${esc(ed["Tenant Name"] || "")}" /></div>
            <div><label>Tenant Mobile No. (10 Digits)</label><input id="etMobile" type="tel" maxlength="10" inputmode="numeric" value="${esc(ed["Mobile Number"] || "")}" /></div>
            <div><label>Rent Deed Start Date *</label><input id="etStart" type="date" required value="${esc(String(ed["Rent Deed Start Date"] || "").slice(0, 10))}" /></div>
            <div><label>Rent Deed End Date (Extend to unlock expired tenant)</label><input id="etEnd" type="date" value="${esc(String(ed["Rent Deed End Date"] || "").slice(0, 10))}" /></div>
            <div>
              <label>Police Verification Status</label>
              <select id="etPvStatus">
                ${["Verified", "Submitted / In Progress", "Pending"].map(v => `<option ${String(ed["Police Verification Status"] || "") === v ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
            <div><label>Reset Tenant Password (Optional)</label><input id="etPass" type="text" placeholder="Leave blank to keep existing" /></div>
            <div><label>Upload Updated PV Doc (Optional PDF/Image)</label><input id="etPvFile" type="file" accept=".pdf,image/*" /></div>
            <div><label>Reason / Remarks</label><input id="etReason" placeholder="e.g., Lease renewed for 11 months" /></div>
            <div style="grid-column:1 / -1;display:flex;gap:0.6rem;flex-wrap:wrap;">
              <button id="etSaveBtn" class="btn btn-success" type="submit">✓ Save Updated Tenure &amp; Details</button>
              <button class="btn btn-outline" type="button" onclick="cancelMemberEditTenant()">Cancel</button>
            </div>
          </form>
        </div>`;
    } else if (isMember && isFlatClosed) {
      formCardHtml = `<div class="card" style="background:#fef2f2;border:1.5px solid #fca5a5;"><p style="margin:0;color:#991b1b;font-weight:700;">🔒 Flat ${esc(STATE.user.flatNo)} is marked Closed. Click <b>🔓 Re-Open Flat</b> above if you wish to register a tenant.</p></div>`;
    } else if (isMember && myActiveTenant) {
      formCardHtml = `<div class="card" style="background:#f8fafc;border:1.5px solid #cbd5e1;"><p style="margin:0;color:#334155;font-size:0.86rem;">ℹ️ Flat <b>${esc(STATE.user.flatNo)}</b> already has an active tenant (<b>${esc(myActiveTenant["Tenant Name"])}</b>). Use <b>✏️ Edit / Extend Tenure</b> below to update dates, or <b>🗑️ Delete</b> them before adding a new tenant.</p></div>`;
    } else {
      formCardHtml = `
        <div class="card">
          <h3>🏠 Register Tenant &amp; Police Verification</h3>
          <form onsubmit="submitTenant(event)" class="grid grid-2" style="margin-top:0.75rem;">
            ${isAdmin ? `<div><label>Flat No.</label><input id="tFlat" required /></div><div><label>Flat Owner</label><input id="tOwner" required /></div>` : ""}
            <div><label>Tenant Full Name</label><input id="tName" required /></div>
            <div><label>Tenant Mobile No. (10 Digits)</label><input id="tMobile" type="tel" maxlength="10" inputmode="numeric" placeholder="Optional 10-digit mobile" /></div>
            <div><label>Tenant Login Password</label><input id="tPass" type="password" required /></div>
            <div><label>Rent Deed Start Date</label><input id="tStart" type="date" required /></div>
            <div><label>Rent Deed End Date (Optional)</label><input id="tEnd" type="date" /></div>
            <div><label>Police Verification Status</label><select id="tPvStatus"><option>Verified</option><option>Submitted / In Progress</option><option>Pending</option></select></div>
            <div><label>Upload PV Doc (PDF / Image)</label><input id="tPvFile" type="file" accept=".pdf,image/*" /></div>
            <div style="grid-column:1 / -1;"><button class="btn btn-success" type="submit">${isMember ? "✓ Submit Tenant Login for Admin Approval" : "✓ Save Tenant Record"}</button></div>
          </form>
        </div>`;
    }
  }

  return `
    ${occupancyCard}
    ${ownerCard}
    ${formCardHtml}
    <div class="card"><h3>📋 Active Tenant Directory &amp; Police Verification</h3><div style="overflow-x:auto;"><table><thead><tr><th>Flat</th><th>Tenant Name</th><th>Owner</th><th>Lease Period</th><th>Police Verification</th><th>PV Doc</th><th>Actions</th></tr></thead><tbody>${rows || "<tr><td colspan='7'>No active tenant records found.</td></tr>"}</tbody></table></div></div>`;
}

async function toggleMyFlatOccupancy(nextStatus) {
  const msg = nextStatus === "Closed"
    ? `Declare Flat ${STATE.user.flatNo} as CLOSED? (Tenant assignment will be blocked while closed.)`
    : `Mark Flat ${STATE.user.flatNo} as OPEN?`;
  if (!confirm(msg)) return;
  const r = await apiCall({ action: "memberSetFlatStatus", flatStatus: nextStatus });
  alert(r.ok ? r.message : r.error);
  if (r.ok) await refreshDashboard(true);
}

function startMemberEditTenant(idx) {
  const list = STATE.dashData?.tenants || [];
  if (!list[idx]) return;
  MEMBER_EDITING_TENANT = Object.assign({}, list[idx]);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelMemberEditTenant() {
  MEMBER_EDITING_TENANT = null;
  renderActiveTab();
}

async function submitMemberEditTenant(e) {
  e.preventDefault();
  const ed = MEMBER_EDITING_TENANT;
  if (!ed) return;
  const btn = $("etSaveBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving..."; }
  try {
    let pvFile = null;
    const f = $("etPvFile")?.files?.[0];
    if (f) {
      if (f.size > 8 * 1024 * 1024) return alert("PV Doc must be under 8 MB.");
      pvFile = { fileName: f.name, mimeType: f.type || "application/pdf", base64: await readRawFileAsBase64(f) };
    }
    const r = await apiCall({
      action: "memberEditTenant",
      rowIndex: Number(ed._row || 0),
      tenantId: String(ed["Tenant ID"] || ""),
      flatNo: String(ed["Flat No."] || STATE.user.flatNo || ""),
      tenantName: ($("etName")?.value || "").trim(),
      tenantMobile: ($("etMobile")?.value || "").replace(/\D/g, "").slice(-10),
      startDate: $("etStart")?.value || "",
      endDate: $("etEnd")?.value || "",
      policeStatus: $("etPvStatus")?.value || "Pending",
      tenantPassword: ($("etPass")?.value || "").trim(),
      reason: ($("etReason")?.value || "").trim(),
      pvFile
    });
    alert(r.ok ? r.message : r.error);
    if (r.ok) {
      MEMBER_EDITING_TENANT = null;
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save Updated Tenure & Details"; }
  }
}

function viewPasswords() {
  if (STATE.user.role === "Securities") {
    return `<div class="card"><h3>🔒 Restricted</h3><p class="muted-text">Securities (Gate Entry) accounts are not permitted to change passwords. Please contact Admin.</p></div>`;
  }
  const isA = STATE.user.role === "Admin";
  return `
    ${isA ? buildAdminPasswordResetRequestsHtml() : ""}
    <div class="grid grid-2">
      <div class="acct-form-card">
        <div class="acct-card-header acct-header-old"><div class="acct-header-icon">🔑</div><div><h3>Change My Own Password</h3><p>Updates directly in Google Sheet</p></div></div>
        <div class="acct-card-body">
          <form onsubmit="submitOwnPasswordChange(event)">
            <label>Current Password</label><input type="password" id="ownCurPw" required />
            <label>New Password</label><input type="password" id="ownNewPw" minlength="4" required />
            <label>Confirm Password</label><input type="password" id="ownConfPw" minlength="4" required />
            <button class="btn acct-submit-btn acct-btn-old" type="submit">✓ Update My Password</button>
          </form>
        </div>
      </div>
      ${isA ? `
      <div class="acct-form-card">
        <div class="acct-card-header acct-header-bank"><div class="acct-header-icon">🛡️</div><div><h3>Admin — Reset Any Portal Password</h3><p>Updates FLAT Details / Society Positions / Tenant</p></div></div>
        <div class="acct-card-body">
          <form onsubmit="submitAdminPasswordReset(event)">
            <label>Select Portal</label>
            <select id="admPwRole" onchange="onAdminPwRoleChange()"><option value="Member">Member</option><option value="Society">Society Position</option><option value="Tenant">Tenant</option><option value="Securities">Securities</option><option value="Admin">Admin</option></select>
            <div id="admPwAccountWrap"><label id="admPwAccountLabel">Account</label><select id="admPwTarget" required></select></div>
            <label>New Password</label><input type="text" id="admPwNew" minlength="4" required />
            <button class="btn acct-submit-btn acct-btn-bank" type="submit">✓ Save Password</button>
          </form>
        </div>
      </div>` : ""}
    </div>`;
}

function onAdminPwRoleChange() {
  const role = $("admPwRole")?.value || "Member", w = $("admPwAccountWrap"), s = $("admPwTarget"), l = $("admPwAccountLabel");
  if (!s || !w) return;
  if (role === "Admin") { w.classList.add("hidden"); s.required = false; return; }
  w.classList.remove("hidden"); s.required = true;
  if (role === "Member") {
    l.textContent = "Flat Member";
    s.innerHTML = (STATE.dashData?.flats || []).map(f => `<option value="${esc(f.flatNo)}">${esc(f.flatNo)} — ${esc(f.ownerName)}</option>`).join("");
  } else if (role === "Society") {
    l.textContent = "Society Position";
    s.innerHTML = (STATE.dashData?.allPositions || []).map(p => `<option value="${esc(p.position)}">${esc(p.position)} (${esc(p.name)})</option>`).join("");
  } else if (role === "Securities") {
    l.textContent = "Security Guard (Securities Sheet)";
    const ls = STATE.dashData?.allSecurities || [];
    s.innerHTML = ls.length
      ? ls.map(g => `<option value="${esc(g.username)}">${esc(g.username)} — ${esc(g.name)} (${esc(g.status)})</option>`).join("")
      : `<option value="">-- No Guards in Securities Sheet --</option>`;
  } else {
    l.textContent = "Tenant";
    const lt = STATE.dashData?.allTenantsBrief || [];
    s.innerHTML = lt.length
      ? lt.map(t => `<option value="${esc(t.tenantName)}::${esc(t.flatNo)}">${esc(t.tenantName)} (Flat ${esc(t.flatNo)})</option>`).join("")
      : `<option value="">-- No Active Tenants --</option>`;
  }
}

function viewAdminCms() {
  const s = STATE.publicData?.settings || {}, uI = String(s.useImageHeaderFooter ?? "true") === "true";
  const secOn = Boolean(STATE.dashData?.securitiesEnabled ?? (String(s.securitiesEnabled ?? "true") === "true"));
  const guards = STATE.dashData?.allSecurities || [];
  const guardRows = guards.map(g => `
    <tr>
      <td><b>${esc(g.username)}</b></td>
      <td>${esc(g.name)}</td>
      <td>${esc(g.shift || "—")}</td>
      <td>${esc(g.gate || "—")}</td>
      <td><span class="badge" style="background:${g.status === "Active" ? "#dcfce7;color:#166534" : "#fee2e2;color:#991b1b"};">${esc(g.status)}</span></td>
      <td><button type="button" class="btn ${g.status === "Active" ? "btn-danger" : "btn-success"}" style="padding:0.25rem 0.6rem;font-size:0.75rem;" onclick="toggleGuardAccount('${esc(g.username)}')">${g.status === "Active" ? "Disable" : "Enable"}</button></td>
    </tr>`).join("");

  const activeSessCnt = Number(STATE.dashData?.activeSessionsCount || 0);
  return `
    <div class="force-logout-card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;align-items:center;">
        <div style="flex:1;min-width:240px;">
          <h3 style="margin:0;color:#991b1b;">🚪 Master Device Session Control — Force Logout All Users</h3>
          <p class="muted-text" style="margin:0.25rem 0 0;font-size:0.84rem;color:#7f1d1d;">
            Immediately log out every user across all Android, iPhone &amp; Web browsers (${activeSessCnt} active device session(s) currently tracked).
          </p>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-danger" onclick="adminForceLogoutAction('ALL', true)">🚪 Logout ALL Users (Keep Me Logged In)</button>
          <button type="button" class="btn btn-outline" style="border-color:#dc2626;color:#991b1b;font-weight:800;" onclick="adminForceLogoutAction('ALL', false)">⛔ Logout EVERYONE (Incl. Me)</button>
        </div>
      </div>
      <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid #fecaca;display:flex;gap:0.55rem;flex-wrap:wrap;align-items:flex-end;">
        <div>
          <label style="font-size:0.76rem;color:#7f1d1d;font-weight:800;">Or Force Logout Specific Portal Role</label>
          <select id="flRoleSel" style="margin:0;width:210px;padding:0.42rem 0.6rem;font-size:0.82rem;">
            <option value="Member">All Members (Flat Owners)</option>
            <option value="Tenant">All Tenants</option>
            <option value="Society">All Committee / Society Portals</option>
            <option value="Securities">All Security Guards</option>
            <option value="Admin">Other Admin Devices</option>
          </select>
        </div>
        <button type="button" class="btn btn-outline" style="border-color:#b91c1c;color:#991b1b;padding:0.44rem 0.85rem;font-size:0.82rem;" onclick="adminForceLogoutByRole()">🔒 Logout Selected Role Devices</button>
      </div>
    </div>
    ${buildAdminBackupAndHiddenPanelHtml()}
    <div class="card sec-toggle-card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h3 style="margin:0;color:#0f766e;">🛡️ Securities Gate Module — Master Control (${STATE.user.isElevated ? "Master Admin" : "Admin"})</h3>
          <p class="muted-text" style="margin:0.25rem 0 0;font-size:0.84rem;">
            Enable or disable the <b>Securities</b> portal role, unknown visitor photo approval ring, and resident prior-guest requests across the entire project.
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:0.65rem;">
          <span class="badge" style="padding:0.38rem 0.75rem;font-size:0.84rem;background:${secOn ? "#dcfce7;color:#166534" : "#fee2e2;color:#991b1b"};">
            ${secOn ? "● SECURITIES ENABLED" : "○ SECURITIES DISABLED"}
          </span>
          <button type="button" class="btn ${secOn ? "btn-danger" : "btn-success"}" onclick="toggleSecuritiesModule(${secOn ? "false" : "true"}, this)">
            ${secOn ? "⛔ Disable Securities" : "✅ Enable Securities"}
          </button>
        </div>
      </div>
            <hr style="border:none;border-top:1px solid #ccfbf1;margin:0.85rem 0;" />
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:0.65rem 0.85rem;margin-bottom:0.85rem;">
        <div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:center;">
          <strong style="font-size:0.82rem;color:#0f766e;">Securities Visible Tabs:</strong>
          <label style="display:inline-flex;align-items:center;gap:0.35rem;margin:0;font-size:0.82rem;cursor:pointer;">
            <input id="secShowRulesChk" type="checkbox" ${STATE.dashData?.secTabVisibility?.showRules !== false ? "checked" : ""} style="width:16px;height:16px;margin:0;" />
            <span>📘 Rules &amp; Handbook</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.35rem;margin:0;font-size:0.82rem;cursor:pointer;">
            <input id="secShowMaintChk" type="checkbox" ${STATE.dashData?.secTabVisibility?.showMaint !== false ? "checked" : ""} style="width:16px;height:16px;margin:0;" />
            <span>🛠️ Maintenance</span>
          </label>
        </div>
        <button type="button" class="btn btn-outline" style="padding:0.32rem 0.78rem;font-size:0.78rem;border-color:#0f766e;color:#0f766e;" onclick="saveAdminSecTabVisibility(this)">✓ Save Securities Tabs</button>
      </div>
      <hr style="border:none;border-top:1px solid #ccfbf1;margin:0.85rem 0;" />
      <h4 style="margin:0 0 0.55rem;color:#115e59;">👮 Manage Security Logins (Saved in "Securities" Google Sheet)</h4>
      <form onsubmit="submitAddGuard(event)" class="grid grid-3" style="margin-bottom:0.85rem;">
        <div><label>Username *</label><input id="newGuardUser" required placeholder="e.g. gate1" /></div>
        <div><label>Guard Full Name *</label><input id="newGuardName" required placeholder="e.g. Ramesh Singh" /></div>
        <div><label>Initial Password *</label><input id="newGuardPw" type="text" minlength="4" required placeholder="Min 4 chars" /></div>
        <div><label>Shift</label><select id="newGuardShift"><option>Day Shift</option><option>Night Shift</option><option>General</option></select></div>
        <div><label>Gate / Post</label><input id="newGuardGate" value="Main Gate" /></div>
        <div style="align-self:end;"><button type="submit" class="btn btn-success full-width">+ Add Security Guard</button></div>
      </form>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Username</th><th>Guard Name</th><th>Shift</th><th>Gate / Post</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${guardRows || "<tr><td colspan='6'>No guards added yet in the Securities sheet.</td></tr>"}</tbody>
        </table>
      </div>
    </div>

    <div class="card" style="border-left:5px solid #4338ca;background:#eef2ff;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h3 style="margin:0;color:#1e1b4b;">🔐 Call &amp; Chat Access Manager (Per Portal &amp; Per User)</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            Assign who can use <b>Chat Only</b>, <b>Call Only</b>, or <b>Both</b> — by Portal Role or for specific Flats, Tenants, Committee Members &amp; Security Guards.
          </p>
        </div>
        <button type="button" class="btn btn-success" onclick="switchPortalTab('commAccessAdmin')">⚙️ Open Call &amp; Chat Access Manager</button>
      </div>
    </div>

    <div class="card">
      <h3>🎨 Admin CMS — Multi-Society Branding, Content, Fonts, Colors &amp; Banners</h3><p class="muted-text" style="font-size:0.83rem;margin:-0.25rem 0 0.85rem;">All portals, <b>PDF Receipts, Expense Vouchers, KYSM PDFs, and Excel Statements</b> automatically use the Society Title, Subtitle, Address, Email, Reg No., Logo, and Header/Footer Mode configured here (defaulting to Golden Valley Heights if left blank).</p>
      <form onsubmit="submitCms(event)" class="grid grid-2">
        <div><label>Header/Footer Mode</label><select id="cmsUseImg"><option value="true" ${uI ? "selected" : ""}>Image Banner</option><option value="false" ${!uI ? "selected" : ""}>Text &amp; Logo</option></select></div>
        <div><label>Site Title</label><input id="cmsTitle" value="${esc(s.siteTitle)}" /></div>
        <div><label>Subtitle</label><input id="cmsSub" value="${esc(s.headerSubtitle)}" /></div>
        <div><label>Welcome Heading</label><input id="cmsWHead" value="${esc(s.welcomeHeading)}" /></div>
        <div><label>Welcome Subtext</label><input id="cmsWSub" value="${esc(s.welcomeSubtext)}" /></div>
        <div><label>Footer Address</label><input id="cmsAddr" value="${esc(s.footerAddress)}" /></div>
        <div><label>Footer Email</label><input id="cmsEmail" value="${esc(s.footerEmail)}" /></div>
        <div><label>Footer Reg</label><input id="cmsReg" value="${esc(s.footerReg)}" /></div>
        <div><label>Society Short Code (PDF/Excel File Prefix &amp; KYSM No.)</label><input id="cmsShortCode" value="${esc(s.societyShortCode || "")}" placeholder="e.g., GVHRWS (auto-generated if blank)" /></div>
        <div><label>Society Rules Booklet Ref (Optional, for KYSM Form)</label><input id="cmsRulesRef" value="${esc(s.rulesBookletRef || "")}" placeholder="e.g., GVHS/2024-25/INFO-L/003" /></div>
        <div><label>Font</label><select id="cmsFont">${["'Plus Jakarta Sans', sans-serif", "'Segoe UI', sans-serif", "Georgia, serif", "Arial, sans-serif"].map(f => `<option value="${f}" ${s.fontFamily === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
        <div><label>Primary Accent</label><input type="color" id="cmsPrimary" value="${s.primaryColor || "#b45309"}" /></div>
        <div><label>Body Color</label><input type="color" id="cmsText" value="${s.textColor || "#1f2937"}" /></div>
        <div><label>Header BG</label><input type="color" id="cmsHBg" value="${s.headerBgColor || "#ffffff"}" /></div>
        <div><label>Header Text</label><input type="color" id="cmsHText" value="${s.headerTextColor || "#000000"}" /></div>
        <div><label>Footer BG</label><input type="color" id="cmsFBg" value="${s.footerBgColor || "#ffffff"}" /></div>
        <div><label>Footer Text</label><input type="color" id="cmsFText" value="${s.footerTextColor || "#111827"}" /></div>
        <div>
          <label>🖼️ Society Logo (Upload or Delete)</label>
          <div class="cms-media-preview-box">
            ${s.logoDataUrl ? `<img src="${esc(s.logoDataUrl)}" alt="Logo" />` : `<span style="font-size:1.3rem;">🏢</span>`}
            <div style="flex:1;min-width:0;font-size:0.76rem;">${s.logoDataUrl ? "<b>Custom Logo Active</b>" : "<span class='muted-text'>No Logo Uploaded</span>"}</div>
            ${s.logoDataUrl ? `<button type="button" class="btn btn-danger" style="padding:0.24rem 0.55rem;font-size:0.72rem;" onclick="deleteCmsMediaAsset('logo')">🗑️ Delete</button>` : ""}
          </div>
          <input type="file" id="cmsLogoFile" accept="image/*" />
        </div>
        <div>
          <label>🖼️ Header Banner (Upload or Delete)</label>
          <div class="cms-media-preview-box">
            ${s.headerImageDataUrl ? `<img src="${esc(s.headerImageDataUrl)}" alt="Header" />` : `<span style="font-size:1.3rem;">🖼️</span>`}
            <div style="flex:1;min-width:0;font-size:0.76rem;">${s.headerImageDataUrl ? "<b>Custom Header Active</b>" : (String(s.headerImageDeleted || "") === "true" ? "<span class='muted-text'>Deleted (Text Mode)</span>" : "<span class='muted-text'>Default Repo Banner</span>")}</div>
            <button type="button" class="btn btn-danger" style="padding:0.24rem 0.55rem;font-size:0.72rem;" onclick="deleteCmsMediaAsset('header')">🗑️ Delete</button>
          </div>
          <input type="file" id="cmsHeadImgFile" accept="image/*" />
        </div>
        <div>
          <label>🖼️ Footer Banner (Upload or Delete)</label>
          <div class="cms-media-preview-box">
            ${s.footerImageDataUrl ? `<img src="${esc(s.footerImageDataUrl)}" alt="Footer" />` : `<span style="font-size:1.3rem;">🖼️</span>`}
            <div style="flex:1;min-width:0;font-size:0.76rem;">${s.footerImageDataUrl ? "<b>Custom Footer Active</b>" : (String(s.footerImageDeleted || "") === "true" ? "<span class='muted-text'>Deleted (Text Mode)</span>" : "<span class='muted-text'>Default Repo Banner</span>")}</div>
            <button type="button" class="btn btn-danger" style="padding:0.24rem 0.55rem;font-size:0.72rem;" onclick="deleteCmsMediaAsset('footer')">🗑️ Delete</button>
          </div>
          <input type="file" id="cmsFootImgFile" accept="image/*" />
        </div>
        <div style="align-self:end;"><button class="btn btn-success" type="submit">✓ Save CMS &amp; Upload Selected Images</button></div>
      </form>
    </div>`;
}

function viewAdminApprovals() {
  const list = STATE.dashData.pendingSignups || [], aw = STATE.dashData.awaitingOwnerSignups || [];
  return `
    <div class="card"><h3>✅ Ready for Final Admin Approval</h3>
      <table><thead><tr><th>Role</th><th>Flat No.</th><th>Name</th><th>Mobile</th><th>Actions</th></tr></thead><tbody>
        ${list.length ? list.map(r => `<tr><td><span class="badge">${esc(r["Requested Role"])}</span></td><td><b>${esc(r["Login ID / Flat No"])}</b></td><td>${esc(r["Full Name"])}</td><td>${esc(r.Mobile)}</td><td><button class="btn btn-success" type="button" onclick="decideSignup('${esc(r["Request ID"])}','Approved',this)">Approve</button> <button class="btn btn-danger" type="button" onclick="decideSignup('${esc(r["Request ID"])}','Rejected',this)">Reject</button></td></tr>`).join("") : "<tr><td colspan='5'>No pending signups.</td></tr>"}
      </tbody></table>
    </div>
    ${aw.length ? `<div class="card" style="background:#f8fafc;"><h3>⏳ Tenant Sign-Ups Awaiting Flat Owner Approval First</h3><table><thead><tr><th>Flat</th><th>Tenant Name</th><th>Mobile</th><th>Status</th></tr></thead><tbody>${aw.map(r => `<tr><td><b>${esc(r["Login ID / Flat No"])}</b></td><td>${esc(r["Full Name"])}</td><td>${esc(r.Mobile)}</td><td><span class="badge">Pending Owner</span></td></tr>`).join("")}</tbody></table></div>` : ""}`;
}

/* ==================== REPORTS, DYNAMIC EXCEL STATEMENT & PDF RECEIPT ==================== */
function viewReceiptsReport() {
  const cats = STATE.dashData.accounts?.paymentCategories || [];
  const isPersonal = STATE.user.role === "Member" || STATE.user.role === "Tenant";
  return `
    <div class="card">
      <div class="flex-between" style="margin-bottom:0.85rem;flex-wrap:wrap;gap:0.5rem;">
        <h3>📊 ${isPersonal ? `My Paid Maintenance Receipts — Flat ${esc(STATE.user.flatNo)}` : "Receipts Query &amp; Report"}</h3>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button class="btn btn-outline" type="button" onclick="openRecordViewer('receipt')">🔍 Record Viewer (|&lt; &lt;&lt; &gt;&gt; &gt;|)</button>
          <button class="btn btn-success" type="button" onclick="exportFilteredReport('receipts')">📥 Export Clean Excel</button>
        </div>
      </div>
      <div class="report-filter-bar">
        <div><label>Search</label><input id="rqSearch" placeholder="${isPersonal ? "Month, Ref, Description..." : "Flat, Name, Ref..."}" oninput="renderReceiptsTable()" style="margin:0;" /></div>
        <div><label>Category</label><select id="rqCat" onchange="renderReceiptsTable()" style="margin:0;"><option value="">All</option>${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div><label>Mode</label><select id="rqMode" onchange="renderReceiptsTable()" style="margin:0;"><option value="">All</option><option>UPI</option><option>Bank Transfer</option><option>Cheque</option><option>DD</option><option>Cash</option></select></div>
        <div><label>From</label><input type="date" id="rqFrom" onchange="renderReceiptsTable()" style="margin:0;" /></div>
        <div><label>To</label><input type="date" id="rqTo" onchange="renderReceiptsTable()" style="margin:0;" /></div>
      </div>
      <div id="rqKpis" class="report-kpi-row"></div>
      <div class="dash-scroll-table" style="max-height:460px;"><table><thead><tr><th>Date</th><th>Flat</th><th>Owner / Paid By</th><th>Category</th><th>Months</th><th>Description</th><th>Mode &amp; Ref</th><th>Amount</th><th>Receipt</th></tr></thead><tbody id="rqTbody"></tbody></table></div>
    </div>`;
}

function getFilteredReceipts() {
  const isPersonal = STATE.user.role === "Member" || STATE.user.role === "Tenant";
  const myFlatKey = String(STATE.user.flatNo || "").trim().toLowerCase();
  const rows = (STATE.dashData.accounts?.receives || []).filter(r =>
    !isPersonal || String(r["Flat No."] || "").trim().toLowerCase() === myFlatKey
  );
  const q = ($("rqSearch")?.value || "").toLowerCase().trim();
  const cat = $("rqCat")?.value || "", mode = $("rqMode")?.value || "", from = $("rqFrom")?.value || "", to = $("rqTo")?.value || "";
  return rows.filter(r => {
    const d = String(r.Date || "").slice(0, 10);
    return (!from || d >= from) && (!to || d <= to) && (!cat || String(r.Category || "") === cat) && (!mode || String(r["Payment Mode"] || "").toLowerCase().includes(mode.toLowerCase())) && (!q || Object.values(r).join(" ").toLowerCase().includes(q));
  }).reverse();
}

function renderReceiptsTable() {
  const list = getFilteredReceipts(), tot = list.reduce((s, r) => s + Number(r.Amount || 0), 0), old = list.reduce((s, r) => s + Number(r["Old Dues Paid"] || 0), 0);
  $("rqKpis").innerHTML = `<div class="stat-box"><h4>Receipts</h4><p>${list.length}</p></div><div class="stat-box"><h4>Total Received</h4><p style="color:#16a34a;">₹${tot.toLocaleString("en-IN")}</p></div><div class="stat-box"><h4>Old Dues Cleared</h4><p>₹${old.toLocaleString("en-IN")}</p></div>`;
  $("rqTbody").innerHTML = list.length ? list.map((r, i) => `
    <tr>
      <td>${esc(String(r.Date || "").slice(0, 10))}</td><td><b>${esc(r["Flat No."])}</b></td>
      <td>${esc(r["Owner Name"])}<br><small class="muted-text">${esc(r["Paid By"] || "Owner")}</small></td>
      <td><span class="badge">${esc(r.Category)}</span><br><small>${esc(r["Maintenance Type"] || "")}</small></td>
      <td>${esc(r["Covered Months"] || "—")}</td><td>${esc(r["Payment Description"] || r.Remarks || "—")}</td>
      <td>${esc(r["Payment Mode"])}${r["Received In"] ? `<br><span class="badge" style="background:${String(r["Received In"]).toLowerCase().includes("society bank") ? "#dcfce7;color:#166534" : "#fef3c7;color:#92400e"};font-size:0.7rem;">${esc(r["Received In"])}</span>` : ""}<br><small class="muted-text">${esc(r["Transaction ID / Ref"] || "")}</small></td>
      <td style="font-weight:700;color:#16a34a;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" type="button" style="padding:0.26rem 0.52rem;font-size:0.76rem;" onclick="openRecordViewer('receipt','${esc(r["Receipt ID"] || "")}')">👁️${r["Attachment URL"] ? " 📎" : ""}</button>
        <button class="btn btn-outline" type="button" style="padding:0.26rem 0.52rem;font-size:0.76rem;" onclick="downloadReceiptPdf('${esc(r["Receipt ID"] || "")}',${i},false)">📄 PDF</button>
      </td>
    </tr>`).join("") : "<tr><td colspan='9'>No matching receipts.</td></tr>";
}

function isAdvanceExpenseRow(r) {
  if (!r) return false;
  return String(r["Payment Type"] || "").toLowerCase().includes("advance")
    || String(r.Remarks || "").includes("[ADVANCE PAYMENT");
}

function getAdvanceStatusOfRow(r) {
  if (!isAdvanceExpenseRow(r)) return "";
  const st = String(r["Advance Status"] || "").trim();
  if (st) return st;
  const rem = String(r.Remarks || "").toUpperCase();
  if (rem.includes("[SETTLED")) return "Settled";
  if (rem.includes("[ADJUSTED")) return "Adjusted";
  return "Open";
}

function renderAdvanceBadgeHtml(r) {
  if (!isAdvanceExpenseRow(r)) return "";
  const st = getAdvanceStatusOfRow(r);
  const forTxt = r["Advance For"] ? ` • ${formatYMShort(r["Advance For"])}` : "";
  if (st === "Settled" || st === "Adjusted") {
    return `<br><span class="badge" style="background:#dcfce7;color:#166534;margin-top:3px;">✓ Advance ${esc(st)}${esc(forTxt)}</span>`;
  }
  return `<br><span class="badge" style="background:#fef3c7;color:#92400e;margin-top:3px;">⏩ Advance — Open${esc(forTxt)}</span>`;
}

function viewExpensesReport() {
  const cats = STATE.dashData.accounts?.expenseCategories || [];
  const canSettle = STATE.user?.role === "Admin" || STATE.user?.subRole === "Account";
  return `
    <div class="card">
      <div class="flex-between" style="margin-bottom:0.85rem;flex-wrap:wrap;gap:0.5rem;"><h3>📑 Expenses Query &amp; Report</h3><div style="display:flex;gap:0.5rem;flex-wrap:wrap;"><button class="btn btn-outline" type="button" onclick="openRecordViewer('expense')">🔍 Record Viewer (|&lt; &lt;&lt; &gt;&gt; &gt;|)</button><button class="btn btn-danger" type="button" onclick="exportFilteredReport('expenses')">📥 Export Clean Excel</button></div></div>
      <div class="report-filter-bar">
        <div><label>Search</label><input id="eqSearch" placeholder="Vendor, Description, Bill..." oninput="renderExpensesTable()" style="margin:0;" /></div>
        <div>
          <label>Payment Type</label>
          <select id="eqPayType" onchange="renderExpensesTable()" style="margin:0;">
            <option value="">All Expenses</option>
            <option value="Regular">Regular Payment</option>
            <option value="Advance Payment">⏩ Advance Payment (All)</option>
            <option value="Advance Open">⏳ Open Advances Only</option>
            <option value="Advance Settled">✅ Settled / Adjusted Advances</option>
          </select>
        </div>
        <div><label>Category</label><select id="eqCat" onchange="renderExpensesTable()" style="margin:0;"><option value="">All</option>${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div><label>Mode</label><select id="eqMode" onchange="renderExpensesTable()" style="margin:0;"><option value="">All</option><option>Bank Transfer</option><option>UPI</option><option>Cheque</option><option>DD</option><option>Cash</option></select></div>
        <div><label>From</label><input type="date" id="eqFrom" onchange="renderExpensesTable()" style="margin:0;" /></div>
        <div><label>To</label><input type="date" id="eqTo" onchange="renderExpensesTable()" style="margin:0;" /></div>
      </div>
      <div id="eqKpis" class="report-kpi-row"></div>
      <div style="overflow-x:auto;"><table><thead><tr><th>Date</th><th>Category / Type</th><th>Description</th><th>Vendor / Payee</th><th>Mode &amp; Ref</th><th>Bill Ref</th><th>Amount</th><th>Record / PDF</th>${canSettle ? "<th>Settlement</th>" : ""}</tr></thead><tbody id="eqTbody"></tbody></table></div>
    </div>`;
}

function getFilteredExpenses() {
  const rows = STATE.dashData.accounts?.expenses || [], q = ($("eqSearch")?.value || "").toLowerCase().trim();
  const pType = $("eqPayType")?.value || "";
  const cat = $("eqCat")?.value || "", mode = $("eqMode")?.value || "", from = $("eqFrom")?.value || "", to = $("eqTo")?.value || "";
  return rows.filter(r => {
    const d = String(r.Date || "").slice(0, 10);
    const isAdv = isAdvanceExpenseRow(r);
    const advSt = getAdvanceStatusOfRow(r);
    let typeOk = true;
    if (pType === "Regular") typeOk = !isAdv;
    else if (pType === "Advance Payment") typeOk = isAdv;
    else if (pType === "Advance Open") typeOk = isAdv && advSt === "Open";
    else if (pType === "Advance Settled") typeOk = isAdv && (advSt === "Settled" || advSt === "Adjusted");
    return typeOk && (!from || d >= from) && (!to || d <= to) && (!cat || String(r.Category || "") === cat) && (!mode || String(r["Payment Mode"] || "").toLowerCase().includes(mode.toLowerCase())) && (!q || Object.values(r).join(" ").toLowerCase().includes(q));
  }).reverse();
}

function renderExpensesTable() {
  const list = getFilteredExpenses();
  const canSettle = STATE.user?.role === "Admin" || STATE.user?.subRole === "Account";
  const tot = list.reduce((s, r) => s + Number(r.Amount || 0), 0);
  const openAdvTot = list
    .filter(r => isAdvanceExpenseRow(r) && getAdvanceStatusOfRow(r) === "Open")
    .reduce((s, r) => s + Number(r.Amount || 0), 0);
  const settledAdvTot = list
    .filter(r => isAdvanceExpenseRow(r) && getAdvanceStatusOfRow(r) !== "Open")
    .reduce((s, r) => s + Number(r.Amount || 0), 0);

  $("eqKpis").innerHTML = `
    <div class="stat-box"><h4>Expenses</h4><p>${list.length}</p></div>
    <div class="stat-box"><h4>Total Expenses</h4><p style="color:#dc2626;">₹${tot.toLocaleString("en-IN")}</p></div>
    <div class="stat-box"><h4>Open Advances</h4><p style="color:#b45309;">₹${openAdvTot.toLocaleString("en-IN")}</p></div>
    <div class="stat-box"><h4>Settled / Adjusted</h4><p style="color:#16a34a;">₹${settledAdvTot.toLocaleString("en-IN")}</p></div>`;

  $("eqTbody").innerHTML = list.length ? list.map(r => {
    const isAdv = isAdvanceExpenseRow(r);
    const advSt = getAdvanceStatusOfRow(r);
    const advTag = renderAdvanceBadgeHtml(r);
    const finalBill = r["Final Bill Ref"] || "";
    const billDisp = [r["Bill Ref"], finalBill && finalBill !== r["Bill Ref"] ? `Final: ${finalBill}` : ""].filter(Boolean).join("<br>") || "—";
    let settleCol = "";
    if (canSettle) {
      if (isAdv && advSt === "Open") {
        settleCol = `<td style="white-space:nowrap;"><button type="button" class="btn btn-success" style="padding:0.28rem 0.6rem;font-size:0.75rem;" onclick="openSettleAdvanceModal('${esc(r["Expense ID"] || "")}')">✓ Settle / Adjust</button></td>`;
      } else if (isAdv) {
        const sd = String(r["Settled Date"] || "").slice(0, 10);
        const sb = String(r["Settled By"] || "").trim();
        settleCol = `<td><span class="badge" style="background:#dcfce7;color:#166534;">✓ ${esc(advSt)}</span>${sd || sb ? `<br><small class="muted-text">${esc(sd)}${sb ? " • " + esc(sb) : ""}</small>` : ""}</td>`;
      } else {
        settleCol = `<td><small class="muted-text">—</small></td>`;
      }
    }
    return `
    <tr>
      <td>${esc(String(r.Date || "").slice(0, 10))}</td>
      <td><span class="badge">${esc(r.Category)}</span>${advTag}</td>
      <td>${esc(r["Expense Description"] || r.Remarks || "—")}${r.Remarks && r["Expense Description"] ? `<br><small class="muted-text">${esc(r.Remarks)}</small>` : ""}</td>
      <td>${esc(r["Vendor / Payee"])}</td>
      <td>${esc(r["Payment Mode"])}<br><small class="muted-text">${esc(r["Transaction ID / Ref"] || "")}</small></td>
      <td>${billDisp}</td>
      <td style="font-weight:700;color:#dc2626;">₹${Number(r.Amount || 0).toLocaleString("en-IN")}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" type="button" style="padding:0.26rem 0.52rem;font-size:0.76rem;" onclick="openRecordViewer('expense','${esc(r["Expense ID"] || "")}')">👁️${r["Attachment URL"] ? " 📎" : ""}</button>
        <button class="btn btn-outline" type="button" style="padding:0.26rem 0.52rem;font-size:0.76rem;" onclick="downloadExpensePdf('${esc(r["Expense ID"] || "")}')">📄 PDF</button>${STATE.user?.role === "Admin" && r["Expense ID"] ? ` <button class="btn btn-danger" type="button" style="padding:0.25rem 0.5rem;font-size:0.72rem;" title="Remove from Portal View (Keep in Sheet)" onclick="adminSoftDeleteUiEntry('EXPENSE','${esc(r["Expense ID"])}','Expense ${esc(r.Category)} ₹${Number(r.Amount || 0)}')">🗑️</button>` : ""}
      </td>
      ${settleCol}
    </tr>`;
  }).join("") : `<tr><td colspan='${canSettle ? 9 : 8}'>No matching expenses.</td></tr>`;
}

function openSettleAdvanceModal(expenseId) {
  const exp = (STATE.dashData?.accounts?.expenses || []).find(r => String(r["Expense ID"] || "").trim() === String(expenseId || "").trim());
  if (!exp) return alert("Advance expense record not found.");

  const today = new Date().toISOString().slice(0, 10);
  const cashHolders = (STATE.dashData?.accounts?.cashHoldings || []).filter(h => h.amount > 0);
  const advAmt = Number(exp.Amount || 0);

  $("saExpenseId").value = expenseId;
  $("saExpenseId").dataset.advAmt = String(advAmt);
  $("saModalSub").textContent = `${exp["Vendor / Payee"] || "Vendor"} • Advance ₹${advAmt.toLocaleString("en-IN")}`;
  $("saSummaryBox").innerHTML = `
    <strong>Advance Entry (${esc(expenseId)}):</strong> Paid <b>₹${advAmt.toLocaleString("en-IN")}</b> on <b>${esc(String(exp.Date || "").slice(0, 10))}</b> to <b>${esc(exp["Vendor / Payee"] || "—")}</b> (${esc(exp.Category || "")})
    ${exp["Advance For"] ? `<br><strong>Advance For:</strong> ${esc(formatYMShort(exp["Advance For"]))}` : ""}
    ${exp["Expense Description"] ? `<br><strong>Description:</strong> ${esc(exp["Expense Description"])}` : ""}`;

  $("saStatus").value = "Settled";
  $("saDate").value = today;
  $("saDate").max = today;
  $("saFinalBillRef").value = exp["Bill Ref"] || "";
  $("saBalanceAmt").value = "0";
  $("saBalanceTxRef").value = "";
  $("saNote").value = "";
  if ($("saAttachment")) $("saAttachment").value = "";

  const modeSel = $("saBalanceMode");
  if (modeSel) {
    modeSel.innerHTML = buildPaymentModeOptionsHtml({
      defaultMode: "Bank Transfer (NEFT / RTGS / IMPS)",
      cashHolders,
      includeCashHolders: true,
      cashLabel: "Cash (General)"
    });
  }
  onSettleBalanceChange();
  $("settleAdvanceModal")?.classList.remove("hidden");
}

function closeSettleAdvanceModal() {
  $("settleAdvanceModal")?.classList.add("hidden");
}

function onSettleBalanceChange() {
  const bal = Math.max(0, Number($("saBalanceAmt")?.value || 0));
  const advAmt = Number($("saExpenseId")?.dataset.advAmt || 0);
  $("saBalancePayWrap")?.classList.toggle("hidden", bal <= 0);
  if ($("saTotalHint")) {
    $("saTotalHint").textContent = bal > 0
      ? `Total Final Bill = Advance ₹${advAmt.toLocaleString("en-IN")} + Balance ₹${bal.toLocaleString("en-IN")} = ₹${(advAmt + bal).toLocaleString("en-IN")}`
      : "";
  }
}

async function submitSettleAdvance(e) {
  e.preventDefault();
  const btn = $("saSubmitBtn");
  if (btn?.disabled) return;
  const expenseId = ($("saExpenseId")?.value || "").trim();
  const settlementStatus = $("saStatus")?.value || "Settled";
  const settledDate = $("saDate")?.value || "";
  const finalBillRef = ($("saFinalBillRef")?.value || "").trim();
  const balanceAmount = Math.max(0, Number($("saBalanceAmt")?.value || 0));
  const balanceMode = $("saBalanceMode")?.value || "Bank Transfer";
  const balanceTxRef = ($("saBalanceTxRef")?.value || "").trim();
  const settlementNote = ($("saNote")?.value || "").trim();

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Updating..."; }
  try {
    let attachment = null;
    const saAttFile = $("saAttachment")?.files?.[0];
    if (saAttFile) {
      if (saAttFile.size > 8 * 1024 * 1024) { alert("Final bill attachment must be under 8 MB."); return; }
      const isImg = /^image\//i.test(saAttFile.type || "");
      attachment = {
        fileName: saAttFile.name,
        mimeType: isImg ? "image/jpeg" : (saAttFile.type || "application/pdf"),
        base64: isImg ? await fileToBase64(saAttFile, 1400, 0.82) : await readRawFileAsBase64(saAttFile)
      };
    }

    const res = await apiCall({
      action: "settleAdvanceExpense",
      attachment,
      expenseId,
      settlementStatus,
      settledDate,
      finalBillRef,
      balanceAmount,
      balanceMode,
      balanceTxRef,
      settlementNote
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      closeSettleAdvanceModal();
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Confirm Settlement"; }
  }
}

function mapCleanReceiptRow(r) {
  return {
    "Receipt ID": sanitizeExcelCell(r["Receipt ID"] || ""),
    "Date": sanitizeExcelCell(String(r.Date || "").slice(0, 10)),
    "Flat No.": sanitizeExcelCell(r["Flat No."] || ""),
    "Owner Name": sanitizeExcelCell(r["Owner Name"] || ""),
    "Paid By": sanitizeExcelCell(r["Paid By"] || "Owner"),
    "Category": sanitizeExcelCell(r.Category || ""),
    "Maintenance Type": sanitizeExcelCell(r["Maintenance Type"] || ""),
    "Covered Months": sanitizeExcelCell(r["Covered Months"] || ""),
    "Old Dues Paid": Number(r["Old Dues Paid"] || 0),
    "Maintenance Paid": Number(r["Maintenance Paid"] || 0),
    "Payment Description": sanitizeExcelCell(r["Payment Description"] || ""),
    "Payment Mode": sanitizeExcelCell(r["Payment Mode"] || ""),
    "Received In": sanitizeExcelCell(r["Received In"] || ""),
    "Transaction ID / Ref": sanitizeExcelCell(r["Transaction ID / Ref"] || ""),
    "Amount": Number(r.Amount || 0),
    "Remarks": sanitizeExcelCell(r.Remarks || ""),
    "Attachment Name": sanitizeExcelCell(r["Attachment Name"] || ""),
    "Attachment URL": sanitizeExcelCell(r["Attachment URL"] || ""),
    "Entered By": sanitizeExcelCell(r["Entered By"] || "")
  };
}

function mapCleanExpenseRow(r) {
  return {
    "Expense ID": sanitizeExcelCell(r["Expense ID"] || ""),
    "Date": sanitizeExcelCell(String(r.Date || "").slice(0, 10)),
    "Payment Type": sanitizeExcelCell(isAdvanceExpenseRow(r) ? "Advance Payment" : "Regular"),
    "Advance For": sanitizeExcelCell(r["Advance For"] || ""),
    "Advance Status": sanitizeExcelCell(getAdvanceStatusOfRow(r)),
    "Final Bill Ref": sanitizeExcelCell(r["Final Bill Ref"] || ""),
    "Settled Date": sanitizeExcelCell(String(r["Settled Date"] || "").slice(0, 10)),
    "Settled By": sanitizeExcelCell(r["Settled By"] || ""),
    "Category": sanitizeExcelCell(r.Category || ""),
    "Expense Description": sanitizeExcelCell(r["Expense Description"] || ""),
    "Vendor / Payee": sanitizeExcelCell(r["Vendor / Payee"] || ""),
    "Payment Mode": sanitizeExcelCell(r["Payment Mode"] || ""),
    "Transaction ID / Ref": sanitizeExcelCell(r["Transaction ID / Ref"] || ""),
    "Amount": Number(r.Amount || 0),
    "Bill Ref": sanitizeExcelCell(r["Bill Ref"] || ""),
    "Remarks": sanitizeExcelCell(r.Remarks || ""),
    "Attachment Name": sanitizeExcelCell(r["Attachment Name"] || ""),
    "Attachment URL": sanitizeExcelCell(r["Attachment URL"] || ""),
    "Entered By": sanitizeExcelCell(r["Entered By"] || "")
  };
}

function saveExcelWorkbook(wb, fn) {
  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.saveBase64File === "function") {
    try {
      const b64 = XLSX.write(wb, { bookType: "xlsx", type: "base64" });
      window.GvhAndroid.saveBase64File(
        fn,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        b64
      );
      return;
    } catch (e) {
      alert("Excel export error: " + e.message);
      return;
    }
  }
  XLSX.writeFile(wb, fn);
}

function downloadCsvFallback(rows, fn) {
  if (!rows.length) return alert("No matching records.");
  const h = Object.keys(rows[0]);
  const csv = [h.join(","), ...rows.map(r => h.map(k => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const csvName = fn.replace(/\.xlsx$/i, ".csv");
  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.saveBase64File === "function") {
    try {
      const b64 = btoa(unescape(encodeURIComponent(csv)));
      window.GvhAndroid.saveBase64File(csvName, "text/csv", b64);
      return;
    } catch (e) {}
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = csvName;
  a.click();
}

function exportFilteredReport(type) {
  const rows = type === "receipts" ? getFilteredReceipts().map(mapCleanReceiptRow) : getFilteredExpenses().map(mapCleanExpenseRow);
  const fn = `GVH_${type}_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
  if (typeof XLSX === "undefined") return downloadCsvFallback(rows, fn);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(rows.length ? rows : [type === "receipts" ? mapCleanReceiptRow({}) : mapCleanExpenseRow({})]),
    type === "receipts" ? "Receipts Report" : "Expenses Report"
  );
  saveExcelWorkbook(wb, fn);
}

function exportAccountsExcel() {
  const mode = $("expFilterMode")?.value || "date";
  const fv = $("expFrom")?.value || "", tv = $("expTo")?.value || "";
  const mv = $("expMonth")?.value || "", yv = String($("expYear")?.value || "").trim();

  const match = dStr => {
    const d = String(dStr || "").slice(0, 10);
    if (mode === "date") return (!fv && !tv) || (d && (!fv || d >= fv) && (!tv || d <= tv));
    return mode === "month" ? (!mv || d.startsWith(mv)) : (!yv || d.startsWith(yv));
  };

  const brand = getSocietyBrand();
  const a = STATE.dashData?.accounts || {};
  const recFiltered = (a.receives || []).filter(r => match(r.Date));
  const expFiltered = (a.expenses || []).filter(r => match(r.Date));
  const fn = `${brand.shortCode}_Dynamic_Financial_Statement_${mode}_${new Date().toISOString().slice(0, 10)}.xlsx`;

  if (typeof XLSX === "undefined") return downloadCsvFallback(recFiltered.map(mapCleanReceiptRow), fn);

  const fxNum = (val, formula) => ({ t: "n", v: Math.round(Number(val || 0) * 100) / 100, f: formula });

  // 1. Receipts Sheet
  const recAoA = [["Date", "Receipt No.", "Flat/Unit", "Received From", "Category", "Description", "Mode", "Amount (₹)", "Received In", "Reference/Remarks", "Attachment URL"]];
  recFiltered.forEach(r => {
    recAoA.push([
      sanitizeExcelCell(String(r.Date || "").slice(0, 10)),
      sanitizeExcelCell(r["Receipt ID"] || ""),
      sanitizeExcelCell(r["Flat No."] || ""),
      sanitizeExcelCell(r["Owner Name"] || ""),
      sanitizeExcelCell(r.Category || ""),
      sanitizeExcelCell(r["Payment Description"] || r["Covered Months"] || ""),
      sanitizeExcelCell(r["Payment Mode"] || ""),
      Number(r.Amount || 0),
      sanitizeExcelCell(r["Received In"] || "Society Bank Account"),
      sanitizeExcelCell([r["Transaction ID / Ref"], r.Remarks].filter(Boolean).join(" | ")),
      sanitizeExcelCell(r["Attachment URL"] || "")
    ]);
  });
  if (recAoA.length === 1) recAoA.push(["", "", "", "", "", "No matching receipts", "", 0, "", "", ""]);
  const recLastDataRow = recAoA.length;
  const recTotalVal = recFiltered.reduce((s, r) => s + Number(r.Amount || 0), 0);
  const maintCollVal = recFiltered
    .filter(r => String(r.Category || "").toLowerCase().includes("maintenance"))
    .reduce((s, r) => s + Number(r.Amount || 0), 0);
  const otherRecVal = recTotalVal - maintCollVal;
  recAoA.push(["TOTAL", "", "", "", "", "", "", fxNum(recTotalVal, `SUM(H2:H${recLastDataRow})`), "", "", ""]);

  // 2. Payments Sheet
  const payAoA = [["Date", "Voucher No.", "Paid To", "Expense Head", "Description", "Mode", "Amount (₹)", "Payment Type", "Advance Status", "Invoice/Remarks", "Attachment URL"]];
  expFiltered.forEach(e => {
    const isAdv = isAdvanceExpenseRow(e);
    payAoA.push([
      sanitizeExcelCell(String(e.Date || "").slice(0, 10)),
      sanitizeExcelCell(e["Expense ID"] || ""),
      sanitizeExcelCell(e["Vendor / Payee"] || ""),
      sanitizeExcelCell(e.Category || "Other"),
      sanitizeExcelCell(e["Expense Description"] || ""),
      sanitizeExcelCell(e["Payment Mode"] || ""),
      Number(e.Amount || 0),
      sanitizeExcelCell(isAdv ? "Advance Payment" : "Regular"),
      sanitizeExcelCell(isAdv ? getAdvanceStatusOfRow(e) : ""),
      sanitizeExcelCell([e["Bill Ref"], e["Final Bill Ref"] && e["Final Bill Ref"] !== e["Bill Ref"] ? `Final: ${e["Final Bill Ref"]}` : "", e["Transaction ID / Ref"], e.Remarks].filter(Boolean).join(" | ")),
      sanitizeExcelCell(e["Attachment URL"] || "")
    ]);
  });
  if (payAoA.length === 1) payAoA.push(["", "", "", "Other", "No matching expenses", "", 0, "", "", "", ""]);
  const payLastDataRow = payAoA.length;
  const expTotalVal = expFiltered.reduce((s, e) => s + Number(e.Amount || 0), 0);
  payAoA.push(["TOTAL", "", "", "", "", "", fxNum(expTotalVal, `SUM(G2:G${payLastDataRow})`), "", "", "", ""]);

  // 3. Handovers & Cash Ledger Sheet (ALL handover receipts, transfers, where expenses were paid, and bank deposits)
  const handoverEvents = [];
  const allCbChron = (a.cashBankLogs || []).slice().reverse();
  allCbChron.forEach(l => {
    const dt = String(l.Date || "").slice(0, 10);
    if (!match(dt)) return;
    const tRaw = String(l["Transaction Type"] || "").trim();
    const tLow = tRaw.toLowerCase();
    const amt = Number(l.Amount || 0);
    const fromP = String(l["From Person"] || "").trim();
    const toP = String(l["To Person / Holder"] || "").trim();
    const role = String(l["Recipient Role"] || "").trim();
    const pMode = String(l["Payment Mode"] || "Cash").trim();
    const ref = String(l["Reference / Slip No."] || "").trim();
    const rem = String(l.Remarks || "").trim();
    const entBy = String(l["Entered By"] || "").trim();
    const ts = String(l.Timestamp || dt);

    if (tLow.includes("deposit to bank") || tLow.includes("deposit fund")) {
      handoverEvents.push({
        sortKey: `${dt}|${ts}|1`,
        date: dt,
        refId: String(l["Log ID"] || ""),
        activity: "Deposit Back to Society Bank",
        holder: fromP || "Holder",
        role: role || "Society Bank Account",
        counterparty: "Society Bank Account",
        category: "Bank Deposit",
        mode: pMode,
        txRef: ref,
        received: 0,
        paidOut: amt,
        details: rem || "Deposited back to Society Bank Account",
        attUrl: "",
        enteredBy: entBy
      });
    } else if (tLow.includes("withdraw") || tLow.includes("bank transfer") || (tLow.includes("handover") && (!fromP || fromP.toLowerCase().includes("society bank")))) {
      handoverEvents.push({
        sortKey: `${dt}|${ts}|0`,
        date: dt,
        refId: String(l["Log ID"] || ""),
        activity: "Received from Society Bank (Handover)",
        holder: toP || "Holder",
        role,
        counterparty: "Society Bank Account",
        category: "Bank Withdrawal / Handover",
        mode: pMode,
        txRef: ref,
        received: amt,
        paidOut: 0,
        details: rem || "Withdrawn from Society Bank & handed over",
        attUrl: "",
        enteredBy: entBy
      });
    } else if (tLow.includes("handover")) {
      if (fromP) {
        handoverEvents.push({
          sortKey: `${dt}|${ts}|2`,
          date: dt,
          refId: String(l["Log ID"] || ""),
          activity: "Handed Over to Another Member",
          holder: fromP,
          role: "",
          counterparty: toP || "Member",
          category: "Member-to-Member Handover",
          mode: pMode,
          txRef: ref,
          received: 0,
          paidOut: amt,
          details: rem || `Handed over to ${toP}`,
          attUrl: "",
          enteredBy: entBy
        });
      }
      if (toP) {
        handoverEvents.push({
          sortKey: `${dt}|${ts}|3`,
          date: dt,
          refId: String(l["Log ID"] || ""),
          activity: "Received from Another Member",
          holder: toP,
          role,
          counterparty: fromP || "Member",
          category: "Member-to-Member Handover",
          mode: pMode,
          txRef: ref,
          received: amt,
          paidOut: 0,
          details: rem || `Received handover from ${fromP}`,
          attUrl: "",
          enteredBy: entBy
        });
      }
    }
  });

  recFiltered.forEach(r => {
    const recIn = String(r["Received In"] || "").trim();
    if (!recIn || recIn.toLowerCase().includes("society bank")) return;
    if (/^(committee member|committee|holder)\s*:/i.test(recIn)) {
      let holder = recIn.replace(/^(committee member|committee|holder)\s*:\s*/i, "").trim();
      const pi = holder.lastIndexOf("(");
      if (pi > 0 && holder.endsWith(")")) holder = holder.slice(0, pi).trim();
      const dt = String(r.Date || "").slice(0, 10);
      handoverEvents.push({
        sortKey: `${dt}|${String(r.Timestamp || dt)}|1`,
        date: dt,
        refId: String(r["Receipt ID"] || ""),
        activity: "Receipt Collected by Committee Member",
        holder,
        role: "Committee Member",
        counterparty: `Flat ${r["Flat No."] || ""} — ${r["Owner Name"] || ""}`.trim(),
        category: String(r.Category || "Receipt"),
        mode: String(r["Payment Mode"] || ""),
        txRef: String(r["Transaction ID / Ref"] || ""),
        received: Number(r.Amount || 0),
        paidOut: 0,
        details: [r["Payment Description"], r["Covered Months"] ? `Months: ${r["Covered Months"]}` : "", r.Remarks].filter(Boolean).join(" | "),
        attUrl: String(r["Attachment URL"] || ""),
        enteredBy: String(r["Entered By"] || "")
      });
    }
  });

  expFiltered.forEach(e => {
    const pMode = String(e["Payment Mode"] || "").trim();
    if (!pMode.startsWith("Cash - ")) return;
    const holder = pMode.replace("Cash - ", "").trim();
    const dt = String(e.Date || "").slice(0, 10);
    const isAdv = isAdvanceExpenseRow(e);
    handoverEvents.push({
      sortKey: `${dt}|${String(e.Timestamp || dt)}|4`,
      date: dt,
      refId: String(e["Expense ID"] || ""),
      activity: isAdv ? `Expense Paid (Advance — ${getAdvanceStatusOfRow(e)})` : "Expense Paid from Handover Fund",
      holder,
      role: "Cash Holder",
      counterparty: String(e["Vendor / Payee"] || "Vendor"),
      category: String(e.Category || "Expense"),
      mode: pMode,
      txRef: [e["Bill Ref"], e["Transaction ID / Ref"]].filter(Boolean).join(" / "),
      received: 0,
      paidOut: Number(e.Amount || 0),
      details: [e["Expense Description"], e.Remarks].filter(Boolean).join(" | "),
      attUrl: String(e["Attachment URL"] || ""),
      enteredBy: String(e["Entered By"] || "")
    });
  });

  handoverEvents.sort((x, y) => String(x.sortKey).localeCompare(String(y.sortKey)));

  const handAoA = [[
    "Date", "Ref / Log ID", "Activity Type", "Holder Name", "Recipient Role",
    "From / Paid To (Vendor / Flat / Bank)", "Expense Head / Category", "Payment Mode",
    "Transaction / Bill Ref", "Fund Received (+) (₹)", "Fund Paid / Deposited (−) (₹)",
    "Running Holder Balance (₹)", "Where Paid / Purpose / Remarks", "Attachment URL", "Entered By"
  ]];

  const runBalByHolder = {};
  const holderTotals = {};
  handoverEvents.forEach(ev => {
    const hKey = ev.holder || "Unassigned";
    runBalByHolder[hKey] = Math.round(((runBalByHolder[hKey] || 0) + ev.received - ev.paidOut) * 100) / 100;
    if (!holderTotals[hKey]) holderTotals[hKey] = { rec: 0, paid: 0 };
    holderTotals[hKey].rec += ev.received;
    holderTotals[hKey].paid += ev.paidOut;

    handAoA.push([
      sanitizeExcelCell(ev.date),
      sanitizeExcelCell(ev.refId),
      sanitizeExcelCell(ev.activity),
      sanitizeExcelCell(hKey),
      sanitizeExcelCell(ev.role),
      sanitizeExcelCell(ev.counterparty),
      sanitizeExcelCell(ev.category),
      sanitizeExcelCell(ev.mode),
      sanitizeExcelCell(ev.txRef),
      Number(ev.received || 0),
      Number(ev.paidOut || 0),
      Number(runBalByHolder[hKey] || 0),
      sanitizeExcelCell(ev.details),
      sanitizeExcelCell(ev.attUrl),
      sanitizeExcelCell(ev.enteredBy)
    ]);
  });

  if (handAoA.length === 1) {
    handAoA.push(["", "", "No handover transactions in selected period", "", "", "", "", "", "", 0, 0, 0, "", "", ""]);
  }
  const handLastDataRow = handAoA.length;
  const handTotRec = handoverEvents.reduce((s, e) => s + Number(e.received || 0), 0);
  const handTotPaid = handoverEvents.reduce((s, e) => s + Number(e.paidOut || 0), 0);
  handAoA.push([
    "TOTAL", "", "", "", "", "", "", "", "",
    fxNum(handTotRec, `SUM(J2:J${handLastDataRow})`),
    fxNum(handTotPaid, `SUM(K2:K${handLastDataRow})`),
    fxNum(handTotRec - handTotPaid, `J${handLastDataRow + 1}-K${handLastDataRow + 1}`),
    "Net Cash Held across all holders (for selected period)", "", ""
  ]);

  handAoA.push([]);
  handAoA.push(["HOLDER-WISE HANDOVER SUMMARY", "", "", "Holder Name", "Total Received (+) (₹)", "Total Paid / Deposited (−) (₹)", "Net Holding Balance (₹)"]);
  const holderNames = Object.keys(holderTotals).sort();
  const hSumStartRow = handAoA.length + 1;
  holderNames.forEach((hName, idx) => {
    const rNum = hSumStartRow + idx;
    const t = holderTotals[hName];
    handAoA.push([
      "", "", "",
      sanitizeExcelCell(hName),
      fxNum(t.rec, `SUMIF(D2:D${handLastDataRow},D${rNum},J2:J${handLastDataRow})`),
      fxNum(t.paid, `SUMIF(D2:D${handLastDataRow},D${rNum},K2:K${handLastDataRow})`),
      fxNum(t.rec - t.paid, `E${rNum}-F${rNum}`)
    ]);
  });
  if (holderNames.length) {
    const hSumEndRow = handAoA.length;
    handAoA.push([
      "", "", "", "ALL HOLDERS TOTAL",
      fxNum(handTotRec, `SUM(E${hSumStartRow}:E${hSumEndRow})`),
      fxNum(handTotPaid, `SUM(F${hSumStartRow}:F${hSumEndRow})`),
      fxNum(handTotRec - handTotPaid, `SUM(G${hSumStartRow}:G${hSumEndRow})`)
    ]);
  }

  // 4. Pending Maintenance Sheet
  const pendAoA = [["Flat No.", "Owner Name", "Flat Type (Col G)", "Status (Col H)", "Monthly Rate (₹)", "Pending Month(s)", "Old Dues (₹)", "Months Due (₹)", "Total Pending (₹)"]];
  let pendOldSum = 0, pendMonthsSum = 0;
  (a.pendingList || []).forEach((p, idx) => {
    const rNum = idx + 2;
    const od = Number(p.oldPending || 0), md = Number(p.monthsPendingAmount ?? p.currentMonthDue ?? 0);
    const monthsList = (p.allPendingMonths && p.allPendingMonths.length) ? p.allPendingMonths : (p.unpaidMonths || []);
    pendOldSum += od; pendMonthsSum += md;
    pendAoA.push([
      sanitizeExcelCell(p.flatNo),
      sanitizeExcelCell(p.ownerName),
      sanitizeExcelCell(p.flatType),
      sanitizeExcelCell(p.isClosed ? "Closed (Half)" : p.flatStatus),
      Number(p.monthlyRate || 0),
      sanitizeExcelCell(formatMonthRanges(monthsList).join(", ") || "—"),
      od,
      md,
      fxNum(od + md, `G${rNum}+H${rNum}`)
    ]);
  });
  if (pendAoA.length === 1) pendAoA.push(["", "All Flats Cleared", "", "", 0, "—", 0, 0, 0]);
  const pendLastDataRow = pendAoA.length;
  const pendTotalVal = pendOldSum + pendMonthsSum;
  pendAoA.push([
    "TOTAL PENDING", "", "", "", "", "",
    fxNum(pendOldSum, `SUM(G2:G${pendLastDataRow})`),
    fxNum(pendMonthsSum, `SUM(H2:H${pendLastDataRow})`),
    fxNum(pendTotalVal, `SUM(I2:I${pendLastDataRow})`)
  ]);

  // 5. Summary Sheet (Cached Values + Live Dynamic Excel Formulas + Dynamic Society Title)
  const expHeads = [...new Set(expFiltered.map(e => String(e.Category || "Other").trim()).filter(Boolean))];
  if (!expHeads.length) expHeads.push("Other");

  const openVal = Number(a.openingBalance || 0);
  const totalInflowVal = openVal + recTotalVal;
  const bookBalVal = totalInflowVal - expTotalVal;
  const bankVal = Number(a.bankBalance || 0);
  const cashVal = Number(a.totalCashInHand || 0);
  const availVal = Number(a.totalFundAvailable ?? (bankVal + cashVal));
  const projVal = availVal + pendTotalVal;
  const netDeficitVal = availVal - (expTotalVal + pendTotalVal);
  const plPctVal = availVal > 0 ? Math.round((netDeficitVal / availVal) * 10000) / 100 : 0;

  const sumAoA = [
    [brand.fullName.toUpperCase(), "", ""],
    [`Dynamic Financial Statement | Generated: ${new Date().toISOString().slice(0, 10)} | Filter: ${mode.toUpperCase()}`, "", ""],
    ["Particulars", "Amount (₹)", "Notes / Dynamic Formula"],
    ["Opening balance (from Old Committee)", openVal, "Carry-forward balance from previous committee"],
    ["Maintenance collections", fxNum(maintCollVal, `SUMIF(Receipts!E2:E${recLastDataRow},"*Maintenance*",Receipts!H2:H${recLastDataRow})`), "Auto-summed from Receipts sheet"],
    ["Other receipts & old dues cleared", fxNum(otherRecVal, `SUM(Receipts!H2:H${recLastDataRow})-B5`), "Penalties, old dues & external funds"],
    ["Total Fund Received (Current Tenure)", fxNum(recTotalVal, `SUM(Receipts!H2:H${recLastDataRow})`), "Total Receipts collected"],
    ["Total Funds Inflow (Old Committee + Received)", fxNum(totalInflowVal, "B4+B7"), "Opening balance plus all receipts"]
  ];

  const expStartRow = sumAoA.length + 1;
  expHeads.forEach((head, idx) => {
    const rNum = expStartRow + idx;
    const headSum = expFiltered.filter(e => String(e.Category || "Other").trim() === head).reduce((s, e) => s + Number(e.Amount || 0), 0);
    sumAoA.push([head, fxNum(headSum, `SUMIF(Payments!D2:D${payLastDataRow},A${rNum},Payments!G2:G${payLastDataRow})`), "Auto-summed from Payments sheet"]);
  });
  const expEndRow = sumAoA.length;
  const totExpRow = expEndRow + 1;
  sumAoA.push(["Total Expenses", fxNum(expTotalVal, `SUM(B${expStartRow}:B${expEndRow})`), "Total society expenditures"]);

  const bookBalRow = totExpRow + 1;
  sumAoA.push(["Cash Book Closing Balance (Inflow − Expenses)", fxNum(bookBalVal, `B8-B${totExpRow}`), "Total Funds Inflow − Total Expenses"]);

  const bankRow = bookBalRow + 1;
  sumAoA.push(["Current Balance in Society Bank Account", bankVal, a.hasSharedBank ? `Base ₹${Number(a.publishedBankBalance || 0).toLocaleString("en-IN")} (${a.bankUpdatedBy}, ${a.bankUpdatedAt}) auto-synced` : "Society bank account balance"]);

  const cashRow = bankRow + 1;
  sumAoA.push(["Society Cash Held by Members", cashVal, "See 'Handovers & Cash Ledger' sheet for complete breakdown"]);

  const totAvailRow = cashRow + 1;
  sumAoA.push(["Total Fund Available (Bank + Cash)", fxNum(availVal, `B${bankRow}+B${cashRow}`), "Actual bank balance + cash in hand"]);

  const pendRow = totAvailRow + 1;
  sumAoA.push(["Pending Maintenance Receivable", fxNum(pendTotalVal, `SUM('Pending Maintenance'!I2:I${pendLastDataRow})`), "Using 2BHK/3BHK & Closed half-rate rules + Old Committee dues"]);

  const netRow = pendRow + 1;
  sumAoA.push(["Net Surplus / Deficit (Available − (Expenses + Pending))", fxNum(netDeficitVal, `B${totAvailRow}-(B${totExpRow}+B${pendRow})`), "Available Funds minus (Expenses + Pending Maintenance)"]);

  sumAoA.push(["Projected Total Fund (Available + Pending)", fxNum(projVal, `B${totAvailRow}+B${pendRow}`), "Total fund after collecting pending dues"]);
  sumAoA.push(["Net Surplus / Deficit Percentage (%)", fxNum(plPctVal, `IF(B${totAvailRow}=0,0,ROUND((B${netRow}/B${totAvailRow})*100,2))`), "% vs Total Fund Available"]);

  // 6. Bank Reconciliation Sheet
  const reconAoA = [
    ["Particulars", "Amount (₹)"],
    ["Closing balance as per bank statement", fxNum(bankVal, `Summary!B${bankRow}`)],
    ["Add: Cash held by society members", fxNum(cashVal, `Summary!B${cashRow}`)],
    ["Add: Deposits not yet credited", 0],
    ["Less: Cheques/transfers not presented", 0],
    ["Adjusted total society fund", fxNum(availVal, "B2+B3+B4-B5")],
    ["Closing balance as per cash book", fxNum(bookBalVal, `Summary!B${bookBalRow}`)],
    ["Difference (should be zero)", fxNum(availVal - bookBalVal, "B6-B7")]
  ];

  const wb = XLSX.utils.book_new();
  const wsSum = XLSX.utils.aoa_to_sheet(sumAoA); wsSum["!cols"] = [{ wch: 48 }, { wch: 20 }, { wch: 52 }];
  const wsRec = XLSX.utils.aoa_to_sheet(recAoA); wsRec["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 11 }, { wch: 22 }, { wch: 20 }, { wch: 28 }, { wch: 22 }, { wch: 14 }, { wch: 24 }, { wch: 26 }, { wch: 36 }];
  const wsPay = XLSX.utils.aoa_to_sheet(payAoA); wsPay["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 28 }, { wch: 22 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 28 }, { wch: 36 }];
  const wsHand = XLSX.utils.aoa_to_sheet(handAoA); wsHand["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 30 }, { wch: 20 }, { wch: 22 }, { wch: 26 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, { wch: 32 }, { wch: 34 }, { wch: 16 }];
  const wsRecn = XLSX.utils.aoa_to_sheet(reconAoA); wsRecn["!cols"] = [{ wch: 40 }, { wch: 20 }];
  const wsPend = XLSX.utils.aoa_to_sheet(pendAoA); wsPend["!cols"] = [{ wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 24 }, { wch: 14 }, { wch: 15 }, { wch: 16 }];

  XLSX.utils.book_append_sheet(wb, wsSum, "Summary");
  XLSX.utils.book_append_sheet(wb, wsRec, "Receipts");
  XLSX.utils.book_append_sheet(wb, wsPay, "Payments");
  XLSX.utils.book_append_sheet(wb, wsHand, "Handovers & Cash Ledger");
  XLSX.utils.book_append_sheet(wb, wsRecn, "Bank Reconciliation");
  XLSX.utils.book_append_sheet(wb, wsPend, "Pending Maintenance");
  saveExcelWorkbook(wb, fn);
}

function openDocPreviewModal(html, docTitle) {
  ACTIVE_DOC_PREVIEW_HTML = html;
  ACTIVE_DOC_PREVIEW_TITLE = String(docTitle || "GVH_Document").replace(/[^a-zA-Z0-9 _-]/g, "_");
  const modal = $("docPreviewModal");
  const frame = $("docPreviewFrame");
  if (!modal || !frame) {
    const w = window.open("", "_blank", "width=860,height=920");
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
    return;
  }
  if ($("docPreviewTitle")) $("docPreviewTitle").textContent = docTitle || "Document Preview";
  frame.srcdoc = html;
  modal.classList.remove("hidden");
}

function closeDocPreviewModal() {
  const modal = $("docPreviewModal");
  const frame = $("docPreviewFrame");
  if (modal) modal.classList.add("hidden");
  if (frame) frame.srcdoc = "";
  ACTIVE_DOC_PREVIEW_HTML = "";
}

function printActiveDocPreview() {
  if (!ACTIVE_DOC_PREVIEW_HTML) return;
  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.printHtmlAsPdf === "function") {
    window.GvhAndroid.printHtmlAsPdf(ACTIVE_DOC_PREVIEW_HTML, ACTIVE_DOC_PREVIEW_TITLE || "GVH_Receipt");
    return;
  }
  const frame = $("docPreviewFrame");
  try {
    if (frame && frame.contentWindow) {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      return;
    }
  } catch (e) {}
  const w = window.open("", "_blank", "width=860,height=920");
  if (!w) return alert("Please allow pop-ups in your browser to save the PDF.");
  w.document.open();
  w.document.write(ACTIVE_DOC_PREVIEW_HTML);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 450);
}

function downloadReceiptPdf(receiptId, idx, fromRecent = false) {
  const list = fromRecent ? (STATE.dashData?.accounts?.receives || []).slice().reverse() : getFilteredReceipts();
  const r = (STATE.dashData?.accounts?.receives || []).find(x => receiptId && String(x["Receipt ID"]) === String(receiptId))
    || list.find(x => receiptId && String(x["Receipt ID"]) === String(receiptId))
    || list[idx];
  if (!r) return alert("Receipt not found.");

  const brand = getSocietyBrand();
  const sig = STATE.dashData?.accounts?.accountSignatory || { name: r["Entered By"] || "Authorized Signatory", position: "Treasurer / Accounts" };
  const recNo = esc(r["Receipt ID"] || "REC"), recDate = esc(String(r.Date || "").slice(0, 10));
  const amt = Number(r.Amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });
  const attMeta = getRecordAttachmentMeta(r);

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Receipt ${recNo} — ${esc(brand.siteTitle)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;background:#f1f5f9;padding:14px}
    .sheet{max-width:780px;margin:0 auto;background:#fff;border:2px solid #0f172a;border-radius:10px;overflow:hidden}
    .pdf-hdr img.b{max-height:95px;max-width:100%;object-fit:contain}
    .bar{background:#0f172a;color:#fff;padding:8px 18px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:12.5px;font-weight:700}
    .bdy{padding:18px 20px;position:relative}
    .stamp-wrap{display:flex;justify-content:flex-end;margin-bottom:8px}
    .stamp{display:inline-block;border:3.5px double #16a34a;color:#16a34a;padding:5px 12px;border-radius:8px;font-size:14px;font-weight:800;letter-spacing:1.5px;transform:rotate(-5deg);opacity:.9;text-align:center}
    .stamp small{display:block;font-size:9px;letter-spacing:1px}
    table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;word-break:break-word}th{background:#f8fafc;width:36%;color:#475569}
    .amt{margin-top:14px;background:#f0fdf4;border:1.5px solid #16a34a;border-radius:8px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center}
    .amt strong{font-size:20px;color:#15803d}
    .sig{margin-top:22px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px}
    .dsig{font-family:'Dancing Script',cursive;font-size:25px;color:#1e3a8a}
    .vtag{display:inline-block;font-size:10px;font-weight:700;color:#15803d;background:#dcfce7;border:1px solid #86efac;padding:2px 8px;border-radius:999px;margin:4px 0}
    .sline{border-top:1.5px solid #0f172a;padding-top:4px;font-size:12px;font-weight:700}
    .pdf-ftr img{max-height:75px;max-width:100%;object-fit:contain}
    @media print{body{background:#fff;padding:0}}
  </style></head><body>
  <div class="sheet">
    ${buildPdfBrandHeaderHtml(brand)}
    <div class="bar"><span>OFFICIAL PAYMENT RECEIPT</span><span>No: ${recNo} | Date: ${recDate}</span></div>
    <div class="bdy">
      <div class="stamp-wrap"><div class="stamp">AMOUNT PAID<small>VERIFIED BY ${esc(brand.shortCode)}</small></div></div>
      <table>
        <tr><th>Flat / Unit / Source</th><td><b>${esc(r["Flat No."])}</b></td></tr>
        <tr><th>Member / Payer Name</th><td>${esc(r["Owner Name"])}</td></tr>
        <tr><th>Paid By</th><td>${esc(r["Paid By"] || "Owner")}</td></tr>
        <tr><th>Category</th><td>${esc(r.Category)} ${r["Maintenance Type"] ? `(${esc(r["Maintenance Type"])})` : ""}</td></tr>
        <tr><th>Covered Months</th><td>${esc(r["Covered Months"] || "—")}</td></tr>
        <tr><th>Description</th><td>${esc(r["Payment Description"] || r.Remarks || "—")}</td></tr>
        <tr><th>Payment Mode &amp; Ref</th><td>${esc(r["Payment Mode"])} ${r["Transaction ID / Ref"] ? `— ${esc(r["Transaction ID / Ref"])}` : ""}${r["Received In"] ? ` &nbsp;(${esc(r["Received In"])})` : ""}</td></tr>
        <tr><th>Remarks</th><td>${esc(r.Remarks || "—")}</td></tr>
      </table>
      <div class="amt"><span>Total Amount Received</span><strong>₹ ${amt}</strong></div>
      ${buildPdfAttachmentSectionHtml(attMeta)}
      <div class="sig">
        <div style="font-size:11px;color:#64748b;max-width:340px">Official receipt from ${esc(brand.fullName)} Portal.<br/>Recorded by: <b>${esc(r["Entered By"] || sig.name)}</b></div>
        <div style="text-align:center;min-width:190px"><div class="dsig">${esc(sig.name)}</div><div class="vtag">✓ Digitally Signed</div><div class="sline">${esc(sig.name)}</div><div style="font-size:11px;color:#475569">${esc(sig.position)}</div></div>
      </div>
    </div>
    ${buildPdfBrandFooterHtml(brand)}
  </div></body></html>`;

  openDocPreviewModal(html, `${brand.shortCode}_Receipt_${r["Flat No."] || ""}_${recNo}`);
}

function downloadExpensePdf(expenseId) {
  const allExp = STATE.dashData?.accounts?.expenses || [];
  const r = allExp.find(x => expenseId && String(x["Expense ID"]) === String(expenseId));
  if (!r) return alert("Expense voucher not found.");

  const brand = getSocietyBrand();
  const sig = STATE.dashData?.accounts?.accountSignatory || { name: r["Entered By"] || "Authorized Signatory", position: "Treasurer / Accounts" };
  const expNo = esc(r["Expense ID"] || "EXP"), expDate = esc(String(r.Date || "").slice(0, 10));
  const amt = Number(r.Amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });
  const isAdv = isAdvanceExpenseRow(r);
  const advSt = getAdvanceStatusOfRow(r);
  const attMeta = getRecordAttachmentMeta(r);

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Expense Voucher ${expNo} — ${esc(brand.siteTitle)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;background:#f1f5f9;padding:14px}
    .sheet{max-width:780px;margin:0 auto;background:#fff;border:2px solid #0f172a;border-radius:10px;overflow:hidden}
    .pdf-hdr img.b{max-height:95px;max-width:100%;object-fit:contain}
    .bar{background:#991b1b;color:#fff;padding:8px 18px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:12.5px;font-weight:700}
    .bdy{padding:18px 20px;position:relative}
    .stamp-wrap{display:flex;justify-content:flex-end;margin-bottom:8px}
    .stamp{display:inline-block;border:3.5px double ${isAdv && advSt === "Open" ? "#b45309" : "#b91c1c"};color:${isAdv && advSt === "Open" ? "#b45309" : "#b91c1c"};padding:5px 12px;border-radius:8px;font-size:13.5px;font-weight:800;letter-spacing:1.4px;transform:rotate(-5deg);opacity:.9;text-align:center}
    .stamp small{display:block;font-size:9px;letter-spacing:1px}
    table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;word-break:break-word}th{background:#f8fafc;width:36%;color:#475569}
    .amt{margin-top:14px;background:#fef2f2;border:1.5px solid #dc2626;border-radius:8px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center}
    .amt strong{font-size:20px;color:#b91c1c}
    .sig{margin-top:22px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px}
    .dsig{font-family:'Dancing Script',cursive;font-size:25px;color:#1e3a8a}
    .vtag{display:inline-block;font-size:10px;font-weight:700;color:#991b1b;background:#fee2e2;border:1px solid #fca5a5;padding:2px 8px;border-radius:999px;margin:4px 0}
    .sline{border-top:1.5px solid #0f172a;padding-top:4px;font-size:12px;font-weight:700}
    .pdf-ftr img{max-height:75px;max-width:100%;object-fit:contain}
    @media print{body{background:#fff;padding:0}}
  </style></head><body>
  <div class="sheet">
    ${buildPdfBrandHeaderHtml(brand)}
    <div class="bar"><span>OFFICIAL EXPENSE PAYMENT VOUCHER</span><span>No: ${expNo} | Date: ${expDate}</span></div>
    <div class="bdy">
      <div class="stamp-wrap"><div class="stamp">${isAdv ? `ADVANCE (${esc(advSt.toUpperCase())})` : "EXPENSE PAID"}<small>AUTHORIZED BY ${esc(brand.shortCode)}</small></div></div>
      <table>
        <tr><th>Vendor / Payee</th><td><b>${esc(r["Vendor / Payee"] || "—")}</b></td></tr>
        <tr><th>Expense Category</th><td>${esc(r.Category || "—")}</td></tr>
        <tr><th>Payment Type</th><td>${isAdv ? `Advance Payment (${esc(advSt)})${r["Advance For"] ? " — For " + esc(formatYMShort(r["Advance For"])) : ""}` : "Regular / Final Expense"}</td></tr>
        <tr><th>Expense Description</th><td>${esc(r["Expense Description"] || "—")}</td></tr>
        <tr><th>Payment Mode &amp; Ref</th><td>${esc(r["Payment Mode"] || "—")} ${r["Transaction ID / Ref"] ? `— ${esc(r["Transaction ID / Ref"])}` : ""}</td></tr>
        <tr><th>Bill / Invoice Ref</th><td>${esc(r["Bill Ref"] || "—")}${r["Final Bill Ref"] && r["Final Bill Ref"] !== r["Bill Ref"] ? ` &nbsp;|&nbsp; Final Bill: ${esc(r["Final Bill Ref"])}` : ""}</td></tr>
        ${r["Settled Date"] ? `<tr><th>Settlement Info</th><td>${esc(advSt)} on ${esc(String(r["Settled Date"]).slice(0, 10))}${r["Settled By"] ? " by " + esc(r["Settled By"]) : ""}${r["Settlement Note"] ? " — " + esc(r["Settlement Note"]) : ""}</td></tr>` : ""}
        <tr><th>Remarks</th><td>${esc(r.Remarks || "—")}</td></tr>
      </table>
      <div class="amt"><span>Total Expense Paid</span><strong>₹ ${amt}</strong></div>
      ${buildPdfAttachmentSectionHtml(attMeta)}
      <div class="sig">
        <div style="font-size:11px;color:#64748b;max-width:340px">Official expense voucher from ${esc(brand.fullName)} Portal.<br/>Recorded by: <b>${esc(r["Entered By"] || sig.name)}</b></div>
        <div style="text-align:center;min-width:190px"><div class="dsig">${esc(sig.name)}</div><div class="vtag">✓ Verified Voucher</div><div class="sline">${esc(sig.name)}</div><div style="font-size:11px;color:#475569">${esc(sig.position)}</div></div>
      </div>
    </div>
    ${buildPdfBrandFooterHtml(brand)}
  </div></body></html>`;

  openDocPreviewModal(html, `${brand.shortCode}_Expense_${expNo}`);
}

/* ==================== FORM SUBMISSIONS (WITH DOUBLE-CLICK LOCKS) ==================== */
function onBankModeChange() {
  const mode = $("curBankMode")?.value || "ALL_TX";
  const balEl = $("curBankBal");
  const wrap = $("curBankBalWrap");
  if (!balEl || !wrap) return;
  const isAuto = mode === "AUTO";
  balEl.disabled = isAuto;
  balEl.required = !isAuto;
  wrap.style.opacity = isAuto ? "0.55" : "1";
}

async function submitBankBalance(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const res = await apiCall({
      action: "saveBankBalance",
      bankBalanceMode: $("curBankMode")?.value || "ALL_TX",
      bankBalance: $("curBankBal")?.value || 0,
      bankNote: $("curBankNote")?.value.trim() || ""
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save Bank Settings"; }
  }
}

async function submitMaintenanceRates(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  const rates = [...document.querySelectorAll(".maint-rate-row")].map(row => ({
    flatType: row.querySelector(".mr-type").value.trim(),
    rate: Number(row.querySelector(".mr-rate").value || 0),
    closedPct: Number(row.querySelector(".mr-pct").value || 50)
  })).filter(r => r.flatType);
  if (btn) { btn.disabled = true; btn.textContent = "Saving Rates..."; }
  try {
    const res = await apiCall({
      action: "saveMaintenanceRates",
      rates,
      startMonth: $("maintStartMonth")?.value || ""
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save Rates to Database Sheet"; }
  }
}

async function decideOwnerTenantSignup(requestId, decision, btn) {
  if (PENDING_APPROVALS.has(requestId)) return;
  PENDING_APPROVALS.add(requestId);
  btn?.closest("tr")?.querySelectorAll("button").forEach(b => { b.disabled = true; });
  if (btn) btn.textContent = "Processing...";
  try {
    const res = await apiCall({ action: "processOwnerTenantSignup", requestId, decision });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { PENDING_APPROVALS.delete(requestId); }
}

async function decideSignup(requestId, decision, btn) {
  if (PENDING_APPROVALS.has(requestId)) return;
  PENDING_APPROVALS.add(requestId);
  btn?.closest("tr")?.querySelectorAll("button").forEach(b => { b.disabled = true; });
  if (btn) btn.textContent = "Processing...";
  try {
    const res = await apiCall({ action: "processSignup", requestId, decision });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { PENDING_APPROVALS.delete(requestId); }
}

async function submitOwnPasswordChange(e) {
  e.preventDefault();
  if ($("ownNewPw").value !== $("ownConfPw").value) return alert("Passwords do not match.");
  const r = await apiCall({ action: "changeOwnPassword", currentPassword: $("ownCurPw").value, newPassword: $("ownNewPw").value });
  alert(r.ok ? r.message : r.error);
  if (r.ok) e.target.reset();
}

async function submitAdminPasswordReset(e) {
  e.preventDefault();
  const role = $("admPwRole").value, id = role === "Admin" ? "admin" : $("admPwTarget").value;
  const r = await apiCall({ action: "adminResetPassword", targetRole: role, targetId: id, newPassword: $("admPwNew").value.trim() });
  alert(r.ok ? r.message : r.error);
  if (r.ok) $("admPwNew").value = "";
}

async function submitNotice(e) {
  e.preventDefault();
  const btn = $("nPublishBtn");
  const targetPortal = $("nTarget").value;
  let targetRecipients = [];
  if (targetPortal === "Individual") {
    targetRecipients = [...document.querySelectorAll(".n-recip-chk:checked")].map(chk => {
      try { return JSON.parse(chk.value); } catch (err) { return null; }
    }).filter(Boolean);
    if (!targetRecipients.length) {
      alert("Please select at least one recipient.");
      return;
    }
  }

  let attachment = null;
  const f = $("nAttachment")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) {
      alert("Notice attachment must be under 8 MB.");
      return;
    }
    const isImg = /^image\//i.test(f.type || "");
    const b64 = isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f);
    attachment = {
      fileName: f.name,
      mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"),
      base64: b64
    };
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Publishing Notice..."; }
  try {
    const r = await apiCall({
      action: "publishNotice",
      title: $("nTitle").value,
      message: $("nMsg").value,
      targetPortal,
      targetRecipients,
      attachment
    });
    alert(r.ok ? r.message : r.error);
    if (r.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Publish Notice"; }
  }
}
async function toggleNotice(id) { const r = await apiCall({ action: "toggleNoticeStatus", noticeId: id }); alert(r.ok ? r.message : r.error); if (r.ok) refreshDashboard(true); }
async function removeNotice(id) { if (!confirm("Delete notice?")) return; const r = await apiCall({ action: "deleteNotice", noticeId: id }); alert(r.ok ? r.message : r.error); if (r.ok) refreshDashboard(true); }

async function submitCreatePoll(e) {
  e.preventDefault();
  const qs = [...document.querySelectorAll(".pq-text")].map((el, i) => ({
    text: el.value.trim(),
    choices: [...document.querySelectorAll(`.pq-choice-${i}`)].map(c => c.value.trim())
  }));
  const r = await apiCall({ action: "createPoll", title: $("pTitle").value, targetPortal: $("pTarget").value, questions: qs });
  alert(r.ok ? r.message : r.error);
  if (r.ok) refreshDashboard(true);
}
async function togglePoll(id) { const r = await apiCall({ action: "togglePollStatus", pollId: id }); alert(r.ok ? r.message : r.error); if (r.ok) refreshDashboard(true); }
async function removePoll(id) { if (!confirm("Delete poll?")) return; const r = await apiCall({ action: "deletePoll", pollId: id }); alert(r.ok ? r.message : r.error); if (r.ok) refreshDashboard(true); }

async function submitPollVote(e, pollId, qC) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Saving vote..."; }
  const fd = new FormData(e.target), ans = Array.from({ length: qC }, (_, i) => fd.get(`q_${i}`));
  const r = await apiCall({ action: "submitVote", pollId, answers: ans });
  alert(r.ok ? "Vote recorded!" : r.error);
  if (r.ok) await refreshDashboard(true);
  else if (btn) { btn.disabled = false; btn.textContent = "✓ Cast My Vote"; }
}

async function submitReceipt(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const sourceType = $("rSourceType")?.value || "FLAT";
    const isExt = sourceType === "EXTERNAL";
    const sel = $("rFlat");
    const cat = $("rCat").value;
    const tot = Number($("rAmt").value || 0);

    let flatNo = "", ownerName = "", paidBy = "", mt = "", od = 0, maintAmount = 0;
    if (isExt) {
      flatNo = "OUTSIDE";
      ownerName = ($("rExtPayer")?.value || "").trim();
      if (!ownerName) { alert("Please enter External Payer / Organization Name."); return; }
      paidBy = "External: " + ($("rExtType")?.value || "Outside Source");
      mt = "Outside / External Fund";
      od = 0;
      maintAmount = 0;
    } else {
      flatNo = sel.value;
      ownerName = sel.options[sel.selectedIndex]?.dataset.owner || "";
      paidBy = $("rPaidBy").value;
      const isM = cat.toLowerCase().includes("maintenance") || cat.toLowerCase() === "dues";
      mt = isM ? $("rMaintType").value : cat;
      od = isM && (mt.includes("Old Dues") || cat.toLowerCase() === "dues") ? Number($("rOldDuesAmt")?.value || 0) : 0;
      maintAmount = mt === "Old Dues Only" ? 0 : Math.max(0, tot - od);
    }

    let attachment = null;
    const rAttFile = $("rAttachment")?.files?.[0];
    if (rAttFile) {
      if (rAttFile.size > 8 * 1024 * 1024) { alert("Attachment must be under 8 MB."); return; }
      const isImg = /^image\//i.test(rAttFile.type || "");
      attachment = {
        fileName: rAttFile.name,
        mimeType: isImg ? "image/jpeg" : (rAttFile.type || "application/pdf"),
        base64: isImg ? await fileToBase64(rAttFile, 1400, 0.82) : await readRawFileAsBase64(rAttFile)
      };
    }

    const res = await apiCall({
      action: "addReceipt",
      attachment,
      sourceType,
      date: $("rDate").value,
      flatNo,
      ownerName,
      paidBy,
      category: cat,
      maintenanceType: mt,
      currentMonth: isExt ? "" : ($("rCurMonth")?.value || ""),
      fromMonth: isExt ? "" : ($("rFromMonth")?.value || ""),
      toMonth: isExt ? "" : ($("rToMonth")?.value || ""),
      oldDuesAmount: od,
      maintAmount,
      description: $("rDesc").value.trim(),
      mode: $("rMode").value,
      receivedIn: $("rReceivedIn")?.value || "Society Bank Account",
      transactionRef: $("rTxRef").value.trim(),
      amount: tot,
      remarks: $("rRem").value
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { if (btn) { btn.disabled = false; btn.textContent = "✓ Save Receipt Entry"; } }
}

async function submitExpense(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  const paymentType = $("ePayType")?.value || "Regular";
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    let attachment = null;
    const eAttFile = $("eAttachment")?.files?.[0];
    if (eAttFile) {
      if (eAttFile.size > 8 * 1024 * 1024) { alert("Attachment must be under 8 MB."); return; }
      const isImg = /^image\//i.test(eAttFile.type || "");
      attachment = {
        fileName: eAttFile.name,
        mimeType: isImg ? "image/jpeg" : (eAttFile.type || "application/pdf"),
        base64: isImg ? await fileToBase64(eAttFile, 1400, 0.82) : await readRawFileAsBase64(eAttFile)
      };
    }

    const res = await apiCall({
      action: "addExpense",
      attachment,
      date: $("eDate").value,
      category: $("eCat").value,
      paymentType,
      advanceForMonth: paymentType === "Advance Payment" ? ($("eAdvForMonth")?.value || "") : "",
      advanceNote: paymentType === "Advance Payment" ? ($("eAdvNote")?.value || "").trim() : "",
      description: $("eDesc").value.trim(),
      vendor: $("eVendor").value,
      mode: $("eMode").value,
      transactionRef: $("eTxRef").value.trim(),
      amount: $("eAmt").value,
      billRef: $("eRef").value,
      remarks: ($("eRemarks")?.value || "").trim(),
      upcomingId: $("eUpcomingId")?.value || ""
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = paymentType === "Advance Payment" ? "✓ Save Advance Payment Entry" : "✓ Save Expense Entry";
    }
  }
}

function onSelectUpcomingForExpense() {
  const sel = $("eUpcomingId");
  const opt = sel?.options[sel.selectedIndex];
  if (!opt || !opt.value) return;
  if ($("eDesc") && !$("eDesc").value) $("eDesc").value = opt.dataset.title || "";
  if ($("eAmt") && opt.dataset.amt) $("eAmt").value = opt.dataset.amt;
}

async function submitRegularUpcoming(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  const month = $("upRegMonth").value;
  const items = [...document.querySelectorAll(".up-reg-row")].map(row => ({
    expenseType: "Regular",
    title: row.querySelector(".ur-title").value.trim(),
    amount: Number(row.querySelector(".ur-amt").value || 0),
    dueDate: row.querySelector(".ur-due").value || "",
    month
  })).filter(x => x.title && x.amount > 0);
  if (!items.length) return alert("Enter an amount > 0 for at least one regular expense.");
  if (btn) { btn.disabled = true; btn.textContent = "Publishing..."; }
  try {
    const res = await apiCall({ action: "saveUpcomingExpenses", items });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { if (btn) { btn.disabled = false; btn.textContent = "✓ Publish Regular Unpaid Expenses"; } }
}

async function submitUncertainUpcoming(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Adding..."; }
  try {
    const res = await apiCall({
      action: "saveUpcomingExpenses",
      items: [{
        expenseType: "Uncertain",
        title: $("upUncTitle").value.trim(),
        month: $("upUncMonth").value,
        amount: Number($("upUncAmt").value || 0),
        dueDate: $("upUncDue").value || "",
        remarks: $("upUncRem").value.trim()
      }]
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { if (btn) { btn.disabled = false; btn.textContent = "✓ Add Uncertain Expense"; } }
}

async function markUpcomingPaid(upcomingId, title) {
  if (!confirm(`Mark "${title}" as Paid and remove it from the dashboard?`)) return;
  const res = await apiCall({ action: "markUpcomingExpensePaid", upcomingId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function removeUpcomingExpense(upcomingId, title) {
  if (!confirm(`Delete upcoming expense "${title}" permanently?`)) return;
  const res = await apiCall({ action: "deleteUpcomingExpense", upcomingId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function submitCashBank(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  const rt = $("cbType").value;
  const roleSel = $("cbToRole");
  let tx = rt, fp = $("cbFrom")?.value.trim() || "", tp = $("cbTo")?.value.trim() || "";
  let isDepositBackToBank = rt === "Cash Deposit to Bank";

  if (rt.startsWith("HANDOVER_FROM::")) {
    fp = rt.replace("HANDOVER_FROM::", "");
    if (tp === "__SOCIETY_BANK__" || roleSel?.value === "SOCIETY_BANK") {
      tx = "Cash Deposit to Bank";
      tp = "";
      isDepositBackToBank = true;
    } else {
      tx = "Cash Handover (Member to Member)";
    }
  } else if (rt === "Bank Withdrawal (Handover Cash)") {
    fp = "";
  } else if (rt === "Cash Deposit to Bank") {
    tp = "";
  }

  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const roleText = isDepositBackToBank
      ? "Society Bank Account"
      : (!roleSel ? "" : (roleSel.options[roleSel.selectedIndex]?.textContent || roleSel.value).replace(/^[^\w]+/, "").trim());
    const res = await apiCall({
      action: "addCashBankEntry",
      date: $("cbDate").value,
      txType: tx,
      fromPerson: fp,
      toPerson: tp,
      recipientRole: roleText,
      paymentMode: $("cbMode")?.value || "Cash",
      amount: $("cbAmt").value,
      refNo: $("cbRef").value.trim(),
      remarks: $("cbRem").value.trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { if (btn) { btn.disabled = false; btn.textContent = "✓ Save Cash / Bank Movement"; } }
}

async function handleCategoryChange(target, op, val) {
  let v = val;
  if (op === "add") {
    v = $(target === "payment" ? "newPayCatInput" : "newExpCatInput")?.value.trim();
    if (!v) return alert("Enter category.");
  } else if (!confirm(`Delete "${v}"?`)) return;
  const r = await apiCall({ action: "manageCategory", target, operation: op, value: v });
  alert(r.ok ? r.message : r.error);
  if (r.ok) refreshDashboard(true);
}

async function submitOldAccount(e) {
  e.preventDefault();
  const r = await apiCall({
    action: "addOldAccount",
    recordType: $("oType").value,
    flatNo: $("oFlat").value,
    description: $("oDesc").value,
    amount: $("oAmt").value
  });
  alert(r.ok ? r.message : r.error);
  if (r.ok) refreshDashboard(true);
}

async function submitTenant(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    let pvFile = null;
    const f = $("tPvFile")?.files?.[0];
    if (f) {
      if (f.size > 8 * 1024 * 1024) return alert("PV Doc must be under 8 MB.");
      pvFile = { fileName: f.name, mimeType: f.type || "application/pdf", base64: await readRawFileAsBase64(f) };
    }
    const res = await apiCall({
      action: "saveTenantDetails",
      flatNo: $("tFlat")?.value || STATE.user.flatNo,
      flatOwner: $("tOwner")?.value || STATE.user.name,
      tenantName: $("tName").value.trim(),
      tenantMobile: ($("tMobile")?.value || "").replace(/\D/g, "").slice(-10),
      tenantPassword: $("tPass").value,
      startDate: $("tStart").value,
      endDate: $("tEnd")?.value || "",
      policeStatus: $("tPvStatus").value,
      pvFile
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally { if (btn) { btn.disabled = false; btn.textContent = "✓ Save Tenant Record"; } }
}

async function removeTenant(row, id, f, n) {
  if (!confirm(`Remove tenant "${n}" (Flat ${f}) from the portal?\n(Their record will remain archived in the Tenant Google Sheet.)`)) return;
  const r = await apiCall({ action: "deleteTenant", rowIndex: row, tenantId: id, flatNo: f, tenantName: n });
  alert(r.ok ? r.message : r.error);
  if (r.ok) await refreshDashboard(true);
}

async function submitCms(e) {
  e.preventDefault();
  const g = id => $(id)?.value ?? "";
  const settings = {
    useImageHeaderFooter: g("cmsUseImg"),
    siteTitle: g("cmsTitle"),
    headerSubtitle: g("cmsSub"),
    welcomeHeading: g("cmsWHead"),
    welcomeSubtext: g("cmsWSub"),
    footerAddress: g("cmsAddr"),
    footerEmail: g("cmsEmail"),
    footerReg: g("cmsReg"),
    societyShortCode: g("cmsShortCode").trim().toUpperCase(),
    rulesBookletRef: g("cmsRulesRef").trim(),
    fontFamily: g("cmsFont"),
    primaryColor: g("cmsPrimary"),
    textColor: g("cmsText"),
    headerBgColor: g("cmsHBg"),
    headerTextColor: g("cmsHText"),
    footerBgColor: g("cmsFBg"),
    footerTextColor: g("cmsFText")
  };
  const lf = $("cmsLogoFile")?.files[0], hf = $("cmsHeadImgFile")?.files[0], ff = $("cmsFootImgFile")?.files[0];
  if (lf) settings.logoDataUrl = await fileToBase64(lf, 300, 0.75);
  if (hf) settings.headerImageDataUrl = await fileToBase64(hf, 900, 0.72);
  if (ff) settings.footerImageDataUrl = await fileToBase64(ff, 900, 0.72);
  const r = await apiCall({ action: "saveSiteSettings", settings });
  alert(r.ok ? r.message : r.error);
  if (r.ok) {
    Object.assign((STATE.publicData ||= { settings: {} }).settings, settings);
    localStorage.setItem("gvh_public_cache", JSON.stringify(STATE.publicData));
    applySiteSettings(STATE.publicData.settings);
    if (STATE.activeTab === "adminCms") renderActiveTab();
  }
}

async function deleteCmsMediaAsset(kind) {
  if (!confirm(`Delete the ${kind.toUpperCase()} image from this portal?`)) return;
  const r = await apiCall({ action: "deleteCmsMedia", kind });
  alert(r.ok ? r.message : r.error);
  if (r.ok) {
    const s = (STATE.publicData ||= { settings: {} }).settings;
    if (kind === "logo") s.logoDataUrl = "";
    else if (kind === "header") { s.headerImageDataUrl = ""; s.headerImageDeleted = "true"; }
    else if (kind === "footer") { s.footerImageDataUrl = ""; s.footerImageDeleted = "true"; }
    localStorage.setItem("gvh_public_cache", JSON.stringify(STATE.publicData));
    applySiteSettings(s);
    if (STATE.activeTab === "adminCms") renderActiveTab();
  }
}

function toggleExportInputs() {
  const m = $("expFilterMode").value;
  $("expDateWrap").classList.toggle("hidden", m !== "date");
  $("expDateWrap2").classList.toggle("hidden", m !== "date");
  $("expMonthWrap").classList.toggle("hidden", m !== "month");
  $("expYearWrap").classList.toggle("hidden", m !== "year");
}

/* ==================== KYSM 8-PAGE WIZARD, LOCAL KYSM FOLDER & PDF GENERATOR ==================== */
const KYSM_SUPPORT_SERVICES = ["MAID", "COOK", "MILK DELIVERY", "CAR WASH", "LAUNDRY AND IRONING", "OTHER"];
const KYSM_STEP_LABELS = [
  "1. Head & Residency", "2. Family (1-5)", "3. Family (6-10)", "4. Support System",
  "5. Vehicles (1-7)", "6. Vehicles (8-9) & Pets", "7. Declaration", "8. Owner Approval"
];

function createEmptyKysmDraft() {
  const u = STATE.user || {};
  return {
    recordNo: `${getSocietyBrand().shortCode}/KYSM/24-25/09/R1/${u.flatNo || ""}`,
    flatNo: u.flatNo || "",
    headName: u.name || "",
    dob: "", contactNo: "", gender: "", occupation: "", aadharNo: "",
    address: "", city: "", state: "", pinCode: "",
    emg1Name: "", emg1Phone: "", emg2Name: "", emg2Phone: "",
    existenceType: u.role === "Tenant" ? "Tenant" : "Owner",
    rentStart: "", rentEnd: "",
    regOwnerName: "", regOwnerContact: "",
    totalFamily: 0,
    family: Array.from({ length: 10 }, () => ({ name: "", gender: "", dob: "", relation: "" })),
    support: KYSM_SUPPORT_SERVICES.map(s => ({ service: s, name: "", contactNo: "" })),
    totalVehicles: 0,
    vehicles: Array.from({ length: 9 }, () => ({ model: "", type: "", fuel: "", rtoType: "", regNo: "" })),
    totalPets: 0,
    pets: Array.from({ length: 4 }, () => ({ type: "", otherBreed: "", vaccinated: "" })),
    declAccepted: false,
    declDate: new Date().toISOString().slice(0, 10),
    declPlace: `${getSocietyBrand().siteTitle}, ${getSocietyBrand().footerAddress}`,
    declName: u.name || "",
    ownerDeclName: "", ownerDeclDate: "", ownerDeclPlace: "Jaipur",
    files: {},
    folderPath: ""
  };
}

function openKysmModal() {
  const mk = STATE.dashData?.myKysm;
  const base = createEmptyKysmDraft();
  if (mk && mk.formData) {
    STATE.kysmDraft = Object.assign({}, base, mk.formData, {
      family: base.family.map((f, i) => Object.assign({}, f, (mk.formData.family || [])[i] || {})),
      support: base.support.map((s, i) => Object.assign({}, s, (mk.formData.support || [])[i] || {})),
      vehicles: base.vehicles.map((v, i) => Object.assign({}, v, (mk.formData.vehicles || [])[i] || {})),
      pets: base.pets.map((p, i) => Object.assign({}, p, (mk.formData.pets || [])[i] || {})),
      files: Object.assign({}, mk.formData.files || {})
    });
    if (STATE.kysmDraft.totalFamily === "" || STATE.kysmDraft.totalFamily === undefined || Number(STATE.kysmDraft.totalFamily) === 0) {
      const filledFam = STATE.kysmDraft.family.filter(f => String(f.name || "").trim()).length;
      if (filledFam > 0) STATE.kysmDraft.totalFamily = filledFam;
    }
    if (STATE.kysmDraft.totalVehicles === "" || STATE.kysmDraft.totalVehicles === undefined || Number(STATE.kysmDraft.totalVehicles) === 0) {
      const filledVeh = STATE.kysmDraft.vehicles.filter(v => String(v.model || v.regNo || "").trim()).length;
      if (filledVeh > 0) STATE.kysmDraft.totalVehicles = filledVeh;
    }
    if (STATE.kysmDraft.totalPets === "" || STATE.kysmDraft.totalPets === undefined || Number(STATE.kysmDraft.totalPets) === 0) {
      const filledPets = STATE.kysmDraft.pets.filter(pt => String(pt.type || "").trim()).length;
      if (filledPets > 0) STATE.kysmDraft.totalPets = filledPets;
    }
    STATE.kysmPage = Math.min(8, Math.max(1, Number(mk.currentPage || 1)));
  } else {
    STATE.kysmDraft = base;
    STATE.kysmPage = 1;
  }

  $("kysmModalSub").textContent = `Flat No. ${STATE.kysmDraft.flatNo} • Record No: ${STATE.kysmDraft.recordNo}`;
  const refillEl = $("kysmRefillAlert");
  if (mk && mk.status === "Refill Requested") {
    refillEl.innerHTML = `🔁 <b>Committee Re-Fill Request:</b> ${esc(mk.refillRemark || "Please update and re-submit your form.")}`;
    refillEl.classList.remove("hidden");
  } else {
    refillEl.classList.add("hidden");
  }

  $("kysmModal").classList.remove("hidden");
  renderKysmPage();
}

function closeKysmModal() {
  $("kysmModal").classList.add("hidden");
}

function renderUploadWidget(fileKey, label, accept = "image/*,.pdf") {
  const f = STATE.kysmDraft?.files?.[fileKey];
  const linkHtml = f && String(f.url || "").startsWith("http")
    ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener" style="color:#166534;text-decoration:underline;">View</a>`
    : "";
  return `
    <div class="kysm-upload-box">
      <label style="margin:0;font-size:0.78rem;">📎 ${esc(label)}</label>
      <input type="file" accept="${accept}" onchange="uploadKysmFile('${esc(fileKey)}','${esc(label)}',this)" />
      <div id="kf_${esc(fileKey)}">
        ${f ? `<span class="kysm-file-pill">${f.isImage && (f.thumbUrl || f.imgUrl) ? `<img src="${esc(f.thumbUrl || f.imgUrl)}" onerror="this.style.display='none'"/>` : ""}✓ ${esc(f.savedName || f.name)}${linkHtml}</span>` : `<small class="muted-text">No file uploaded yet — uploads directly to Society Google Drive (KYSM folder)</small>`}
      </div>
    </div>`;
}

async function uploadKysmFile(fileKey, docLabel, inputEl) {
  const file = inputEl.files?.[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    alert("File size must be under 8 MB.");
    inputEl.value = "";
    return;
  }

  collectKysmCurrentPage();
  const d = STATE.kysmDraft;
  const statusEl = $("kf_" + fileKey);
  if (statusEl) {
    statusEl.innerHTML = `<small style="color:#b45309;font-weight:700;">⏳ Uploading securely to Society Google Drive (KYSM folder)...</small>`;
  }

  try {
    const isImg = /^image\//i.test(file.type || "");
    const base64Payload = isImg
      ? await fileToBase64(file, 1100, 0.78)
      : await readRawFileAsBase64(file);

    const res = await apiCall({
      action: "uploadKysmAttachment",
      flatNo: d.flatNo || STATE.user.flatNo,
      applicantName: d.headName || STATE.user.name,
      existenceType: d.existenceType || (STATE.user.role === "Tenant" ? "Tenant" : "Owner"),
      fileKey,
      docLabel,
      fileName: file.name,
      mimeType: isImg ? "image/jpeg" : (file.type || "application/pdf"),
      base64: base64Payload
    });

    if (!res.ok) {
      if (statusEl) statusEl.innerHTML = `<small class="error-text">⚠️ Upload failed: ${esc(res.error || "Try again")}</small>`;
      alert("Upload failed: " + (res.error || "Please try again."));
      return;
    }

    d.folderPath = res.folderPath || d.folderPath;
    d.folderUrl = res.folderUrl || d.folderUrl;
    d.files[fileKey] = {
      fileId: res.fileId,
      name: res.name || file.name,
      savedName: res.savedName,
      relPath: res.relPath,
      isImage: res.isImage,
      url: res.url,
      imgUrl: res.imgUrl,
      thumbUrl: res.thumbUrl
    };

    if (statusEl) {
      statusEl.innerHTML = `<span class="kysm-file-pill">${res.isImage && res.thumbUrl ? `<img src="${esc(res.thumbUrl)}" onerror="this.style.display='none'"/>` : ""}✓ ${esc(res.savedName)} <a href="${esc(res.url)}" target="_blank" rel="noopener" style="color:#166534;text-decoration:underline;">View</a></span>`;
    }
  } catch (err) {
    if (statusEl) statusEl.innerHTML = `<small class="error-text">⚠️ Upload error: ${esc(err.message)}</small>`;
    alert("Upload error: " + err.message);
  }
}

function collectKysmCurrentPage() {
  const d = STATE.kysmDraft;
  if (!d) return;
  const p = STATE.kysmPage;
  const val = id => ($(id)?.value ?? "").trim();

  if (p === 1) {
    d.headName = val("kyHeadName") || d.headName;
    d.dob = val("kyDob");
    d.contactNo = val("kyContact").replace(/\D/g, "").slice(0, 10);
    d.gender = document.querySelector("input[name='kyGender']:checked")?.value || "";
    d.occupation = val("kyOccupation");
    d.aadharNo = val("kyAadhar");
    d.address = val("kyAddress");
    d.city = val("kyCity");
    d.state = val("kyState");
    d.pinCode = val("kyPin").replace(/\D/g, "").slice(0, 6);
    d.emg1Name = val("kyEmg1Name");
    d.emg1Phone = val("kyEmg1Phone").replace(/\D/g, "").slice(0, 10);
    d.emg2Name = val("kyEmg2Name");
    d.emg2Phone = val("kyEmg2Phone").replace(/\D/g, "").slice(0, 10);
    d.existenceType = document.querySelector("input[name='kyExistence']:checked")?.value || d.existenceType;
    d.rentStart = val("kyRentStart");
    d.rentEnd = val("kyRentEnd");
    d.regOwnerName = val("kyRegOwnerName");
    d.regOwnerContact = val("kyRegOwnerContact").replace(/\D/g, "").slice(0, 10);
  } else if (p === 2 || p === 3) {
    if ($("kyTotFam")) d.totalFamily = Math.max(0, Math.min(10, Number($("kyTotFam").value || 0)));
    const start = p === 2 ? 0 : 5;
    for (let i = start; i < start + 5; i++) {
      if ($(`kyFamName_${i}`)) {
        d.family[i] = {
          name: val(`kyFamName_${i}`),
          gender: val(`kyFamGen_${i}`),
          dob: val(`kyFamDob_${i}`),
          relation: val(`kyFamRel_${i}`)
        };
      }
    }
  } else if (p === 4) {
    for (let i = 0; i < 6; i++) {
      if ($(`kySupName_${i}`)) {
        d.support[i] = {
          service: KYSM_SUPPORT_SERVICES[i],
          name: val(`kySupName_${i}`),
          contactNo: val(`kySupPhone_${i}`).replace(/\D/g, "").slice(0, 10)
        };
      }
    }
    if ($("kyTotVeh")) d.totalVehicles = Math.max(0, Math.min(9, Number($("kyTotVeh").value || 0)));
  } else if (p === 5 || p === 6) {
    if ($("kyTotVehP5")) d.totalVehicles = Math.max(0, Math.min(9, Number($("kyTotVehP5").value || 0)));
    const [s, e] = p === 5 ? [0, 7] : [7, 9];
    for (let i = s; i < e; i++) {
      if ($(`kyVehMod_${i}`)) {
        d.vehicles[i] = {
          model: val(`kyVehMod_${i}`), type: val(`kyVehType_${i}`),
          fuel: val(`kyVehFuel_${i}`), rtoType: val(`kyVehRto_${i}`), regNo: val(`kyVehReg_${i}`)
        };
      }
    }
    if (p === 6) {
      if ($("kyTotPets")) d.totalPets = Math.max(0, Math.min(4, Number($("kyTotPets").value || 0)));
      for (let i = 0; i < 4; i++) {
        if ($(`kyPetType_${i}`)) {
          d.pets[i] = { type: val(`kyPetType_${i}`), otherBreed: val(`kyPetBreed_${i}`), vaccinated: val(`kyPetVac_${i}`) };
        }
      }
    }
  } else if (p === 7) {
    d.declAccepted = Boolean($("kyDeclCheck")?.checked);
    d.declDate = val("kyDeclDate");
    d.declName = val("kyDeclName");
  } else if (p === 8) {
    d.ownerDeclName = val("kyOwnerDeclName");
    d.ownerDeclDate = val("kyOwnerDeclDate");
    d.ownerDeclPlace = val("kyOwnerDeclPlace");
  }
}

function validateKysmPhones(checkAllPages = false) {
  const d = STATE.kysmDraft;
  const p = STATE.kysmPage;
  const checks = [];
  if (checkAllPages || p === 1) {
    checks.push(["Head of Family Contact No.", d.contactNo, 1, checkAllPages]);
    checks.push(["Emergency Contact 1", d.emg1Phone, 1, false]);
    checks.push(["Emergency Contact 2", d.emg2Phone, 1, false]);
    checks.push(["Registered Owner Contact No.", d.regOwnerContact, 1, false]);
  }
  if (checkAllPages || p === 4) {
    (d.support || []).forEach((sp, i) => {
      checks.push([`Support #${i + 1} (${sp.service || KYSM_SUPPORT_SERVICES[i]}) Contact No.`, sp.contactNo, 4, Boolean(String(sp.name || "").trim())]);
    });
  }
  for (const [label, val, pg, req] of checks) {
    const digits = String(val || "").replace(/\D/g, "");
    if (req && digits.length !== 10) {
      return { ok: false, page: pg, msg: `${label} must be exactly 10 digits (currently ${digits.length}).` };
    }
    if (!req && digits.length > 0 && digits.length !== 10) {
      return { ok: false, page: pg, msg: `${label} must be 10 digits or left blank (currently ${digits.length}).` };
    }
  }
  return { ok: true };
}

function onKysmCountChange(field, maxVal, el) {
  collectKysmCurrentPage();
  const n = Math.max(0, Math.min(maxVal, Number(el.value || 0)));
  el.value = el.value === "" ? "" : n;
  STATE.kysmDraft[field] = n;
  renderKysmPage();
}

function kysmJump(pageNo) {
  collectKysmCurrentPage();
  const maxPg = (STATE.user?.role === "Tenant" || STATE.user?.role === "Member") ? 7 : 8;
  if (pageNo > maxPg) pageNo = maxPg;
  if (pageNo > STATE.kysmPage) {
    const v = validateKysmPhones(false);
    if (!v.ok) return alert(v.msg);
  }
  const famCount = Number(STATE.kysmDraft?.totalFamily || 0);
  if (pageNo === 3 && famCount < 6) pageNo = 4;
  STATE.kysmPage = pageNo;
  renderKysmPage();
}

function kysmNav(delta) {
  collectKysmCurrentPage();
  const maxPg = (STATE.user?.role === "Tenant" || STATE.user?.role === "Member") ? 7 : 8;
  if (delta > 0) {
    const v = validateKysmPhones(false);
    if (!v.ok) return alert(v.msg);
  }
  const famCount = Number(STATE.kysmDraft?.totalFamily || 0);
  let next = STATE.kysmPage + delta;
  if (next === 3 && famCount < 6) {
    next = delta > 0 ? 4 : 2;
  }
  if (next < 1 || next > maxPg) return;
  STATE.kysmPage = next;
  renderKysmPage();
}

function renderKysmPage() {
  const d = STATE.kysmDraft;
  const isTenantKysm = STATE.user?.role === "Tenant";
  const isMemberOrTenantKysm = isTenantKysm || STATE.user?.role === "Member";
  const maxPg = isMemberOrTenantKysm ? 7 : 8;
  const famCount = Math.max(0, Math.min(10, Number(d.totalFamily || 0)));
  const vehCount = Math.max(0, Math.min(9, Number(d.totalVehicles || 0)));
  if (STATE.kysmPage > maxPg) STATE.kysmPage = maxPg;
  if (STATE.kysmPage === 3 && famCount < 6) STATE.kysmPage = 4;
  const p = STATE.kysmPage;

  $("kysmStepBar").innerHTML = KYSM_STEP_LABELS.map((lbl, idx) => {
    const pg = idx + 1;
    if (isMemberOrTenantKysm && pg === 8) return "";
    if (pg === 3 && famCount < 6) return "";
    let displayLabel = lbl;
    if (pg === 2 && famCount < 6) displayLabel = `2. Family (${famCount})`;
    if (pg === 5 && vehCount <= 7) displayLabel = `5. Vehicles (${vehCount})`;
    if (pg === 6 && vehCount <= 7) displayLabel = "6. Pets";
    return `<button type="button" class="kysm-step-pill ${pg === p ? "active" : pg < p ? "done" : ""}" onclick="kysmJump(${pg})">${esc(displayLabel)}</button>`;
  }).join("");

  $("kysmPrevBtn").disabled = p === 1;
  $("kysmNextBtn").classList.toggle("hidden", p >= maxPg);
  $("kysmSubmitBtn").classList.toggle("hidden", isMemberOrTenantKysm ? (p !== 7) : (p !== 8 && !(p === 7 && d.existenceType === "Owner")));
  if ($("kysmSubmitBtn")) {
    $("kysmSubmitBtn").textContent = isTenantKysm ? "✓ Submit for Flat Owner Approval" : "✓ Submit Final KYSM Form";
  }

  let html = "";
  if (p === 1) {
    html = `
      <div class="kysm-sec-title">Page 1 of 8 — Head of Family, Address, Emergency Contacts &amp; Residency</div>
      <div class="kysm-subcard" style="background:#f0fdf4;border-color:#86efac;">
        <strong style="font-size:0.84rem;color:#166534;">☁️ Automatic Secure Document Storage (Society Google Drive → KYSM Folder)</strong>
        <div style="font-size:0.78rem;color:#334155;margin-top:3px;">
          Every photo or PDF you attach below is uploaded automatically into your flat's private subfolder inside Google Drive (<b>KYSM/${esc(d.flatNo || "Flat")}_Name_Type</b>) — works on Web, GitHub Pages, Android &amp; iOS with zero folder setup.
        </div>
      </div>

      <div class="grid grid-2">
        <div><label>Flat No.</label><input value="${esc(d.flatNo)}" disabled /></div>
        <div><label>Head of Family Name *</label><input id="kyHeadName" value="${esc(d.headName)}" required /></div>
        <div><label>Date of Birth (DOB)</label><input id="kyDob" type="date" value="${esc(d.dob)}" /></div>
        <div><label>Contact No. (10 Digits) *</label><input id="kyContact" type="tel" maxlength="10" inputmode="numeric" pattern="[0-9]{10}" oninput="enforce10Digits(this)" value="${esc(d.contactNo)}" placeholder="10-digit mobile" /><small id="kyContact_err" class="error-text" style="font-size:0.72rem;display:block;"></small></div>
        <div>
          <label>Gender</label>
          <div style="display:flex;gap:0.85rem;padding:0.45rem 0;">
            ${["Male", "Female", "Preferred not to say"].map(g => `<label style="display:inline-flex;align-items:center;gap:0.35rem;font-weight:500;"><input type="radio" name="kyGender" value="${g}" ${d.gender === g ? "checked" : ""} style="width:auto;margin:0;"/>${g}</label>`).join("")}
          </div>
        </div>
        <div><label>Occupation</label><input id="kyOccupation" value="${esc(d.occupation)}" /></div>
        <div><label>Aadhar No.</label><input id="kyAadhar" value="${esc(d.aadharNo)}" placeholder="Enter 12-digit ID" /></div>
        <div>${renderUploadWidget("headPhoto", "Head of Family Passport Photo", "image/*")}</div>
        <div style="grid-column:1 / -1;">${renderUploadWidget("headAadhar", "Copy of Head of Family Aadhar Card (Mandatory)")}</div>
      </div>

      <div class="kysm-subcard">
        <label>Correspondence / Alternate Address (Permanent Address mandatory for Tenant/Lessee)</label>
        <textarea id="kyAddress" rows="2">${esc(d.address)}</textarea>
        <div class="grid grid-4">
          <div>
            <label>PIN Code (Auto-fills City &amp; State)</label>
            <input id="kyPin" maxlength="6" inputmode="numeric" value="${esc(d.pinCode)}" oninput="onKysmPinInput(this)" placeholder="6-digit PIN" />
            <small id="kyPinHint" class="muted-text" style="font-size:0.72rem;"></small>
          </div>
          <div>
            <label>State</label>
            <select id="kyState" onchange="onKysmStateChange()">
              <option value="">-- Select State --</option>
              ${Object.keys(INDIA_STATES_CITIES).sort().map(st => `<option value="${esc(st)}" ${d.state === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
            </select>
          </div>
          <div style="grid-column:span 2;">
            <label>City</label>
            <select id="kyCity"></select>
          </div>
        </div>
      </div>

      <div class="kysm-subcard">
        <strong style="font-size:0.86rem;display:block;margin-bottom:0.5rem;">Emergency Contact Details</strong>
        <div class="grid grid-2">
          <div><label>(a) First Contact Person Name</label><input id="kyEmg1Name" value="${esc(d.emg1Name)}" /></div>
          <div><label>(a) First Contact Number (10 Digits)</label><input id="kyEmg1Phone" type="tel" maxlength="10" inputmode="numeric" pattern="[0-9]{10}" oninput="enforce10Digits(this)" value="${esc(d.emg1Phone)}" placeholder="10-digit mobile" /><small id="kyEmg1Phone_err" class="error-text" style="font-size:0.72rem;display:block;"></small></div>
          <div><label>(b) Second Contact Person Name</label><input id="kyEmg2Name" value="${esc(d.emg2Name)}" /></div>
          <div><label>(b) Second Contact Number (10 Digits)</label><input id="kyEmg2Phone" type="tel" maxlength="10" inputmode="numeric" pattern="[0-9]{10}" oninput="enforce10Digits(this)" value="${esc(d.emg2Phone)}" placeholder="10-digit mobile" /><small id="kyEmg2Phone_err" class="error-text" style="font-size:0.72rem;display:block;"></small></div>
        </div>
      </div>

      <div class="kysm-subcard">
        <label>Nature of Existence in ${esc(getSocietyBrand().siteTitle)}</label>
        <div style="display:flex;gap:1.25rem;padding:0.4rem 0 0.7rem;">
          ${["Owner", "Tenant", "Lessee"].map(t => `<label style="display:inline-flex;align-items:center;gap:0.35rem;"><input type="radio" name="kyExistence" value="${t}" ${d.existenceType === t ? "checked" : ""} onchange="STATE.kysmDraft.existenceType=this.value;document.getElementById('kyTenantDocsWrap').classList.toggle('hidden',this.value==='Owner');" style="width:auto;margin:0;"/>${t}</label>`).join("")}
        </div>
        <div id="kyTenantDocsWrap" class="${d.existenceType === "Owner" ? "hidden" : ""}">
          <div class="grid grid-2">
            <div><label>Rent / Lease Start Date</label><input id="kyRentStart" type="date" value="${esc(d.rentStart)}" /></div>
            <div><label>Rent / Lease End Date</label><input id="kyRentEnd" type="date" value="${esc(d.rentEnd)}" /></div>
            <div>${renderUploadWidget("rentAgreement", "Copy of Rent / Lease Agreement")}</div>
            <div>${renderUploadWidget("tenantAadhar", "Copy of Leaseholder Aadhar Card")}</div>
            <div style="grid-column:1 / -1;">${renderUploadWidget("tenantPV", "Copy of Police Verification")}</div>
          </div>
        </div>
        <div class="grid grid-2" style="margin-top:0.5rem;">
          <div><label>If part of Owner's family — Registered Owner Name</label><input id="kyRegOwnerName" value="${esc(d.regOwnerName)}" /></div>
          <div><label>Registered Owner Contact No. (10 Digits)</label><input id="kyRegOwnerContact" type="tel" maxlength="10" inputmode="numeric" pattern="[0-9]{10}" oninput="enforce10Digits(this)" value="${esc(d.regOwnerContact)}" placeholder="10-digit mobile" /><small id="kyRegOwnerContact_err" class="error-text" style="font-size:0.72rem;display:block;"></small></div>
        </div>
      </div>`;
  } else if (p === 2) {
    const famCount = Math.max(0, Math.min(10, Number(d.totalFamily || 0)));
    const showEnd = Math.min(famCount, 5);
    html = `
      <div class="kysm-sec-title">Page 2 of 8 — Family Details (Residing With You — Members 1 to 5)</div>
      <div class="kysm-subcard" style="background:#eff6ff;border-color:#93c5fd;">
        <label for="kyTotFam">How many family members reside with you? (0 to 10)</label>
        <input id="kyTotFam" type="number" min="0" max="10" value="${famCount}" oninput="onKysmCountChange('totalFamily',10,this)" style="max-width:220px;margin-bottom:0;" />
      </div>`;
    for (let i = 0; i < showEnd; i++) {
      const fm = d.family[i] || {};
      html += `
        <div class="kysm-subcard">
          <strong style="font-size:0.84rem;color:#92400e;">Family Member #${i + 1}</strong>
          <div class="grid grid-4" style="margin-top:0.4rem;">
            <div><label>Name</label><input id="kyFamName_${i}" value="${esc(fm.name)}" /></div>
            <div><label>Gender</label><select id="kyFamGen_${i}"><option value="">-- Select --</option>${["Male", "Female", "Preferred not to say"].map(g => `<option ${fm.gender === g ? "selected" : ""}>${g}</option>`).join("")}</select></div>
            <div><label>DOB</label><input id="kyFamDob_${i}" type="date" value="${esc(fm.dob)}" /></div>
            <div><label>Relationship</label><input id="kyFamRel_${i}" value="${esc(fm.relation)}" placeholder="Spouse / Son / Daughter..." /></div>
          </div>
          ${renderUploadWidget(`famPhoto_${i}`, `Member #${i + 1} Passport Photo`, "image/*")}
        </div>`;
    }
    if (showEnd === 0) html += `<div class="kysm-subcard"><p class="muted-text">No family members entered. Enter 1–10 above or click <b>Next →</b>.</p></div>`;
  } else if (p === 3) {
    const famCount = Math.max(0, Math.min(10, Number(d.totalFamily || 0)));
    html = `<div class="kysm-sec-title">Page 3 of 8 — Family Details (Continued — Members 6 to 10)</div>`;
    if (famCount <= 5) {
      html += `<div class="kysm-subcard"><p class="muted-text">You entered <b>${famCount}</b> family member(s) on Page 2. No additional entries needed here — click <b>Next →</b> to continue.</p></div>`;
    } else {
      for (let i = 5; i < famCount; i++) {
        const fm = d.family[i] || {};
        html += `
          <div class="kysm-subcard">
            <strong style="font-size:0.84rem;color:#92400e;">Family Member #${i + 1}</strong>
            <div class="grid grid-4" style="margin-top:0.4rem;">
              <div><label>Name</label><input id="kyFamName_${i}" value="${esc(fm.name)}" /></div>
              <div><label>Gender</label><select id="kyFamGen_${i}"><option value="">-- Select --</option>${["Male", "Female", "Preferred not to say"].map(g => `<option ${fm.gender === g ? "selected" : ""}>${g}</option>`).join("")}</select></div>
              <div><label>DOB</label><input id="kyFamDob_${i}" type="date" value="${esc(fm.dob)}" /></div>
              <div><label>Relationship</label><input id="kyFamRel_${i}" value="${esc(fm.relation)}" placeholder="Spouse / Son / Daughter..." /></div>
            </div>
            ${renderUploadWidget(`famPhoto_${i}`, `Member #${i + 1} Passport Photo`, "image/*")}
          </div>`;
      }
    }
  } else if (p === 4) {
    html = `<div class="kysm-sec-title">Page 4 of 8 — Details of Support System (Daily Outside Services) &amp; Vehicle Count</div>`;
    for (let i = 0; i < 6; i++) {
      const sp = d.support[i] || {};
      html += `
        <div class="kysm-subcard">
          <strong style="font-size:0.84rem;color:#92400e;">${i + 1}. ${KYSM_SUPPORT_SERVICES[i]}</strong>
          <div class="grid grid-2" style="margin-top:0.35rem;">
            <div><label>Name</label><input id="kySupName_${i}" value="${esc(sp.name)}" /></div>
            <div><label>Contact No. (10 Digits)</label><input id="kySupPhone_${i}" type="tel" maxlength="10" inputmode="numeric" pattern="[0-9]{10}" oninput="enforce10Digits(this)" value="${esc(sp.contactNo)}" placeholder="10-digit mobile" /><small id="kySupPhone_${i}_err" class="error-text" style="font-size:0.72rem;display:block;"></small></div>
            <div>${renderUploadWidget(`supAadhar_${i}`, `${KYSM_SUPPORT_SERVICES[i]} — Aadhar / Self-Declaration`)}</div>
            <div>${renderUploadWidget(`supPV_${i}`, `${KYSM_SUPPORT_SERVICES[i]} — Police Verification`)}</div>
          </div>
        </div>`;
    }
    html += `
      <p class="muted-text" style="font-size:0.78rem;margin-bottom:0.85rem;">*** (i) If your support system(s) do not have Aadhar, attach a self-declaration form. (ii) You take full responsibility for support system service providers entering Golden Valley Heights.</p>`;
  } else if (p === 5) {
    const showEnd = Math.min(vehCount, 7);
    html = `
      <div class="kysm-sec-title">Vehicle Details (${vehCount <= 7 ? `Showing ${showEnd} of ${vehCount}` : "Vehicles 1 to 7"})</div>
      <div class="kysm-subcard" style="background:#eff6ff;border-color:#93c5fd;">
        <label for="kyTotVehP5">Total Number of Vehicles (2-Wheeler &amp; 4-Wheeler) (0 to 9)</label>
        <input id="kyTotVehP5" type="number" min="0" max="9" value="${vehCount}" oninput="onKysmCountChange('totalVehicles',9,this)" style="max-width:220px;margin-bottom:0;" />
      </div>`;
    for (let i = 0; i < showEnd; i++) {
      const vh = d.vehicles[i] || {};
      html += `
        <div class="kysm-subcard">
          <strong style="font-size:0.84rem;color:#92400e;">Vehicle #${i + 1}</strong>
          <div class="grid grid-4" style="margin-top:0.35rem;">
            <div><label>Vehicle Model</label><input id="kyVehMod_${i}" value="${esc(vh.model)}" placeholder="e.g., Activa / Swift" /></div>
            <div><label>Type</label><select id="kyVehType_${i}"><option value="">-- Select --</option>${["Scooter", "Bike", "Car"].map(x => `<option ${vh.type === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
            <div><label>Fuel Mode</label><select id="kyVehFuel_${i}"><option value="">-- Select --</option>${["EV", "Petrol", "Diesel", "CNG"].map(x => `<option ${vh.fuel === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
            <div><label>RTO Status</label><select id="kyVehRto_${i}"><option value="">-- Select --</option>${["RTO PASS", "NON-RTO"].map(x => `<option ${vh.rtoType === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          </div>
          <label>Registration No.</label><input id="kyVehReg_${i}" value="${esc(vh.regNo)}" placeholder="e.g., RJ14 XX 1234" style="max-width:300px;" />
        </div>`;
    }
    if (showEnd === 0) html += `<div class="kysm-subcard"><p class="muted-text">No vehicles entered. Enter 1–9 above or click <b>Next →</b>.</p></div>`;
  } else if (p === 6) {
    const petCount = Math.max(0, Math.min(4, Number(d.totalPets || 0)));
    html = `<div class="kysm-sec-title">${vehCount > 7 ? "Vehicle Details (8 to 9) &amp; Pet Details" : "Pet Details"}</div>`;
    if (vehCount > 7) {
      for (let i = 7; i < vehCount; i++) {
        const vh = d.vehicles[i] || {};
        html += `
          <div class="kysm-subcard">
            <strong style="font-size:0.84rem;color:#92400e;">Vehicle #${i + 1}</strong>
            <div class="grid grid-4" style="margin-top:0.35rem;">
              <div><label>Vehicle Model</label><input id="kyVehMod_${i}" value="${esc(vh.model)}" placeholder="e.g., Activa / Swift" /></div>
              <div><label>Type</label><select id="kyVehType_${i}"><option value="">-- Select --</option>${["Scooter", "Bike", "Car"].map(x => `<option ${vh.type === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
              <div><label>Fuel Mode</label><select id="kyVehFuel_${i}"><option value="">-- Select --</option>${["EV", "Petrol", "Diesel", "CNG"].map(x => `<option ${vh.fuel === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
              <div><label>RTO Status</label><select id="kyVehRto_${i}"><option value="">-- Select --</option>${["RTO PASS", "NON-RTO"].map(x => `<option ${vh.rtoType === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
            </div>
            <label>Registration No.</label><input id="kyVehReg_${i}" value="${esc(vh.regNo)}" placeholder="e.g., RJ14 XX 1234" style="max-width:300px;" />
          </div>`;
      }
    }
    html += `
      <div class="kysm-sec-title" style="margin-top:1rem;">Pet Details</div>
      <div class="kysm-subcard" style="background:#eff6ff;border-color:#93c5fd;">
        <label for="kyTotPets">Total No. of Pet(s) (0 to 4)</label>
        <input id="kyTotPets" type="number" min="0" max="4" value="${petCount}" oninput="onKysmCountChange('totalPets',4,this)" style="max-width:220px;margin-bottom:0;" />
      </div>`;
    for (let i = 0; i < petCount; i++) {
      const pt = d.pets[i] || {};
      html += `
        <div class="kysm-subcard">
          <strong style="font-size:0.84rem;">Pet #${i + 1}</strong>
          <div class="grid grid-4" style="margin-top:0.35rem;">
            <div><label>Pet Type</label><select id="kyPetType_${i}"><option value="">-- None --</option>${["CAT", "DOG", "OTHER"].map(x => `<option ${pt.type === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
            <div><label>Breed / Specify</label><input id="kyPetBreed_${i}" value="${esc(pt.otherBreed)}" placeholder="Breed name" /></div>
            <div style="grid-column:span 2;"><label>Up-to-date on Vaccinations?</label><select id="kyPetVac_${i}"><option value="">-- Select --</option><option value="YES" ${pt.vaccinated === "YES" ? "selected" : ""}>YES</option><option value="NO" ${pt.vaccinated === "NO" ? "selected" : ""}>NO</option></select></div>
          </div>
        </div>`;
    }
    if (petCount === 0) html += `<div class="kysm-subcard"><p class="muted-text">No pets entered. Enter 1–4 above if applicable, or click <b>Next →</b>.</p></div>`;
  } else if (p === 7) {
    html = `
      <div class="kysm-sec-title">Page 7 of 8 — Resident Acceptance &amp; Civilized Conduct Pledge</div>
      <div class="kysm-subcard">
        <p style="font-weight:700;margin-bottom:0.5rem;">I, <u>${esc(d.headName || "__________")}</u>, hereby accept and acknowledge the following points:</p>
        <ul class="kysm-decl-list">
          <li>All the above-mentioned information is correct to the best of my knowledge.</li>
          <li>If I have or will have pet(s), I guarantee proper care and up-to-date vaccinations (per Ministry of Pet Animal Health &amp; Veterinary Hospital Regulations), and assume sole legal and monetary liability for any damage or harm caused.</li>
          <li>I am attaching all the documents mentioned above with this form.</li>
          <li>The Rules and Regulations booklet (Ref No. ${esc(getSocietyBrand().rulesBookletRef)}) of ${esc(getSocietyBrand().fullName)} was shared with me and my family, and we agree to adhere to it.</li>
          <li>Under government legal norms, the Society reserves the right to change, improve, and amend society rules in the interest of the Society and its members.</li>
          <li>This is a residential society, and flat occupancy shall be used strictly for residential purposes only.</li>
          <li>If I acquire or change any vehicle(s) requiring society parking, I will promptly update the Society with vehicle details.</li>
          <li>If any changes occur in the above information, I will immediately share the updated details with the society.</li>
        </ul>
        <p style="font-size:0.84rem;background:#fffbeb;padding:0.7rem;border-radius:8px;border:1px solid #fde68a;margin-bottom:0.85rem;">
          <b>Pledge:</b> I, <b>${esc(d.headName || "__________")}</b>, hereby pledge that as a civilized citizen, I, my family members, and acquaintances will behave humbly and politely and will not engage in any disorderly, chaotic, or lawless activity or communication. The Society may take legal action in case of non-compliance.
        </p>
        <label style="display:flex;align-items:center;gap:0.55rem;cursor:pointer;margin-bottom:0.85rem;">
          <input type="checkbox" id="kyDeclCheck" ${d.declAccepted ? "checked" : ""} style="width:18px;height:18px;margin:0;" />
          <span><b>I accept all terms, rules (Ref No. ${esc(getSocietyBrand().rulesBookletRef)}), and pledge above *</b></span>
        </label>
        <div class="grid grid-2">
          <div><label>Applicant Name</label><input id="kyDeclName" value="${esc(d.declName || d.headName)}" /></div>
          <div><label>Date</label><input id="kyDeclDate" type="date" value="${esc(d.declDate)}" /></div>
        </div>
        ${renderUploadWidget("applicantSign", "Upload Applicant Signature (Image)", "image/*")}
      </div>`;
  } else if (p === 8) {
    html = `
      <div class="kysm-sec-title">Page 8 of 8 — For Tenant or Lessee Only (Flat Owner Approval)</div>
      <div class="kysm-subcard">
        ${d.existenceType === "Owner" ? `<div class="badge" style="margin-bottom:0.75rem;background:#dcfce7;color:#166534;">You selected "Owner" on Page 1 — Page 8 is optional. You may click Submit Final KYSM Form now.</div>` : ""}
        <ol class="kysm-decl-list">
          <li>Yes, I, as the legal owner of Flat No. <b>${esc(d.flatNo)}</b>, acknowledge and confirm that the above information is true and accurate, that I have rented/leased the flat to the tenant/lessee after completing necessary legal verifications, and assume full responsibility for their conduct.</li>
          <li>Yes, I ensure that the tenant/lessee will not engage in any activity causing physical, emotional, or financial harm, will adhere to Rules &amp; Regulations (Ref No. ${esc(getSocietyBrand().rulesBookletRef)}), and I shall withdraw possession rights if found guilty after repeated society complaints.</li>
          <li>Yes, I affirm that in the event of any intentional or unintentional damage to society or member property, the tenant/lessee (and failing them, I as the flat owner) shall bear all repair or replacement expenses.</li>
          <li>Yes, I assure that before granting or withdrawing possession rights of my flat to a tenant/lessee, I shall obtain an official Non-Objection Certificate (NOC) from the society.</li>
        </ol>
        <div class="grid grid-4">
          <div style="grid-column:span 2;"><label>Flat Owner Name</label><input id="kyOwnerDeclName" value="${esc(d.ownerDeclName || d.regOwnerName)}" /></div>
          <div><label>Date</label><input id="kyOwnerDeclDate" type="date" value="${esc(d.ownerDeclDate)}" /></div>
          <div><label>Place</label><input id="kyOwnerDeclPlace" value="${esc(d.ownerDeclPlace || "Jaipur")}" /></div>
        </div>
        ${renderUploadWidget("ownerSign", "Upload Flat Owner Approval Signature (Image)", "image/*")}
      </div>`;
  }

  $("kysmPageContent").innerHTML = html;
  $("kysmPageContent").scrollTop = 0;
  if (p === 1) populateKysmCityDropdown(d.state, d.city);
}

async function saveKysmProgress(isFinal) {
  collectKysmCurrentPage();
  const d = STATE.kysmDraft;
  if (isFinal) {
    if (!d.headName) {
      alert("Please fill Head of Family Name on Page 1 before final submission.");
      STATE.kysmPage = 1; renderKysmPage(); return;
    }
    const pv = validateKysmPhones(true);
    if (!pv.ok) {
      alert(pv.msg);
      STATE.kysmPage = pv.page; renderKysmPage(); return;
    }
    if (!d.declAccepted) {
      alert("Please tick the Declaration acceptance checkbox on Page 7 before final submission.");
      STATE.kysmPage = 7; renderKysmPage(); return;
    }
  }
  const btn = isFinal ? $("kysmSubmitBtn") : $("kysmSaveDraftBtn");
  if (btn?.disabled) return;
  const orig = btn.textContent;
  btn.disabled = true; btn.textContent = isFinal ? "Submitting..." : "Saving Draft...";
  try {
    const res = await apiCall({
      action: "saveKysmForm",
      flatNo: d.flatNo,
      currentPage: STATE.kysmPage,
      isFinal,
      folderPath: d.folderPath || "",
      folderUrl: d.folderUrl || "",
      formData: d
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      if (isFinal) closeKysmModal();
      await refreshDashboard(true);
    }
  } finally {
    btn.disabled = false; btn.textContent = orig;
  }
}

/* ==================== HEAD & ADMIN KYSM TRACKER TAB ==================== */
function viewKysmAdmin() {
  const roster = STATE.dashData.kysmRoster || [];
  const submitted = roster.filter(r => r.status === "Submitted").length;
  const draft = roster.filter(r => r.status === "Draft").length;
  const refill = roster.filter(r => r.status === "Refill Requested").length;
  const pending = roster.filter(r => r.status === "Pending").length;

  return `
    <div class="grid grid-4" style="margin-bottom:1.25rem;">
      <div class="stat-box"><h4>Total Members &amp; Tenants</h4><p>${roster.length}</p></div>
      <div class="stat-box"><h4>KYSM Filled (Submitted)</h4><p style="color:#16a34a;">${submitted}</p></div>
      <div class="stat-box"><h4>Pending / Not Started</h4><p style="color:#dc2626;">${pending}</p></div>
      <div class="stat-box"><h4>Draft / Re-Fill Requested</h4><p style="color:#d97706;">${draft} Draft • ${refill} Re-Fill</p></div>
    </div>
    <div class="card">
      <div class="flex-between" style="margin-bottom:0.85rem;">
        <h3>📋 Know Your Society Member (KYSM) — All Members &amp; Tenants</h3>
        <span class="badge">Head &amp; Admin Verification Portal</span>
      </div>
      <div class="report-filter-bar">
        <div><label>Search Flat / Name</label><input id="kysmSearch" placeholder="Flat No., Name, Record No..." oninput="renderKysmAdminTable()" style="margin:0;" /></div>
        <div><label>Role</label><select id="kysmRoleFilter" onchange="renderKysmAdminTable()" style="margin:0;"><option value="">All</option><option value="Member">Member</option><option value="Tenant">Tenant</option></select></div>
        <div><label>Status</label><select id="kysmStatusFilter" onchange="renderKysmAdminTable()" style="margin:0;"><option value="">All</option><option value="Submitted">Filled (Submitted)</option><option value="Pending">Pending</option><option value="Draft">Draft (Partial)</option><option value="Refill Requested">Refill Requested</option></select></div>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Flat</th><th>Role</th><th>Name</th><th>Status</th><th>Updated / Record No</th><th>KYSM Drive Folder</th><th>Actions</th></tr></thead>
          <tbody id="kysmAdminTbody"></tbody>
        </table>
      </div>
    </div>`;
}

function renderKysmAdminTable() {
  const roster = STATE.dashData.kysmRoster || [];
  const q = ($("kysmSearch")?.value || "").toLowerCase().trim();
  const rf = $("kysmRoleFilter")?.value || "", sf = $("kysmStatusFilter")?.value || "";
  const list = roster.filter(r =>
    (!rf || r.role === rf) &&
    (!sf || r.status === sf) &&
    (!q || `${r.flatNo} ${r.applicantName} ${r.recordNo} ${r.status}`.toLowerCase().includes(q))
  );

  $("kysmAdminTbody").innerHTML = list.length ? list.map(r => {
    const idx = roster.indexOf(r);
    const stColor = r.status === "Submitted" ? "#dcfce7;color:#166534"
      : r.status === "Refill Requested" ? "#fef3c7;color:#92400e"
      : r.status === "Draft" ? "#dbeafe;color:#1e40af"
      : "#fee2e2;color:#991b1b";
    return `
      <tr>
        <td><b>${esc(r.flatNo)}</b></td>
        <td><span class="badge">${esc(r.role)}</span></td>
        <td>${esc(r.applicantName)}</td>
        <td><span class="badge" style="background:${stColor};">${esc(r.status === "Draft" ? `Draft (Pg ${r.currentPage}/${(r.role === "Member" || r.role === "Tenant") ? 7 : 8})` : r.status)}</span>${r.refillRemark ? `<br><small class="muted-text">${esc(r.refillRemark)}</small>` : ""}</td>
        <td><small>${esc(r.recordNo || "—")}<br>${esc(r.submittedAt || r.updatedAt || "")}</small></td>
        <td>${String(r.folderUrl || "").startsWith("http") ? `<a class="btn btn-outline" style="padding:0.24rem 0.55rem;font-size:0.74rem;text-decoration:none;" href="${esc(r.folderUrl)}" target="_blank" rel="noopener">📁 Open Drive Folder</a>` : `<small style="font-family:monospace;color:#334155;">${esc(r.folderUrl || "—")}</small>`}</td>
        <td style="white-space:nowrap;">
          ${r.formData ? `<button class="btn btn-outline" type="button" style="padding:0.28rem 0.55rem;font-size:0.75rem;" onclick="openFormattedKysmPopup(${idx})">👁️ View Form</button> <button class="btn btn-success" type="button" style="padding:0.28rem 0.55rem;font-size:0.75rem;" onclick="generateKysmPdf(${idx})">📄 PDF</button>` : `<small class="muted-text">Not filled</small>`}
          ${r.kysmId ? ` <button class="btn btn-danger" type="button" style="padding:0.28rem 0.58rem;font-size:0.76rem;" onclick="triggerKysmRefill(${idx})">🔁 Ask Re-Fill</button>` : ""}
        </td>
      </tr>`;
  }).join("") : "<tr><td colspan='7'>No matching records.</td></tr>";
}

async function triggerKysmRefill(rosterIdx) {
  const r = (STATE.dashData.kysmRoster || [])[rosterIdx];
  if (!r) return;
  const remark = prompt(`Enter reason for asking ${r.applicantName} (Flat ${r.flatNo}) to re-fill their KYSM Form:`, "Please re-verify details and upload clear copies of required documents.");
  if (remark === null) return;
  const res = await apiCall({
    action: "requestKysmRefill",
    kysmId: r.kysmId, flatNo: r.flatNo, role: r.role, applicantName: r.applicantName, remark
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== COMPACT KYSM PDF GENERATOR (ONLY FILLED SECTIONS & ROWS) ==================== */
function generateKysmPdf(rosterIdx) {
  const rec = (STATE.dashData.kysmRoster || [])[rosterIdx];
  if (!rec || !rec.formData) return alert("KYSM form data not found.");
  const d = rec.formData, files = d.files || {};
  const brand = getSocietyBrand();
  const base = window.location.href.replace(/[^/]*$/, "");
  const recNo = esc(d.recordNo || rec.recordNo || `${brand.shortCode}/KYSM/24-25/09/R1/${rec.flatNo}`);
  const chk = cond => cond ? "&#9745;" : "&#9744;";
  const imgTag = (fk, cls, fallbackText) => {
    const f = files[fk];
    if (!f) return `<div class="${cls}-ph">${fallbackText}</div>`;
    const src = f.thumbUrl || f.imgUrl || f.relPath || f.url;
    const resolved = src.startsWith("data:") || src.startsWith("http") ? src : base + src;
    return `<img class="${cls}" src="${esc(resolved)}" onerror="this.style.display='none'" alt="${esc(fallbackText)}" />`;
  };

  const pageHeader = () => buildPdfBrandHeaderHtml(brand, `<div class="rec-line">Record No.: <b>${recNo}</b></div>`);

  const pageFooter = (pg, total) => buildPdfBrandFooterHtml(
    brand,
    `${pg < total ? `<div class="pto">P.T.O.</div>` : ""}<div class="pg-no">Page: ${pg} of ${total}</div>`
  );

  const filledFam = (d.family || [])
    .map((fm, i) => ({ fm: fm || {}, i }))
    .filter(({ fm, i }) => String(fm.name || "").trim() || String(fm.relation || "").trim() || String(fm.dob || "").trim() || Boolean(files[`famPhoto_${i}`]));

  const filledSup = KYSM_SUPPORT_SERVICES
    .map((svc, i) => ({ svc, sp: (d.support || [])[i] || {}, i }))
    .filter(({ sp, i }) => String(sp.name || "").trim() || String(sp.contactNo || "").trim() || Boolean(files[`supAadhar_${i}`]) || Boolean(files[`supPV_${i}`]));

  const filledVeh = (d.vehicles || [])
    .map((vh, i) => ({ vh: vh || {}, i }))
    .filter(({ vh }) => String(vh.model || "").trim() || String(vh.regNo || "").trim() || String(vh.type || "").trim());

  const filledPets = (d.pets || [])
    .map((pt, i) => ({ pt: pt || {}, i }))
    .filter(({ pt }) => String(pt.type || "").trim() || String(pt.otherBreed || "").trim());

  const showOwnerApprovalPage = /tenant|lessee/i.test(String(d.existenceType || "")) || Boolean(String(d.ownerDeclName || "").trim()) || Boolean(files.ownerSign);

  const docKeys = [
    ["headAadhar", "Head of Family — Aadhar Card"],
    ["rentAgreement", "Rent / Lease Agreement"],
    ["tenantAadhar", "Tenant / Leaseholder — Aadhar Card"],
    ["tenantPV", "Tenant — Police Verification"],
    ...KYSM_SUPPORT_SERVICES.flatMap((svc, i) => [
      [`supAadhar_${i}`, `Support (${svc}) — Aadhar / Self-Declaration`],
      [`supPV_${i}`, `Support (${svc}) — Police Verification`]
    ])
  ].filter(([k]) => Boolean(files[k]));

  const pageBodies = [];

  pageBodies.push(`
    <div class="title-box">KNOW YOUR SOCIETY MEMBER (KYSM) FORM</div>
    <div class="p1-top">
      <div class="p1-fields">
        <div>FLAT NO.: <span class="line-val">${esc(d.flatNo)}</span></div>
        <div>Head of Family Name: <span class="line-val" style="min-width:220px;">${esc(d.headName)}</span></div>
        <div>DOB: <span class="line-val">${esc(d.dob || "—")}</span> &nbsp; Contact No.: <span class="line-val">${esc(d.contactNo || "—")}</span></div>
        <div>GENDER: ${chk(d.gender === "Male")} Male &nbsp; ${chk(d.gender === "Female")} Female &nbsp; ${chk(d.gender === "Preferred not to say")} Preferred not to say</div>
        <div>Occupation: <span class="line-val" style="min-width:200px;">${esc(d.occupation || "—")}</span></div>
        <div>Aadhar No.: <span class="line-val" style="min-width:180px;">${esc(d.aadharNo || "—")}</span> &nbsp; (${chk(Boolean(files.headAadhar))} Copy Attached)</div>
      </div>
      ${imgTag("headPhoto", "head-photo", "PHOTO")}
    </div>
    ${(d.address || d.city || d.state || d.pinCode) ? `
      <div class="sec-h">Correspondence / Alternate Address</div>
      <div style="border:1px solid #94a3b8;padding:7px;min-height:36px;margin-bottom:6px;">${esc(d.address || "—")}</div>
      <div style="margin-bottom:8px;">CITY: <span class="line-val">${esc(d.city || "—")}</span> &nbsp; STATE: <span class="line-val">${esc(d.state || "—")}</span> &nbsp; PIN CODE: <span class="line-val">${esc(d.pinCode || "—")}</span></div>
    ` : ""}
    ${(d.emg1Name || d.emg1Phone || d.emg2Name || d.emg2Phone) ? `
      <div class="sec-h">Emergency Contact Detail</div>
      <div style="line-height:1.85;margin-bottom:8px;">
        ${(d.emg1Name || d.emg1Phone) ? `<div><b>(a) First Person:</b> Name: <span class="line-val" style="min-width:180px;">${esc(d.emg1Name || "—")}</span> &nbsp; Contact No.: <span class="line-val">${esc(d.emg1Phone || "—")}</span></div>` : ""}
        ${(d.emg2Name || d.emg2Phone) ? `<div><b>(b) Second Person:</b> Name: <span class="line-val" style="min-width:180px;">${esc(d.emg2Name || "—")}</span> &nbsp; Contact No.: <span class="line-val">${esc(d.emg2Phone || "—")}</span></div>` : ""}
      </div>
    ` : ""}
    <div class="sec-h">Nature of Existence in ${esc(brand.siteTitle)}</div>
    <div style="line-height:1.8;">
      <div>${chk(d.existenceType === "Owner")} Owner &nbsp;&nbsp;&nbsp; ${chk(d.existenceType === "Tenant")} Tenant &nbsp;&nbsp;&nbsp; ${chk(d.existenceType === "Lessee")} Lessee</div>
      ${/tenant|lessee/i.test(String(d.existenceType || "")) ? `
        <div style="font-size:11px;margin-top:4px;">Tenant / Lessee Documents Attached:</div>
        <div>${chk(Boolean(files.rentAgreement))} Copy of Rent/Lease Agreement &nbsp;&nbsp; ${chk(Boolean(files.tenantAadhar))} Copy of Leaseholder AADHAR CARD &nbsp;&nbsp; ${chk(Boolean(files.tenantPV))} Copy of Police Verification</div>
        <div>Rent/Lease START DATE: <span class="line-val">${esc(d.rentStart || "—")}</span> &nbsp;&nbsp; Rent/Lease END DATE: <span class="line-val">${esc(d.rentEnd || "—")}</span></div>
      ` : ""}
      ${(d.regOwnerName || d.regOwnerContact) ? `<div style="margin-top:6px;">Registered Flat Owner Name: <span class="line-val" style="min-width:150px;">${esc(d.regOwnerName || "—")}</span> &amp; Contact No.: <span class="line-val">${esc(d.regOwnerContact || "—")}</span></div>` : ""}
    </div>`);

  let detailsSections = "";
  if (filledFam.length) {
    const fRowsHtml = filledFam.map(({ fm, i }, idx) => `
      <tr>
        <td style="text-align:center;width:45px;"><b>${idx + 1}</b></td>
        <td>${esc(fm.name || "—")}</td>
        <td style="width:155px;">${fm.gender ? esc(fm.gender) + "<br/>" : ""}DOB: <b>${esc(fm.dob || "—")}</b></td>
        <td>${esc(fm.relation || "—")}</td>
        <td style="width:95px;text-align:center;">${imgTag(`famPhoto_${i}`, "fam-photo", "PHOTO")}</td>
      </tr>`).join("");
    detailsSections += `
      <div class="sec-h">FAMILY DETAILS (${filledFam.length} Member${filledFam.length > 1 ? "s" : ""})</div>
      <table><thead><tr><th>Sr. No.</th><th>Name</th><th>Gender &amp; DOB</th><th>Relationship</th><th>Photo</th></tr></thead><tbody>${fRowsHtml}</tbody></table>`;
  }

  if (filledSup.length) {
    const sRowsHtml = filledSup.map(({ svc, sp, i }, idx) => `
      <tr>
        <td style="text-align:center;width:42px;"><b>${idx + 1}</b></td>
        <td>${esc(sp.name || "—")}</td>
        <td style="font-weight:700;">${esc(svc)}</td>
        <td>${esc(sp.contactNo || "—")}</td>
        <td>${chk(Boolean(files[`supAadhar_${i}`]))} Aadhar / Decl. &nbsp; ${chk(Boolean(files[`supPV_${i}`]))} Police Verification</td>
      </tr>`).join("");
    detailsSections += `
      <div class="sec-h">SUPPORT SYSTEM DETAILS (${filledSup.length})</div>
      <table><thead><tr><th>Sr. No.</th><th>Name</th><th>Service</th><th>Contact No.</th><th>Attached Documents</th></tr></thead><tbody>${sRowsHtml}</tbody></table>`;
  }

  if (filledVeh.length) {
    const vRowsHtml = filledVeh.map(({ vh }, idx) => `
      <tr>
        <td style="text-align:center;width:45px;"><b>${idx + 1}</b></td>
        <td>${esc(vh.model || "—")}</td>
        <td>${esc(vh.type || "—")}</td>
        <td>${esc(vh.fuel || "—")}</td>
        <td>${esc(vh.rtoType || "—")} ${vh.regNo ? `• No: <b>${esc(vh.regNo)}</b>` : ""}</td>
      </tr>`).join("");
    detailsSections += `
      <div class="sec-h">VEHICLE DETAILS (${filledVeh.length} Vehicle${filledVeh.length > 1 ? "s" : ""})</div>
      <table><thead><tr><th>Sr. No.</th><th>Vehicle Model</th><th>Type</th><th>Fuel Mode</th><th>RTO &amp; Registration No.</th></tr></thead><tbody>${vRowsHtml}</tbody></table>`;
  }

  if (filledPets.length) {
    const pRowsHtml = filledPets.map(({ pt }, idx) => `
      <tr>
        <td style="text-align:center;width:45px;"><b>${idx + 1}</b></td>
        <td>${esc(pt.type || "—")} ${pt.otherBreed ? `(${esc(pt.otherBreed)})` : ""}</td>
        <td style="width:140px;">${esc(pt.vaccinated || "—")}</td>
      </tr>`).join("");
    detailsSections += `
      <div class="sec-h">PET DETAILS (${filledPets.length} Pet${filledPets.length > 1 ? "s" : ""})</div>
      <table><thead><tr><th>Sr. No.</th><th>Breed / Type of Pet</th><th>Vaccinated?</th></tr></thead><tbody>${pRowsHtml}</tbody></table>`;
  }

  if (detailsSections) {
    pageBodies.push(detailsSections);
  }

  pageBodies.push(`
    <div class="sec-h">DECLARATION &amp; PLEDGE</div>
    <p style="margin-bottom:6px;">I, <span class="line-val" style="min-width:190px;">${esc(d.declName || d.headName)}</span>, hereby accept and acknowledge the following points:</p>
    <ul class="terms">
      <li>All the above-mentioned information is correct to the best of my knowledge.</li>
      <li>If I have or will have a pet(s) in the future, I guarantee proper care and up-to-date vaccinations (as per the Ministry of Pet Animal Health and Veterinary Hospital Regulations) and accept sole legal and monetary liability for any damage or harm caused.</li>
      <li>I am attaching all the documents mentioned above with this form.</li>
      <li>The Rules and Regulations booklet (Ref No. ${esc(brand.rulesBookletRef)}) of ${esc(brand.fullName)} was shared with me and my family members, and we agree to adhere to it.</li>
      <li>Under government legal norms, ${esc(brand.fullName)} reserves the right to change, improve, and amend society rules in the interest of the Society and its members.</li>
      <li>This is a residential society, and the occupancy of flats shall be used strictly for residential purposes only.</li>
      <li>If I acquire any new vehicle(s) or change current vehicle(s) requiring society parking, I will update the Society with vehicle details.</li>
      <li>If any changes occur in the aforementioned information, I will immediately share the updated information with the society.</li>
    </ul>
    <p style="margin:10px 0;line-height:1.55;">I, <span class="line-val" style="min-width:180px;">${esc(d.declName || d.headName)}</span>, hereby pledge that, as a civilized citizen, I, my family members, and acquaintances will behave humbly and politely. We will not engage in any disorderly, chaotic, or lawless activity or communication. The Society may take legal action in the event of non-compliance.</p>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px;">
      <div style="line-height:1.9;">Date: <span class="line-val">${esc(d.declDate)}</span><br/>Flat No.: <span class="line-val">${esc(d.flatNo)}</span><br/><small>Place: ${esc(d.declPlace)}</small></div>
      <div style="text-align:center;">${imgTag("applicantSign", "sig-img", "Signature")}<br/><b>Signature</b><br/>Name: <span class="line-val">${esc(d.declName || d.headName)}</span></div>
    </div>`);

  if (showOwnerApprovalPage) {
    pageBodies.push(`
      <div class="sec-h">FOR TENANT OR LESSEE ONLY — FLAT OWNER APPROVAL</div>
      <ol class="terms" style="margin-top:8px;">
        <li>Yes, I, <span class="line-val">${esc(d.ownerDeclName || d.regOwnerName || "—")}</span>, as the legal owner of Flat No. <span class="line-val">${esc(d.flatNo)}</span>, acknowledge and confirm that the above information is true and accurate. I affirm that I have rented/leased the flat after necessary legal verifications and assume full responsibility for the conduct of the tenant/lessee.</li>
        <li>Yes, I ensure the tenant/lessee will not cause physical, emotional, or financial harm, will follow Rules &amp; Regulations (Ref No. ${esc(brand.rulesBookletRef)}), and I shall withdraw possession rights if found guilty after repeated complaints.</li>
        <li>Yes, I affirm that for any intentional or unintentional damage to society or member property, the tenant/lessee (and failing them, I as flat owner) shall bear all repair or replacement expenses.</li>
        <li>Yes, I assure that before granting or withdrawing possession rights of my flat, I shall obtain an official Non-Objection Certificate (NOC) from the society.</li>
      </ol>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;">
        <div style="line-height:1.9;">Date: <span class="line-val">${esc(d.ownerDeclDate || "—")}</span><br/>Place: <span class="line-val">${esc(d.ownerDeclPlace || "Jaipur")}</span></div>
        <div style="text-align:center;">${imgTag("ownerSign", "sig-img", "Owner Signature")}<br/><b>Owner Signature</b><br/>Owner Name: <span class="line-val">${esc(d.ownerDeclName || d.regOwnerName || "—")}</span></div>
      </div>`);
  }

  if (docKeys.length) {
    pageBodies.push(`
      <div class="sec-h">ATTACHED DOCUMENTS ANNEXURE (${docKeys.length} Document${docKeys.length > 1 ? "s" : ""})</div>
      <div class="annex-grid">
        ${docKeys.map(([k, lbl]) => {
          const f = files[k];
          const src = (f.thumbUrl || f.imgUrl || f.relPath || f.url || "");
          const resolved = src.startsWith("data:") || src.startsWith("http") ? src : base + src;
          return `<div class="annex-card">
            <div class="annex-lbl">${esc(lbl)}</div>
            ${f.isImage ? `<img src="${esc(resolved)}" onerror="this.style.display='none'" />` : `<div class="pdf-badge">📄 PDF Document Attached: ${esc(f.savedName || f.name)}</div>`}
            <div style="font-size:10px;margin-top:4px;word-break:break-all;">${String(f.url || "").startsWith("http") ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.url)}</a>` : esc(f.relPath || f.url)}</div>
          </div>`;
        }).join("")}
      </div>`);
  }

  const totalPages = pageBodies.length;
  const pagesHtml = pageBodies.map((bodyHtml, idx) => `
    <div class="page"><div>
      ${pageHeader()}
      ${bodyHtml}
    </div>${pageFooter(idx + 1, totalPages)}</div>`).join("");

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>KYSM Form — Flat ${esc(d.flatNo)}</title>
  <style>
    @page{size:A4 portrait;margin:8mm}
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Segoe UI',Arial,sans-serif;color:#111;background:#e2e8f0;font-size:12px}
    .page{width:210mm;min-height:280mm;margin:10px auto;background:#fff;padding:10mm 12mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always;box-shadow:0 4px 18px rgba(0,0,0,.15)}
    .p-hdr{border-bottom:2.5px solid #111;padding-bottom:6px;margin-bottom:8px;text-align:center}
    .h-ban{max-height:74px;max-width:100%;object-fit:contain}
    .rec-line{text-align:right;font-size:11px;margin-top:4px}
    .title-box{text-align:center;font-size:15px;font-weight:800;text-decoration:underline;margin:6px 0 10px}
    .sec-h{font-size:12.5px;font-weight:800;background:#f1f5f9;border-left:4px solid #b45309;padding:5px 8px;margin:8px 0 6px}
    .p1-top{display:flex;justify-content:space-between;gap:12px}
    .p1-fields{flex:1;line-height:1.85}
    .head-photo,.head-photo-ph{width:110px;height:132px;border:1.5px solid #111;object-fit:cover;display:flex;align-items:center;justify-content:center;font-weight:700;color:#64748b;flex-shrink:0}
    .fam-photo,.fam-photo-ph{width:76px;height:86px;border:1px solid #334155;object-fit:cover;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:10px;color:#64748b}
    .sig-img,.sig-img-ph{max-width:170px;max-height:56px;object-fit:contain;border-bottom:1.5px solid #111;display:inline-flex;align-items:center;justify-content:center;min-width:140px;min-height:38px;font-size:10px;color:#64748b}
    table{width:100%;border-collapse:collapse;margin:5px 0;font-size:11.5px}
    th,td{border:1px solid #334155;padding:5px 7px;vertical-align:middle;text-align:left}
    th{background:#f8fafc;font-weight:700;text-align:center}
    .line-val{border-bottom:1px solid #475569;padding:0 6px;font-weight:700;display:inline-block;min-width:85px}
    .terms{padding-left:18px;line-height:1.52;font-size:11.2px}
    .terms li{margin-bottom:5px}
    .p-ftr{border-top:2px solid #111;padding-top:5px;margin-top:8px;text-align:center}
    .f-ban{max-height:58px;max-width:100%;object-fit:contain}
    .pto{text-align:right;font-weight:700;font-size:10.5px;margin-bottom:2px}
    .pg-no{text-align:right;font-size:10.5px;font-weight:700;margin-top:2px}
    .annex-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
    .annex-card{border:1px solid #94a3b8;border-radius:6px;padding:7px;text-align:center}
    .annex-lbl{font-weight:700;font-size:11px;margin-bottom:5px;background:#f8fafc;padding:3px}
    .annex-card img{max-width:100%;max-height:210px;object-fit:contain}
    .pdf-badge{background:#fef3c7;border:1px solid #f59e0b;padding:12px 6px;border-radius:6px;font-weight:700;font-size:11px}
    @media print{body{background:#fff}.page{margin:0;box-shadow:none;width:100%;min-height:276mm}}
  </style></head><body>
  ${pagesHtml}
  </body></html>`;

  openDocPreviewModal(html, `${brand.shortCode}_KYSM_Flat_${d.flatNo || rec.flatNo || ""}`);
}

/* ==================== ELEVATED ADMIN — ALL GOOGLE SHEETS EXPLORER ==================== */
function colIndexToLetter(idx) {
  let n = idx + 1, s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function viewAllSheetsViewer() {
  return `
    <div class="card">
      <div class="flex-between">
        <div>
          <h3>🗂️ Attached Google Spreadsheet — Complete Live Data Viewer</h3>
          <p id="rawSheetsMeta" class="muted-text">Loading all worksheets, columns, and rows from Google Sheets...</p>
        </div>
        <div class="action-group">
          <button class="btn btn-outline" type="button" id="reloadSheetsBtn" onclick="loadAllSheetsRaw(true)">🔄 Reload Live Sheets</button>
          <button class="btn btn-success" type="button" onclick="exportRawSheetsExcel(false)">📥 Export Selected (.xlsx)</button>
          <button class="btn" type="button" onclick="exportRawSheetsExcel(true)">📚 Export All Sheets (.xlsx)</button>
        </div>
      </div>

      <div id="rawSheetPills" class="raw-sheet-pills">
        <span class="muted-text">Fetching worksheet tabs...</span>
      </div>

      <div class="report-filter-bar" style="margin-bottom:0.85rem;">
        <div style="grid-column:span 2;">
          <label for="rawSheetSearch">Search Across All Columns &amp; Rows</label>
          <input id="rawSheetSearch" placeholder="Type any value, flat no., name, ID, date, or keyword..." oninput="renderAllSheetsGrid()" style="margin:0;" />
        </div>
        <div>
          <label for="rawSheetShowEmpty">Empty Trailing Columns</label>
          <select id="rawSheetShowEmpty" onchange="renderAllSheetsGrid()" style="margin:0;">
            <option value="all">Show All Used Columns (1 to Last Col)</option>
            <option value="nonempty">Hide Completely Blank Columns</option>
          </select>
        </div>
      </div>

      <div id="rawSheetGridContainer">
        <div style="text-align:center;padding:2.5rem;color:#64748b;"><strong>⏳ Reading all tabs from the attached Google Sheet...</strong></div>
      </div>
    </div>`;
}

async function loadAllSheetsRaw(force = false) {
  const btn = $("reloadSheetsBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Loading..."; }
  const box = $("rawSheetGridContainer");
  if (force && box) {
    box.innerHTML = `<div style="text-align:center;padding:2.5rem;color:#64748b;"><strong>⏳ Reloading all spreadsheets from Google Sheets...</strong></div>`;
  }
  try {
    const res = await apiCall({ action: "getAllSheetsRaw" });
    if (!res.ok) {
      if (box) box.innerHTML = `<p class="error-text" style="padding:1rem;">⚠️ ${esc(res.error || "Unable to load Google Sheets.")}</p>`;
      return;
    }
    STATE.allSheetsData = res;
    if (!STATE.selectedSheetName || (STATE.selectedSheetName !== "__ALL__" && !(res.sheets || []).some(s => s.name === STATE.selectedSheetName))) {
      STATE.selectedSheetName = res.sheets?.[0]?.name || "__ALL__";
    }
    renderAllSheetsGrid();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "🔄 Reload Live Sheets"; }
  }
}

function selectRawSheetTab(idx) {
  const sheets = STATE.allSheetsData?.sheets || [];
  STATE.selectedSheetName = idx === -1 ? "__ALL__" : (sheets[idx]?.name || "__ALL__");
  renderAllSheetsGrid();
}

function buildSingleRawSheetHtml(sh, shIdx, query, hideBlankCols) {
  const rows = sh.rows || [];
  const totalCols = sh.colCount || (rows[0]?.length || 0);
  if (!rows.length || !totalCols) {
    return `
      <div class="card" style="margin-bottom:1rem;border:1px solid #e2e8f0;">
        <div class="flex-between">
          <h4>📄 ${esc(sh.name)} ${sh.isHidden ? `<span class="badge">Hidden Sheet</span>` : ""}</h4>
          <span class="badge">0 Rows × 0 Columns</span>
        </div>
        <p class="muted-text" style="margin-top:0.5rem;">This worksheet is currently empty.</p>
      </div>`;
  }

  let colIndices = Array.from({ length: totalCols }, (_, i) => i);
  if (hideBlankCols) {
    colIndices = colIndices.filter(ci => rows.some(r => String(r[ci] ?? "").trim() !== ""));
  }

  const headerRow = rows[0] || [];
  const bodyRows = [];
  for (let rIdx = 1; rIdx < rows.length; rIdx++) {
    const r = rows[rIdx];
    if (query) {
      const joined = colIndices.map(ci => String(r[ci] ?? "")).join(" ").toLowerCase();
      if (!joined.includes(query)) continue;
    }
    bodyRows.push({ sheetRowNum: rIdx + 1, cells: r });
  }

  const thead = `<tr>
    <th class="row-num-col">#</th>
    ${colIndices.map(ci => `<th><span class="raw-col-letter">Col ${colIndexToLetter(ci)}</span>${esc(headerRow[ci] || "(Blank Header)")}</th>`).join("")}
  </tr>`;

  const tbody = bodyRows.length ? bodyRows.map(({ sheetRowNum, cells }) => {
    const tds = colIndices.map(ci => {
      const rawVal = String(cells[ci] ?? "");
      if (rawVal.length > 140) {
        const preview = esc(rawVal.slice(0, 125)) + "…";
        return `<td>${preview}<br><button type="button" class="raw-cell-expand-btn" onclick="openCellViewer(${shIdx}, ${sheetRowNum}, ${ci})">View Full (${rawVal.length.toLocaleString()} chars)</button></td>`;
      }
      return `<td>${esc(rawVal)}</td>`;
    }).join("");
    return `<tr><td class="row-num-col">${sheetRowNum}</td>${tds}</tr>`;
  }).join("") : `<tr><td colspan="${colIndices.length + 1}" style="text-align:center;color:#64748b;padding:1rem;">${query ? "No rows match your search filter." : "Only header row exists in this sheet."}</td></tr>`;

  return `
    <div style="margin-bottom:1.25rem;">
      <div class="flex-between" style="margin-bottom:0.45rem;">
        <h4 style="color:#0f172a;">📄 ${esc(sh.name)} ${sh.isHidden ? `<span class="badge" style="background:#fee2e2;color:#991b1b;">Hidden Sheet</span>` : ""}</h4>
        <span class="badge" style="background:#dbeafe;color:#1e40af;">Showing ${bodyRows.length} of ${Math.max(0, rows.length - 1)} Data Rows • ${colIndices.length} Columns (Total Grid: ${sh.rowCount}×${sh.colCount})</span>
      </div>
      <div class="raw-sheet-scroll">
        <table class="raw-sheet-table">
          <thead>${thead}</thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
    </div>`;
}

function renderAllSheetsGrid() {
  const data = STATE.allSheetsData;
  if (!data || !data.sheets) return;

  const sheets = data.sheets;
  const totalRows = sheets.reduce((s, sh) => s + Number(sh.rowCount || 0), 0);
  const metaEl = $("rawSheetsMeta");
  if (metaEl) {
    const ts = data.fetchedAt ? new Date(data.fetchedAt).toLocaleString("en-IN") : "";
    metaEl.innerHTML = `Workbook: <b>${esc(data.spreadsheetName || "Society Database")}</b> • <b>${sheets.length}</b> Tabs • <b>${totalRows.toLocaleString("en-IN")}</b> Total Rows • Last Synced: ${esc(ts)}`;
  }

  const pillsEl = $("rawSheetPills");
  if (pillsEl) {
    pillsEl.innerHTML =
      `<button type="button" class="raw-sheet-pill ${STATE.selectedSheetName === "__ALL__" ? "active" : ""}" onclick="selectRawSheetTab(-1)">📚 All ${sheets.length} Sheets Together</button>` +
      sheets.map((sh, idx) =>
        `<button type="button" class="raw-sheet-pill ${STATE.selectedSheetName === sh.name ? "active" : ""}" onclick="selectRawSheetTab(${idx})">${esc(sh.name)} (${sh.rowCount}×${sh.colCount})${sh.isHidden ? " 🔒" : ""}</button>`
      ).join("");
  }

  const q = ($("rawSheetSearch")?.value || "").trim().toLowerCase();
  const hideBlankCols = ($("rawSheetShowEmpty")?.value || "all") === "nonempty";
  const indexedTargets = sheets
    .map((sh, idx) => ({ sh, idx }))
    .filter(({ sh }) => STATE.selectedSheetName === "__ALL__" || sh.name === STATE.selectedSheetName);

  const box = $("rawSheetGridContainer");
  if (box) {
    box.innerHTML = indexedTargets.map(({ sh, idx }) => buildSingleRawSheetHtml(sh, idx, q, hideBlankCols)).join("") || `<p class="muted-text">No sheets available.</p>`;
  }
}

function openCellViewer(shIdx, sheetRowNum, colIdx) {
  const sh = (STATE.allSheetsData?.sheets || [])[shIdx];
  if (!sh) return;
  const val = sh.rows?.[sheetRowNum - 1]?.[colIdx] ?? "";
  const colHeader = sh.rows?.[0]?.[colIdx] || `Column ${colIndexToLetter(colIdx)}`;
  $("cellViewerTitle").textContent = `${sh.name} — Cell ${colIndexToLetter(colIdx)}${sheetRowNum}`;
  $("cellViewerSub").textContent = `Header: ${colHeader} • Length: ${String(val).length.toLocaleString()} characters`;
  $("cellViewerText").textContent = String(val);
  $("cellViewerModal").classList.remove("hidden");
}

function closeCellViewer() {
  $("cellViewerModal")?.classList.add("hidden");
}

async function copyCellViewerText() {
  const txt = $("cellViewerText")?.textContent || "";
  try {
    await navigator.clipboard.writeText(txt);
    alert("Full cell content copied to clipboard!");
  } catch (e) {
    alert("Could not copy automatically — please select and copy from the box.");
  }
}

function exportRawSheetsExcel(exportAll) {
  const data = STATE.allSheetsData;
  if (!data || !data.sheets?.length) return alert("Sheets are still loading.");
  if (typeof XLSX === "undefined") return alert("Excel library not loaded yet.");

  const list = (exportAll || STATE.selectedSheetName === "__ALL__")
    ? data.sheets
    : data.sheets.filter(s => s.name === STATE.selectedSheetName);
  if (!list.length) return alert("No sheet selected.");

  const wb = XLSX.utils.book_new();
  const usedNames = new Set();
  list.forEach((sh, idx) => {
    const safeRows = (sh.rows && sh.rows.length)
      ? sh.rows.map(r => r.map(v => sanitizeExcelCell(String(v ?? "").slice(0, 32000))))
      : [["(Empty Sheet)"]];
    let tabName = String(sh.name || `Sheet_${idx + 1}`).replace(/[\/*?:[\]]/g, "_").slice(0, 31) || `Sheet_${idx + 1}`;
    while (usedNames.has(tabName)) tabName = tabName.slice(0, 28) + "_" + idx;
    usedNames.add(tabName);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(safeRows), tabName);
  });

  const baseName = exportAll || STATE.selectedSheetName === "__ALL__"
    ? "GVH_Complete_Google_Sheets_Backup"
    : `GVH_Sheet_${STATE.selectedSheetName.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  saveExcelWorkbook(wb, `${baseName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}


/* ==================== MOBILE APP (PWA + CAPACITOR) & PUSH NOTIFICATIONS ==================== */

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  DEFERRED_PWA_PROMPT = e;
  const btn = $("installAppBtn");
  if (btn) {
    btn.classList.remove("hidden");
    const isMob = /android|iphone|ipad|ipod/i.test(navigator.userAgent || "");
    btn.textContent = isMob ? "📲 Install App" : "💻 Install Desktop App";
  }
});

window.addEventListener("appinstalled", () => {
  DEFERRED_PWA_PROMPT = null;
  $("installAppBtn")?.classList.add("hidden");
  showLiveFlashToast("✅ App Installed", "Dixit Society App has been added to your device.");
});

async function installDesktopWebApp() {
  if (DEFERRED_PWA_PROMPT) {
    try {
      DEFERRED_PWA_PROMPT.prompt();
      const choice = await DEFERRED_PWA_PROMPT.userChoice;
      DEFERRED_PWA_PROMPT = null;
      if (choice && choice.outcome === "accepted") {
        $("installAppBtn")?.classList.add("hidden");
        closeIosInstallModal();
      }
      return;
    } catch (e) {}
  }
  alert(
    "Install Dixit Society App on Windows / Laptop:\n\n" +
    "• Google Chrome: Click the Install icon (⊕) on the right side of the address bar, or open Menu (⋮) → Cast, save, and share → Install page as app... → Install.\n\n" +
    "• Microsoft Edge: Open Menu (⋯) → Apps → Install this site as an app → Install.\n\n" +
    "Tip: You can also click 'Desktop Shortcut (.url)' to download a clickable Windows shortcut file."
  );
}

function downloadWindowsDesktopShortcut() {
  const portalUrl = "https://socities.github.io/web/";
  const urlFileContent = `[InternetShortcut]\r\nURL=${portalUrl}\r\nIconIndex=0\r\n`;
  const blob = new Blob([urlFileContent], { type: "application/internet-shortcut" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Dixit-Society-App.url";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

async function triggerPwaInstall() {
  const ua = navigator.userAgent || "";
  const isAndroid = /android/i.test(ua);
  const isIos = /iphone|ipad|ipod/i.test(ua);
  if (isAndroid && ANDROID_APK_DOWNLOAD_URL && !isInsideNativeAndroidApp()) {
    window.open(ANDROID_APK_DOWNLOAD_URL, "_blank", "noopener");
    return;
  }
  if (isIos) {
    if (IOS_APP_DOWNLOAD_URL) { window.open(IOS_APP_DOWNLOAD_URL, "_blank", "noopener"); return; }
    openIosInstallModal();
    return;
  }
  if (DEFERRED_PWA_PROMPT) {
    await installDesktopWebApp();
    return;
  }
  openIosInstallModal();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) return;
    if (sessionStorage.getItem("gvh_sw_reloaded_v52")) return;
    sessionStorage.setItem("gvh_sw_reloaded_v52", "1");
    window.location.reload();
  });
  navigator.serviceWorker.register("sw.js?v=20261217v52", { updateViaCache: "none" })
    .then(reg => { try { reg.update(); } catch (e) {} })
    .catch(() => {});
}

async function tryAutoSyncNativePush() {
  if (isInsideNativeAndroidApp()) {
    await enableMobilePushNotifications(true);
    return;
  }
  if (window.Capacitor?.Plugins?.PushNotifications) {
    await enableMobilePushNotifications(true);
    return;
  }
  if (typeof Notification !== "undefined" && Notification.permission === "granted" && FIREBASE_WEB_CONFIG.apiKey) {
    await enableMobilePushNotifications(true);
  }
}

async function enableMobilePushNotifications(silent = false) {
  const btn = $("enablePushBtn");

  // 0. Native GVH Android App Bridge (Full Locked-Screen Ringing)
  if (isInsideNativeAndroidApp()) {
    try {
      syncSessionToNativeAndroidApp();
      const nativeTok = String((window.GvhAndroid.getFcmToken ? window.GvhAndroid.getFcmToken() : "") || PENDING_NATIVE_FCM_TOKEN || "").trim();
      if (nativeTok && nativeTok.length >= 20) {
        const res = await apiCall({ action: "registerPushDevice", fcmToken: nativeTok, platform: "android-native" });
        if (res.ok && btn) { btn.textContent = "✓ Lock-Screen Ring ON"; }
        if (!silent) alert(res.ok ? "Locked-screen Gate Ringing & Mobile Alerts are ACTIVE on this Android app!" : res.error);
        return;
      }
      if (window.GvhAndroid.requestNotificationPermission) window.GvhAndroid.requestNotificationPermission();
      if (!silent) alert("Fetching native push token... Please tap Enable Mobile Alerts again in 3 seconds.");
      return;
    } catch (e) {
      if (!silent) alert("Android App Push Error: " + e.message);
      return;
    }
  }

  // 1. Native Android / iOS App via Capacitor Push Notifications Plugin
  if (window.Capacitor?.Plugins?.PushNotifications) {
    try {
      const Push = window.Capacitor.Plugins.PushNotifications;
      const perm = await Push.requestPermissions();
      if (perm.receive !== "granted") {
        if (!silent) alert("Notification permission was denied in device settings.");
        return;
      }
      await Push.register();
      Push.addListener("registration", async tokenObj => {
        const platform = window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : "MobileApp";
        const res = await apiCall({ action: "registerPushDevice", fcmToken: tokenObj.value, platform });
        if (res.ok && btn) { btn.textContent = "✓ Mobile Alerts ON"; btn.disabled = true; }
        if (!silent) alert(res.ok ? res.message : res.error);
      });
      Push.addListener("pushNotificationReceived", notif => {
        showLiveFlashToast(notif.title || "Society Alert", notif.body || "");
      });
      return;
    } catch (e) {
      if (!silent) alert("Native Push Error: " + e.message);
      return;
    }
  }

  // 2. Web / Android PWA / iOS Safari (16.4+ Home Screen PWA) via Firebase Cloud Messaging
  if (typeof Notification === "undefined") {
    if (!silent) alert("On iPhone/iPad, tap Share (⬆️) → Add to Home Screen first, then open the installed app to enable lock-screen notifications.");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    if (!silent) alert("Please allow notifications in your browser settings to receive Society Alerts.");
    return;
  }

  if (!FIREBASE_WEB_CONFIG.apiKey || !FIREBASE_VAPID_KEY || typeof firebase === "undefined") {
    if (btn) btn.textContent = "✓ Browser Alerts ON";
    if (!silent) alert("Browser alert permission granted! To enable background lock-screen push on closed phones, add your Firebase Web Config & VAPID Key in app.js (see MOBILE_SECURITY_SETUP_GUIDE.md).");
    return;
  }

  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_WEB_CONFIG);
    const messaging = firebase.messaging();
    const swReg = await navigator.serviceWorker.register("sw.js?v=20261217v52", { updateViaCache: "none" });
    const fcmToken = await messaging.getToken({ vapidKey: FIREBASE_VAPID_KEY, serviceWorkerRegistration: swReg });
    if (!fcmToken) {
      if (!silent) alert("Could not obtain push token from Firebase.");
      return;
    }
    const platform = /iphone|ipad|ipod/i.test(navigator.userAgent) ? "iOS-PWA" : /android/i.test(navigator.userAgent) ? "Android-PWA" : "Web";
    const res = await apiCall({ action: "registerPushDevice", fcmToken, platform });
    if (res.ok && btn) { btn.textContent = "✓ Mobile Alerts ON"; }
    if (!silent) alert(res.ok ? res.message : res.error);

    messaging.onMessage(payload => {
      const n = payload.notification || {};
      const d = payload.data || {};
      const title = n.title || d.title || getSocietyBrand().siteTitle;
      const body = n.body || d.body || "";
      showLiveFlashToast(title, body);
      handleIncomingPushData(d);
    });
  } catch (err) {
    if (!silent) alert("Push registration error: " + err.message);
  }
}

async function publishMaintenancePendencyNotification(flatNo = "ALL", btnEl = null) {
  const isAll = String(flatNo || "ALL").toUpperCase() === "ALL";
  const pendingCount = (STATE.dashData?.accounts?.pendingList || []).length;
  const promptTitle = isAll
    ? `Publish Maintenance Pendency mobile notification to ALL ${pendingCount} pending flat(s)?\n\nAdd optional short note (or leave default):`
    : `Send Maintenance Pendency mobile notification to Flat ${flatNo}?\n\nAdd optional short note (or leave default):`;
  const customMessage = prompt(promptTitle, "Please clear your pending society maintenance and download your receipt.");
  if (customMessage === null) return;

  const orig = btnEl ? btnEl.textContent : "";
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Publishing..."; }
  try {
    const res = await apiCall({
      action: "publishPendencyAlert",
      flatNo: isAll ? "ALL" : flatNo,
      customMessage: customMessage.trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
  }
}

function getLastSeenNotifKey() {
  return "gvh_last_seen_notif_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");
}

function getClearedNotifKey() {
  return "gvh_notif_cleared_at_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");
}

function getClearedNotifIdsKey() {
  return "gvh_notif_cleared_ids_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");
}

function getVisibleNotifications() {
  const raw = STATE.dashData?.myNotifications || [];
  const clearedAt = localStorage.getItem(getClearedNotifKey()) || "";
  let clearedIds = new Set();
  try { clearedIds = new Set(JSON.parse(localStorage.getItem(getClearedNotifIdsKey()) || "[]")); } catch (e) {}

  let list = raw.filter(n => {
    if (n.notifId && clearedIds.has(String(n.notifId))) return false;
    if (clearedAt && n.createdAt && String(n.createdAt) <= clearedAt) return false;
    return true;
  });

  const isRes = STATE.user?.role === "Member" || STATE.user?.role === "Tenant";
  if (!isRes) return list;
  const mp = STATE.dashData?.accounts?.myPendency;
  const hasDue = Boolean(mp && mp.hasPendency && Number(mp.flatPendingTotal || 0) > 0);
  if (hasDue) return list;
  return list.filter(n => String(n.type || "").trim().toUpperCase() !== "PENDENCY");
}

function clearAllPortalNotifications() {
  const raw = STATE.dashData?.myNotifications || [];
  const newestIso = raw.length && raw[0].createdAt ? String(raw[0].createdAt) : new Date().toISOString();
  const nowIso = new Date().toISOString();
  const cutIso = newestIso > nowIso ? newestIso : nowIso;
  try {
    localStorage.setItem(getClearedNotifKey(), cutIso);
    localStorage.setItem(getLastSeenNotifKey(), cutIso);
    let ids = [];
    try { ids = JSON.parse(localStorage.getItem(getClearedNotifIdsKey()) || "[]"); } catch (e) {}
    const set = new Set(ids);
    raw.forEach(n => { if (n.notifId) set.add(String(n.notifId)); });
    localStorage.setItem(getClearedNotifIdsKey(), JSON.stringify([...set].slice(-200)));
  } catch (e) {}
  updateNotifBellUI(false);
  if ($("notifListContainer")) {
    $("notifListContainer").innerHTML = `<p class="muted-text" style="text-align:center;padding:1.6rem;">✅ All past notifications cleared! Only brand-new alerts will appear here.</p>`;
  }
  if ($("notifModalSub")) $("notifModalSub").textContent = "0 Alerts • All past notifications cleared";
}

function updateNotifBellUI(flashIfNew = false) {
  const list = getVisibleNotifications();
  const lastSeen = localStorage.getItem(getLastSeenNotifKey()) || "";
  const unread = lastSeen ? list.filter(n => n.createdAt > lastSeen) : list.slice(0, 5);

  const badge = $("notifBadgeCount");
  if (badge) {
    if (unread.length > 0) {
      badge.textContent = unread.length > 9 ? "9+" : String(unread.length);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  if (flashIfNew && unread.length > 0) {
    const newest = unread[0];
    const lastFlashed = sessionStorage.getItem("gvh_last_flashed_ntf") || "";
    if (newest.notifId && newest.notifId !== lastFlashed) {
      sessionStorage.setItem("gvh_last_flashed_ntf", newest.notifId);
      showLiveFlashToast(newest.title, newest.body);
      if (newest.type === "PENDENCY" && (STATE.user?.role === "Member" || STATE.user?.role === "Tenant")) {
        const mp = STATE.dashData?.accounts?.myPendency;
        if (mp && Number(mp.flatPendingTotal || 0) > 0) showPendencyLoginPopup(mp);
      }
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
        try { new Notification(newest.title, { body: newest.body }); } catch (e) {}
      }
    }
  }
}

function showLiveFlashToast(title, body) {
  const el = $("liveFlashToast");
  if (!el) return;
  el.innerHTML = `<div class="toast-title">${esc(title)}</div><div class="toast-body">${esc(body)}</div>`;
  el.classList.remove("hidden");
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add("hidden"), 7000);
}

function openNotifDrawer() {
  const list = getVisibleNotifications();
  const pm = STATE.dashData?.pushMeta || {};
  $("notifModalSub").textContent = `${list.length} Recent Alert(s) • Push Service: ${pm.fcmConfigured ? "FCM Live (" + (pm.activeDevices || 0) + " devices)" : "In-App Active"}`;

  $("notifListContainer").innerHTML = list.length ? list.map(n => {
    const cls = n.type === "PENDENCY" ? "type-pendency" : n.type === "POLL" ? "type-poll" : "";
    const dt = n.createdAt ? new Date(n.createdAt).toLocaleString("en-IN") : "";
    return `
      <div class="notif-item-row ${cls}">
        <div class="flex-between">
          <strong style="font-size:0.9rem;color:#0f172a;">${esc(n.title)}</strong>
          <span class="badge">${esc(n.type)}</span>
        </div>
        <p style="font-size:0.84rem;margin:0.35rem 0;color:#334155;">${esc(n.body)}</p>
        <small class="muted-text">By ${esc(n.sentBy || "Society")} • ${esc(dt)}${n.flatNo && n.flatNo !== "ALL" ? ` • Flat ${esc(n.flatNo)}` : ""}</small>
      </div>`;
  }).join("") : `<p class="muted-text" style="text-align:center;padding:1.5rem;">No notifications received yet.</p>`;

  if (list[0]?.createdAt) localStorage.setItem(getLastSeenNotifKey(), list[0].createdAt);
  $("notifBadgeCount")?.classList.add("hidden");
  $("notifModal")?.classList.remove("hidden");
}

function closeNotifDrawer() {
  $("notifModal")?.classList.add("hidden");
}

function startNotificationPolling() {
  if (NOTIF_POLL_TIMER) return;
  NOTIF_POLL_TIMER = setInterval(async () => {
    if (!STATE.token || !STATE.user || document.hidden) return;
    const res = await apiCall({ action: "getDashboardData", forceRefresh: false });
    if (res && res.ok) {
      STATE.dashData = res;
      const k = "gvh_dash_v132_" + STATE.user.role + "_" + STATE.user.loginId;
      try { localStorage.setItem(k, JSON.stringify(res)); } catch (e) {}
      updateNotifBellUI(true);
    }
  }, 120000);
}

document.addEventListener("DOMContentLoaded", () => {
  registerServiceWorker();
  init();
});
/* ==================== 90-DAY SESSION WATCHER & SERVICE WORKER PUSH BRIDGE ==================== */

function startSessionExpiryWatch() {
  if (SESSION_WATCH_TIMER) return;
  SESSION_WATCH_TIMER = setInterval(() => {
    if (!STATE.token || !STATE.sessionExpiresAt) return;
    if (Date.now() >= Number(STATE.sessionExpiresAt)) {
      logout("Your 90-day login session has expired. Please log in again.");
    }
  }, 60000);
}

function unlockVisitorAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!VISITOR_AUDIO_CTX) VISITOR_AUDIO_CTX = new Ctx();
    if (VISITOR_AUDIO_CTX.state === "suspended") VISITOR_AUDIO_CTX.resume().catch(() => {});
    const buf = VISITOR_AUDIO_CTX.createBuffer(1, 1, 22050);
    const src = VISITOR_AUDIO_CTX.createBufferSource();
    src.buffer = buf;
    src.connect(VISITOR_AUDIO_CTX.destination);
    src.start(0);
  } catch (e) {}
}

["pointerdown", "touchstart", "click", "keydown"].forEach(evtName => {
  document.addEventListener(evtName, unlockVisitorAudioContext, { passive: true, once: true });
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && STATE.token && STATE.user) {
    if (VISITOR_AUDIO_CTX && VISITOR_AUDIO_CTX.state === "suspended") {
      VISITOR_AUDIO_CTX.resume().catch(() => {});
    }
    if (STATE.user.role === "Member" || STATE.user.role === "Tenant" || STATE.user.role === "Securities") {
      pollSecurityUpdatesNow();
    }
  }
});

async function handleLaunchPushParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const pushType = String(params.get("pushType") || "").toUpperCase();
    const reqId = String(params.get("reqId") || "").trim();
    const quickAction = String(params.get("quickAction") || "").trim();
    if ((params.has("appVer") || params.has("t") || pushType) && window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    const urlVehQr = String(params.get("vehQr") || "").trim();
    if (urlVehQr) sessionStorage.setItem("gvh_pending_veh_qr", urlVehQr);
    const pendingVehQr = sessionStorage.getItem("gvh_pending_veh_qr") || "";
    if (pendingVehQr) {
      processPendingVehicleQrScan();
    }
    if (!pushType) return;
    if (pushType === "PENDENCY" && (STATE.user?.role === "Member" || STATE.user?.role === "Tenant")) {
      const mp = STATE.dashData?.accounts?.myPendency;
      if (mp && Number(mp.flatPendingTotal || 0) > 0) showPendencyLoginPopup(mp);
    } else if (pushType === "INCOMING_VOICE_CALL" || pushType === "INCOMING_VIDEO_CALL") {
      await pollIncomingVoiceCallNow();
    } else if (pushType === "SECURE_CHAT") {
      const myComm = STATE.dashData?.myCommAccess || {};
      if (myComm.canChat) switchPortalTab("secureComm");
    } else if (pushType === "VISITOR_ENTRY") {
      if (reqId && (quickAction === "Approved" || quickAction === "Rejected")) {
        await submitQuickVisitorDecision(reqId, quickAction);
      } else {
        await pollSecurityUpdatesNow();
      }
    }
  } catch (e) {}
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", ev => {
    const msg = ev.data || {};
    if (msg.type === "GVH_PUSH_RECEIVED" || msg.type === "GVH_PUSH_CLICKED") {
      handleIncomingPushData(msg.data || {}, msg.quickAction || "");
    }
  });
}

async function submitQuickVisitorDecision(reqId, decision) {
  stopVisitorRingtone();
  stopBackgroundVisitorAlertLoop();
  const res = await apiCall({ action: "respondVisitorRequest", requestId: reqId, decision });
  $("visitorCallModal")?.classList.add("hidden");
  ACTIVE_VISITOR_MODAL_REQ = null;
  showLiveFlashToast(decision === "Approved" ? "✅ Visitor Approved" : "❌ Visitor Rejected", res.ok ? res.message : res.error);
  await pollSecurityUpdatesNow();
}

async function handleIncomingPushData(data = {}, quickAction = "") {
  const t = String(data.type || "").toUpperCase();
  if (!STATE.token || !STATE.user) return;
  if (t === "VISITOR_ENTRY") {
    if (data.requestId && (quickAction === "Approved" || quickAction === "Rejected")) {
      await submitQuickVisitorDecision(data.requestId, quickAction);
      return;
    }
    await pollSecurityUpdatesNow();
    return;
  }
  if (t === "VISITOR_DECISION" || t === "GUEST_PREAPPROVED" || t === "GUEST_ARRIVED") {
    await pollSecurityUpdatesNow();
    return;
  }
  if (t === "INCOMING_VOICE_CALL" || t === "INCOMING_VIDEO_CALL") {
    pollIncomingVoiceCallNow();
    return;
  }
  if (t === "SECURE_CHAT") {
    showLiveFlashToast("💬 New Message", "Open Dixit Connect to view.");
    if (STATE.activeTab === "secureComm") pollSecureChatNow();
    return;
  }
  if (t === "PENDENCY" && (STATE.user.role === "Member" || STATE.user.role === "Tenant")) {
    let mp = null;
    if (data.pendencyJson) {
      try { mp = typeof data.pendencyJson === "string" ? JSON.parse(data.pendencyJson) : data.pendencyJson; } catch (e) {}
    }
    if (!mp || Number(mp.flatPendingTotal || 0) <= 0) {
      mp = STATE.dashData?.accounts?.myPendency || null;
    }
    if (mp && Number(mp.flatPendingTotal || 0) > 0) {
      showPendencyLoginPopup(mp);
      refreshDashboard(false); // Silent background sync only
      return;
    }
    await refreshDashboard(false);
    const freshMp = STATE.dashData?.accounts?.myPendency;
    if (freshMp && Number(freshMp.flatPendingTotal || 0) > 0) showPendencyLoginPopup(freshMp);
    return;
  }
  refreshDashboard(false);
}

/* ==================== MANDATORY 90-DAY PASSWORD CHANGE WITH CAPTCHA ==================== */

function drawCaptchaOnCanvas(text) {
  const canvas = $("pwCaptchaCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#fffbeb");
  grad.addColorStop(1, "#e2e8f0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(${80 + Math.random() * 120}, ${60 + Math.random() * 100}, ${60 + Math.random() * 120}, 0.45)`;
    ctx.lineWidth = 1.2 + Math.random();
    ctx.beginPath();
    ctx.moveTo(Math.random() * w, Math.random() * h);
    ctx.lineTo(Math.random() * w, Math.random() * h);
    ctx.stroke();
  }

  for (let i = 0; i < 35; i++) {
    ctx.fillStyle = "rgba(100,116,139,0.35)";
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  const chars = String(text || "").split("");
  const step = (w - 24) / Math.max(chars.length, 1);
  chars.forEach((ch, idx) => {
    ctx.save();
    const x = 16 + idx * step + step * 0.35;
    const y = h * 0.65 + (Math.random() * 8 - 4);
    ctx.translate(x, y);
    ctx.rotate((Math.random() - 0.5) * 0.42);
    ctx.font = `bold ${22 + Math.floor(Math.random() * 4)}px 'Courier New', monospace`;
    ctx.fillStyle = ["#991b1b", "#1e3a8a", "#0f766e", "#9a3412", "#312e81"][idx % 5];
    ctx.fillText(ch, -8, 0);
    ctx.restore();
  });
}

function openForcePasswordChangeModal(res) {
  FORCE_PW_STATE = {
    roleType: res.roleType,
    loginId: res.loginId,
    displayName: res.displayName || res.loginId,
    flatNo: res.flatNo || "",
    captchaId: res.captchaId || "",
    captchaText: res.captchaText || ""
  };
  $("forcePwSubtitle").textContent = `${FORCE_PW_STATE.displayName} (${FORCE_PW_STATE.roleType}${FORCE_PW_STATE.flatNo && FORCE_PW_STATE.flatNo !== "GATE" ? " • Flat " + FORCE_PW_STATE.flatNo : ""})`;
  $("forcePwBanner").innerHTML = `<strong>90-Day Security Policy:</strong> ${esc(res.error || "Please update your password before logging in.")} Your new password will be saved directly to Google Sheets.`;
  ["fpOldPw", "fpNewPw", "fpConfirmPw", "fpCaptchaInput"].forEach(id => { if ($(id)) $(id).value = ""; });
  if ($("forcePwMsg")) $("forcePwMsg").textContent = "";
  $("forcePwChangeModal").classList.remove("hidden");
  drawCaptchaOnCanvas(FORCE_PW_STATE.captchaText);
}

function closeForcePwModal() {
  $("forcePwChangeModal")?.classList.add("hidden");
}

async function refreshForcePwCaptcha() {
  const res = await apiCall({ action: "getCaptcha" });
  if (res.ok && FORCE_PW_STATE) {
    FORCE_PW_STATE.captchaId = res.captchaId;
    FORCE_PW_STATE.captchaText = res.captchaText;
    drawCaptchaOnCanvas(res.captchaText);
    if ($("fpCaptchaInput")) $("fpCaptchaInput").value = "";
  }
}

async function submitForcePasswordChange(e) {
  e.preventDefault();
  if (!FORCE_PW_STATE) return;
  const msg = $("forcePwMsg");
  const btn = $("fpSubmitBtn");
  const oldPassword = $("fpOldPw").value.trim();
  const newPassword = $("fpNewPw").value.trim();
  const confirmPassword = $("fpConfirmPw").value.trim();
  const captchaInput = $("fpCaptchaInput").value.trim().toUpperCase();

  if (newPassword.length < 6) { msg.textContent = "New password must be at least 6 characters."; return; }
  if (newPassword !== confirmPassword) { msg.textContent = "New password and Re-type password do not match."; return; }
  if (newPassword === oldPassword) { msg.textContent = "New password must be different from old password."; return; }
  if (!captchaInput) { msg.textContent = "Please enter the CAPTCHA code."; return; }

  msg.textContent = "Updating password in Google Sheet...";
  if (btn) btn.disabled = true;
  try {
    const res = await apiCall({
      action: "changeExpiredPassword",
      roleType: FORCE_PW_STATE.roleType,
      loginId: FORCE_PW_STATE.loginId,
      oldPassword,
      newPassword,
      confirmPassword,
      captchaId: FORCE_PW_STATE.captchaId,
      captchaInput
    });
    if (!res.ok) {
      msg.textContent = res.error || "Could not change password.";
      if (res.captchaId && res.captchaText) {
        FORCE_PW_STATE.captchaId = res.captchaId;
        FORCE_PW_STATE.captchaText = res.captchaText;
        drawCaptchaOnCanvas(res.captchaText);
        if ($("fpCaptchaInput")) $("fpCaptchaInput").value = "";
      }
      return;
    }

    const savedRole = FORCE_PW_STATE.roleType;
    const savedId = FORCE_PW_STATE.loginId.split("::")[0];
    closeForcePwModal();
    alert(res.message || "Password updated! Please log in with your new password.");
    openAuthModal("login");
    if ($("loginRole")) {
      $("loginRole").value = savedRole;
      onLoginRoleChange();
      if ($("loginIdSelect")) $("loginIdSelect").value = savedId;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ==================== ADMIN SECURITIES MODULE TOGGLE & GUARD MANAGEMENT ==================== */

async function toggleSecuritiesModule(enableFlag, btnEl) {
  const actionTxt = enableFlag ? "ENABLE" : "DISABLE";
  if (!confirm(`${actionTxt} the Securities Gate Portal across the entire society project?`)) return;
  if (btnEl) btnEl.disabled = true;
  try {
    const res = await apiCall({ action: "setSecuritiesEnabled", enabled: Boolean(enableFlag) });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      if (STATE.publicData) STATE.publicData.securitiesEnabled = Boolean(enableFlag);
      localStorage.removeItem("gvh_public_cache");
      await refreshDashboard(true);
    }
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

async function submitAddGuard(e) {
  e.preventDefault();
  const res = await apiCall({
    action: "addSecurityGuard",
    username: $("newGuardUser").value.trim(),
    guardName: $("newGuardName").value.trim(),
    password: $("newGuardPw").value.trim(),
    shift: $("newGuardShift").value,
    gate: $("newGuardGate").value.trim()
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}

async function toggleGuardAccount(username) {
  const res = await apiCall({ action: "toggleSecurityGuardStatus", username });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}

/* ==================== SECURITIES PORTAL VIEWS (ISOLATED GATE DESK) ==================== */

function viewSecuritiesEntry() {
  const flats = STATE.dashData?.gateFlats || [];
  const flatOpts = flats.map(f =>
    `<option value="${esc(f.flatNo)}">Flat ${esc(f.flatNo)} — ${esc(f.ownerName)}${f.tenantNames ? ` (Tenant: ${esc(f.tenantNames)})` : ""}</option>`
  ).join("");

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;">
        <div>
          <h3 style="margin:0;">🚧 Unknown Visitor Gate Entry &amp; Resident Ring Approval</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            Select the exact flat and whether the visitor is for the <b>Tenant</b> or <b>Owner (Member)</b> — only the selected resident's mobile will ring!
          </p>
        </div>
        <span class="badge" style="background:#fffbeb;color:#92400e;">Guard: ${esc(STATE.user.name)}</span>
      </div>

      <form onsubmit="submitVisitorGateEntry(event)" style="margin-top:1rem;">
        <div class="grid grid-2">
          <div>
            <label for="visFlatNo">Select Destination Flat No. *</label>
            <select id="visFlatNo" onchange="onSecFlatChange()" required>
              <option value="">-- Select Flat No. --</option>
              ${flatOpts}
            </select>
          </div>
          <div>
            <label for="visTargetResident">Ring Whom? (Member vs Tenant) *</label>
            <select id="visTargetResident" required>
              <option value="">-- Select Flat First --</option>
            </select>
            <small id="visTargetHint" class="muted-text" style="font-size:0.75rem;display:block;margin-top:2px;"></small>
          </div>
          <div>
            <label for="visCategory">Visitor Category *</label>
            <select id="visCategory" required>
              <option value="Delivery Boy">Delivery Boy (Amazon / Flipkart / Swiggy / Zomato)</option>
              <option value="Courier">Courier / Parcel</option>
              <option value="Electrician">Electrician</option>
              <option value="Plumber">Plumber</option>
              <option value="Technician / AC / WiFi">Technician / AC / WiFi / RO</option>
              <option value="Carpenter / Painter">Carpenter / Painter</option>
              <option value="House Help / Maid">House Help / Maid</option>
              <option value="Cab / Driver">Cab / Auto / Driver</option>
              <option value="Guest / Relative">Unknown Guest / Relative</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label for="visName">Visitor Full Name *</label>
            <input id="visName" required placeholder="Enter visitor's full name" />
          </div>
          <div>
            <label for="visVehicle">Vehicle Details (Type &amp; Number)</label>
            <input id="visVehicle" placeholder="e.g. Bike RJ14 AB 1234 / On Foot" />
          </div>
          <div>
            <label for="visIdType">ID Proof Type</label>
            <select id="visIdType">
              <option value="Aadhaar">Aadhaar Card</option>
              <option value="Driving License">Driving License</option>
              <option value="PAN Card">PAN Card</option>
              <option value="Company ID">Company / Delivery ID</option>
              <option value="Voter ID">Voter ID</option>
              <option value="Other">Other / None</option>
            </select>
          </div>
          <div>
            <label for="visIdNo">ID Proof Number (Last 4 digits or ID)</label>
            <input id="visIdNo" placeholder="e.g. XXXX-1234 or Emp ID" />
          </div>
        </div>

        <div style="margin-top:0.75rem;">
          <label for="visPurpose">Purpose / Remarks</label>
          <input id="visPurpose" placeholder="e.g. Amazon parcel delivery, AC repair, plumbing check" />
        </div>

        <div class="sec-camera-box" style="margin-top:0.9rem;">
          <label for="visPhotoInput" style="display:block;font-weight:800;color:#92400e;margin-bottom:0.45rem;">
            📷 Capture Visitor Photo from Mobile Camera
          </label>
          <input id="visPhotoInput" type="file" accept="image/*" capture="environment" onchange="onVisitorPhotoPicked(this)" />
          <div id="visPhotoPreviewWrap">
            ${CAPTURED_VISITOR_PHOTO_B64 ? `<img src="${CAPTURED_VISITOR_PHOTO_B64}" class="sec-camera-preview" alt="Visitor Preview" />` : `<small class="muted-text" style="display:block;margin-top:0.35rem;">Tap above to open rear camera and click visitor's live photo.</small>`}
          </div>
        </div>

        <button id="visSubmitBtn" type="submit" class="btn auth-submit-btn full-width" style="margin-top:1rem;">
          <span>🔔 Ring Flat Member / Tenant for Approval</span>
          <span class="btn-arrow">→</span>
        </button>
      </form>
    </div>`;
}

async function onVisitorPhotoPicked(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const wrap = $("visPhotoPreviewWrap");
  if (wrap) {
    wrap.innerHTML = `<div style="font-size:0.82rem;color:#b45309;font-weight:700;margin-top:0.35rem;">⏳ Preparing photo...</div>`;
  }
  try {
    CAPTURED_VISITOR_PHOTO_B64 = await fileToBase64(file, 720, 0.72);
    if (wrap) {
      wrap.innerHTML = `<img src="${CAPTURED_VISITOR_PHOTO_B64}" class="sec-camera-preview" alt="Captured Visitor" /><div style="font-size:0.78rem;color:#166534;font-weight:700;margin-top:0.35rem;">✓ Live photo captured and ready</div>`;
    }
  } catch (err) {
    CAPTURED_VISITOR_PHOTO_B64 = "";
    if (wrap) wrap.innerHTML = `<div style="font-size:0.8rem;color:#dc2626;margin-top:0.35rem;">❌ Could not read photo: ${esc(err.message)}</div>`;
  }
}

function onSecFlatChange() {
  const flatNo = $("visFlatNo")?.value || "";
  const sel = $("visTargetResident");
  const hint = $("visTargetHint");
  if (!sel) return;
  if (!flatNo) {
    sel.innerHTML = `<option value="">-- Select Flat First --</option>`;
    if (hint) hint.textContent = "";
    return;
  }
  const f = (STATE.dashData?.gateFlats || []).find(x => String(x.flatNo).trim() === String(flatNo).trim());
  if (!f) return;

  const opts = [];
  const tenants = Array.isArray(f.tenants) && f.tenants.length
    ? f.tenants
    : (f.tenantNames ? f.tenantNames.split(",").map(n => ({ tenantName: n.trim(), loginId: `${n.trim()}::${f.flatNo}` })).filter(x => x.tenantName) : []);

  tenants.forEach(t => {
    const val = esc(JSON.stringify({ targetRole: "Tenant", targetResident: t.tenantName, targetLoginId: t.loginId || `${t.tenantName}::${f.flatNo}` }));
    opts.push(`<option value="${val}">🏠 Tenant: ${esc(t.tenantName)} (Flat ${esc(f.flatNo)})</option>`);
  });

  const ownerName = f.ownerName || `Owner (${f.flatNo})`;
  const ownerVal = esc(JSON.stringify({ targetRole: "Member", targetResident: ownerName, targetLoginId: f.flatNo }));
  opts.push(`<option value="${ownerVal}">🔑 Owner (Member): ${esc(ownerName)} (Flat ${esc(f.flatNo)})</option>`);

  sel.innerHTML = opts.join("");
  if (hint) {
    hint.textContent = tenants.length
      ? "Flat has both Tenant & Owner — only the chosen person's mobile will ring."
      : "Only this Flat Owner's mobile will ring.";
  }
}

async function submitVisitorGateEntry(e) {
  e.preventDefault();
  const btn = $("visSubmitBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Sending Photo & Ringing Resident..."; }
  try {
    let targetRole = "", targetResident = "", targetLoginId = "";
    try {
      const parsedT = JSON.parse($("visTargetResident")?.value || "{}");
      targetRole = parsedT.targetRole || "";
      targetResident = parsedT.targetResident || "";
      targetLoginId = parsedT.targetLoginId || "";
    } catch (err) {}

    let photoData = CAPTURED_VISITOR_PHOTO_B64 || "";
    const pickedFile = $("visPhotoInput")?.files?.[0];
    if (!photoData && pickedFile) {
      photoData = await fileToBase64(pickedFile, 720, 0.72);
      CAPTURED_VISITOR_PHOTO_B64 = photoData;
    }
    const res = await apiCall({
      action: "createVisitorRequest",
      flatNo: $("visFlatNo").value,
      targetRole,
      targetResident,
      targetLoginId,
      category: $("visCategory").value,
      visitorName: $("visName").value.trim(),
      vehicleNo: $("visVehicle").value.trim(),
      idType: $("visIdType").value,
      idNumber: $("visIdNo").value.trim(),
      purpose: $("visPurpose").value.trim(),
      photoBase64: photoData
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      CAPTURED_VISITOR_PHOTO_B64 = "";
      STATE.activeTab = "secLog";
      await pollSecurityUpdatesNow();
      buildTabs();
      renderActiveTab();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = `<span>🔔 Ring Flat Member / Tenant for Approval</span><span class="btn-arrow">→</span>`; }
  }
}

function renderSecGuestRows(queryStr = "") {
  const guests = STATE.dashData?.preapprovedGuests || [];
  const q = String(queryStr || "").toLowerCase().trim();
  const filteredGuests = guests.filter(g =>
    !q || `${g.flatNo} ${g.guestName} ${g.passCode} ${g.vehicleNo} ${g.requestedBy}`.toLowerCase().includes(q)
  );
  return filteredGuests.map(g => {
    const stCls = g.status === "Checked In" ? "sec-st-approved" : g.status === "Cancelled" ? "sec-st-rejected" : "sec-st-pending";
    return `
      <tr>
        <td><span class="guest-code-chip">${esc(g.passCode)}</span></td>
        <td><b>Flat ${esc(g.flatNo)}</b><br><small class="muted-text">By ${esc(g.requestedBy)} (${esc(g.role)})</small></td>
        <td><b>${esc(g.guestName)}</b> (${Number(g.guestCount || 1)})<br><span class="badge">${esc(g.category)}</span></td>
        <td>${esc(g.expectedDate)} ${esc(g.expectedTime)}<br><small class="muted-text">${g.vehicleNo ? "🚗 " + esc(g.vehicleNo) + " • " : ""}${esc(g.notes || "")}</small></td>
        <td><span class="sec-status-pill ${stCls}">${esc(g.status)}</span></td>
        <td>
          ${g.status === "Expected" ? `<button type="button" class="btn btn-success" style="padding:0.3rem 0.65rem;font-size:0.76rem;" onclick="checkInGateGuest('${esc(g.passId)}')">✅ Allow &amp; Check-In</button>` : `<small class="muted-text">${g.checkedInBy ? "By " + esc(g.checkedInBy) : "—"}</small>`}
        </td>
      </tr>`;
  }).join("") || "<tr><td colspan='6'>No pre-approved guests right now.</td></tr>";
}

function filterSecGuestTable() {
  const tbody = $("secGuestTbody");
  if (tbody) tbody.innerHTML = renderSecGuestRows($("secGuestSearch")?.value || "");
}

function viewSecuritiesLog() {
  const visitors = STATE.dashData?.visitorRequests || [];
  const q = $("secGuestSearch")?.value || "";

  const visRows = visitors.map(v => {
    const stCls = v.status === "Approved" ? "sec-st-approved" : v.status === "Rejected" ? "sec-st-rejected" : v.status === "Exited" ? "sec-st-exited" : "sec-st-pending";
    const dt = v.entryTime ? new Date(v.entryTime).toLocaleString("en-IN") : "";
    return `
      <tr>
        <td>${v.photoUrl ? `<a href="${esc(v.photoUrl)}" target="_blank" rel="noopener"><img src="${esc(v.photoUrl)}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;" /></a>` : "👤"}</td>
        <td><b>Flat ${esc(v.flatNo)}</b>${v.targetRole ? `<br><span class="badge" style="background:${v.targetRole === "Tenant" ? "#dbeafe;color:#1e40af" : "#fef3c7;color:#92400e"};">${esc(v.targetRole)}${v.targetResident ? ": " + esc(v.targetResident) : ""}</span>` : ""}<br><small class="muted-text">${esc(dt)}</small></td>
        <td><b>${esc(v.visitorName)}</b><br><span class="badge">${esc(v.category)}</span></td>
        <td><small>${v.idNumber ? `${esc(v.idType)}: ${esc(v.idNumber)}<br>` : ""}${v.vehicleNo ? `🚗 ${esc(v.vehicleNo)}<br>` : ""}${esc(v.purpose || "")}</small></td>
        <td>
          <span class="sec-status-pill ${stCls}">${esc(v.status)}</span>
          ${v.actionBy ? `<br><small class="muted-text">By ${esc(v.actionBy)} (${esc(v.actionRole)})</small>` : ""}
        </td>
        <td>
          ${v.status === "Approved" ? `<button type="button" class="btn btn-outline" style="padding:0.28rem 0.6rem;font-size:0.75rem;" onclick="markGateVisitorExit('${esc(v.requestId)}')">🚪 Mark Exit</button>` : `<small class="muted-text">${v.exitTime ? "Exited " + esc(new Date(v.exitTime).toLocaleTimeString("en-IN")) : "—"}</small>`}
        </td>
      </tr>`;
  }).join("");

  const guestRows = renderSecGuestRows(q);

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;">
        <h3>🚪 Prior Guest Requests (Pre-Approved by Members &amp; Tenants)</h3>
        <input id="secGuestSearch" value="${esc(q)}" oninput="filterSecGuestTable()" placeholder="Search Flat, Guest Name or Pass Code..." style="max-width:260px;" />
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Pass Code</th><th>Flat &amp; Resident</th><th>Guest Details</th><th>Expected &amp; Vehicle</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="secGuestTbody">${guestRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="flex-between">
        <h3>📋 Live Unknown Visitor Approvals (Auto-Refreshes Every 5s)</h3>
        <button type="button" class="btn btn-outline" style="padding:0.3rem 0.7rem;font-size:0.78rem;" onclick="pollSecurityUpdatesNow()">🔄 Refresh Now</button>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Photo</th><th>Flat &amp; Time</th><th>Visitor</th><th>ID / Vehicle / Purpose</th><th>Resident Decision</th><th>Exit</th></tr></thead>
          <tbody>${visRows || "<tr><td colspan='6'>No visitor entries logged yet.</td></tr>"}</tbody>
        </table>
      </div>
    </div>`;
}

async function markGateVisitorExit(requestId) {
  const res = await apiCall({ action: "markVisitorExited", requestId });
  if (!res.ok) alert(res.error);
  await pollSecurityUpdatesNow();
}

async function checkInGateGuest(passId) {
  const res = await apiCall({ action: "checkInPreapprovedGuest", passId });
  alert(res.ok ? res.message : res.error);
  await pollSecurityUpdatesNow();
}

/* ==================== MEMBER & TENANT: PRE-APPROVE GUEST TAB ==================== */

function getLocalTodayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatExpectedTime12h(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return s;
  let hr = Number(m[1]);
  const min = m[2];
  const ampm = hr >= 12 ? "PM" : "AM";
  hr = hr % 12 || 12;
  return `${String(hr).padStart(2, "0")}:${min} ${ampm}`;
}

function renderGpPendingBannerHtml() {
  const pendingVis = STATE.dashData?.myPendingVisitors || [];
  if (!pendingVis.length) return "";
  return `
    <div class="card" style="background:#fef2f2;border:2px solid #dc2626;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.6rem;">
        <div>
          <strong style="color:#991b1b;">🔔 ${pendingVis.length} Visitor Waiting at Main Gate for Flat ${esc(STATE.user.flatNo)}!</strong>
          <div style="font-size:0.84rem;color:#7f1d1d;">${esc(pendingVis[0].visitorName)} (${esc(pendingVis[0].category)})</div>
        </div>
        <button type="button" class="btn btn-danger" onclick="openVisitorCallModalById('${esc(pendingVis[0].requestId)}')">Open Approval Popup</button>
      </div>
    </div>`;
}

function renderGpMyGuestsRowsHtml() {
  const myGuests = STATE.dashData?.myPreapprovedGuests || [];
  if (!myGuests.length) return "<tr><td colspan='6'>No prior guest requests submitted yet.</td></tr>";
  return myGuests.map(g => {
    const stCls = g.status === "Checked In" ? "sec-st-approved" : g.status === "Cancelled" ? "sec-st-rejected" : "sec-st-pending";
    const timeTxt = formatExpectedTime12h(g.expectedTime);
    return `
      <tr>
        <td><span class="guest-code-chip">${esc(g.passCode)}</span></td>
        <td><b>${esc(g.guestName)}</b> (${Number(g.guestCount || 1)})<br><span class="badge">${esc(g.category)}</span></td>
        <td>${esc(g.expectedDate)}${timeTxt ? " • " + esc(timeTxt) : ""}</td>
        <td><small>${g.vehicleNo ? "🚗 " + esc(g.vehicleNo) + "<br>" : ""}${esc(g.notes || "—")}</small></td>
        <td><span class="sec-status-pill ${stCls}">${esc(g.status)}</span></td>
        <td>${g.status === "Expected" ? `<button type="button" class="btn btn-danger" style="padding:0.25rem 0.55rem;font-size:0.74rem;" onclick="cancelMyGuestPass('${esc(g.passId)}')">Cancel</button>` : `<small class="muted-text">${g.checkedInAt ? new Date(g.checkedInAt).toLocaleTimeString("en-IN") : "—"}</small>`}</td>
      </tr>`;
  }).join("");
}

function renderGpMyVisitorsRowsHtml() {
  const myVis = STATE.dashData?.myVisitorHistory || [];
  if (!myVis.length) return "<tr><td colspan='6'>No gate visitor logs for your flat yet.</td></tr>";
  return myVis.map(v => {
    const stCls = v.status === "Approved" ? "sec-st-approved" : v.status === "Rejected" ? "sec-st-rejected" : v.status === "Exited" ? "sec-st-exited" : "sec-st-pending";
    return `
      <tr>
        <td>${v.photoUrl ? `<a href="${esc(v.photoUrl)}" target="_blank" rel="noopener"><img src="${esc(v.photoUrl)}" style="width:44px;height:44px;object-fit:cover;border-radius:8px;" /></a>` : "👤"}</td>
        <td><b>${esc(v.visitorName)}</b><br><span class="badge">${esc(v.category)}</span></td>
        <td><small>${v.idNumber ? `${esc(v.idType)}: ${esc(v.idNumber)}<br>` : ""}${v.vehicleNo ? "🚗 " + esc(v.vehicleNo) + "<br>" : ""}${esc(v.purpose || "")}</small></td>
        <td><small>${v.entryTime ? new Date(v.entryTime).toLocaleString("en-IN") : ""}</small></td>
        <td><span class="sec-status-pill ${stCls}">${esc(v.status)}</span></td>
        <td>${v.status === "Pending" ? `<button type="button" class="btn btn-success" style="padding:0.25rem 0.55rem;font-size:0.74rem;" onclick="openVisitorCallModalById('${esc(v.requestId)}')">🔔 Respond</button>` : `<small class="muted-text">${esc(v.actionBy || "—")}</small>`}</td>
      </tr>`;
  }).join("");
}

function updateGuestPreapproveLiveSections() {
  const bWrap = $("gpPendingBannerWrap");
  if (bWrap) bWrap.innerHTML = renderGpPendingBannerHtml();
  const gBody = $("gpMyGuestsTbody");
  if (gBody) gBody.innerHTML = renderGpMyGuestsRowsHtml();
  const vBody = $("gpMyVisTbody");
  if (vBody) vBody.innerHTML = renderGpMyVisitorsRowsHtml();
}

function viewGuestPreapprove() {
  const today = getLocalTodayIso();
  const notifNotGranted = typeof Notification !== "undefined" && Notification.permission !== "granted";

  return `
    <div id="gpPendingBannerWrap">${renderGpPendingBannerHtml()}</div>

    ${notifNotGranted ? `
    <div class="card" style="background:#fffbeb;border:1.5px solid #f59e0b;padding:0.85rem 1rem;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.6rem;">
        <div style="font-size:0.85rem;color:#92400e;">
          <b>🔔 Enable Background Gate Alerts:</b> Turn on Mobile Alerts so visitor approvals pop up &amp; ring even when your browser is minimized or in the background.
        </div>
        <button type="button" class="btn" style="padding:0.42rem 0.85rem;font-size:0.82rem;" onclick="enableMobilePushNotifications()">🔔 Enable Mobile Alerts</button>
      </div>
    </div>` : ""}

    <div class="card" id="gpFormCard">
      <h3>🚪 Inform Security in Advance — Pre-Approve Your Guest (Flat ${esc(STATE.user.flatNo)})</h3>
      <p class="muted-text" style="font-size:0.84rem;margin-top:0;">Submit your expected guest details so Security allows them smoothly at the gate and notifies you on arrival.</p>
      <form id="gpPreapproveForm" onsubmit="submitPreapprovedGuest(event)" class="grid grid-2">
        <div><label for="gpName">Guest Full Name *</label><input id="gpName" required placeholder="e.g. Rajesh Sharma" /></div>
        <div>
          <label for="gpCategory">Category / Relation</label>
          <select id="gpCategory">
            <option>Family / Relative</option>
            <option>Friend</option>
            <option>Delivery / Service</option>
            <option>Cab / Driver</option>
            <option>Technician / Repair</option>
            <option>Other</option>
          </select>
        </div>
        <div><label for="gpDate">Expected Date *</label><input id="gpDate" type="date" value="${today}" required /></div>
        <div><label for="gpTime">Expected Time</label><input id="gpTime" type="time" step="60" /></div>
        <div><label for="gpCount">Number of Guests</label><input id="gpCount" type="number" min="1" max="30" value="1" /></div>
        <div><label for="gpVehicle">Vehicle Number (Optional)</label><input id="gpVehicle" placeholder="e.g. RJ14 XY 9876" /></div>
        <div style="grid-column:1 / -1;"><label for="gpNotes">Instructions for Security</label><input id="gpNotes" placeholder="e.g. Please allow directly to Flat ${esc(STATE.user.flatNo)}" /></div>
        <div style="grid-column:1 / -1;"><button id="gpSubmitBtn" type="submit" class="btn btn-success">✓ Send Prior Request to Security &amp; Generate Gate Pass</button></div>
      </form>
    </div>

    <div class="card">
      <h3>🎫 My Prior Guest Requests</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Pass Code</th><th>Guest</th><th>Expected</th><th>Vehicle / Notes</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="gpMyGuestsTbody">${renderGpMyGuestsRowsHtml()}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3>🛡️ Gate Visitor History — Flat ${esc(STATE.user.flatNo)}</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Photo</th><th>Visitor</th><th>ID / Vehicle / Purpose</th><th>Entry Time</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="gpMyVisTbody">${renderGpMyVisitorsRowsHtml()}</tbody>
        </table>
      </div>
    </div>`;
}

async function submitPreapprovedGuest(e) {
  e.preventDefault();
  const btn = $("gpSubmitBtn");
  const guestName = ($("gpName")?.value || "").trim();
  const expectedDate = ($("gpDate")?.value || "").trim();
  const rawTime = ($("gpTime")?.value || "").trim();
  if (!guestName || !expectedDate) {
    alert("Please enter Guest Full Name and Expected Date.");
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Sending to Security..."; }
  try {
    const res = await apiCall({
      action: "createPreapprovedGuest",
      guestName,
      category: $("gpCategory")?.value || "Family / Relative",
      expectedDate,
      expectedTime: rawTime ? formatExpectedTime12h(rawTime) : "",
      guestCount: Number($("gpCount")?.value || 1),
      vehicleNo: ($("gpVehicle")?.value || "").trim(),
      notes: ($("gpNotes")?.value || "").trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      $("gpPreapproveForm")?.reset();
      if ($("gpDate")) $("gpDate").value = getLocalTodayIso();
      if ($("gpCount")) $("gpCount").value = "1";
      await pollSecurityUpdatesNow();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Send Prior Request to Security & Generate Gate Pass"; }
  }
}

async function cancelMyGuestPass(passId) {
  if (!confirm("Cancel this pre-approved guest pass?")) return;
  const res = await apiCall({ action: "cancelPreapprovedGuest", passId });
  alert(res.ok ? res.message : res.error);
  await pollSecurityUpdatesNow();
}

/* ==================== RINGING VISITOR APPROVAL ENGINE (NO PHONE NUMBER) ==================== */

function startVisitorRingtone() {
  stopVisitorRingtone();
  const playRing = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      VISITOR_AUDIO_CTX = VISITOR_AUDIO_CTX || new Ctx();
      if (VISITOR_AUDIO_CTX.state === "suspended") VISITOR_AUDIO_CTX.resume();
      const now = VISITOR_AUDIO_CTX.currentTime;
      [880, 1108, 880, 1108].forEach((freq, idx) => {
        const osc = VISITOR_AUDIO_CTX.createOscillator();
        const gain = VISITOR_AUDIO_CTX.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);
        gain.gain.setValueAtTime(0.28, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.16);
        osc.connect(gain);
        gain.connect(VISITOR_AUDIO_CTX.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.17);
      });
      if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150]);
    } catch (e) {}
  };
  playRing();
  VISITOR_RING_INTERVAL = setInterval(playRing, 2100);
}

function stopVisitorRingtone() {
  if (VISITOR_RING_INTERVAL) {
    clearInterval(VISITOR_RING_INTERVAL);
    VISITOR_RING_INTERVAL = null;
  }
  if (navigator.vibrate) try { navigator.vibrate(0); } catch (e) {}
}

function startTabTitleFlash(vis) {
  stopTabTitleFlash();
  let flip = false;
  const msg1 = `🔔 GATE APPROVAL — Flat ${vis.flatNo}!`;
  const msg2 = `⚠️ ${vis.visitorName} (${vis.category}) Waiting!`;
  document.title = msg1;
  TAB_TITLE_FLASH_TIMER = setInterval(() => {
    flip = !flip;
    document.title = flip ? msg2 : msg1;
  }, 1100);
}

function stopTabTitleFlash() {
  if (TAB_TITLE_FLASH_TIMER) {
    clearInterval(TAB_TITLE_FLASH_TIMER);
    TAB_TITLE_FLASH_TIMER = null;
  }
  document.title = ORIGINAL_DOC_TITLE;
}

async function fireOsVisitorNotification(vis) {
  if (!vis || !vis.requestId || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const title = `🔔 Gate Approval Needed — Flat ${vis.flatNo}`;
  const detailBits = [
    `${vis.visitorName} (${vis.category})`,
    vis.idNumber ? `ID: ${vis.idType ? vis.idType + " " : ""}${vis.idNumber}` : "",
    vis.vehicleNo ? `Vehicle: ${vis.vehicleNo}` : "",
    vis.purpose ? `Note: ${vis.purpose}` : ""
  ].filter(Boolean).join(" • ");
  const body = `${detailBits}. Tap to Approve or Reject entry.`;
  const opts = {
    body,
    icon: "./Header.jpg",
    badge: "./Header.jpg",
    silent: false,
    requireInteraction: true,
    renotify: true,
    vibrate: [500, 150, 500, 150, 500, 150, 500],
    tag: "visitor-" + vis.requestId,
    data: { type: "VISITOR_ENTRY", requestId: vis.requestId, flatNo: vis.flatNo, photoUrl: vis.photoUrl || "" },
    actions: [
      { action: "approve", title: "✅ Approve Entry" },
      { action: "reject", title: "❌ Reject Entry" }
    ]
  };
  if (vis.photoUrl) opts.image = vis.photoUrl;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, opts);
        return;
      }
    }
  } catch (e) {}

  try {
    const n = new Notification(title, {
      body,
      icon: "./Header.jpg",
      requireInteraction: true,
      renotify: true,
      tag: "visitor-" + vis.requestId
    });
    n.onclick = () => {
      try { window.focus(); } catch (e) {}
      showIncomingVisitorModal(vis);
    };
  } catch (e) {}
}

function startBackgroundVisitorAlertLoop(vis) {
  stopBackgroundVisitorAlertLoop();
  startTabTitleFlash(vis);
  if (document.hidden) {
    fireOsVisitorNotification(vis);
  }
  let pulses = 0;
  VISITOR_BG_NOTIF_TIMER = setInterval(() => {
    if (!ACTIVE_VISITOR_MODAL_REQ || ACTIVE_VISITOR_MODAL_REQ.requestId !== vis.requestId) {
      stopBackgroundVisitorAlertLoop();
      return;
    }
    if (document.hidden && pulses < 6) {
      pulses++;
      fireOsVisitorNotification(vis);
    }
  }, 12000);
}

function stopBackgroundVisitorAlertLoop() {
  if (VISITOR_BG_NOTIF_TIMER) {
    clearInterval(VISITOR_BG_NOTIF_TIMER);
    VISITOR_BG_NOTIF_TIMER = null;
  }
  stopTabTitleFlash();
}

function muteVisitorRingtone() {
  stopVisitorRingtone();
  if ($("visitorCallSub")) $("visitorCallSub").textContent = "Ring muted — Please Approve or Reject entry";
}

function playGuardDecisionChime(approved) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    VISITOR_AUDIO_CTX = VISITOR_AUDIO_CTX || new Ctx();
    if (VISITOR_AUDIO_CTX.state === "suspended") VISITOR_AUDIO_CTX.resume();
    const now = VISITOR_AUDIO_CTX.currentTime;
    const tones = approved ? [660, 880, 1175] : [440, 311];
    tones.forEach((f, i) => {
      const osc = VISITOR_AUDIO_CTX.createOscillator();
      const g = VISITOR_AUDIO_CTX.createGain();
      osc.frequency.setValueAtTime(f, now + i * 0.16);
      g.gain.setValueAtTime(0.25, now + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.15);
      osc.connect(g); g.connect(VISITOR_AUDIO_CTX.destination);
      osc.start(now + i * 0.16); osc.stop(now + i * 0.16 + 0.16);
    });
  } catch (e) {}
}

function showIncomingVisitorModal(vis) {
  if (!vis || !vis.requestId) return;
  ACTIVE_VISITOR_MODAL_REQ = vis;
  $("visitorCallSub").textContent = `Flat ${vis.flatNo} • Logged by ${vis.loggedBy || "Security"} — Ringing...`;
  $("visitorCallPhotoWrap").innerHTML = vis.photoUrl
    ? `<img src="${esc(vis.photoUrl)}" alt="${esc(vis.visitorName)}" onerror="this.style.display='none'" />`
    : `<div style="padding:1rem;background:#fff7ed;border-radius:10px;color:#9a3412;font-weight:700;">👤 No photo attached</div>`;

  const dt = vis.entryTime ? new Date(vis.entryTime).toLocaleString("en-IN") : "";
  $("visitorCallDetails").innerHTML = `
    <div><b>Visitor Name:</b> ${esc(vis.visitorName)}</div>
    <div><b>Category:</b> <span class="badge">${esc(vis.category)}</span></div>
    ${vis.idNumber ? `<div><b>ID Proof:</b> ${esc(vis.idType || "ID")} — ${esc(vis.idNumber)}</div>` : ""}
    ${vis.vehicleNo ? `<div><b>Vehicle Details:</b> ${esc(vis.vehicleNo)}</div>` : ""}
    ${vis.purpose ? `<div><b>Purpose / Note:</b> ${esc(vis.purpose)}</div>` : ""}
    <div><b>Gate Time:</b> ${esc(dt)}</div>`;

  $("visitorCallModal").classList.remove("hidden");
  startVisitorRingtone();
  startBackgroundVisitorAlertLoop(vis);
}

function openVisitorCallModalById(reqId) {
  const list = STATE.dashData?.myPendingVisitors || [];
  const v = list.find(x => x.requestId === reqId);
  if (v) showIncomingVisitorModal(v);
}

function checkPendingVisitorsFromState() {
  if (!STATE.user || (STATE.user.role !== "Member" && STATE.user.role !== "Tenant")) return;
  const pending = STATE.dashData?.myPendingVisitors || [];
  if (!pending.length) {
    if (ACTIVE_VISITOR_MODAL_REQ) {
      stopVisitorRingtone();
      stopBackgroundVisitorAlertLoop();
      $("visitorCallModal")?.classList.add("hidden");
      ACTIVE_VISITOR_MODAL_REQ = null;
    }
    return;
  }
  const latest = pending[0];
  if (!ACTIVE_VISITOR_MODAL_REQ || ACTIVE_VISITOR_MODAL_REQ.requestId !== latest.requestId) {
    showIncomingVisitorModal(latest);
  }
}

async function respondToIncomingVisitor(decision) {
  if (!ACTIVE_VISITOR_MODAL_REQ) return;
  const reqId = ACTIVE_VISITOR_MODAL_REQ.requestId;
  stopVisitorRingtone();
  stopBackgroundVisitorAlertLoop();
  const b1 = $("visApproveBtn"), b2 = $("visRejectBtn");
  if (b1) b1.disabled = true;
  if (b2) b2.disabled = true;
  try {
    const res = await apiCall({ action: "respondVisitorRequest", requestId: reqId, decision });
    $("visitorCallModal").classList.add("hidden");
    ACTIVE_VISITOR_MODAL_REQ = null;
    showLiveFlashToast(decision === "Approved" ? "✅ Visitor Approved" : "❌ Visitor Rejected", res.ok ? res.message : res.error);
    await pollSecurityUpdatesNow();
  } finally {
    if (b1) b1.disabled = false;
    if (b2) b2.disabled = false;
  }
}

async function pollSecurityUpdatesNow() {
  if (!STATE.token || !STATE.user) return;
  const role = STATE.user.role;
  if (role !== "Securities" && role !== "Member" && role !== "Tenant") return;

  const res = await apiCall({ action: "getSecurityLiveUpdates" });
  if (!res || !res.ok) {
    if (res?.sessionBlocked) logout(res.error || "Securities portal has been disabled by Admin.");
    return;
  }

  STATE.dashData = STATE.dashData || {};
  STATE.dashData.securitiesEnabled = res.securitiesEnabled;

  if (res.commBadges) applyIncomingCommBadges(res.commBadges);
  if (res.incomingVoiceCall && res.incomingVoiceCall.callId) {
    handleIncomingVoiceCallOffer(res.incomingVoiceCall);
  } else if (res.incomingGroupCall && res.incomingGroupCall.roomId) {
    handleIncomingGroupCallInvite(res.incomingGroupCall);
  }
  if (role === "Securities") {
    const prevMap = LAST_GUARD_STATUS_MAP;
    const nextMap = {};
    (res.visitorRequests || []).forEach(v => {
      nextMap[v.requestId] = v.status;
      if (prevMap[v.requestId] === "Pending" && (v.status === "Approved" || v.status === "Rejected")) {
        playGuardDecisionChime(v.status === "Approved");
        showLiveFlashToast(
          v.status === "Approved" ? `✅ Entry APPROVED — Flat ${v.flatNo}` : `❌ Entry REJECTED — Flat ${v.flatNo}`,
          `${v.visitorName} (${v.category}) — By ${v.actionBy || "Resident"}`
        );
      }
    });
    LAST_GUARD_STATUS_MAP = nextMap;
    STATE.dashData.visitorRequests = res.visitorRequests || [];
    STATE.dashData.preapprovedGuests = res.preapprovedGuests || [];
    buildTabs();
    if (STATE.activeTab === "secLog") {
      if (document.activeElement && document.activeElement.id === "secGuestSearch") {
        filterSecGuestTable();
      } else {
        renderActiveTab();
      }
    }
  } else {
    STATE.dashData.myPendingVisitors = res.myPendingVisitors || [];
    STATE.dashData.myVisitorHistory = res.myVisitorHistory || [];
    STATE.dashData.myPreapprovedGuests = res.myPreapprovedGuests || [];
    const badgeSig = `${STATE.activeTab}:${STATE.dashData.myPendingVisitors.length}:${STATE.dashData.securitiesEnabled}`;
    if (badgeSig !== LAST_TAB_BADGE_SIG) {
      LAST_TAB_BADGE_SIG = badgeSig;
      buildTabs();
    }
    if (STATE.activeTab === "guestPreapprove") updateGuestPreapproveLiveSections();
    checkPendingVisitorsFromState();

    // Instant red Maintenance Pendency Alert popup when Admin/Head/Account triggers one
    if (res.latestPendencyNotif && res.latestPendencyNotif.notifId) {
      const seenKey = "gvh_last_pendency_popup_" + STATE.user.role + "_" + STATE.user.flatNo;
      const lastShown = localStorage.getItem(seenKey) || "";
      const createdMs = Date.parse(res.latestPendencyNotif.createdAt || "") || 0;
      const isRecent = createdMs > 0 && (Date.now() - createdMs) < 180000;
      const shouldShow = (lastShown && res.latestPendencyNotif.notifId !== lastShown) || (!lastShown && isRecent);

      if (shouldShow) {
        localStorage.setItem(seenKey, res.latestPendencyNotif.notifId);
        const instantMp = res.myPendency || STATE.dashData?.accounts?.myPendency || null;
        if (instantMp && Number(instantMp.flatPendingTotal || 0) > 0) {
          if (STATE.dashData?.accounts && res.myPendency) {
            STATE.dashData.accounts.myPendency = res.myPendency;
          }
          showPendencyLoginPopup(instantMp);
          refreshDashboard(false); // Refresh silently in background without delaying the popup!
        } else {
          await refreshDashboard(false);
          const freshMp = STATE.dashData?.accounts?.myPendency;
          if (freshMp && Number(freshMp.flatPendingTotal || 0) > 0) showPendencyLoginPopup(freshMp);
        }
      } else if (!lastShown) {
        localStorage.setItem(seenKey, res.latestPendencyNotif.notifId);
      }
    }
  }
}

function startSecurityLivePolling() {
  if (SECURITY_POLL_TIMER) return;
  const role = STATE.user?.role;
  if (role !== "Securities" && role !== "Member" && role !== "Tenant") return;
  const intervalMs = role === "Securities" ? 5000 : 6000;
  SECURITY_POLL_TIMER = setInterval(() => {
    if (!STATE.token || !STATE.user) return;
    pollSecurityUpdatesNow();
  }, intervalMs);
}
/* ==================== GATE ENTRIES RECORD & EXCEL EXPORT (ADMIN, MASTER ADMIN & HEAD) ==================== */

function toLocalYmd(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (isNaN(d.getTime())) return s.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toLocalDateTimeStr(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleString("en-IN", {
    year: "numeric", month: "short", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: true
  });
}

function normalizeGateFlatKey(f) {
  return String(f || "").replace(/^flat\s*/i, "").trim().toLowerCase();
}

function getUnifiedGateEntries() {
  const visitors = STATE.dashData?.gateVisitorEntries || [];
  const guests = STATE.dashData?.gateGuestEntries || [];
  const rows = [];

  visitors.forEach(v => {
    const dateYmd = toLocalYmd(v.entryTime);
    const sortTs = v.entryTime ? (Date.parse(v.entryTime) || 0) : 0;
    rows.push({
      recordId: v.requestId || "",
      entryType: "Unknown Visitor",
      dateYmd,
      sortTs,
      displayTime: toLocalDateTimeStr(v.entryTime) || dateYmd,
      flatNo: String(v.flatNo || "").trim(),
      personName: String(v.visitorName || "").trim(),
      category: String(v.category || "Visitor").trim(),
      guestCount: 1,
      idOrPass: v.idNumber ? `${v.idType || "ID"}: ${v.idNumber}` : (v.idType || "—"),
      vehicleNo: String(v.vehicleNo || "").trim(),
      purposeNotes: String(v.purpose || "").trim(),
      photoUrl: String(v.photoUrl || "").trim(),
      loggedOrRequestedBy: v.loggedBy ? `Guard: ${v.loggedBy}` : "Security",
      status: String(v.status || "Pending").trim(),
      actionBy: v.actionBy ? `${v.actionBy}${v.actionRole ? " (" + v.actionRole + ")" : ""}` : "",
      actionTime: toLocalDateTimeStr(v.actionTime),
      exitTime: toLocalDateTimeStr(v.exitTime)
    });
  });

  guests.forEach(g => {
    const dateYmd = toLocalYmd(g.expectedDate || g.checkedInAt || g.createdAt);
    const sortTs = g.checkedInAt
      ? (Date.parse(g.checkedInAt) || 0)
      : (g.createdAt ? (Date.parse(g.createdAt) || 0) : (dateYmd ? Date.parse(dateYmd) || 0 : 0));
    const timeLabel = formatExpectedTime12h(g.expectedTime);
    rows.push({
      recordId: g.passId || "",
      entryType: "Pre-Approved Guest",
      dateYmd,
      sortTs,
      displayTime: `${g.expectedDate || dateYmd}${timeLabel ? " • " + timeLabel : ""}`,
      flatNo: String(g.flatNo || "").trim(),
      personName: String(g.guestName || "").trim(),
      category: String(g.category || "Guest").trim(),
      guestCount: Number(g.guestCount || 1),
      idOrPass: g.passCode ? `Pass Code: ${g.passCode}` : "—",
      vehicleNo: String(g.vehicleNo || "").trim(),
      purposeNotes: String(g.notes || "").trim(),
      photoUrl: "",
      loggedOrRequestedBy: g.requestedBy ? `${g.requestedBy} (${g.role || "Resident"})` : "Resident",
      status: String(g.status || "Expected").trim(),
      actionBy: g.checkedInBy ? `Gate: ${g.checkedInBy}` : "",
      actionTime: toLocalDateTimeStr(g.checkedInAt),
      exitTime: ""
    });
  });

  return rows.sort((a, b) => (b.sortTs - a.sortTs) || b.dateYmd.localeCompare(a.dateYmd));
}

function viewGateEntriesReport() {
  if (!(STATE.user?.role === "Admin" || STATE.user?.subRole === "Head")) {
    return `<div class="card"><h3>🔒 Restricted</h3><p class="muted-text">Gate Entries Report is available only to Admin, Master Admin, and Head.</p></div>`;
  }

  const all = getUnifiedGateEntries();
  const flatsMap = new Map();
  (STATE.dashData?.flats || []).forEach(f => {
    const k = normalizeGateFlatKey(f.flatNo);
    if (k) flatsMap.set(k, { flatNo: String(f.flatNo).trim(), label: `${f.flatNo} — ${f.ownerName || ""}`.trim() });
  });
  all.forEach(r => {
    const k = normalizeGateFlatKey(r.flatNo);
    if (k && !flatsMap.has(k)) flatsMap.set(k, { flatNo: r.flatNo, label: `Flat ${r.flatNo}` });
  });
  const flatOpts = [...flatsMap.values()]
    .sort((a, b) => a.flatNo.localeCompare(b.flatNo, undefined, { numeric: true }))
    .map(f => `<option value="${esc(f.flatNo)}">${esc(f.label)}</option>`).join("");

  const curYear = new Date().getFullYear();
  const curMonth = `${curYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const todayIso = getLocalTodayIso();
  const yearSet = new Set([curYear - 2, curYear - 1, curYear, curYear + 1]);
  all.forEach(r => {
    const y = Number(String(r.dateYmd || "").slice(0, 4));
    if (y >= 2020 && y <= 2100) yearSet.add(y);
  });
  const yearsSorted = [...yearSet].sort((a, b) => b - a);
  const yearOpts = yearsSorted.map(y => `<option value="${y}" ${y === curYear ? "selected" : ""}>${y}</option>`).join("");

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.9rem;">
        <div>
          <h3 style="margin:0;">🛡️ Visitor List &amp; Gate Entries Record</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.83rem;">
            Complete log of all Security Unknown Visitors &amp; Pre-Approved Guests — filter by Date Range, Month Range, Year Range, or Flat No.
          </p>
          ${STATE.dashData?.visitorClearedBeforeIso ? `<small style="color:#b45309;font-weight:700;display:block;margin-top:4px;">ℹ️ Portal visitor list cleared up to ${esc(new Date(STATE.dashData.visitorClearedBeforeIso).toLocaleString("en-IN"))} (All rows remain safely preserved in Google Sheets).</small>` : ""}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button id="geRefreshBtn" class="btn btn-outline" type="button" onclick="refreshGateEntriesReport(this, false)">🔄 Refresh Gate Logs</button>
          ${STATE.user?.role === "Admin" ? `<button class="btn btn-danger" type="button" onclick="clearProjectVisitorListFromUI(this)">🧹 Clear Visitor List (Keep in Sheet)</button>` : ""}
          <button class="btn btn-success" type="button" onclick="exportGateEntriesExcel()">📥 Export Filtered Excel (.xlsx)</button>
        </div>
      </div>

      <div class="report-filter-bar gate-filter-grid">
        <div>
          <label for="geFilterMode">Period Filter</label>
          <select id="geFilterMode" onchange="toggleGateFilterInputs();renderGateEntriesTable();" style="margin:0;">
            <option value="all">All Dates</option>
            <option value="date">Date Range (From – To)</option>
            <option value="month">Month Range (From – To)</option>
            <option value="year">Year Range (From – To)</option>
          </select>
        </div>

        <div id="geDateFromWrap" class="hidden">
          <label for="geFromDate">From Date</label>
          <input type="date" id="geFromDate" value="${todayIso}" onchange="renderGateEntriesTable()" style="margin:0;" />
        </div>
        <div id="geDateToWrap" class="hidden">
          <label for="geToDate">To Date</label>
          <input type="date" id="geToDate" value="${todayIso}" onchange="renderGateEntriesTable()" style="margin:0;" />
        </div>

        <div id="geMonthFromWrap" class="hidden">
          <label for="geFromMonth">From Month</label>
          <input type="month" id="geFromMonth" value="${curMonth}" onchange="renderGateEntriesTable()" style="margin:0;" />
        </div>
        <div id="geMonthToWrap" class="hidden">
          <label for="geToMonth">To Month</label>
          <input type="month" id="geToMonth" value="${curMonth}" onchange="renderGateEntriesTable()" style="margin:0;" />
        </div>

        <div id="geYearFromWrap" class="hidden">
          <label for="geFromYear">From Year</label>
          <select id="geFromYear" onchange="renderGateEntriesTable()" style="margin:0;">${yearOpts}</select>
        </div>
        <div id="geYearToWrap" class="hidden">
          <label for="geToYear">To Year</label>
          <select id="geToYear" onchange="renderGateEntriesTable()" style="margin:0;">${yearOpts}</select>
        </div>

        <div>
          <label for="geFlat">Flat No.</label>
          <select id="geFlat" onchange="renderGateEntriesTable()" style="margin:0;">
            <option value="">All Flats</option>
            ${flatOpts}
          </select>
        </div>

        <div>
          <label for="geType">Entry Type</label>
          <select id="geType" onchange="renderGateEntriesTable()" style="margin:0;">
            <option value="">All Types</option>
            <option value="Unknown Visitor">Unknown Visitor (Gate)</option>
            <option value="Pre-Approved Guest">Pre-Approved Guest</option>
          </select>
        </div>

        <div>
          <label for="geStatus">Status</label>
          <select id="geStatus" onchange="renderGateEntriesTable()" style="margin:0;">
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Exited">Exited</option>
            <option value="Expected">Expected</option>
            <option value="Checked In">Checked In</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label for="geSearch">Search</label>
          <input id="geSearch" placeholder="Name, Vehicle, ID, Pass, Guard..." oninput="renderGateEntriesTable()" style="margin:0;" />
        </div>

        <div style="align-self:end;">
          <button type="button" class="btn btn-outline full-width" style="padding:0.5rem 0.7rem;" onclick="resetGateEntriesFilters()">↺ Reset Filters</button>
        </div>
      </div>

      <div id="geKpis" class="report-kpi-row"></div>

      <div class="dash-scroll-table" style="max-height:500px;">
        <table>
          <thead>
            <tr>
              <th>Photo</th>
              <th>Date &amp; Time</th>
              <th>Type</th>
              <th>Flat No.</th>
              <th>Visitor / Guest</th>
              <th>ID / Pass &amp; Vehicle</th>
              <th>Purpose / Notes</th>
              <th>Logged / Requested By</th>
              <th>Status &amp; Action By</th>
              <th>Exit Time</th>
            </tr>
          </thead>
          <tbody id="geTbody"></tbody>
        </table>
      </div>
    </div>`;
}

function toggleGateFilterInputs() {
  const mode = $("geFilterMode")?.value || "all";
  $("geDateFromWrap")?.classList.toggle("hidden", mode !== "date");
  $("geDateToWrap")?.classList.toggle("hidden", mode !== "date");
  $("geMonthFromWrap")?.classList.toggle("hidden", mode !== "month");
  $("geMonthToWrap")?.classList.toggle("hidden", mode !== "month");
  $("geYearFromWrap")?.classList.toggle("hidden", mode !== "year");
  $("geYearToWrap")?.classList.toggle("hidden", mode !== "year");
}

function resetGateEntriesFilters() {
  if ($("geFilterMode")) $("geFilterMode").value = "all";
  if ($("geFlat")) $("geFlat").value = "";
  if ($("geType")) $("geType").value = "";
  if ($("geStatus")) $("geStatus").value = "";
  if ($("geSearch")) $("geSearch").value = "";
  toggleGateFilterInputs();
  renderGateEntriesTable();
}

function getGateFilterMeta() {
  const mode = $("geFilterMode")?.value || "all";
  const fromDate = $("geFromDate")?.value || "";
  const toDate = $("geToDate")?.value || "";
  const fromMonth = $("geFromMonth")?.value || "";
  const toMonth = $("geToMonth")?.value || "";
  const fromYear = String($("geFromYear")?.value || "").trim();
  const toYear = String($("geToYear")?.value || "").trim();
  const flat = $("geFlat")?.value || "";
  const type = $("geType")?.value || "";
  const status = $("geStatus")?.value || "";
  const q = ($("geSearch")?.value || "").toLowerCase().trim();

  let periodLabel = "All Dates";
  if (mode === "date") periodLabel = `Date Range: ${fromDate || "Start"} to ${toDate || "End"}`;
  else if (mode === "month") periodLabel = `Month Range: ${fromMonth || "Start"} to ${toMonth || "End"}`;
  else if (mode === "year") periodLabel = `Year Range: ${fromYear || "Start"} to ${toYear || "End"}`;

  return { mode, fromDate, toDate, fromMonth, toMonth, fromYear, toYear, flat, type, status, q, periodLabel };
}

function getFilteredGateEntries() {
  const all = getUnifiedGateEntries();
  const f = getGateFilterMeta();
  const targetFlatKey = normalizeGateFlatKey(f.flat);

  return all.filter(r => {
    const d = String(r.dateYmd || "").trim();
    if (f.mode === "date") {
      if (!d) return false;
      if (f.fromDate && d < f.fromDate) return false;
      if (f.toDate && d > f.toDate) return false;
    } else if (f.mode === "month") {
      const ym = d.slice(0, 7);
      if (!ym) return false;
      const mMin = (f.fromMonth && f.toMonth && f.fromMonth > f.toMonth) ? f.toMonth : f.fromMonth;
      const mMax = (f.fromMonth && f.toMonth && f.fromMonth > f.toMonth) ? f.fromMonth : f.toMonth;
      if (mMin && ym < mMin) return false;
      if (mMax && ym > mMax) return false;
    } else if (f.mode === "year") {
      const yr = d.slice(0, 4);
      if (!yr) return false;
      const yMin = (f.fromYear && f.toYear && f.fromYear > f.toYear) ? f.toYear : f.fromYear;
      const yMax = (f.fromYear && f.toYear && f.fromYear > f.toYear) ? f.fromYear : f.toYear;
      if (yMin && yr < yMin) return false;
      if (yMax && yr > yMax) return false;
    }

    if (targetFlatKey && normalizeGateFlatKey(r.flatNo) !== targetFlatKey) return false;
    if (f.type && r.entryType !== f.type) return false;
    if (f.status && r.status.toLowerCase() !== f.status.toLowerCase()) return false;
    if (f.q) {
      const hay = `${r.recordId} ${r.flatNo} ${r.personName} ${r.category} ${r.idOrPass} ${r.vehicleNo} ${r.purposeNotes} ${r.loggedOrRequestedBy} ${r.actionBy} ${r.status}`.toLowerCase();
      if (!hay.includes(f.q)) return false;
    }
    return true;
  });
}

function renderGateEntriesTable() {
  const list = getFilteredGateEntries();
  const visCnt = list.filter(r => r.entryType === "Unknown Visitor").length;
  const guestCnt = list.filter(r => r.entryType === "Pre-Approved Guest").length;
  const approvedCnt = list.filter(r => ["Approved", "Checked In", "Exited"].includes(r.status)).length;
  const pendingCnt = list.filter(r => ["Pending", "Expected"].includes(r.status)).length;
  const rejectedCnt = list.filter(r => ["Rejected", "Cancelled"].includes(r.status)).length;

  const kpiEl = $("geKpis");
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="stat-box"><h4>Total Entries</h4><p>${list.length}</p></div>
      <div class="stat-box"><h4>Unknown Visitors</h4><p style="color:#b45309;">${visCnt}</p></div>
      <div class="stat-box"><h4>Pre-Approved Guests</h4><p style="color:#2563eb;">${guestCnt}</p></div>
      <div class="stat-box"><h4>Allowed / Checked In</h4><p style="color:#16a34a;">${approvedCnt}</p></div>
      <div class="stat-box"><h4>Pending / Expected</h4><p style="color:#d97706;">${pendingCnt}</p></div>
      <div class="stat-box"><h4>Rejected / Cancelled</h4><p style="color:#dc2626;">${rejectedCnt}</p></div>`;
  }

  const tbody = $("geTbody");
  if (!tbody) return;
  tbody.innerHTML = list.length ? list.map(r => {
    const stCls = (r.status === "Approved" || r.status === "Checked In")
      ? "sec-st-approved"
      : (r.status === "Rejected" || r.status === "Cancelled")
        ? "sec-st-rejected"
        : r.status === "Exited" ? "sec-st-exited" : "sec-st-pending";
    const typeStyle = r.entryType === "Unknown Visitor"
      ? "background:#ffedd5;color:#9a3412;"
      : "background:#dbeafe;color:#1e40af;";
    return `
      <tr>
        <td>${r.photoUrl ? `<a href="${esc(r.photoUrl)}" target="_blank" rel="noopener"><img src="${esc(r.photoUrl)}" style="width:44px;height:44px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;" /></a>` : (r.entryType === "Pre-Approved Guest" ? "🎫" : "👤")}</td>
        <td><b>${esc(r.dateYmd || "—")}</b><br><small class="muted-text">${esc(r.displayTime)}</small></td>
        <td><span class="badge" style="${typeStyle}">${esc(r.entryType)}</span></td>
        <td><b>Flat ${esc(r.flatNo || "—")}</b></td>
        <td><b>${esc(r.personName)}</b>${r.guestCount > 1 ? ` (${r.guestCount})` : ""}<br><span class="badge">${esc(r.category)}</span></td>
        <td><small>${esc(r.idOrPass)}${r.vehicleNo ? `<br>🚗 ${esc(r.vehicleNo)}` : ""}</small></td>
        <td><small>${esc(r.purposeNotes || "—")}</small></td>
        <td><small>${esc(r.loggedOrRequestedBy)}</small></td>
        <td>
          <span class="sec-status-pill ${stCls}">${esc(r.status)}</span>
          ${r.actionBy ? `<br><small class="muted-text">${esc(r.actionBy)}</small>` : ""}
          ${r.actionTime ? `<br><small class="muted-text">${esc(r.actionTime)}</small>` : ""}
        </td>
        <td><small class="muted-text">${esc(r.exitTime || "—")}</small></td>
      </tr>`;
  }).join("") : "<tr><td colspan='10' style='text-align:center;padding:1.4rem;'>No gate entry records match the selected filters.</td></tr>";
}

let LAST_GATE_FETCH_TS = 0;

function autoRefreshGateEntriesIfNeeded() {
  const now = Date.now();
  if (now - LAST_GATE_FETCH_TS < 4000) return;
  LAST_GATE_FETCH_TS = now;
  refreshGateEntriesReport(null, false, true);
}

async function refreshGateEntriesReport(btnEl, includeCleared = false, silent = false) {
  const btn = btnEl || $("geRefreshBtn");
  const orig = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Refreshing..."; }
  try {
    const res = await apiCall({ action: "getGateEntriesReport", includeCleared });
    if (!res.ok) {
      if (!silent) alert(res.error || "Could not refresh gate entries.");
      return;
    }
    STATE.dashData = STATE.dashData || {};
    STATE.dashData.visitorClearedBeforeIso = res.visitorClearedBeforeIso || "";
    STATE.dashData.gateVisitorEntries = res.gateVisitorEntries || [];
    STATE.dashData.gateGuestEntries = res.gateGuestEntries || [];
    const k = "gvh_dash_v132_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");
    try { localStorage.setItem(k, JSON.stringify(STATE.dashData)); } catch (e) {}
    buildTabs();
    if (STATE.activeTab === "gateEntriesReport") {
      renderGateEntriesTable();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = orig || "🔄 Refresh Gate Logs"; }
  }
}

async function clearProjectVisitorListFromUI(btnEl) {
  if (!confirm("Clear the current Visitor List from the app/portal view?\n\nNote: NO data will be deleted from Google Sheets — all records remain safely stored in your spreadsheet.")) return;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Clearing..."; }
  try {
    const res = await apiCall({ action: "clearProjectVisitorList" });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      await refreshGateEntriesReport(null, false);
    }
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "🧹 Clear Visitor List (Keep in Sheet)"; }
  }
}

function exportGateEntriesExcel() {
  const list = getFilteredGateEntries();
  const f = getGateFilterMeta();
  const flatTag = f.flat ? `Flat_${String(f.flat).replace(/[^a-zA-Z0-9_-]/g, "")}` : "AllFlats";
  const periodTag = f.mode === "date"
    ? `${f.fromDate || "start"}_to_${f.toDate || "end"}`
    : f.mode === "month"
      ? `${f.fromMonth || "start"}_to_${f.toMonth || "end"}`
      : f.mode === "year"
        ? `${f.fromYear || "start"}_to_${f.toYear || "end"}`
        : "AllDates";
  const fn = `${getSocietyBrand().shortCode}_Gate_Entries_${flatTag}_${periodTag}_${getLocalTodayIso()}.xlsx`;

  const flatRowsObj = list.map((r, idx) => ({
    "Sr. No.": idx + 1,
    "Record ID": sanitizeExcelCell(r.recordId),
    "Date": sanitizeExcelCell(r.dateYmd),
    "Entry / Expected Time": sanitizeExcelCell(r.displayTime),
    "Entry Type": sanitizeExcelCell(r.entryType),
    "Flat No.": sanitizeExcelCell(r.flatNo),
    "Visitor / Guest Name": sanitizeExcelCell(r.personName),
    "Category": sanitizeExcelCell(r.category),
    "Count": Number(r.guestCount || 1),
    "ID Proof / Pass Code": sanitizeExcelCell(r.idOrPass),
    "Vehicle No.": sanitizeExcelCell(r.vehicleNo),
    "Purpose / Notes": sanitizeExcelCell(r.purposeNotes),
    "Logged / Requested By": sanitizeExcelCell(r.loggedOrRequestedBy),
    "Status": sanitizeExcelCell(r.status),
    "Approved / Checked In By": sanitizeExcelCell(r.actionBy),
    "Action / Check-In Time": sanitizeExcelCell(r.actionTime),
    "Exit Time": sanitizeExcelCell(r.exitTime),
    "Photo URL": sanitizeExcelCell(r.photoUrl)
  }));

  if (typeof XLSX === "undefined") {
    return downloadCsvFallback(flatRowsObj, fn.replace(/\.xlsx$/i, ".csv"));
  }

  const wb = XLSX.utils.book_new();

  // Sheet 1: Gate Entries
  const aoa = [
    [`${getSocietyBrand().fullName.toUpperCase()} — GATE ENTRIES REPORT`],
    [
      `Filter: ${f.periodLabel} | Flat: ${f.flat || "All Flats"} | Type: ${f.type || "All"} | Status: ${f.status || "All"} | Exported By: ${STATE.user?.name || "Admin"} (${new Date().toLocaleString("en-IN")})`
    ],
    [],
    [
      "Sr. No.", "Record ID", "Date", "Entry / Expected Time", "Entry Type", "Flat No.",
      "Visitor / Guest Name", "Category", "Count", "ID Proof / Pass Code", "Vehicle No.",
      "Purpose / Notes", "Logged / Requested By", "Status", "Approved / Checked In By",
      "Action / Check-In Time", "Exit Time", "Photo URL"
    ]
  ];

  if (list.length) {
    list.forEach((r, idx) => {
      aoa.push([
        idx + 1,
        sanitizeExcelCell(r.recordId),
        sanitizeExcelCell(r.dateYmd),
        sanitizeExcelCell(r.displayTime),
        sanitizeExcelCell(r.entryType),
        sanitizeExcelCell(r.flatNo),
        sanitizeExcelCell(r.personName),
        sanitizeExcelCell(r.category),
        Number(r.guestCount || 1),
        sanitizeExcelCell(r.idOrPass),
        sanitizeExcelCell(r.vehicleNo),
        sanitizeExcelCell(r.purposeNotes),
        sanitizeExcelCell(r.loggedOrRequestedBy),
        sanitizeExcelCell(r.status),
        sanitizeExcelCell(r.actionBy),
        sanitizeExcelCell(r.actionTime),
        sanitizeExcelCell(r.exitTime),
        sanitizeExcelCell(r.photoUrl)
      ]);
    });
  } else {
    aoa.push(["", "", "", "", "", "", "No matching gate entries for selected filter", "", "", "", "", "", "", "", "", "", "", ""]);
  }

  const wsMain = XLSX.utils.aoa_to_sheet(aoa);
  wsMain["!cols"] = [
    { wch: 8 }, { wch: 22 }, { wch: 12 }, { wch: 22 }, { wch: 18 }, { wch: 10 },
    { wch: 22 }, { wch: 18 }, { wch: 7 }, { wch: 22 }, { wch: 16 },
    { wch: 28 }, { wch: 22 }, { wch: 13 }, { wch: 22 },
    { wch: 22 }, { wch: 22 }, { wch: 42 }
  ];
  XLSX.utils.book_append_sheet(wb, wsMain, "Gate Entries");

  // Sheet 2: Summary Breakdown
  const flatCounts = {};
  const statusCounts = {};
  list.forEach(r => {
    const fl = r.flatNo || "Unknown";
    flatCounts[fl] = (flatCounts[fl] || 0) + 1;
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
  });

  const sumAoA = [
    ["Gate Entries Summary"],
    ["Period Filter", f.periodLabel],
    ["Flat Filter", f.flat || "All Flats"],
    ["Entry Type Filter", f.type || "All Types"],
    ["Status Filter", f.status || "All Statuses"],
    ["Total Matching Entries", list.length],
    ["Unknown Visitors", list.filter(r => r.entryType === "Unknown Visitor").length],
    ["Pre-Approved Guests", list.filter(r => r.entryType === "Pre-Approved Guest").length],
    [],
    ["Status Breakdown", "Count"],
    ...Object.keys(statusCounts).sort().map(k => [sanitizeExcelCell(k), statusCounts[k]]),
    [],
    ["Flat-Wise Gate Entries", "Count"],
    ...Object.keys(flatCounts)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map(fl => [sanitizeExcelCell("Flat " + fl), flatCounts[fl]])
  ];
  const wsSum = XLSX.utils.aoa_to_sheet(sumAoA);
  wsSum["!cols"] = [{ wch: 28 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsSum, "Summary");

  saveExcelWorkbook(wb, fn);
}
/* ==================== NATIVE ANDROID APP BRIDGE & SMART MOBILE DOWNLOAD PROMPT ==================== */

function isInsideNativeAndroidApp() {
  return typeof window.GvhAndroid !== "undefined" && window.GvhAndroid !== null;
}

function isInsideNativeIosApp() {
  return typeof window.GvhIos !== "undefined" && window.GvhIos !== null;
}

function isInsideNativeMobileApp() {
  return isInsideNativeAndroidApp() || isInsideNativeIosApp();
}

function getNativeBridge() {
  return isInsideNativeAndroidApp() ? window.GvhAndroid : (isInsideNativeIosApp() ? window.GvhIos : null);
}

function isStandalonePwa() {
  return window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone === true;
}

function syncSessionToNativeAndroidApp() {
  if (!isInsideNativeAndroidApp() || !STATE.token || !STATE.user) return;
  try {
    if (typeof window.GvhAndroid.saveSession === "function") {
      window.GvhAndroid.saveSession(
        API_URL,
        String(STATE.token || ""),
        String(STATE.user.role || ""),
        String(STATE.user.flatNo || ""),
        String(STATE.user.name || "")
      );
    }
  } catch (e) {}
}

function clearNativeAndroidSession() {
  if (!isInsideNativeAndroidApp()) return;
  try {
    if (typeof window.GvhAndroid.clearSession === "function") {
      window.GvhAndroid.clearSession();
    }
  } catch (e) {}
}

window.onGvhNativeFcmToken = async function(fcmToken) {
  const tok = String(fcmToken || "").trim();
  if (!tok || tok.length < 20) return;
  PENDING_NATIVE_FCM_TOKEN = tok;
  if (!STATE.token || !STATE.user) return;
  try {
    const res = await apiCall({ action: "registerPushDevice", fcmToken: tok, platform: "android-native" });
    if (res && res.ok && $("enablePushBtn")) {
      $("enablePushBtn").textContent = "✓ Lock-Screen Ring ON";
    }
  } catch (e) {}
};

window.onGvhNativePushEvent = function(pushType, payloadJson) {
  const t = String(pushType || "").trim().toUpperCase();
  if (!t || !STATE.token || !STATE.user) return;
  let parsed = null;
  if (payloadJson) {
    try { parsed = typeof payloadJson === "string" ? JSON.parse(payloadJson) : payloadJson; } catch (e) {}
  }
  handleIncomingPushData({ type: t, pendencyJson: parsed || "" });
};

window.onGvhNativeVisitorAction = function(reqId, decision) {
  stopVisitorRingtone();
  stopBackgroundVisitorAlertLoop();
  $("visitorCallModal")?.classList.add("hidden");
  ACTIVE_VISITOR_MODAL_REQ = null;
  if (decision) {
    showLiveFlashToast(
      decision === "Approved" ? "✅ Visitor Approved" : "❌ Visitor Rejected",
      "Gate decision synced with Security."
    );
  }
  pollSecurityUpdatesNow();
};

function initMobileAppDownloadPrompt() {
  const banner = $("mobileAppBanner");
  const titleEl = $("mabTitle");
  const descEl = $("mabDesc");
  const btnEl = $("mabActionBtn");
  const installBtn = $("installAppBtn");
  if (!banner) return;

  if (isInsideNativeMobileApp() || window.Capacitor?.isNativePlatform?.()) {
    banner.classList.add("hidden");
    if (installBtn) installBtn.classList.add("hidden");
    if ($("ribbonAppDlBtn")) $("ribbonAppDlBtn").classList.add("hidden");
    return;
  }

  const ua = navigator.userAgent || "";
  const isAndroid = /android/i.test(ua);
  const isIos = /iphone|ipad|ipod/i.test(ua);

  if (installBtn && !isStandalonePwa()) {
    installBtn.classList.remove("hidden");
    installBtn.textContent = isAndroid ? "📲 Get Android App" : (isIos ? "📲 Install iPhone App" : "💻 Install Desktop App");
  }

  const dismissedAt = Number(localStorage.getItem("gvh_mab_dismissed_at") || 0);
  if (dismissedAt && (Date.now() - dismissedAt) < 7 * 24 * 60 * 60 * 1000) {
    banner.classList.add("hidden");
    return;
  }

  if (isAndroid && ANDROID_APK_DOWNLOAD_URL) {
    titleEl.textContent = "Install GVH Society Android App (Locked-Screen Ringing)";
    descEl.textContent = "Download the lightweight Android app so Gate Visitor approvals ring & pop up even when your screen is locked.";
    btnEl.textContent = "⬇️ Download APK";
    btnEl.href = ANDROID_APK_DOWNLOAD_URL;
    banner.classList.remove("hidden");
  } else if (isIos && !isStandalonePwa()) {
    titleEl.textContent = "Download Dixit Society iPhone (iOS) App";
    descEl.textContent = "Install the full-screen iPhone App directly from this web portal (Camera, Mic, Calls, Video & Alerts).";
    btnEl.textContent = "🍎 Download iPhone App";
    btnEl.href = IOS_APP_DOWNLOAD_URL || IOS_PROFILE_DOWNLOAD_URL;
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }
}

function handleMobileAppBannerAction(e) {
  const ua = navigator.userAgent || "";
  const isIos = /iphone|ipad|ipod/i.test(ua);
  if (isIos && !IOS_APP_DOWNLOAD_URL) {
    e.preventDefault();
    openIosInstallModal();
  }
}

function dismissMobileAppBanner() {
  localStorage.setItem("gvh_mab_dismissed_at", String(Date.now()));
  $("mobileAppBanner")?.classList.add("hidden");
}

function openIosInstallModal() {
  const nativeLnk = $("iosNativeIpaLink");
  if (nativeLnk) {
    if (IOS_APP_DOWNLOAD_URL) {
      nativeLnk.href = IOS_APP_DOWNLOAD_URL;
      nativeLnk.classList.remove("hidden");
    } else {
      nativeLnk.classList.add("hidden");
    }
  }
  $("iosInstallModal")?.classList.remove("hidden");
}

function closeIosInstallModal() {
  $("iosInstallModal")?.classList.add("hidden");
}
/* ==================== INSTANT TAB HISTORY & ANDROID HARDWARE BACK HANDLER ==================== */

function switchPortalTab(tabId) {
  if (tabId !== "electionPortal" && typeof stopElectionTimers === "function") stopElectionTimers();
  if (tabId !== "secureComm") {
    document.body.classList.remove("dc-mobile-lock");
    if (typeof COMM_STATE !== "undefined") COMM_STATE.mobileChatOpen = false;
  }
  if (STATE.activeTab && STATE.activeTab !== tabId) {
    TAB_HISTORY.push(STATE.activeTab);
    if (TAB_HISTORY.length > 25) TAB_HISTORY.shift();
  }
  STATE.activeTab = tabId;
  buildTabs();
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "instant" });
}

window.handleGvhBackPress = function() {
  if ($("voiceCallModal") && !$("voiceCallModal").classList.contains("hidden")) {
    return true;
  }
  if (STATE.activeTab === "secureComm" && window.innerWidth <= 820 && COMM_STATE.mobileChatOpen) {
    closeMobileCommChat();
    return true;
  }
  if ($("docPreviewModal") && !$("docPreviewModal").classList.contains("hidden")) {
    closeDocPreviewModal();
    return true;
  }
  const openModals = [
    ["commMsgInfoModal", closeCommMsgInfoModal],
    ["forgotPwdModal", closeForgotPasswordModal],
    ["commDeleteModal", closeCommDeleteModal],
    ["commForwardModal", closeCommForwardModal],
    ["ownerKysmReviewModal", closeOwnerKysmReviewModal],
    ["scannedVehicleModal", closeScannedVehicleModal],
    ["parkingStickerModal", closeParkingStickerModal],
    ["groupCallPickerModal", closeGroupCallPicker],
    ["recordViewerModal", closeRecordViewer],
    ["settleAdvanceModal", closeSettleAdvanceModal],
    ["noticeSeenModal", closeNoticeSeenModal],
    ["kysmModal", closeKysmModal],
    ["notifModal", closeNotifDrawer],
    ["cellViewerModal", closeCellViewer],
    ["iosInstallModal", closeIosInstallModal],
    ["forcePwChangeModal", closeForcePwModal],
    ["authModal", closeAuthModal]
  ];
  for (const [id, fn] of openModals) {
    if ($(id) && !$(id).classList.contains("hidden")) {
      fn();
      return true;
    }
  }
  if (STATE.token && STATE.user) {
    if (TAB_HISTORY.length > 0) {
      STATE.activeTab = TAB_HISTORY.pop();
      buildTabs();
      renderActiveTab();
      return true;
    }
    const defaultTab = STATE.user.role === "Securities" ? "secEntry" : "overview";
    if (STATE.activeTab !== defaultTab) {
      STATE.activeTab = defaultTab;
      buildTabs();
      renderActiveTab();
      return true;
    }
  }
  return false;
};
/* ==================== VEHICLE OWNER SEARCH ACROSS ALL PORTALS + COPY & DIALER ==================== */

let LAST_VEH_FETCH_TS = 0;

function getMergedVehicleDirectory() {
  const base = Array.isArray(STATE.dashData?.vehicleDirectory) ? STATE.dashData.vehicleDirectory.slice() : [];
  const seen = new Set(base.map(v =>
    `${String(v.source || "").toLowerCase()}|${String(v.regNo || "").toUpperCase()}|${String(v.flatNo || "").toLowerCase()}|${String(v.ownerName || "").toLowerCase()}`
  ));

  const addIfNew = item => {
    const key = `${String(item.source || "").toLowerCase()}|${String(item.regNo || "").toUpperCase()}|${String(item.flatNo || "").toLowerCase()}|${String(item.ownerName || "").toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    base.push(item);
  };

  const visPool = [
    ...(STATE.dashData?.visitorRequests || []),
    ...(STATE.dashData?.gateVisitorEntries || [])
  ];
  visPool.forEach(v => {
    const regNo = String(v.vehicleNo || "").trim().toUpperCase();
    if (!regNo || /^(on foot|none|na|n\/a|-)$/i.test(regNo)) return;
    addIfNew({
      source: "Gate Visitor Log",
      regNo,
      model: v.category || "Visitor Vehicle",
      vehicleType: v.category || "Visitor",
      fuel: "",
      rtoType: "",
      flatNo: String(v.flatNo || "").trim(),
      ownerName: String(v.visitorName || "Visitor").trim(),
      roleLabel: "Visitor",
      contactNo: "",
      loggedAt: String(v.entryTime || "").slice(0, 10),
      status: String(v.status || "Pending").trim(),
      extraNote: [v.purpose, v.loggedBy ? `Guard: ${v.loggedBy}` : ""].filter(Boolean).join(" • ")
    });
  });

  const guestPool = [
    ...(STATE.dashData?.preapprovedGuests || []),
    ...(STATE.dashData?.gateGuestEntries || [])
  ];
  guestPool.forEach(g => {
    const regNo = String(g.vehicleNo || "").trim().toUpperCase();
    if (!regNo || /^(on foot|none|na|n\/a|-)$/i.test(regNo)) return;
    addIfNew({
      source: "Pre-Approved Guest",
      regNo,
      model: g.category || "Guest Vehicle",
      vehicleType: g.category || "Guest",
      fuel: "",
      rtoType: "",
      flatNo: String(g.flatNo || "").trim(),
      ownerName: String(g.guestName || "Guest").trim(),
      roleLabel: `Guest (Flat ${g.flatNo || ""})`,
      contactNo: "",
      loggedAt: String(g.expectedDate || "").slice(0, 10),
      status: String(g.status || "Expected").trim(),
      extraNote: g.requestedBy ? `Invited by ${g.requestedBy} (${g.role || "Resident"})` : ""
    });
  });

  return base;
}

function autoRefreshVehiclesIfNeeded() {
  const now = Date.now();
  if (now - LAST_VEH_FETCH_TS < 4000) return;
  LAST_VEH_FETCH_TS = now;
  refreshVehicleDirectory(null, true);
}

async function refreshVehicleDirectory(btnEl = null, silent = false) {
  if (btnEl?.disabled) return;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Syncing..."; }
  try {
    const res = await apiCall({ action: "getVehicleDirectory" });
    if (res && res.ok) {
      STATE.dashData.vehicleDirectory = res.vehicleDirectory || [];
      if (Array.isArray(res.myRegisteredVehicles)) {
        STATE.dashData.myRegisteredVehicles = res.myRegisteredVehicles;
      }
      LAST_VEHICLE_FETCH_TS = Date.now();
      if (STATE.activeTab === "vehicleSearch") {
        $("portalContent").innerHTML = viewVehicleSearch();
        renderVehicleSearchTable();
      }
    } else if (!silent) {
      alert(res?.error || "Could not refresh vehicles.");
    }
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "🔄 Refresh Vehicles"; }
  }
}

function getVehicleTypeIcon(vType) {
  const t = String(vType || "").toLowerCase();
  if (t.includes("bike") || t.includes("motor")) return "🏍️";
  if (t.includes("scoot") || t.includes("activa")) return "🛵";
  return "🚗";
}

function getVehicleQrScanUrl(qrToken) {
  const base = window.location.href.split("?")[0].split("#")[0].replace(/[^/]*$/, "");
  const cleanBase = base.startsWith("http") ? base : "https://socities.github.io/web/";
  return `${cleanBase}?vehQr=${encodeURIComponent(String(qrToken || "").trim())}`;
}

function generateQrDataUrl(text, cellSize = 6, margin = 3) {
  try {
    if (typeof window.qrcode === "function") {
      const qr = window.qrcode(0, "M");
      qr.addData(String(text || ""));
      qr.make();
      const count = qr.getModuleCount();
      const size = (count + margin * 2) * cellSize;
      const c = document.createElement("canvas");
      c.width = size; c.height = size;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#0f172a";
      for (let r = 0; r < count; r++) {
        for (let col = 0; col < count; col++) {
          if (qr.isDark(r, col)) {
            ctx.fillRect((col + margin) * cellSize, (r + margin) * cellSize, cellSize, cellSize);
          }
        }
      }
      return c.toDataURL("image/png");
    }
  } catch (e) {}
  return `https://api.qrserver.com/v1/create-qr-code/?size=260x260&ecc=M&data=${encodeURIComponent(String(text || ""))}`;
}

let LAST_VEHICLE_LOOKUP_MATCHES = null;
let LAST_VEHICLE_LOOKUP_QUERY = "";
let ACTIVE_STICKER_VEHICLE = null;

function viewVehicleSearch() {
  const isMemberOrTenant = STATE.user?.role === "Member" || STATE.user?.role === "Tenant";
  if (isMemberOrTenant) {
    return viewResidentPrivateVehicleAndQr();
  }

  const list = getMergedVehicleDirectory();
  const residentCnt = list.filter(v => v.source === "KYSM Resident").length;
  const gateCnt = list.length - residentCnt;

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0;">🚗 Vehicle Owner &amp; Gate Vehicle Directory (Management View)</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            Search resident vehicles (from KYSM forms) and visitor/guest vehicles — tap any owner's contact number to copy &amp; dial, or generate any resident's Parking Sticker QR.
          </p>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
          <span id="vsResBadge" class="badge" style="background:#dcfce7;color:#166534;">🏠 Resident Vehicles: ${residentCnt}</span>
          <span id="vsGateBadge" class="badge" style="background:#ffedd5;color:#9a3412;">🚧 Visitor / Guest Vehicles: ${gateCnt}</span>
          <button id="vsRefreshBtn" type="button" class="btn btn-outline" style="padding:0.32rem 0.7rem;font-size:0.78rem;" onclick="refreshVehicleDirectory(this, false)">🔄 Refresh Vehicles</button>
        </div>
      </div>

      <div class="report-filter-bar" style="margin-bottom:0.85rem;">
        <div style="grid-column:span 2;">
          <label for="vsSearchInput">Search Vehicle Number, Flat No., Owner / Visitor Name, or Model</label>
          <input id="vsSearchInput" placeholder="e.g. RJ14, 8989, 401, Swift, Kapil..." oninput="renderVehicleSearchTable()" style="margin:0;" />
        </div>
        <div>
          <label for="vsSourceFilter">Vehicle Source</label>
          <select id="vsSourceFilter" onchange="renderVehicleSearchTable()" style="margin:0;">
            <option value="ALL">All Vehicles (${list.length})</option>
            <option value="KYSM Resident">Resident Vehicles — KYSM (${residentCnt})</option>
            <option value="GATE">Visitor &amp; Guest Vehicles (${gateCnt})</option>
          </select>
        </div>
        <div>
          <label for="vsTypeFilter">Vehicle Type</label>
          <select id="vsTypeFilter" onchange="renderVehicleSearchTable()" style="margin:0;">
            <option value="ALL">All Types</option>
            <option value="Car">Car (4-Wheeler)</option>
            <option value="Bike">Bike</option>
            <option value="Scooter">Scooter</option>
          </select>
        </div>
      </div>

      <div class="dash-scroll-table" style="max-height:520px;">
        <table>
          <thead>
            <tr>
              <th>Vehicle Reg. No.</th>
              <th>Model &amp; Type</th>
              <th>Flat No.</th>
              <th>Owner / Visitor Name</th>
              <th>Source &amp; Status</th>
              <th>Contact &amp; Parking QR</th>
            </tr>
          </thead>
          <tbody id="vsTbody"></tbody>
        </table>
      </div>
    </div>`;
}

function viewResidentPrivateVehicleAndQr() {
  const isTenant = STATE.user?.role === "Tenant";
  const myVehicles = STATE.dashData?.myRegisteredVehicles || [];

  const stickerCardsHtml = myVehicles.length ? `
    <div class="veh-sticker-grid">
      ${myVehicles.map((v, idx) => {
        const icon = getVehicleTypeIcon(v.vehicleType);
        const qrUrl = getVehicleQrScanUrl(v.qrToken);
        const qrImgSrc = generateQrDataUrl(qrUrl, 5, 3);
        const themeCls = isTenant ? "theme-tenant" : "theme-member";
        return `
          <div class="veh-sticker-card ${themeCls}">
            <div class="vsc-head">
              <span class="vsc-role-pill">${isTenant ? "🏠 TENANT PASS" : "🔑 MEMBER / OWNER PASS"}</span>
              <span class="vsc-type-pill">${icon} ${esc(v.vehicleType || "Vehicle")}</span>
            </div>
            <div class="vsc-body">
              <div class="vsc-reg-plate">${esc(v.regNo)}</div>
              <div style="font-size:0.84rem;font-weight:800;color:#1e293b;">${esc(v.model)}${v.fuel ? ` • ${esc(v.fuel)}` : ""}</div>
              <div style="font-size:0.75rem;color:#64748b;margin-top:2px;">Flat ${esc(v.flatNo)} • ${esc(v.ownerName)}</div>
              <div class="vsc-qr-box">
                <img src="${esc(qrImgSrc)}" alt="QR for ${esc(v.regNo)}" style="width:152px;height:152px;display:block;" />
              </div>
              <div style="font-size:0.68rem;color:#64748b;font-weight:700;">Sticker ID: <code>${esc(v.qrToken)}</code></div>
              <div class="vsc-actions">
                <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.76rem;" onclick="openMyParkingStickerModal(${idx})">👁️ Preview Sticker</button>
                <button type="button" class="btn btn-success" style="padding:0.35rem 0.65rem;font-size:0.76rem;" onclick="downloadMyParkingStickerDirect(${idx})">⬇️ Download PNG</button>
              </div>
            </div>
          </div>`;
      }).join("")}
    </div>` : `
    <div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:12px;padding:1rem;text-align:center;">
      <div style="font-size:1.5rem;margin-bottom:0.35rem;">🚗 🏍️ 🛵</div>
      <div style="font-weight:800;color:#92400e;">No Registered Vehicles Found in Your KYSM Form</div>
      <p class="muted-text" style="font-size:0.82rem;margin:0.3rem 0 0.75rem;">
        Register your Car, Bike, or Scooter inside your <b>KYSM Form</b> to generate individual scannable Vehicle Parking Sticker QR Codes.
      </p>
      <button type="button" class="btn btn-success" onclick="openKysmModal()">📋 Open KYSM Form &amp; Register Vehicles</button>
    </div>`;

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.75rem;">
        <div>
          <h3 style="margin:0;color:#1e1b4b;">🔍 Stuck by a Parked Vehicle? Exact Vehicle Number Lookup</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            🔒 To protect resident privacy, the society's full vehicle directory is hidden. Enter the <b>exact Vehicle Registration Number</b> blocking you to find that individual vehicle owner's contact details.
          </p>
        </div>
      </div>

      <div class="veh-privacy-search-box">
        <form onsubmit="submitPrivateVehicleLookup(event)" style="display:flex;gap:0.55rem;flex-wrap:wrap;align-items:flex-end;">
          <div style="flex:1;min-width:220px;">
            <label for="vsPrivateRegInput" style="font-weight:800;color:#1e1b4b;">Enter Exact Vehicle Registration Number</label>
            <input id="vsPrivateRegInput" value="${esc(LAST_VEHICLE_LOOKUP_QUERY)}" placeholder="e.g., RJ14 XC 0377 (spaces optional)" required autocomplete="off" style="margin:0;text-transform:uppercase;font-weight:800;letter-spacing:0.05em;" />
          </div>
          <button id="vsPrivateLookupBtn" type="submit" class="btn" style="background:#312e81;color:#fff;padding:0.6rem 1.2rem;">🔍 Find Vehicle Owner</button>
        </form>
        <div id="vsPrivateResultSlot">${renderPrivateLookupResultHtml()}</div>
      </div>
    </div>

    <div class="card" style="border-top:4px solid ${isTenant ? "#0f766e" : "#312e81"};">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.6rem;margin-bottom:0.65rem;">
        <div>
          <h3 style="margin:0;color:${isTenant ? "#0f766e" : "#1e1b4b"};">🏷️ My Vehicle Parking Sticker QR Codes (${myVehicles.length})</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.83rem;">
            Each vehicle registered in your KYSM gets its own unique QR pass (${isTenant ? "<b>Emerald Teal — Tenant Format</b>" : "<b>Royal Indigo & Gold — Member/Owner Format</b>"}). Scanning with any Android or iPhone camera shows your vehicle card only to logged-in society users.
          </p>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" style="padding:0.32rem 0.7rem;font-size:0.78rem;" onclick="openKysmModal()">✏️ Update KYSM Vehicles</button>
          <button type="button" class="btn btn-outline" style="padding:0.32rem 0.7rem;font-size:0.78rem;" onclick="refreshVehicleDirectory(this, false)">🔄 Sync My Vehicles</button>
        </div>
      </div>
      ${stickerCardsHtml}
    </div>`;
}

function renderPrivateLookupResultHtml() {
  if (LAST_VEHICLE_LOOKUP_MATCHES === null) return "";
  if (!LAST_VEHICLE_LOOKUP_MATCHES.length) {
    return `<div style="margin-top:0.85rem;padding:0.75rem 0.9rem;background:#fef2f2;border:1.5px solid #fca5a5;border-radius:10px;color:#991b1b;font-size:0.85rem;font-weight:700;">
      ❌ No vehicle found matching registration number <b>${esc(LAST_VEHICLE_LOOKUP_QUERY)}</b>. Double-check the full registration number (e.g., RJ14XC0377) or contact Security Desk.
    </div>`;
  }
  return LAST_VEHICLE_LOOKUP_MATCHES.map(v => renderVehicleOwnerActionCardHtml(v)).join("");
}

function renderVehicleOwnerActionCardHtml(v) {
  const isTenant = String(v.roleLabel || "").toLowerCase() === "tenant";
  const icon = getVehicleTypeIcon(v.vehicleType);
  const digits = String(v.contactNo || "").replace(/\D/g, "");
  return `
    <div class="veh-lookup-result-card ${isTenant ? "is-tenant" : ""}">
      <div class="sv-card-top-badges">
        <span class="badge" style="background:${isTenant ? "#ccfbf1;color:#0f766e" : "#e0e7ff;color:#312e81"};font-weight:800;">
          ${icon} ${esc(v.vehicleType || "Vehicle")} &bull; ${esc(v.roleLabel || v.source)}
        </span>
        <span class="badge" style="background:#fef3c7;color:#92400e;font-size:0.8rem;font-weight:800;">🏠 Flat ${esc(v.flatNo || "—")}</span>
      </div>
      <h4 class="sv-card-reg-title">${esc(v.regNo)} — ${esc(v.model)}</h4>

      <div class="sv-detail-grid">
        <div class="sv-detail-tile">
          <div class="sv-detail-lbl">Registered Owner</div>
          <div class="sv-detail-val">${esc(v.ownerName)}</div>
        </div>
        <div class="sv-detail-tile">
          <div class="sv-detail-lbl">Vehicle Type &amp; Fuel</div>
          <div class="sv-detail-val">${icon} ${esc(v.vehicleType || "Vehicle")}${v.fuel ? ` &bull; ${esc(v.fuel)}` : ""}</div>
        </div>
      </div>

      <div class="sv-action-stack">
        ${(v.canChatWithOwner || v.canCallWithOwner) ? `
          <div class="sv-comm-row">
            ${v.canChatWithOwner ? `<button type="button" class="btn sv-comm-btn" style="background:#312e81;color:#fff;" onclick="startCommFromVehicleCard('${esc(v.ownerCommKey)}','chat')"><span>💬</span><span>Chat in App</span></button>` : ""}
            ${v.canCallWithOwner ? `<button type="button" class="btn sv-comm-btn" style="background:#d97706;color:#fff;" onclick="startCommFromVehicleCard('${esc(v.ownerCommKey)}','call')"><span>📞</span><span>Call in App</span></button>` : ""}
          </div>` : ""}
        ${digits
          ? `<button type="button" class="dial-copy-btn sv-dial-full-btn" onclick="copyAndDialPhone('${esc(digits)}', '${esc(v.ownerName)}')">
               <span class="sv-dial-num">📞 ${esc(digits)}</span>
               <span class="sv-dial-sub">Tap to Copy &amp; Open Mobile Dialer</span>
             </button>`
          : `<div class="muted-text" style="font-size:0.8rem;text-align:center;">Mobile number not provided (${esc(v.source)}).</div>`}
      </div>
    </div>`;
}

async function submitPrivateVehicleLookup(e) {
  e.preventDefault();
  const regNo = ($("vsPrivateRegInput")?.value || "").trim().toUpperCase();
  if (!regNo) return;
  const btn = $("vsPrivateLookupBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Searching..."; }
  try {
    const res = await apiCall({ action: "lookupVehicleByRegNo", regNo });
    if (!res.ok) {
      alert(res.error || "Lookup failed.");
      return;
    }
    LAST_VEHICLE_LOOKUP_QUERY = regNo;
    LAST_VEHICLE_LOOKUP_MATCHES = res.matches || [];
    const slot = $("vsPrivateResultSlot");
    if (slot) slot.innerHTML = renderPrivateLookupResultHtml();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "🔍 Find Vehicle Owner"; }
  }
}

function renderVehicleSearchTable() {
  if (STATE.user?.role === "Member" || STATE.user?.role === "Tenant") return;
  const list = getMergedVehicleDirectory();
  const qRaw = ($("vsSearchInput")?.value || "").trim().toLowerCase();
  const qCompact = qRaw.replace(/[^a-z0-9]/g, "");
  const srcFilter = $("vsSourceFilter")?.value || "ALL";
  const typeFilter = ($("vsTypeFilter")?.value || "ALL").toLowerCase();

  const filtered = list.filter(v => {
    if (srcFilter === "KYSM Resident" && v.source !== "KYSM Resident") return false;
    if (srcFilter === "GATE" && v.source === "KYSM Resident") return false;
    if (typeFilter !== "all" && !String(v.vehicleType || "").toLowerCase().includes(typeFilter)) return false;
    if (qRaw) {
      const hay = `${v.regNo} ${v.model} ${v.vehicleType} ${v.flatNo} ${v.ownerName} ${v.roleLabel} ${v.source} ${v.extraNote}`.toLowerCase();
      const hayCompact = String(v.regNo || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!hay.includes(qRaw) && (!qCompact || !hayCompact.includes(qCompact))) return false;
    }
    return true;
  });

  const tbody = $("vsTbody");
  if (!tbody) return;
  window._ADMIN_FILTERED_VEHICLES = filtered;
  tbody.innerHTML = filtered.length ? filtered.map((v, idx) => {
    const isKysm = v.source === "KYSM Resident";
    const srcStyle = isKysm ? "background:#dcfce7;color:#166534;" : "background:#ffedd5;color:#9a3412;";
    const digits = String(v.contactNo || "").replace(/\D/g, "");
    const phoneBtn = digits
      ? `<button type="button" class="dial-copy-btn" onclick="copyAndDialPhone('${esc(digits)}', '${esc(v.ownerName)}')">📞 ${esc(digits)}</button>`
      : `<small class="muted-text">${isKysm ? "Not provided" : "Gate Visitor"}</small>`;
    const qrBtn = (isKysm && v.qrToken)
      ? `<button type="button" class="btn btn-outline" style="padding:0.24rem 0.55rem;font-size:0.74rem;margin-top:4px;" onclick="openAdminVehicleStickerModal(${idx})">🏷️ QR Sticker</button>`
      : "";
    return `
      <tr>
        <td><strong style="font-size:0.95rem;color:#0f172a;letter-spacing:0.03em;">${esc(v.regNo)}</strong></td>
        <td>
          <b>${esc(v.model)}</b><br>
          <small class="muted-text">${getVehicleTypeIcon(v.vehicleType)} ${esc(v.vehicleType)}${v.fuel ? " • " + esc(v.fuel) : ""}${v.rtoType ? " • " + esc(v.rtoType) : ""}</small>
        </td>
        <td><b>Flat ${esc(v.flatNo || "—")}</b></td>
        <td>
          <b>${esc(v.ownerName)}</b><br>
          <span class="badge">${esc(v.roleLabel || v.source)}</span>
        </td>
        <td>
          <span class="badge" style="${srcStyle}">${esc(v.source)}</span><br>
          <small class="muted-text">${esc(v.status)}${v.loggedAt ? " • " + esc(v.loggedAt) : ""}</small>
        </td>
        <td>${phoneBtn}${qrBtn ? `<br>${qrBtn}` : ""}</td>
      </tr>`;
  }).join("") : `<tr><td colspan="6" style="text-align:center;padding:1.5rem;">No vehicles match your search.</td></tr>`;
}

/* ==================== PARKING STICKER HIGH-RES CANVAS & PRINT ENGINE ==================== */

function drawParkingStickerOnCanvas(canvas, vehicle) {
  if (!canvas || !vehicle) return;
  const brand = getSocietyBrand();
  const isTenant = String(vehicle.roleLabel || "").toLowerCase() === "tenant";
  const vType = String(vehicle.vehicleType || "Car");
  const isCar = vType.toLowerCase().includes("car");
  const icon = getVehicleTypeIcon(vType);

  const W = isCar ? 1040 : 760;
  const H = isCar ? 640 : 1020;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const cDark = isTenant ? "#064e3b" : "#1e1b4b";
  const cMid = isTenant ? "#0f766e" : "#312e81";
  const cAccent = isTenant ? "#f97316" : "#f59e0b";
  const cLightBg = isTenant ? "#f0fdfa" : "#eef2ff";
  const roleBannerText = isTenant ? "TENANT PARKING PASS" : "OWNER / MEMBER PARKING PASS";

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = cDark;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);

  const headH = isCar ? 142 : 168;
  const grad = ctx.createLinearGradient(0, 0, W, headH);
  grad.addColorStop(0, cDark);
  grad.addColorStop(1, cMid);
  ctx.fillStyle = grad;
  ctx.fillRect(14, 14, W - 28, headH);

  ctx.fillStyle = cAccent;
  ctx.fillRect(14, 14 + headH, W - 28, 12);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `900 ${isCar ? 34 : 30}px 'Segoe UI', Arial, sans-serif`;
  ctx.fillText(brand.siteTitle.toUpperCase().slice(0, 34), W / 2, 68);

  ctx.fillStyle = cAccent;
  const pillW = isCar ? 560 : 520;
  const pillX = (W - pillW) / 2;
  const pillY = 90;
  ctx.fillRect(pillX, pillY, pillW, 44);
  ctx.fillStyle = isTenant ? "#ffffff" : "#1e1b4b";
  ctx.font = "900 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`${roleBannerText}  •  ${vType.toUpperCase()}`, W / 2, pillY + 30);

  const qrUrl = getVehicleQrScanUrl(vehicle.qrToken);
  const drawQrBox = (qx, qy, qSize) => {
    ctx.fillStyle = cLightBg;
    ctx.fillRect(qx - 16, qy - 16, qSize + 32, qSize + 32);
    ctx.strokeStyle = cMid;
    ctx.lineWidth = 4;
    ctx.strokeRect(qx - 16, qy - 16, qSize + 32, qSize + 32);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(qx, qy, qSize, qSize);

    if (typeof window.qrcode === "function") {
      const qr = window.qrcode(0, "M");
      qr.addData(qrUrl);
      qr.make();
      const count = qr.getModuleCount();
      const pad = 2;
      const cell = qSize / (count + pad * 2);
      ctx.fillStyle = "#0f172a";
      for (let r = 0; r < count; r++) {
        for (let col = 0; col < count; col++) {
          if (qr.isDark(r, col)) {
            ctx.fillRect(qx + (col + pad) * cell, qy + (r + pad) * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    }
  };

  if (isCar) {
    const qSize = 330;
    drawQrBox(W - qSize - 66, 206, qSize);

    ctx.textAlign = "left";
    const lx = 58;

    ctx.fillStyle = cLightBg;
    ctx.fillRect(lx, 202, 260, 48);
    ctx.fillStyle = cDark;
    ctx.font = "900 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${icon} ${vType.toUpperCase()} PASS`, lx + 18, 235);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(lx, 272, 520, 86);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.strokeRect(lx, 272, 520, 86);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 42px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(vehicle.regNo || "—"), lx + 22, 330);

    ctx.fillStyle = cDark;
    ctx.font = "900 32px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`FLAT NO. ${String(vehicle.flatNo || "—").toUpperCase()}`, lx, 412);

    ctx.fillStyle = "#334155";
    ctx.font = "700 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${vehicle.model || ""}${vehicle.fuel ? "  •  " + vehicle.fuel : ""}`, lx, 452);

    ctx.fillStyle = "#475569";
    ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Scan QR with Phone Camera to Contact Owner", lx, 502);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 17px monospace";
    ctx.fillText(`ID: ${vehicle.qrToken || ""}`, lx, 536);
  } else {
    const qSize = 370;
    drawQrBox((W - qSize) / 2, 226, qSize);

    ctx.textAlign = "center";
    const plateW = 540;
    const plateX = (W - plateW) / 2;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(plateX, 636, plateW, 82);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.strokeRect(plateX, 636, plateW, 82);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 40px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(vehicle.regNo || "—"), W / 2, 692);

    ctx.fillStyle = cDark;
    ctx.font = "900 34px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${icon} ${vType.toUpperCase()}  •  FLAT ${String(vehicle.flatNo || "—").toUpperCase()}`, W / 2, 772);

    ctx.fillStyle = "#334155";
    ctx.font = "700 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${vehicle.model || ""}${vehicle.fuel ? "  •  " + vehicle.fuel : ""}`, W / 2, 816);

    ctx.fillStyle = "#475569";
    ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Scan QR with Mobile Camera to Contact Owner", W / 2, 872);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 17px monospace";
    ctx.fillText(`Sticker ID: ${vehicle.qrToken || ""}`, W / 2, 906);
  }

  ctx.fillStyle = cDark;
  ctx.fillRect(14, H - 62, W - 28, 48);
  ctx.fillStyle = "#e2e8f0";
  ctx.textAlign = "center";
  ctx.font = "700 17px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Dixit Society App • Verified Parking Pass • Privacy Protected (Login Required on Scan)", W / 2, H - 32);
}

function openParkingStickerModalForVehicle(v) {
  if (!v || !v.qrToken) return alert("Vehicle QR token missing. Please refresh your vehicles.");
  ACTIVE_STICKER_VEHICLE = v;
  const isTenant = String(v.roleLabel || "").toLowerCase() === "tenant";
  const banner = $("psModalBanner");
  if (banner) {
    banner.style.background = isTenant
      ? "linear-gradient(135deg,#064e3b 0%,#0f766e 100%)"
      : "linear-gradient(135deg,#1e1b4b 0%,#312e81 100%)";
  }
  if ($("psModalIcon")) $("psModalIcon").textContent = getVehicleTypeIcon(v.vehicleType);
  if ($("psModalTitle")) $("psModalTitle").textContent = `${v.regNo} — ${v.vehicleType || "Vehicle"} Sticker`;
  if ($("psModalSub")) $("psModalSub").textContent = `${isTenant ? "Tenant Parking Pass (Emerald Teal)" : "Member/Owner Parking Pass (Royal Indigo & Gold)"} • Flat ${v.flatNo}`;

  $("parkingStickerModal")?.classList.remove("hidden");
  setTimeout(() => drawParkingStickerOnCanvas($("psStickerCanvas"), v), 30);
}

function openMyParkingStickerModal(idx) {
  const v = (STATE.dashData?.myRegisteredVehicles || [])[idx];
  if (v) openParkingStickerModalForVehicle(v);
}

function openAdminVehicleStickerModal(idx) {
  const v = (window._ADMIN_FILTERED_VEHICLES || [])[idx];
  if (v) openParkingStickerModalForVehicle(v);
}

function closeParkingStickerModal() {
  $("parkingStickerModal")?.classList.add("hidden");
}

function downloadParkingStickerFromCanvas(canvas, vehicle) {
  if (!canvas || !vehicle) return;
  const dataUrl = canvas.toDataURL("image/png");
  const safeReg = String(vehicle.regNo || "Vehicle").replace(/[^A-Za-z0-9_-]+/g, "_");
  const safeRole = String(vehicle.roleLabel || "Member").replace(/[^A-Za-z0-9]+/g, "");
  const fileName = `Parking_Sticker_${safeRole}_${vehicle.vehicleType || "Veh"}_${safeReg}.png`;
  const nb = getNativeBridge();
  if (nb && typeof nb.saveBase64File === "function") {
    const cleanB64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
    nb.saveBase64File(fileName, "image/png", cleanB64);
    showLiveFlashToast("⬇️ Sticker Saved", `${fileName} saved to your device.`);
    return;
  }
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function downloadActiveParkingSticker() {
  downloadParkingStickerFromCanvas($("psStickerCanvas"), ACTIVE_STICKER_VEHICLE);
}

function downloadMyParkingStickerDirect(idx) {
  const v = (STATE.dashData?.myRegisteredVehicles || [])[idx];
  if (!v) return;
  const tmpCanvas = document.createElement("canvas");
  drawParkingStickerOnCanvas(tmpCanvas, v);
  downloadParkingStickerFromCanvas(tmpCanvas, v);
}

function printActiveParkingSticker() {
  const canvas = $("psStickerCanvas");
  const v = ACTIVE_STICKER_VEHICLE;
  if (!canvas || !v) return;
  const imgUrl = canvas.toDataURL("image/png");
  const w = window.open("", "_blank");
  if (!w) return alert("Popup blocked. Use 'Download Sticker (PNG)' to save and print.");
  w.document.write(`<!DOCTYPE html><html><head><title>Parking Sticker - ${esc(v.regNo)}</title><style>body{margin:0;padding:24px;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f8fafc;}img{max-width:100%;max-height:90vh;border-radius:12px;}@media print{body{background:#fff;padding:0;}}</style></head><body><img src="${imgUrl}" onload="setTimeout(function(){window.print();},200)" /></body></html>`);
  w.document.close();
}

/* ==================== QR CODE SCAN HANDLER (ANDROID, IOS & WEB) ==================== */

window.handleScannedVehicleQr = function(qrToken) {
  const tok = String(qrToken || "").trim();
  if (!tok) return;
  sessionStorage.setItem("gvh_pending_veh_qr", tok);
  if (STATE.token && STATE.user) {
    processPendingVehicleQrScan();
  } else {
    openAuthModal("login");
  }
};

async function processPendingVehicleQrScan() {
  const qrToken = String(sessionStorage.getItem("gvh_pending_veh_qr") || "").trim();
  if (!qrToken) return;
  if (!STATE.token || !STATE.user) {
    openAuthModal("login");
    return;
  }
  sessionStorage.removeItem("gvh_pending_veh_qr");

  const body = $("svModalBody");
  if (body) body.innerHTML = `<p style="text-align:center;padding:1.5rem;" class="muted-text">🔍 Verifying scanned vehicle QR code...</p>`;
  $("scannedVehicleModal")?.classList.remove("hidden");

  try {
    const res = await apiCall({ action: "lookupVehicleByQrToken", vehQr: qrToken });
    if (!res || !res.ok || !res.vehicle) {
      if (body) {
        body.innerHTML = `
          <div style="text-align:center;padding:1rem;">
            <div style="font-size:2rem;margin-bottom:0.4rem;">⚠️</div>
            <h4 style="margin:0;color:#991b1b;">Vehicle Not Found</h4>
            <p class="muted-text" style="font-size:0.84rem;margin:0.4rem 0 0.9rem;">${esc(res?.error || "This parking sticker QR code is no longer active.")}</p>
            <button type="button" class="btn btn-outline full-width" onclick="closeScannedVehicleModal()">Close</button>
          </div>`;
      }
      return;
    }

    const v = res.vehicle;
    const isTenant = String(v.roleLabel || "").toLowerCase() === "tenant";
    const icon = getVehicleTypeIcon(v.vehicleType);
    const banner = $("svModalBanner");
    if (banner) {
      banner.style.background = isTenant
        ? "linear-gradient(135deg,#064e3b 0%,#0f766e 100%)"
        : "linear-gradient(135deg,#1e1b4b 0%,#312e81 100%)";
    }
    if ($("svModalIcon")) $("svModalIcon").textContent = icon;
    if ($("svModalTitle")) $("svModalTitle").textContent = `${v.regNo} (${v.vehicleType || "Vehicle"})`;
    if ($("svModalSub")) $("svModalSub").textContent = `${isTenant ? "Tenant Registered Vehicle" : "Member / Owner Registered Vehicle"} • Flat ${v.flatNo}`;

    if (body) {
      body.innerHTML = `
        ${renderVehicleOwnerActionCardHtml(v)}
        <button type="button" class="btn btn-outline full-width" style="margin-top:0.8rem;" onclick="closeScannedVehicleModal()">Close</button>`;
    }
  } catch (err) {
    if (body) body.innerHTML = `<p class="error-text" style="text-align:center;padding:1rem;">Could not load scanned vehicle details.</p>`;
  }
}

function closeScannedVehicleModal() {
  $("scannedVehicleModal")?.classList.add("hidden");
}

function startCommFromVehicleCard(ownerCommKey, mode) {
  if (!ownerCommKey) return alert("Owner is not linked to in-app communication.");
  closeScannedVehicleModal();
  const myComm = STATE.dashData?.myCommAccess || {};
  if (mode === "chat" && !myComm.canChat) return alert("In-app Chat is not enabled for your portal by Admin.");
  if (mode === "call" && !myComm.canCall) return alert("In-app Call is not enabled for your portal by Admin.");

  switchPortalTab("secureComm");
  setTimeout(() => {
    const dir = STATE.dashData?.commDirectory || [];
    const target = dir.find(u => String(u.userKey || "").toLowerCase() === String(ownerCommKey).toLowerCase());
    const exactKey = target ? target.userKey : ownerCommKey;
    if (mode === "call") {
      startOutgoingVoiceCall(exactKey);
    } else {
      selectCommPeer(exactKey);
    }
  }, 220);
}

async function copyAndDialPhone(phoneRaw, ownerName = "") {
  const digits = String(phoneRaw || "").replace(/\D/g, "");
  if (!digits) return;

  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(digits);
      copied = true;
    }
  } catch (e) {}
  if (!copied) {
    try {
      const ta = document.createElement("textarea");
      ta.value = digits;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      copied = true;
    } catch (e) {}
  }

  showLiveFlashToast(
    `📋 Copied ${digits}`,
    `Opening mobile dialer${ownerName ? " for " + ownerName : ""}...`
  );

  const nb = getNativeBridge();
  if (nb) {
    try { if (typeof nb.copyText === "function") nb.copyText(digits); } catch (e) {}
    if (typeof nb.openDialer === "function") {
      nb.openDialer(digits);
      return;
    }
  }
  setTimeout(() => {
    window.location.href = `tel:${digits}`;
  }, 180);
}
/* ==================== MEMBER & TENANT CONTACT DIRECTORY (ALL PORTALS) ==================== */

let LAST_CONTACT_FETCH_TS = 0;

function autoRefreshContactsIfNeeded() {
  const now = Date.now();
  if (now - LAST_CONTACT_FETCH_TS < 4000) return;
  LAST_CONTACT_FETCH_TS = now;
  refreshContactDirectory(null, true);
}

async function refreshContactDirectory(btnEl = null, silent = false) {
  const btn = btnEl || $("cdRefreshBtn");
  const orig = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Loading..."; }
  try {
    const res = await apiCall({ action: "getContactDirectory" });
    if (res && res.ok && Array.isArray(res.contactDirectory)) {
      STATE.dashData = STATE.dashData || {};
      STATE.dashData.contactDirectory = res.contactDirectory;
      const k = "gvh_dash_v132_" + (STATE.user?.role || "") + "_" + (STATE.user?.loginId || "");
      try { localStorage.setItem(k, JSON.stringify(STATE.dashData)); } catch (e) {}
      if (STATE.activeTab === "contactDirectory") {
        updateContactCountsUI();
        renderContactDirectoryTable();
      }
    } else if (!silent && res?.error) {
      alert(res.error);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = orig || "🔄 Refresh Contacts"; }
  }
}

function updateContactCountsUI() {
  const list = STATE.dashData?.contactDirectory || [];
  const memCnt = list.filter(c => c.role === "Member").length;
  const tenCnt = list.filter(c => c.role === "Tenant").length;
  if ($("cdMemBadge")) $("cdMemBadge").textContent = `🔑 Members: ${memCnt}`;
  if ($("cdTenBadge")) $("cdTenBadge").textContent = `🏠 Tenants: ${tenCnt}`;
  const sel = $("cdRoleFilter");
  if (sel && sel.options.length >= 3) {
    sel.options[0].textContent = `All Residents (${list.length})`;
    sel.options[1].textContent = `Members / Flat Owners (${memCnt})`;
    sel.options[2].textContent = `Tenants (${tenCnt})`;
  }
}

function viewContactDirectory() {
  const list = STATE.dashData?.contactDirectory || [];
  const memCnt = list.filter(c => c.role === "Member").length;
  const tenCnt = list.filter(c => c.role === "Tenant").length;

  return `
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0;">📞 Member &amp; Tenant Contact Directory</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            Search any Flat Owner (Member) or Tenant by Flat No., Name, or Mobile — tap any contact number to copy &amp; open your phone dialer directly.
          </p>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
          <span id="cdMemBadge" class="badge" style="background:#fef3c7;color:#92400e;">🔑 Members: ${memCnt}</span>
          <span id="cdTenBadge" class="badge" style="background:#dbeafe;color:#1e40af;">🏠 Tenants: ${tenCnt}</span>
          <button id="cdRefreshBtn" type="button" class="btn btn-outline" style="padding:0.32rem 0.7rem;font-size:0.78rem;" onclick="refreshContactDirectory(this, false)">🔄 Refresh Contacts</button>
        </div>
      </div>

      <div class="report-filter-bar" style="margin-bottom:0.85rem;">
        <div style="grid-column:span 2;">
          <label for="cdSearchInput">Search Flat No., Member / Tenant Name, Position, or Mobile Number</label>
          <input id="cdSearchInput" placeholder="e.g. 401, Kapil, Tenant, President, 9829..." oninput="renderContactDirectoryTable()" style="margin:0;" />
        </div>
        <div>
          <label for="cdRoleFilter">Resident Type</label>
          <select id="cdRoleFilter" onchange="renderContactDirectoryTable()" style="margin:0;">
            <option value="ALL">All Residents (${list.length})</option>
            <option value="Member">Members / Flat Owners (${memCnt})</option>
            <option value="Tenant">Tenants (${tenCnt})</option>
          </select>
        </div>
      </div>

      <div class="dash-scroll-table" style="max-height:520px;">
        <table>
          <thead>
            <tr>
              <th>Flat No.</th>
              <th>Type</th>
              <th>Resident Name</th>
              <th>Details</th>
              <th>Contact Number (Tap to Copy &amp; Call)</th>
            </tr>
          </thead>
          <tbody id="cdTbody"></tbody>
        </table>
      </div>
    </div>`;
}

function renderContactDirectoryTable() {
  const list = STATE.dashData?.contactDirectory || [];
  const q = ($("cdSearchInput")?.value || "").trim().toLowerCase();
  const roleFilter = $("cdRoleFilter")?.value || "ALL";

  const filtered = list.filter(c => {
    if (roleFilter !== "ALL" && c.role !== roleFilter) return false;
    if (q) {
      const hay = `${c.flatNo} ${c.tower} ${c.name} ${c.role} ${c.mobile} ${c.ownerName} ${c.positionBadge}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tbody = $("cdTbody");
  if (!tbody) return;
  tbody.innerHTML = filtered.length ? filtered.map(c => {
    const isTenant = c.role === "Tenant";
    const roleStyle = isTenant ? "background:#dbeafe;color:#1e40af;" : "background:#fef3c7;color:#92400e;";
    const digits = String(c.mobile || "").replace(/\D/g, "");
    const phoneHtml = digits
      ? `<button type="button" class="dial-copy-btn" onclick="copyAndDialPhone('${esc(digits)}', '${esc(c.name)}')">📞 ${esc(digits)}</button>`
      : `<small class="muted-text">Not available</small>`;
    const detailHtml = isTenant
      ? `<small class="muted-text">Owner: ${esc(c.ownerName || "—")}</small>`
      : (c.positionBadge
          ? `<span class="badge" style="background:#dcfce7;color:#166534;">🏛️ ${esc(c.positionBadge)}</span>`
          : `<small class="muted-text">${esc(c.tower ? "Tower " + c.tower : "Flat Owner")}</small>`);
    return `
      <tr>
        <td><b>Flat ${esc(c.flatNo)}</b>${c.tower ? `<br><small class="muted-text">${esc(c.tower)}</small>` : ""}</td>
        <td><span class="badge" style="${roleStyle}">${esc(c.role)}</span></td>
        <td><b>${esc(c.name)}</b></td>
        <td>${detailHtml}</td>
        <td>${phoneHtml}</td>
      </tr>`;
  }).join("") : `<tr><td colspan="5" style="text-align:center;padding:1.4rem;">No contacts match your search.</td></tr>`;
}

/* ==================== ADMIN & MASTER ADMIN: COMMITTEE POSITIONS ASSIGNMENT ==================== */

let EDITING_COMMITTEE_POS = null;

function viewCommitteePositions() {
  if (STATE.user?.role !== "Admin") {
    return `<div class="card"><h3>🔒 Restricted</h3><p class="muted-text">Only Admin and Master Admin can assign Committee Positions.</p></div>`;
  }
  const positions = STATE.dashData?.allPositions || [];
  const flats = STATE.dashData?.flats || [];
  const ed = EDITING_COMMITTEE_POS;

  const flatDatalist = flats.map(f =>
    `<option value="${esc(f.flatNo)}">Flat ${esc(f.flatNo)} — ${esc(f.ownerName)}</option>`
  ).join("");

  const posSuggestions = [
    "President", "Vice President", "Secretary", "Treasurer", "Joint Secretary",
    "Executive Member", "Maintenance Head", "Security In-Charge"
  ].map(p => `<option value="${esc(p)}"></option>`).join("");

  const rowsHtml = positions.map((p, idx) => {
    const av = getAvatarMeta(p.name || p.position);
    const hasCustomUrl = p.photoUrl && p.photoUrl !== "NONE" && p.photoUrl.startsWith("http");
    const thumbHtml = hasCustomUrl
      ? `<span class="comm-pos-thumb"><img src="${esc(p.photoUrl)}" alt="${esc(p.name)}" onerror="this.parentElement.textContent='${esc(av.initials)}'" /></span>`
      : `<span class="comm-pos-thumb" style="background:${av.bg};">${esc(av.initials)}</span>`;
    return `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:0.55rem;">
          ${thumbHtml}
          <div>
            <b>${esc(p.position)}</b>
            <div style="margin-top:3px;display:flex;gap:0.3rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" style="padding:0.16rem 0.48rem;font-size:0.7rem;" onclick="triggerCommitteePhotoUpload(${idx})">📷 ${hasCustomUrl ? "Change" : "Upload"} Photo</button>
              <button type="button" class="btn btn-danger" style="padding:0.16rem 0.48rem;font-size:0.7rem;" onclick="deleteCommitteeMemberPhotoAction(${idx})">🗑️ Del Photo</button>
            </div>
          </div>
        </div>
      </td>
      <td><span class="badge" style="background:${/head/i.test(p.service) ? "#fef3c7;color:#92400e" : /account/i.test(p.service) ? "#dcfce7;color:#166534" : "#e0e7ff;color:#3730a3"};">${esc(p.service || "Committee")}</span></td>
      <td><b>${p.flatNo ? "Flat " + esc(p.flatNo) : "—"}</b></td>
      <td><b>${esc(p.name || "—")}</b></td>
      <td style="white-space:nowrap;">
        <button type="button" class="btn btn-outline" style="padding:0.28rem 0.6rem;font-size:0.78rem;" onclick="editCommitteePosition(${idx})">✏️ Edit / Re-assign</button>
        <button type="button" class="btn btn-danger" style="padding:0.28rem 0.6rem;font-size:0.78rem;" onclick="removeCommitteePosition(${idx})">🗑️ Remove</button>
      </td>
    </tr>`;
  }).join("");

  return `
    <div class="acct-form-card">
      <div class="acct-card-header acct-header-bank">
        <div class="acct-header-icon">🏛️</div>
        <div>
          <h3>${ed ? `Edit Committee Position — ${esc(ed.position)}` : "Assign Committee Member Position"}</h3>
          <p>Assign any position, Flat No., and Committee Member Name freely (Name is NOT restricted by dropdown so family members or non-owner representatives can be entered directly).</p>
        </div>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitCommitteePosition(event)">
          <div class="grid grid-2">
            <div>
              <label for="cpPosition">Position Title *</label>
              <input id="cpPosition" list="cpPositionSuggestions" value="${ed ? esc(ed.position) : ""}" required placeholder="e.g., President, Secretary, Treasurer, Executive Member" />
              <datalist id="cpPositionSuggestions">${posSuggestions}</datalist>
            </div>
            <div>
              <label for="cpService">Portal Access / Service Role *</label>
              <select id="cpService" required>
                <option value="Head" ${ed && /head/i.test(ed.service) ? "selected" : ""}>Head (Notices, Polls, KYSM, Pendency &amp; Gate Entries)</option>
                <option value="Account" ${ed && /account/i.test(ed.service) ? "selected" : ""}>Account (Receipts, Expenses, Bank Balance &amp; Pendency)</option>
                <option value="Ment" ${ed && /ment|maint/i.test(ed.service) ? "selected" : ""}>Ment (Society Maintenance Jobs, Costing &amp; Guidelines — e.g., Secretary)</option>
                <option value="Committee" ${!ed || (!/head|account|ment|maint/i.test(ed.service)) ? "selected" : ""}>Committee Member (Standard Committee Portal)</option>
              </select>
            </div>
            <div>
              <label for="cpFlatNo">Flat No. *</label>
              <input id="cpFlatNo" list="cpFlatSuggestions" value="${ed ? esc(ed.flatNo) : ""}" required placeholder="Enter or pick Flat No. (e.g., 401)" />
              <datalist id="cpFlatSuggestions">${flatDatalist}</datalist>
            </div>
            <div>
              <label for="cpMemberName">Committee Member Full Name * (Free Text — Any Name Allowed)</label>
              <input id="cpMemberName" type="text" value="${ed ? esc(ed.name) : ""}" required placeholder="Type member's full name freely..." />
              <small class="muted-text" style="font-size:0.75rem;display:block;margin-top:2px;">Not restricted to Flat Owner or Tenant name — type the exact person holding this position.</small>
            </div>
            <div style="grid-column:1 / -1;">
              <label for="cpPassword">${ed ? "Change Login Password (Optional — Leave blank to keep existing password)" : "Initial Login Password (Optional — Defaults to Society@123 if blank)"}</label>
              <input id="cpPassword" type="text" minlength="4" placeholder="${ed ? "Leave blank to keep current password" : "Min 4 chars (or leave blank for Society@123)"}" style="max-width:380px;" />
            </div>
          </div>

          <div style="display:flex;gap:0.7rem;flex-wrap:wrap;margin-top:0.85rem;">
            <button id="cpSaveBtn" type="submit" class="btn btn-success">${ed ? "✓ Update Position Assignment" : "✓ Assign Committee Position"}</button>
            ${ed ? `<button type="button" class="btn btn-outline" onclick="cancelEditCommitteePosition()">Cancel Edit</button>` : ""}
          </div>
        </form>
      </div>
    </div>

    <input id="cpRowPhotoFile" type="file" accept="image/*" style="display:none;" onchange="handleCommitteeRowPhotoPicked(this)" />
    <div class="card">
      <div class="flex-between" style="margin-bottom:0.65rem;">
        <h3>📋 Current Committee Members (Society Positions Sheet — ${positions.length})</h3>
        <span class="badge">Syncs Live to Home Page, Login &amp; Notices</span>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Position</th><th>Service / Portal Role</th><th>Flat No.</th><th>Assigned Member Name</th><th>Actions</th></tr></thead>
          <tbody>${rowsHtml || "<tr><td colspan='5'>No committee positions assigned yet.</td></tr>"}</tbody>
        </table>
      </div>
    </div>`;
}

function editCommitteePosition(idx) {
  const list = STATE.dashData?.allPositions || [];
  if (!list[idx]) return;
  EDITING_COMMITTEE_POS = Object.assign({}, list[idx]);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditCommitteePosition() {
  EDITING_COMMITTEE_POS = null;
  renderActiveTab();
}
let CP_PHOTO_TARGET_IDX = -1;

function triggerCommitteePhotoUpload(idx) {
  CP_PHOTO_TARGET_IDX = idx;
  const inp = $("cpRowPhotoFile");
  if (inp) { inp.value = ""; inp.click(); }
}

async function handleCommitteeRowPhotoPicked(inputEl) {
  const f = inputEl?.files?.[0];
  if (!f) return;
  inputEl.value = "";
  const p = (STATE.dashData?.allPositions || [])[CP_PHOTO_TARGET_IDX];
  if (!p) return;
  if (f.size > 5 * 1024 * 1024) return alert("Committee photo must be under 5 MB.");
  try {
    const b64 = await fileToBase64(f, 640, 0.85);
    const res = await apiCall({
      action: "uploadCommitteeMemberPhoto",
      rowIndex: p.rowIndex,
      position: p.position,
      memberName: p.name,
      photo: { fileName: f.name, mimeType: "image/jpeg", base64: b64 }
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      localStorage.removeItem("gvh_public_cache");
      await loadPublicData(true);
      await refreshDashboard(true);
    }
  } catch (err) {
    alert("Photo upload failed: " + (err.message || err));
  }
}

async function deleteCommitteeMemberPhotoAction(idx) {
  const p = (STATE.dashData?.allPositions || [])[idx];
  if (!p) return;
  if (!confirm(`Delete photo of ${p.name} (${p.position})?`)) return;
  const res = await apiCall({
    action: "deleteCommitteeMemberPhoto",
    rowIndex: p.rowIndex,
    position: p.position
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await loadPublicData(true);
    await refreshDashboard(true);
  }
}


async function submitCommitteePosition(e) {
  e.preventDefault();
  const btn = $("cpSaveBtn");
  const ed = EDITING_COMMITTEE_POS;
  const position = ($("cpPosition")?.value || "").trim();
  const service = ($("cpService")?.value || "Committee").trim();
  const flatNo = ($("cpFlatNo")?.value || "").trim();
  const memberName = ($("cpMemberName")?.value || "").trim();
  const password = ($("cpPassword")?.value || "").trim();

  if (!position || !memberName) {
    alert("Position Title and Committee Member Name are required.");
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving..."; }
  try {
    const res = await apiCall({
      action: "saveCommitteePosition",
      rowIndex: ed ? ed.rowIndex : 0,
      originalPosition: ed ? ed.position : "",
      position,
      service,
      flatNo,
      memberName,
      password
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      EDITING_COMMITTEE_POS = null;
      localStorage.removeItem("gvh_public_cache");
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = ed ? "✓ Update Position Assignment" : "✓ Assign Committee Position"; }
  }
}

async function removeCommitteePosition(idx) {
  const p = (STATE.dashData?.allPositions || [])[idx];
  if (!p) return;
  if (!confirm(`Remove "${p.position}" (${p.name || "Unassigned"}) from Society Positions?`)) return;
  const res = await apiCall({
    action: "deleteCommitteePosition",
    rowIndex: p.rowIndex,
    position: p.position
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    if (EDITING_COMMITTEE_POS && EDITING_COMMITTEE_POS.rowIndex === p.rowIndex) EDITING_COMMITTEE_POS = null;
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}
/* ==================== STORED RECEIPT & EXPENSE RECORD EXPLORER POPUP (|< << >> >|) ==================== */

const RV_STATE = {
  type: "receipt",
  filtered: [],
  index: 0
};

function openRecordViewer(type = "receipt", focusRecordId = "") {
  const isTenant = STATE.user?.role === "Tenant";
  RV_STATE.type = (type === "expense" && !isTenant) ? "expense" : "receipt";
  RV_STATE.index = 0;

  if ($("rvTabExpense")) $("rvTabExpense").classList.toggle("hidden", isTenant);
  updateRecordViewerTabsUI();
  resetRecordViewerFilters(false);
  populateRecordViewerCategories();
  applyRecordViewerFilters(focusRecordId);

  $("recordViewerModal")?.classList.remove("hidden");
}

function closeRecordViewer() {
  $("recordViewerModal")?.classList.add("hidden");
}

function switchRecordViewerType(nextType) {
  if (nextType === "expense" && STATE.user?.role === "Tenant") return;
  RV_STATE.type = nextType === "expense" ? "expense" : "receipt";
  RV_STATE.index = 0;
  updateRecordViewerTabsUI();
  resetRecordViewerFilters(false);
  populateRecordViewerCategories();
  applyRecordViewerFilters("");
}

function updateRecordViewerTabsUI() {
  const isRec = RV_STATE.type === "receipt";
  $("rvTabReceipt")?.classList.toggle("active", isRec);
  $("rvTabExpense")?.classList.toggle("active", !isRec);
  if ($("rvModalTitle")) {
    $("rvModalTitle").textContent = isRec
      ? "💰 Stored Receipts Explorer (Account-receive)"
      : "🧾 Stored Expenses Explorer (Account-Expences)";
  }
}

function populateRecordViewerCategories() {
  const sel = $("rvCat");
  if (!sel) return;
  const a = STATE.dashData?.accounts || {};
  const cats = RV_STATE.type === "receipt"
    ? [...new Set((a.receives || []).map(r => String(r.Category || "").trim()).filter(Boolean))]
    : [...new Set((a.expenses || []).map(r => String(r.Category || "").trim()).filter(Boolean))];
  sel.innerHTML = `<option value="">All Categories</option>` +
    cats.sort().map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
}

function resetRecordViewerFilters(reapply = true) {
  if ($("rvSearch")) $("rvSearch").value = "";
  if ($("rvCat")) $("rvCat").value = "";
  if ($("rvMode")) $("rvMode").value = "";
  if ($("rvHasAtt")) $("rvHasAtt").value = "";
  if ($("rvFrom")) $("rvFrom").value = "";
  if ($("rvTo")) $("rvTo").value = "";
  if (reapply) applyRecordViewerFilters("");
}

function getBaseRecordsForViewer() {
  const a = STATE.dashData?.accounts || {};
  if (RV_STATE.type === "receipt") {
    return (a.receives || []).slice().reverse();
  }
  return (a.expenses || []).slice().reverse();
}

function applyRecordViewerFilters(focusRecordId = "") {
  const base = getBaseRecordsForViewer();
  const q = ($("rvSearch")?.value || "").trim().toLowerCase();
  const cat = $("rvCat")?.value || "";
  const mode = ($("rvMode")?.value || "").toLowerCase();
  const hasAtt = $("rvHasAtt")?.value || "";
  const from = $("rvFrom")?.value || "";
  const to = $("rvTo")?.value || "";

  RV_STATE.filtered = base.filter(r => {
    const d = String(r.Date || "").slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    if (cat && String(r.Category || "").trim() !== cat) return false;
    if (mode && !String(r["Payment Mode"] || "").toLowerCase().includes(mode)) return false;
    const attOk = Boolean(getRecordAttachmentMeta(r));
    if (hasAtt === "yes" && !attOk) return false;
    if (hasAtt === "no" && attOk) return false;
    if (q) {
      const hay = Object.values(r).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (focusRecordId) {
    const idKey = RV_STATE.type === "receipt" ? "Receipt ID" : "Expense ID";
    const foundIdx = RV_STATE.filtered.findIndex(r => String(r[idKey] || "").trim() === String(focusRecordId).trim());
    RV_STATE.index = foundIdx >= 0 ? foundIdx : 0;
  } else {
    RV_STATE.index = Math.max(0, Math.min(RV_STATE.index, Math.max(0, RV_STATE.filtered.length - 1)));
  }

  renderRecordViewerCurrent();
}

function navRecordViewer(dir) {
  const len = RV_STATE.filtered.length;
  if (!len) return;
  if (dir === "first") RV_STATE.index = 0;
  else if (dir === "prev") RV_STATE.index = Math.max(0, RV_STATE.index - 1);
  else if (dir === "next") RV_STATE.index = Math.min(len - 1, RV_STATE.index + 1);
  else if (dir === "last") RV_STATE.index = len - 1;
  renderRecordViewerCurrent();
}

function jumpRecordViewer(oneBasedVal) {
  const len = RV_STATE.filtered.length;
  if (!len) return;
  const n = Math.max(1, Math.min(len, Number(oneBasedVal || 1)));
  RV_STATE.index = n - 1;
  renderRecordViewerCurrent();
}

function renderRecordViewerCurrent() {
  const list = RV_STATE.filtered || [];
  const total = list.length;
  const isRec = RV_STATE.type === "receipt";
  const canEditAccounts = STATE.user?.role === "Admin" || STATE.user?.subRole === "Account";
  const isResident = STATE.user?.role === "Member" || STATE.user?.role === "Tenant";
  const myFlatKey = String(STATE.user?.flatNo || "").trim().toLowerCase();

  if ($("rvTotalCount")) $("rvTotalCount").textContent = String(total);
  if ($("rvJumpInput")) {
    $("rvJumpInput").max = String(Math.max(1, total));
    $("rvJumpInput").value = total ? String(RV_STATE.index + 1) : "0";
    $("rvJumpInput").disabled = !total;
  }

  if ($("rvBtnFirst")) $("rvBtnFirst").disabled = !total || RV_STATE.index <= 0;
  if ($("rvBtnPrev")) $("rvBtnPrev").disabled = !total || RV_STATE.index <= 0;
  if ($("rvBtnNext")) $("rvBtnNext").disabled = !total || RV_STATE.index >= total - 1;
  if ($("rvBtnLast")) $("rvBtnLast").disabled = !total || RV_STATE.index >= total - 1;

  const pill = $("rvAmountPill");
  const body = $("rvBody");
  const pdfBtn = $("rvPdfBtn");
  const lateWrap = $("rvLateAttachWrap");

  if (!total) {
    if (pill) { pill.textContent = "₹0"; pill.classList.toggle("is-expense", !isRec); }
    if (pdfBtn) pdfBtn.disabled = true;
    if (lateWrap) lateWrap.classList.add("hidden");
    if (body) body.innerHTML = `<div class="rv-detail-card" style="text-align:center;padding:2rem;"><p class="muted-text" style="margin:0;">No stored ${isRec ? "receipt" : "expense"} records match your selected filters.</p></div>`;
    return;
  }

  const r = list[RV_STATE.index];
  const amtNum = Number(r.Amount || 0);
  if (pill) {
    pill.textContent = `₹${amtNum.toLocaleString("en-IN")}`;
    pill.classList.toggle("is-expense", !isRec);
  }

  const canPdfThis = !isRec || !isResident || String(r["Flat No."] || "").trim().toLowerCase() === myFlatKey;
  if (pdfBtn) {
    pdfBtn.disabled = !canPdfThis;
    pdfBtn.title = canPdfThis ? "Generate PDF with embedded attachment" : "Receipt PDF download is available only for your own flat";
  }

  const attMeta = getRecordAttachmentMeta(r);
  if (lateWrap) {
    lateWrap.classList.toggle("hidden", !canEditAccounts);
    if ($("rvLateAttachLabel")) {
      $("rvLateAttachLabel").textContent = attMeta ? "Replace Attachment" : "Attach Bill / Proof";
    }
  }

  let kvItems = [];
  if (isRec) {
    kvItems = [
      ["Receipt ID", r["Receipt ID"] || "—"],
      ["Date", String(r.Date || "").slice(0, 10) || "—"],
      ["Flat / Unit / Source", r["Flat No."] || "—"],
      ["Owner / Payer Name", r["Owner Name"] || "—"],
      ["Paid By", r["Paid By"] || "Owner"],
      ["Category & Scenario", `${r.Category || "—"}${r["Maintenance Type"] ? " • " + r["Maintenance Type"] : ""}`],
      ["Covered Months", r["Covered Months"] || "—"],
      ["Old Dues / Maint Split", `Old Dues: ₹${Number(r["Old Dues Paid"] || 0).toLocaleString("en-IN")} | Maint: ₹${Number(r["Maintenance Paid"] || 0).toLocaleString("en-IN")}`],
      ["Payment Mode", r["Payment Mode"] || "—"],
      ["Received In", r["Received In"] || "Society Bank Account"],
      ["Transaction / UTR / Ref", r["Transaction ID / Ref"] || "—"],
      ["Entered By", r["Entered By"] || "—"],
      ["Payment Description", r["Payment Description"] || "—"],
      ["Remarks", r.Remarks || "—"]
    ];
  } else {
    const isAdv = isAdvanceExpenseRow(r);
    const advSt = getAdvanceStatusOfRow(r);
    kvItems = [
      ["Expense ID", r["Expense ID"] || "—"],
      ["Payment Date", String(r.Date || "").slice(0, 10) || "—"],
      ["Vendor / Payee", r["Vendor / Payee"] || "—"],
      ["Expense Category", r.Category || "—"],
      ["Payment Type", isAdv ? `Advance Payment (${advSt})${r["Advance For"] ? " • For " + formatYMShort(r["Advance For"]) : ""}` : "Regular / Final Expense"],
      ["Payment Mode", r["Payment Mode"] || "—"],
      ["Transaction / UTR / Ref", r["Transaction ID / Ref"] || "—"],
      ["Bill / Invoice Ref", [r["Bill Ref"], r["Final Bill Ref"] && r["Final Bill Ref"] !== r["Bill Ref"] ? `Final: ${r["Final Bill Ref"]}` : ""].filter(Boolean).join(" | ") || "—"],
      ...(r["Settled Date"] ? [["Settlement Details", `${advSt} on ${String(r["Settled Date"]).slice(0, 10)}${r["Settled By"] ? " by " + r["Settled By"] : ""}${r["Settlement Note"] ? " — " + r["Settlement Note"] : ""}`]] : []),
      ["Entered By", r["Entered By"] || "—"],
      ["Expense Description", r["Expense Description"] || "—"],
      ["Remarks", r.Remarks || "—"]
    ];
  }

  let attHtml = "";
  if (attMeta) {
    attHtml = `
      <div class="rv-att-box">
        <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;">
          <strong style="font-size:0.86rem;color:#0f172a;">📎 Attached Bill / Receipt: ${esc(attMeta.name)}</strong>
          <a class="btn btn-outline" style="padding:0.28rem 0.65rem;font-size:0.76rem;text-decoration:none;" href="${esc(attMeta.url)}" target="_blank" rel="noopener">🔗 Open Full File</a>
        </div>
        ${attMeta.isPdf
          ? `<div style="margin-top:0.6rem;padding:0.85rem;background:#fffbeb;border:1.5px solid #f59e0b;border-radius:8px;font-size:0.84rem;font-weight:700;color:#92400e;">📄 PDF Document attached — click <b>Open Full File</b> above or <b>Generate PDF</b> below to include its link in the official voucher.</div>`
          : `<img class="rv-att-preview-img" src="${esc(attMeta.thumbUrl || attMeta.url)}" alt="${esc(attMeta.name)}" onerror="this.style.display='none';" />`}
      </div>`;
  } else {
    attHtml = `
      <div class="rv-att-box" style="text-align:center;color:#64748b;font-size:0.82rem;">
        No bill / receipt attachment uploaded for this record yet.${canEditAccounts ? " Click <b>Attach Bill / Proof</b> below to upload one now." : ""}
      </div>`;
  }

  if (body) {
    body.innerHTML = `
      <div class="rv-detail-card">
        <div class="rv-detail-grid">
          ${kvItems.map(([k, v]) => `
            <div class="rv-kv">
              <div class="rv-kv-label">${esc(k)}</div>
              <div class="rv-kv-val">${esc(v)}</div>
            </div>`).join("")}
        </div>
        ${attHtml}
      </div>`;
  }
}

function generateActiveRecordPdf() {
  const list = RV_STATE.filtered || [];
  if (!list.length) return;
  const r = list[RV_STATE.index];
  if (!r) return;
  if (RV_STATE.type === "receipt") {
    downloadReceiptPdf(r["Receipt ID"] || "", RV_STATE.index, true);
  } else {
    downloadExpensePdf(r["Expense ID"] || "");
  }
}

async function uploadLateRecordAttachment(inputEl) {
  const f = inputEl?.files?.[0];
  if (!f) return;
  if (f.size > 8 * 1024 * 1024) {
    alert("Attachment must be under 8 MB.");
    inputEl.value = "";
    return;
  }
  const list = RV_STATE.filtered || [];
  const r = list[RV_STATE.index];
  if (!r) return;
  const idKey = RV_STATE.type === "receipt" ? "Receipt ID" : "Expense ID";
  const recordId = String(r[idKey] || "").trim();
  if (!recordId) return alert("Record ID missing on this row.");

  const lbl = $("rvLateAttachLabel");
  if (lbl) lbl.textContent = "⏳ Uploading...";
  try {
    const isImg = /^image\//i.test(f.type || "");
    const attachment = {
      fileName: f.name,
      mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"),
      base64: isImg ? await fileToBase64(f, 1400, 0.82) : await readRawFileAsBase64(f)
    };
    const res = await apiCall({
      action: "attachAccountRecordFile",
      recordType: RV_STATE.type,
      recordId,
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      r["Attachment URL"] = res.attachmentUrl;
      r["Attachment Name"] = res.attachmentName;
      await refreshDashboard(true);
      applyRecordViewerFilters(recordId);
    }
  } finally {
    inputEl.value = "";
    renderRecordViewerCurrent();
  }
}

document.addEventListener("keydown", ev => {
  const modal = $("recordViewerModal");
  if (!modal || modal.classList.contains("hidden")) return;
  const tag = (document.activeElement?.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  if (ev.key === "ArrowLeft") { ev.preventDefault(); navRecordViewer("prev"); }
  else if (ev.key === "ArrowRight") { ev.preventDefault(); navRecordViewer("next"); }
  else if (ev.key === "Home") { ev.preventDefault(); navRecordViewer("first"); }
  else if (ev.key === "End") { ev.preventDefault(); navRecordViewer("last"); }
  else if (ev.key === "Escape") { closeRecordViewer(); }
});
/* ==================== SOCIETY RULES & REGULATIONS HANDBOOK (PDF + SUMMARY + LISTEN) ==================== */

const HB_STATE = {
  viewMode: "summary",
  audioMode: "summary",
  chunks: [],
  chunkIdx: 0,
  playing: false,
  paused: false,
  rate: 1.0,
  voiceName: "",
  extractedFullText: ""
};

function buildSmartHandbookSummary(rawText) {
  const txt = String(rawText || "").replace(/\r/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!txt) return "";

  const lines = txt.split("\n").map(l => l.trim()).filter(Boolean);
  const keyRegex = /\b(rule|regulation|must|shall|prohibited|not allowed|strictly|penalty|fine|maintenance|parking|vehicle|visitor|guest|security|pet|dog|noise|quiet|timing|time|hours|renovation|interior|move-in|move-out|tenant|police verification|garbage|waste|lift|elevator|common area|safety|fire|committee|meeting|payment|due date)\b/i;
  const headingRegex = new RegExp("^(\\d+(\\.\\d+)?[.)]\\s+|chapter\\s+\\d+|section\\s+\\d+|article\\s+\\d+)", "i");

  const picked = [];
  const seen = new Set();
  const sentences = txt.replace(/\n+/g, "\n").split(/(?<=[.!?])\s+|\n+/);
  for (const sRaw of sentences) {
    const s = sRaw.replace(/\s+/g, " ").trim();
    if (s.length < 22 || s.length > 340) continue;
    const isHeading = headingRegex.test(s) && s.length < 110;
    if (!isHeading && !keyRegex.test(s)) continue;
    const norm = s.toLowerCase().slice(0, 70);
    if (seen.has(norm)) continue;
    seen.add(norm);
    picked.push(isHeading ? `\n### ${s}` : `• ${s}`);
    if (picked.length >= 42) break;
  }

  if (picked.length < 6) {
    return lines.slice(0, 30).map(l => `• ${l}`).join("\n");
  }
  return picked.join("\n").trim();
}

async function onHandbookPdfSelected(inputEl) {
  const f = inputEl?.files?.[0];
  const statusEl = $("hbExtractStatus");
  if (!f) return;
  if (f.size > 15 * 1024 * 1024) {
    alert("Rules Handbook PDF must be under 15 MB.");
    inputEl.value = "";
    return;
  }
  if (statusEl) statusEl.textContent = "⏳ Reading PDF pages & generating automatic summary...";
  HB_STATE.extractedFullText = "";

  try {
    if (typeof pdfjsLib !== "undefined") {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const arrBuf = await f.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrBuf) }).promise;
      const pagesText = [];
      const maxPages = Math.min(pdf.numPages, 80);
      for (let p = 1; p <= maxPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        const pageStr = content.items.map(it => it.str || "").join(" ").replace(/\s+/g, " ").trim();
        if (pageStr) pagesText.push(`--- Page ${p} ---\n${pageStr}`);
      }
      const combined = pagesText.join("\n\n").trim();
      HB_STATE.extractedFullText = combined;
      if (combined) {
        const autoSum = buildSmartHandbookSummary(combined);
        if ($("hbSummaryInput") && !$("hbSummaryInput").value.trim()) {
          $("hbSummaryInput").value = autoSum;
        }
        if ($("hbFullTextPreview")) {
          $("hbFullTextPreview").value = combined.slice(0, 120000);
        }
        if (statusEl) {
          statusEl.textContent = `✅ Extracted ${pdf.numPages} page(s) (${combined.length.toLocaleString("en-IN")} chars) & auto-generated summary! You can edit the summary before publishing.`;
        }
      } else if (statusEl) {
        statusEl.textContent = "ℹ️ Scanned/image PDF detected (no selectable text). You can type or paste a summary below so readers can read & listen to it.";
      }
    } else if (statusEl) {
      statusEl.textContent = "ℹ️ PDF selected. You can enter/paste a summary below for quick reading & audio narration.";
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = "ℹ️ PDF selected (auto-text extraction skipped: " + (err.message || "scanned PDF") + "). You can paste a summary below.";
  }
}

async function submitRulesHandbook(e) {
  e.preventDefault();
  const btn = $("hbPublishBtn");
  if (btn?.disabled) return;
  const hb = STATE.dashData?.rulesHandbook || null;
  const f = $("hbPdfFile")?.files?.[0];
  if (!f && !hb?.pdfUrl) {
    return alert("Please select a Society Rules & Regulations Handbook PDF file.");
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Uploading Handbook PDF..."; }
  try {
    let pdfFile = null;
    if (f) {
      pdfFile = {
        fileName: f.name,
        mimeType: f.type || "application/pdf",
        base64: await readRawFileAsBase64(f)
      };
    }
    const fullText = ($("hbFullTextPreview")?.value || HB_STATE.extractedFullText || hb?.fullText || "").trim();
    let summaryText = ($("hbSummaryInput")?.value || "").trim();
    if (!summaryText && fullText) {
      summaryText = buildSmartHandbookSummary(fullText);
    }

    const res = await apiCall({
      action: "uploadRulesHandbook",
      title: ($("hbTitleInput")?.value || "Society Rules & Regulations Handbook").trim(),
      versionRef: ($("hbRefInput")?.value || "").trim(),
      summaryText,
      fullText,
      notifyAll: Boolean($("hbNotifyAll")?.checked),
      pdfFile,
      existingPdfUrl: hb?.pdfUrl || "",
      existingDownloadUrl: hb?.downloadUrl || "",
      existingFileName: hb?.fileName || "",
      existingFileId: hb?.fileId || ""
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      HB_STATE.extractedFullText = "";
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Publish Rules Handbook to All Portals"; }
  }
}

function viewRulesHandbook() {
  const hb = STATE.dashData?.rulesHandbook || null;
  const canManage = STATE.user?.role === "Admin" || STATE.user?.subRole === "Head";
  const brand = getSocietyBrand();

  const summaryRaw = hb ? (hb.summaryText || buildSmartHandbookSummary(hb.fullText || "")) : "";
  const fullRaw = hb ? (hb.fullText || "") : "";
  const sumWords = summaryRaw ? summaryRaw.split(/\s+/).filter(Boolean).length : 0;
  const fullWords = fullRaw ? fullRaw.split(/\s+/).filter(Boolean).length : 0;
  const sumMins = Math.max(1, Math.round(sumWords / 180));
  const fullMins = Math.max(1, Math.round(fullWords / 180));

  const uploadCard = canManage ? `
    <div class="acct-form-card">
      <div class="acct-card-header acct-header-bank">
        <div class="acct-header-icon">📘</div>
        <div>
          <h3>${hb ? "Update Society Rules &amp; Regulations Handbook Kit" : "Upload Society Rules &amp; Regulations Handbook Kit (PDF)"}</h3>
          <p>Accessible for download, summarized reading, and voice listening across every portal (Members, Tenants, Committee, Admin &amp; Securities).</p>
        </div>
      </div>
      <div class="acct-card-body">
        <form onsubmit="submitRulesHandbook(event)">
          <div class="grid grid-2">
            <div>
              <label for="hbTitleInput">Handbook Title *</label>
              <input id="hbTitleInput" required value="${esc(hb?.title || `${brand.siteTitle} Rules & Regulations Handbook`)}" />
            </div>
            <div>
              <label for="hbRefInput">Version / Reference No.</label>
              <input id="hbRefInput" value="${esc(hb?.versionRef || brand.rulesBookletRef)}" placeholder="e.g., Rev 2.0 / 2026-27" />
            </div>
            <div style="grid-column:1 / -1;">
              <label for="hbPdfFile">📎 Upload Rules &amp; Regulations Handbook PDF ${hb ? "(Optional — leave empty to keep current PDF)" : "*"} (Max 15 MB)</label>
              <input id="hbPdfFile" type="file" accept=".pdf,application/pdf" onchange="onHandbookPdfSelected(this)" ${hb ? "" : "required"} />
              <small id="hbExtractStatus" style="display:block;margin-top:4px;font-weight:700;color:#1e40af;"></small>
            </div>
            <div style="grid-column:1 / -1;">
              <label for="hbSummaryInput">✨ Executive Summary (Auto-extracted from PDF — editable for quick reading &amp; audio listening)</label>
              <textarea id="hbSummaryInput" rows="6" placeholder="Select a PDF above to auto-generate a summary, or paste key rules &amp; regulations here...">${esc(hb?.summaryText || "")}</textarea>
            </div>
            <div style="grid-column:1 / -1;">
              <details>
                <summary style="cursor:pointer;font-weight:700;font-size:0.82rem;color:#475569;">📖 Extracted Full Handbook Text (Used for Full Audio Listening &amp; Search)</summary>
                <textarea id="hbFullTextPreview" rows="5" style="margin-top:0.5rem;" placeholder="Auto-filled from PDF...">${esc(hb?.fullText || "")}</textarea>
              </details>
            </div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;margin-top:0.65rem;cursor:pointer;">
            <input id="hbNotifyAll" type="checkbox" checked style="width:16px;height:16px;margin:0;" />
            <span>Notify all residents via Push Notification when published</span>
          </label>
          <div>
            <button id="hbPublishBtn" type="submit" class="btn btn-success" style="margin-top:0.75rem;">✓ Publish Rules Handbook to All Portals</button>
          </div>
        </form>
      </div>
    </div>` : "";

  if (!hb) {
    return `
      ${uploadCard}
      <div class="card" style="text-align:center;padding:2.2rem;">
        <h3>📘 Society Rules &amp; Regulations Handbook</h3>
        <p class="muted-text" style="margin-top:0.4rem;">No Rules &amp; Regulations Handbook PDF has been uploaded by Admin / Society Head yet.</p>
      </div>`;
  }

  return `
    ${uploadCard}
    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;margin-bottom:0.9rem;">
        <div>
          <h3 style="margin:0;">📘 ${esc(hb.title)}</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.83rem;">
            ${hb.versionRef ? `Ref: <b>${esc(hb.versionRef)}</b> • ` : ""}
            File: <b>${esc(hb.fileName)}</b> • Updated: <b>${esc(String(hb.uploadedAt || "").slice(0, 10))}</b> by ${esc(hb.uploadedBy || "Admin")}
          </p>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <a class="btn btn-success" style="text-decoration:none;" href="${esc(hb.downloadUrl || hb.pdfUrl)}" target="_blank" rel="noopener">📥 Download PDF Handbook</a>
          <a class="btn btn-outline" style="text-decoration:none;" href="${esc(hb.pdfUrl)}" target="_blank" rel="noopener">🔗 Open PDF</a>
        </div>
      </div>

      <div class="hb-audio-card">
        <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;">
          <div>
            <strong style="font-size:0.96rem;">🔊 Listen to Society Rules &amp; Regulations (Audio Narration)</strong>
            <div style="font-size:0.78rem;color:#cbd5e1;margin-top:2px;">Too long to read? Listen hands-free to the summarized highlights or the full handbook.</div>
          </div>
          <span id="hbAudioStatus" class="badge" style="background:rgba(56,189,248,0.2);color:#bae6fd;">Ready to Listen</span>
        </div>

        <div class="hb-audio-controls">
          <select id="hbAudioSource" onchange="HB_STATE.audioMode=this.value; stopHandbookAudio();">
            <option value="summary" ${HB_STATE.audioMode === "summary" ? "selected" : ""}>✨ Listen to Summary (~${sumMins} min)</option>
            ${fullRaw ? `<option value="full" ${HB_STATE.audioMode === "full" ? "selected" : ""}>📖 Listen to Full Handbook (~${fullMins} min)</option>` : ""}
          </select>
          <button type="button" class="btn btn-success" style="padding:0.4rem 0.85rem;font-size:0.82rem;" onclick="playHandbookAudio()">▶ Play / Resume</button>
          <button type="button" class="btn" style="background:#f59e0b;color:#fff;padding:0.4rem 0.8rem;font-size:0.82rem;" onclick="pauseHandbookAudio()">⏸ Pause</button>
          <button type="button" class="btn btn-danger" style="padding:0.4rem 0.8rem;font-size:0.82rem;" onclick="stopHandbookAudio()">⏹ Stop</button>
          <button type="button" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,0.4);padding:0.38rem 0.65rem;font-size:0.8rem;" onclick="stepHandbookAudio(-1)">⏮ Prev</button>
          <button type="button" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,0.4);padding:0.38rem 0.65rem;font-size:0.8rem;" onclick="stepHandbookAudio(1)">⏭ Next</button>
          <select id="hbAudioRate" onchange="HB_STATE.rate=Number(this.value||1);">
            <option value="0.85">0.85x Slow</option>
            <option value="1" selected>1.0x Normal</option>
            <option value="1.2">1.2x Fast</option>
            <option value="1.4">1.4x Quick</option>
          </select>
          <select id="hbVoiceSelect" onchange="HB_STATE.voiceName=this.value;" style="max-width:190px;">
            <option value="">Default Voice (en-IN)</option>
          </select>
        </div>

        <div class="hb-progress-track"><div id="hbAudioProgress" class="hb-progress-fill"></div></div>
        <div id="hbNowReading" class="hb-now-reading hidden"></div>
      </div>

      <div class="flex-between" style="flex-wrap:wrap;gap:0.6rem;margin-bottom:0.8rem;">
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
          <button id="hbBtnSum" type="button" class="rv-switch-btn ${HB_STATE.viewMode === "summary" ? "active" : ""}" onclick="switchHandbookReaderMode('summary')">✨ Summarized Format (~${sumMins} min read)</button>
          ${fullRaw ? `<button id="hbBtnFull" type="button" class="rv-switch-btn ${HB_STATE.viewMode === "full" ? "active" : ""}" onclick="switchHandbookReaderMode('full')">📖 Full Handbook Text (~${fullMins} min read)</button>` : ""}
        </div>
        <input id="hbKeywordSearch" placeholder="Search rules (e.g. parking, pet, noise, timings)..." oninput="renderHandbookReaderBody()" style="max-width:290px;margin:0;padding:0.42rem 0.7rem;font-size:0.82rem;" />
      </div>

      <div id="hbReaderBody">${buildHandbookReaderHtml(summaryRaw, fullRaw, HB_STATE.viewMode, "")}</div>
    </div>`;
}

function buildHandbookReaderHtml(summaryRaw, fullRaw, mode, keyword) {
  const src = mode === "full" && fullRaw ? fullRaw : (summaryRaw || fullRaw || "");
  if (!src) {
    return `<div class="hb-section-card"><p class="muted-text" style="margin:0;">Summary text not added yet. Click <b>Download PDF Handbook</b> above to view the full PDF.</p></div>`;
  }
  const q = String(keyword || "").trim().toLowerCase();
  const blocks = src.split(/\n{2,}|(?=### )/).map(b => b.trim()).filter(Boolean);
  const filtered = q ? blocks.filter(b => b.toLowerCase().includes(q)) : blocks;
  if (!filtered.length) {
    return `<div class="hb-section-card"><p class="muted-text" style="margin:0;">No rules match "${esc(keyword)}".</p></div>`;
  }
  return filtered.map(blk => {
    const lines = blk.split("\n").map(l => l.trim()).filter(Boolean);
    let html = "";
    lines.forEach(line => {
      if (line.startsWith("### ")) {
        html += `<h4 style="color:#92400e;margin:0 0 0.35rem;font-size:0.95rem;">📌 ${esc(line.replace(/^###\s*/, ""))}</h4>`;
      } else if (line.startsWith("--- Page")) {
        html += `<div style="font-size:0.74rem;font-weight:800;color:#2563eb;margin-bottom:0.25rem;">${esc(line)}</div>`;
      } else {
        html += `<div style="margin-bottom:0.25rem;">${esc(line)}</div>`;
      }
    });
    return `<div class="hb-section-card">${html}</div>`;
  }).join("");
}

function switchHandbookReaderMode(mode) {
  HB_STATE.viewMode = mode === "full" ? "full" : "summary";
  $("hbBtnSum")?.classList.toggle("active", HB_STATE.viewMode === "summary");
  $("hbBtnFull")?.classList.toggle("active", HB_STATE.viewMode === "full");
  renderHandbookReaderBody();
}

function renderHandbookReaderBody() {
  const hb = STATE.dashData?.rulesHandbook;
  if (!hb || !$("hbReaderBody")) return;
  const summaryRaw = hb.summaryText || buildSmartHandbookSummary(hb.fullText || "");
  const q = $("hbKeywordSearch")?.value || "";
  $("hbReaderBody").innerHTML = buildHandbookReaderHtml(summaryRaw, hb.fullText || "", HB_STATE.viewMode, q);
}

function initHandbookAudioVoices() {
  const sel = $("hbVoiceSelect");
  if (!sel || typeof window.speechSynthesis === "undefined") return;
  const load = () => {
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    const preferred = voices.filter(v => /en-IN|hi-IN|en-GB|en-US/i.test(v.lang));
    const list = preferred.length ? preferred : voices.slice(0, 20);
    sel.innerHTML = `<option value="">Auto Voice (Indian English)</option>` +
      list.map(v => `<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})</option>`).join("");
  };
  load();
  window.speechSynthesis.onvoiceschanged = load;
}

function prepareHandbookAudioChunks() {
  const hb = STATE.dashData?.rulesHandbook;
  if (!hb) return [];
  const mode = $("hbAudioSource")?.value || HB_STATE.audioMode || "summary";
  const raw = mode === "full" && hb.fullText
    ? hb.fullText
    : (hb.summaryText || buildSmartHandbookSummary(hb.fullText || "") || hb.title);
  const cleaned = String(raw || "").replace(/###\s*/g, "").replace(/--- Page \d+ ---/g, "").replace(/[•*]/g, "").trim();
  if (!cleaned) return [];

  const parts = cleaned.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let buf = "";
  parts.forEach(p => {
    if ((buf + " " + p).length > 260) {
      if (buf) chunks.push(buf.trim());
      buf = p;
    } else {
      buf = buf ? (buf + " " + p) : p;
    }
  });
  if (buf) chunks.push(buf.trim());
  return chunks;
}

function updateHandbookAudioUI() {
  const total = HB_STATE.chunks.length;
  const pct = total ? Math.round(((HB_STATE.chunkIdx + (HB_STATE.playing ? 1 : 0)) / total) * 100) : 0;
  if ($("hbAudioProgress")) $("hbAudioProgress").style.width = `${Math.min(100, pct)}%`;
  if ($("hbAudioStatus")) {
    $("hbAudioStatus").textContent = HB_STATE.playing
      ? (HB_STATE.paused ? `Paused (${HB_STATE.chunkIdx + 1}/${total})` : `🔊 Playing ${HB_STATE.chunkIdx + 1} / ${total}`)
      : "Ready to Listen";
  }
  const nowEl = $("hbNowReading");
  if (nowEl) {
    if (HB_STATE.playing && HB_STATE.chunks[HB_STATE.chunkIdx]) {
      nowEl.textContent = HB_STATE.chunks[HB_STATE.chunkIdx];
      nowEl.classList.remove("hidden");
    } else {
      nowEl.classList.add("hidden");
    }
  }
}

function speakCurrentHandbookChunk() {
  if (!HB_STATE.playing || HB_STATE.paused) return;
  if (HB_STATE.chunkIdx >= HB_STATE.chunks.length) {
    stopHandbookAudio();
    return;
  }
  const text = HB_STATE.chunks[HB_STATE.chunkIdx];
  updateHandbookAudioUI();

  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.speakText === "function") {
    window.GvhAndroid.speakText(text, Number(HB_STATE.rate || 1.0));
    return;
  }

  if (typeof window.speechSynthesis === "undefined") {
    alert("Audio narration is not supported in this browser. Please open in Chrome or the Dixit Society Android App.");
    stopHandbookAudio();
    return;
  }

  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = Number(HB_STATE.rate || 1.0);
  utt.lang = "en-IN";
  const voices = window.speechSynthesis.getVoices() || [];
  if (HB_STATE.voiceName) {
    const found = voices.find(v => v.name === HB_STATE.voiceName);
    if (found) utt.voice = found;
  } else {
    const inVoice = voices.find(v => /en-IN/i.test(v.lang));
    if (inVoice) utt.voice = inVoice;
  }
  utt.onend = () => {
    if (!HB_STATE.playing || HB_STATE.paused) return;
    HB_STATE.chunkIdx++;
    speakCurrentHandbookChunk();
  };
  utt.onerror = () => {
    if (!HB_STATE.playing || HB_STATE.paused) return;
    HB_STATE.chunkIdx++;
    speakCurrentHandbookChunk();
  };
  window.speechSynthesis.speak(utt);
}

window.onGvhNativeTtsDone = function() {
  if (!HB_STATE.playing || HB_STATE.paused) return;
  HB_STATE.chunkIdx++;
  speakCurrentHandbookChunk();
};

function playHandbookAudio() {
  if (HB_STATE.paused && HB_STATE.chunks.length) {
    HB_STATE.paused = false;
    HB_STATE.playing = true;
    if (!isInsideNativeAndroidApp() && typeof window.speechSynthesis !== "undefined" && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      updateHandbookAudioUI();
      return;
    }
    speakCurrentHandbookChunk();
    return;
  }
  HB_STATE.chunks = prepareHandbookAudioChunks();
  if (!HB_STATE.chunks.length) return alert("No readable text found in the handbook to narrate.");
  HB_STATE.chunkIdx = 0;
  HB_STATE.playing = true;
  HB_STATE.paused = false;
  speakCurrentHandbookChunk();
}

function pauseHandbookAudio() {
  if (!HB_STATE.playing) return;
  HB_STATE.paused = true;
  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.stopSpeech === "function") {
    window.GvhAndroid.stopSpeech();
  } else if (typeof window.speechSynthesis !== "undefined") {
    window.speechSynthesis.pause();
  }
  updateHandbookAudioUI();
}

function stopHandbookAudio() {
  HB_STATE.playing = false;
  HB_STATE.paused = false;
  HB_STATE.chunkIdx = 0;
  if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.stopSpeech === "function") {
    window.GvhAndroid.stopSpeech();
  } else if (typeof window.speechSynthesis !== "undefined") {
    window.speechSynthesis.cancel();
  }
  updateHandbookAudioUI();
}

function stepHandbookAudio(delta) {
  if (!HB_STATE.chunks.length) HB_STATE.chunks = prepareHandbookAudioChunks();
  if (!HB_STATE.chunks.length) return;
  HB_STATE.chunkIdx = Math.max(0, Math.min(HB_STATE.chunks.length - 1, HB_STATE.chunkIdx + delta));
  HB_STATE.playing = true;
  HB_STATE.paused = false;
  speakCurrentHandbookChunk();
}

/* ==================== ADMIN CALL & CHAT ACCESS MANAGER (PER ROLE + PER INDIVIDUAL USER) ==================== */

const COMM_ADMIN_DRAFTS = {
  overrides: null
};

function viewCommAccessAdmin() {
  if (STATE.user?.role !== "Admin") {
    return `<div class="card"><h3>Access Restricted</h3><p class="muted-text">Only Admin can assign Call &amp; Chat permissions.</p></div>`;
  }
  const cp = STATE.dashData?.commPermissions || {
    enabled: true,
    roles: { Admin: "BOTH", Head: "NONE", Account: "NONE", Committee: "NONE", Member: "NONE", Tenant: "NONE", Securities: "NONE" },
    userOverrides: {},
    turnUrl: "", turnUsername: "", turnCredential: ""
  };
  COMM_ADMIN_DRAFTS.overrides = Object.assign({}, cp.userOverrides || {});
  const rMap = cp.roles || {};
  const roleMeta = [
    ["Admin", "👑 Admin / Master Admin"],
    ["Head", "🏛️ Society Head (President)"],
    ["Account", "💰 Accounts / Treasurer"],
    ["Committee", "👥 Committee Members"],
    ["Member", "🔑 Flat Owners (Members)"],
    ["Tenant", "🏠 Active Tenants"],
    ["Securities", "🛡️ Securities (Gate Staff)"]
  ];
  const modeOpts = cur => [
    ["NONE", "⛔ No Access (Page Hidden)"],
    ["CALL_ONLY", "📞 Call Only"],
    ["CHAT_ONLY", "💬 Chat Only"],
    ["BOTH", "📞💬 Call + Chat"],
    ["VIDEO_CALL_CHAT", "📹📞💬 Video Call + Call + Chat"]
  ].map(([v, l]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${l}</option>`).join("");

  return `
    <div class="card" style="border-left:5px solid #4338ca;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;margin-bottom:0.9rem;">
        <div>
          <h3 style="margin:0;color:#1e1b4b;">🔐 Assign Call &amp; Chat Permissions (Role-Wise &amp; Individual User-Wise)</h3>
          <p class="muted-text" style="margin:0.25rem 0 0;font-size:0.84rem;">
            Portals only get the dedicated <b>Call &amp; Chat</b> interface page <b>after you grant them permission here</b>. You can assign by Portal Role and/or customize individual Flats, Tenants, Committee Members, and Security Guards.
          </p>
        </div>
        <label style="display:inline-flex;align-items:center;gap:0.45rem;font-weight:800;font-size:0.85rem;margin:0;cursor:pointer;background:#eef2ff;padding:0.45rem 0.85rem;border-radius:999px;border:1.5px solid #a5b4fc;color:#1e1b4b;">
          <input id="cpMasterEnabled" type="checkbox" ${cp.enabled ? "checked" : ""} style="width:17px;height:17px;margin:0;" />
          <span>Master Enable Module</span>
        </label>
      </div>

      <form onsubmit="submitCommPermissions(event)">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.85rem;">
          <button type="button" class="btn btn-outline" style="padding:0.35rem 0.75rem;font-size:0.78rem;" onclick="applyCommRolePreset('ALL_VIDEO')">📹 Video + Call + Chat for All</button>
          <button type="button" class="btn btn-outline" style="padding:0.35rem 0.75rem;font-size:0.78rem;" onclick="applyCommRolePreset('ALL_BOTH')">📞💬 Call + Chat for All</button>
          <button type="button" class="btn btn-outline" style="padding:0.35rem 0.75rem;font-size:0.78rem;" onclick="applyCommRolePreset('ALL_CHAT')">💬 Chat Only for All</button>
          <button type="button" class="btn btn-outline" style="padding:0.35rem 0.75rem;font-size:0.78rem;" onclick="applyCommRolePreset('ADMIN_ONLY')">⛔ Revoke All Non-Admin</button>
        </div>

        <h4 style="margin:0 0 0.55rem;color:#312e81;">1. Default Permission by Portal Role</h4>
        <div class="grid grid-3" style="gap:0.75rem;">
          ${roleMeta.map(([rk, label]) => `
            <div>
              <label for="cpRole_${rk}">${label}</label>
              <select id="cpRole_${rk}" onchange="renderCommUserOverridesTable()">${modeOpts(rMap[rk] || (rk === "Admin" ? "VIDEO_CALL_CHAT" : "NONE"))}</select>
            </div>`).join("")}
        </div>

        <hr style="border:none;border-top:1.5px solid #e2e8f0;margin:1.25rem 0;" />

        <div class="flex-between" style="flex-wrap:wrap;gap:0.6rem;margin-bottom:0.65rem;">
          <div>
            <h4 style="margin:0;color:#312e81;">2. Individual User Assignment (Override Any Specific Member / Tenant / Guard)</h4>
            <small class="muted-text">Give Chat, Call, Both, or Revoke access for a specific person even if their role default is different.</small>
          </div>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
            <input id="cpUserSearch" placeholder="Search Name, Flat No., Role..." oninput="renderCommUserOverridesTable()" style="width:210px;margin:0;padding:0.4rem 0.65rem;font-size:0.8rem;" />
            <select id="cpUserRoleFilter" onchange="renderCommUserOverridesTable()" style="width:155px;margin:0;padding:0.4rem 0.55rem;font-size:0.8rem;">
              <option value="ALL">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Head">Society Head</option>
              <option value="Account">Accounts</option>
              <option value="Committee">Committee</option>
              <option value="Member">Flat Owners</option>
              <option value="Tenant">Tenants</option>
              <option value="Securities">Securities</option>
            </select>
            <button id="cpSyncUsersBtn" type="button" class="btn btn-outline" style="padding:0.38rem 0.7rem;font-size:0.78rem;margin:0;" onclick="syncCommAdminUsersNow(this)">🔄 Sync Users</button>
          </div>
        </div>

        <div class="dash-scroll-table" style="max-height:360px;">
          <table>
            <thead>
              <tr>
                <th>Name &amp; Flat</th>
                <th>Portal Role</th>
                <th>Effective Access</th>
                <th>Assign Permission</th>
              </tr>
            </thead>
            <tbody id="cpUserOverridesTbody"></tbody>
          </table>
        </div>

        <details style="margin-top:0.9rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:0.65rem 0.85rem;">
          <summary style="cursor:pointer;font-weight:700;font-size:0.82rem;color:#334155;">⚙️ Optional Custom TURN Relay Server (For Strict Mobile/Corporate NAT Networks)</summary>
          <div class="grid grid-3" style="margin-top:0.6rem;gap:0.6rem;">
            <div><label for="cpTurnUrl">TURN Server URL</label><input id="cpTurnUrl" value="${esc(cp.turnUrl || "")}" placeholder="e.g., turn:openrelay.metered.ca:80" /></div>
            <div><label for="cpTurnUser">TURN Username</label><input id="cpTurnUser" value="${esc(cp.turnUsername || "")}" placeholder="Optional" /></div>
            <div><label for="cpTurnCred">TURN Credential</label><input id="cpTurnCred" type="password" value="${esc(cp.turnCredential || "")}" placeholder="Optional" /></div>
          </div>
        </details>

        <div style="margin-top:1rem;display:flex;gap:0.65rem;flex-wrap:wrap;">
          <button id="cpPermSaveBtn" type="submit" class="btn btn-success" style="padding:0.65rem 1.35rem;">✓ Save &amp; Activate Call &amp; Chat Permissions</button>
        </div>
      </form>
    </div>`;
}

function applyCommRolePreset(preset) {
  const roles = ["Admin", "Head", "Account", "Committee", "Member", "Tenant", "Securities"];
  roles.forEach(rk => {
    const el = $(`cpRole_${rk}`);
    if (!el) return;
    if (preset === "ALL_VIDEO") el.value = "VIDEO_CALL_CHAT";
    else if (preset === "ALL_BOTH") el.value = rk === "Admin" ? "VIDEO_CALL_CHAT" : "BOTH";
    else if (preset === "ALL_CHAT") el.value = rk === "Admin" ? "VIDEO_CALL_CHAT" : "CHAT_ONLY";
    else if (preset === "ADMIN_ONLY") el.value = rk === "Admin" ? "VIDEO_CALL_CHAT" : "NONE";
  });
  if (preset === "ADMIN_ONLY") COMM_ADMIN_DRAFTS.overrides = {};
  renderCommUserOverridesTable();
}

function onIndividualCommOverrideChange(userKeyLow, val) {
  if (!COMM_ADMIN_DRAFTS.overrides) COMM_ADMIN_DRAFTS.overrides = {};
  if (!val || val === "INHERIT") {
    delete COMM_ADMIN_DRAFTS.overrides[userKeyLow];
  } else {
    COMM_ADMIN_DRAFTS.overrides[userKeyLow] = val;
  }
  renderCommUserOverridesTable();
}

function getResolvedCommAdminUsers() {
  const d = STATE.dashData || {};
  if (Array.isArray(d.allCommUsers) && d.allCommUsers.length > 0) {
    return d.allCommUsers;
  }

  const list = [];
  const seen = new Set();
  const pushItem = (userKey, displayName, roleLabel, roleKey, flatNo, subtitle) => {
    const kLow = String(userKey || "").trim().toLowerCase();
    if (!kLow || seen.has(kLow)) return;
    seen.add(kLow);
    list.push({
      userKey,
      displayName: String(displayName || "").trim(),
      roleLabel: String(roleLabel || roleKey).trim(),
      roleKey,
      flatNo: String(flatNo || "").trim(),
      subtitle: String(subtitle || "").trim()
    });
  };

  pushItem("Admin::Admin", "System Administrator", "Admin", "Admin", "ALL", "Society Administration");

  (d.allPositions || []).forEach(p => {
    const pos = String(p.position || "").trim();
    const nm = String(p.name || "").trim();
    const svc = String(p.service || "Committee").trim();
    const fNo = String(p.flatNo || "").trim();
    if (!pos) return;
    const rk = /head/i.test(svc) ? "Head" : (/account/i.test(svc) || /treasurer/i.test(pos) ? "Account" : "Committee");
    pushItem(`Society::${pos}`, nm ? `${nm} (${pos})` : pos, pos, rk, fNo, fNo ? `Flat ${fNo} • ${svc}` : svc);
  });

  (d.flats || []).forEach(f => {
    const fNo = String(f.flatNo || f["Flat No."] || "").trim();
    const owner = String(f.ownerName || f["Owner Name"] || "").trim();
    if (!fNo) return;
    pushItem(`Member::${fNo}`, owner || `Flat ${fNo} Owner`, "Member (Owner)", "Member", fNo, `Flat ${fNo}`);
  });

  (d.allTenantsBrief || d.tenants || []).forEach(t => {
    const fNo = String(t.flatNo || t["Flat No."] || "").trim();
    const tName = String(t.tenantName || t["Tenant Name"] || "").trim();
    if (!fNo || !tName) return;
    pushItem(`Tenant::${tName}::${fNo}`, tName, "Tenant", "Tenant", fNo, `Flat ${fNo} • Tenant`);
  });

  (d.allSecuritiesBrief || []).forEach(s => {
    const uname = String(s.username || "").trim();
    const nm = String(s.name || uname).trim();
    if (!uname) return;
    pushItem(`Securities::${uname}`, nm, "Security Desk", "Securities", "", s.gate ? `${s.gate} (${s.shift || "Gate"})` : "Main Gate");
  });

  (d.commDirectory || []).forEach(u => {
    pushItem(u.userKey, u.displayName, u.roleLabel, u.roleKey, u.flatNo, u.subtitle);
  });

  return list;
}

let COMM_ADMIN_USERS_SYNCED = false;
async function autoSyncCommAdminUsersIfNeeded() {
  if (STATE.user?.role !== "Admin") return;
  const existing = STATE.dashData?.allCommUsers;
  if (COMM_ADMIN_USERS_SYNCED && Array.isArray(existing) && existing.length > 0) return;
  await syncCommAdminUsersNow(null, true);
}

async function syncCommAdminUsersNow(btnEl = null, silent = false) {
  if (btnEl?.disabled) return;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Syncing..."; }
  try {
    const res = await apiCall({ action: "getCommAdminUsers" });
    if (res && res.ok && Array.isArray(res.allCommUsers)) {
      STATE.dashData.allCommUsers = res.allCommUsers;
      if (res.commPermissions) {
        STATE.dashData.commPermissions = res.commPermissions;
      }
      COMM_ADMIN_USERS_SYNCED = true;
      renderCommUserOverridesTable();
    } else if (!silent && res && res.error) {
      alert(res.error);
    }
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "🔄 Sync Users"; }
  }
}

function renderCommUserOverridesTable() {
  const tbody = $("cpUserOverridesTbody");
  if (!tbody) return;
  const users = getResolvedCommAdminUsers();
  const q = ($("cpUserSearch")?.value || "").trim().toLowerCase();
  const rf = $("cpUserRoleFilter")?.value || "ALL";
  const ovMap = COMM_ADMIN_DRAFTS.overrides || {};

  const badgeHtml = mode => {
    if (mode === "VIDEO_CALL_CHAT") return `<span class="badge" style="background:#dbeafe;color:#1d4ed8;">📹 Video + Call + Chat</span>`;
    if (mode === "BOTH") return `<span class="badge" style="background:#dcfce7;color:#166534;">📞💬 Call + Chat</span>`;
    if (mode === "CHAT_ONLY") return `<span class="badge" style="background:#e0e7ff;color:#3730a3;">💬 Chat Only</span>`;
    if (mode === "CALL_ONLY") return `<span class="badge" style="background:#fef3c7;color:#92400e;">📞 Call Only</span>`;
    return `<span class="badge" style="background:#f1f5f9;color:#64748b;">⛔ No Access</span>`;
  };

  const filtered = users.filter(u => {
    if (rf !== "ALL" && u.roleKey !== rf) return false;
    if (q) {
      const hay = `${u.displayName} ${u.roleLabel} ${u.flatNo} ${u.subtitle}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  tbody.innerHTML = filtered.length ? filtered.map(u => {
    const kLow = String(u.userKey || "").toLowerCase();
    const roleDefault = $(`cpRole_${u.roleKey}`)?.value || "NONE";
    const ovVal = ovMap[kLow] || "INHERIT";
    const effective = ovVal === "INHERIT" ? roleDefault : ovVal;
    return `
      <tr>
        <td><b>${esc(u.displayName)}</b>${u.flatNo ? `<br><small class="muted-text">Flat ${esc(u.flatNo)}</small>` : ""}</td>
        <td><span class="badge">${esc(u.roleLabel)}</span></td>
        <td>${badgeHtml(effective)}${ovVal !== "INHERIT" ? `<br><small style="color:#4338ca;font-weight:700;">Custom Override</small>` : `<br><small class="muted-text">Role Default</small>`}</td>
        <td>
          <select style="margin:0;padding:0.32rem 0.5rem;font-size:0.78rem;" onchange="onIndividualCommOverrideChange('${esc(kLow)}', this.value)">
            <option value="INHERIT" ${ovVal === "INHERIT" ? "selected" : ""}>Use Role Default (${esc(roleDefault)})</option>
            <option value="VIDEO_CALL_CHAT" ${ovVal === "VIDEO_CALL_CHAT" ? "selected" : ""}>📹📞💬 Video Call + Call + Chat</option>
            <option value="BOTH" ${ovVal === "BOTH" ? "selected" : ""}>📞💬 Call + Chat</option>
            <option value="CHAT_ONLY" ${ovVal === "CHAT_ONLY" ? "selected" : ""}>💬 Chat Only</option>
            <option value="CALL_ONLY" ${ovVal === "CALL_ONLY" ? "selected" : ""}>📞 Call Only</option>
            <option value="NONE" ${ovVal === "NONE" ? "selected" : ""}>⛔ Revoke / No Access</option>
          </select>
        </td>
      </tr>`;
  }).join("") : `<tr><td colspan="4" style="text-align:center;" class="muted-text">No users match your search.</td></tr>`;
}

async function submitCommPermissions(e) {
  e.preventDefault();
  const btn = $("cpPermSaveBtn");
  if (btn?.disabled) return;
  const roles = {};
  ["Admin", "Head", "Account", "Committee", "Member", "Tenant", "Securities"].forEach(rk => {
    roles[rk] = $(`cpRole_${rk}`)?.value || "NONE";
  });
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Permissions..."; }
  try {
    const res = await apiCall({
      action: "saveCommPermissions",
      enabled: Boolean($("cpMasterEnabled")?.checked),
      roles,
      userOverrides: COMM_ADMIN_DRAFTS.overrides || {},
      turnUrl: ($("cpTurnUrl")?.value || "").trim(),
      turnUsername: ($("cpTurnUser")?.value || "").trim(),
      turnCredential: ($("cpTurnCred")?.value || "").trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save & Activate Call & Chat Permissions"; }
  }
}

/* ==================== DIXIT CONNECT — E2EE MESSENGER (DESKTOP SPLIT-PANE + MOBILE APP UI) ==================== */

const COMM_STATE = {
  myKeyPair: null,
  myKeyUser: "",
  myPubJwkStr: "",
  myFingerprint: "",
  localSentPlaintext: {},
  selectedPeerKey: "",
  mobileChatOpen: false,
  sideTab: "chats",
  emojiOpen: false,
  attachMenuOpen: false,
  stickerDrawerOpen: false,
  decryptedMediaCache: {},
  decryptedTextCache: {},
  pollInFlight: false,
  peerKeysSyncedOnce: false,
  lastRenderSig: "",
  replyTo: null,
  editingMsg: null,
  forwardPayload: null,
  deleteMsgId: "",
  parsedByMsgId: {},
  selectedMsgIds: new Set(),
  selectMode: false,
  longPressTimer: null,
  emojiCat: "smileys",
  recentEmojis: ["😊", "👍", "🙏", "🎉", "✅", "❤️", "😂", "👌"],
  messages: [],
  unreadByPeer: {},
  lastMsgByPeer: {},
  decryptedPreviewCache: {},
  callHistory: [],
  chatPollTimer: null,
  callPollTimer: null,
  globalCallWatchTimer: null,
  voiceRecorder: null,
  voiceChunks: [],
  voiceRecStartMs: 0,
  voiceRecTimer: null,
  voiceRecStream: null,
  activeAudioObj: null
};

const DC_AVATAR_PALETTE = ["#3730a3", "#0f766e", "#b45309", "#6d28d9", "#0369a1", "#9d174d", "#1d4ed8", "#c2410c"];

const DC_EMOJI_SETS = {
  recent: [],
  smileys: ["😀","😁","😂","🤣","😊","😇","🙂","😉","😍","🥰","😘","😎","🤔","🤨","😐","🙄","😮","😢","😭","😡","🤯","😴","😷","🤗","🤩","🥳","🤝","🙏","👏","👍","👎","👌"],
  gestures: ["👋","🤚","✋","✌️","🤞","🤟","🤘","🤙","👈","👉","👆","👇","☝️","💪","🙌","👐","🤲","✍️","👀","🗣️","👥","🏠","🏢","🔑"],
  society: ["🏛️","🧾","💰","🏦","🚗","🛵","🚧","🛡️","📢","📋","📅","📌","🔔","📞","💬","🔒","✅","❌","⚠️","⏳","📄","📎","🎉","🎂"],
  symbols: ["❤️","🧡","💛","💙","💜","✨","🔥","⭐","💯","✔️","➡️","⬅️","⏰","📍","💡","🎯","🏆","🥇","🎁","💐","🇮🇳","☀️","🌙","⚡"]
};

function getAvatarMeta(name) {
  const clean = String(name || "U").trim();
  const parenStrip = new RegExp("\\([^)]*\\)", "g");
  const words = clean.replace(parenStrip, "").trim().split(/\s+/).filter(Boolean);
  const initials = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : clean.slice(0, 2).toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) hash = ((hash << 5) - hash) + clean.charCodeAt(i);
  const bg = DC_AVATAR_PALETTE[Math.abs(hash) % DC_AVATAR_PALETTE.length];
  return { initials: initials || "U", bg };
}

function formatCommListTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const yest = new Date(now); yest.setDate(now.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

function formatCommDateDivider(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "TODAY";
  const yest = new Date(now); yest.setDate(now.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return "YESTERDAY";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}

function renderMsgTickSpan(m) {
  if (!m) return "";
  if (m.readAt) {
    return `<span class="comm-tick tick-seen" title="Seen">✓✓</span>`;
  }
  if (m.deliveredAt) {
    return `<span class="comm-tick tick-delivered" title="Delivered">✓✓</span>`;
  }
  return `<span class="comm-tick tick-sent" title="Sent">✓</span>`;
}

function bufToB64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function computeKeyFingerprint(jwkStr) {
  const enc = new TextEncoder().encode(jwkStr);
  const digest = await crypto.subtle.digest("SHA-256", enc);
  const hex = [...new Uint8Array(digest)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

async function deriveVaultWrapKey(seedStr) {
  const seedBytes = new TextEncoder().encode(String(seedStr || ""));
  const baseKey = await crypto.subtle.importKey("raw", seedBytes, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode("DIXIT-SOCIETY-VAULT-WRAP-V1"),
      info: new TextEncoder().encode("ECDH-P256-PRIVATE-KEY-SYNC")
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function wrapKeyPairForVault(privJwk, pubJwk, seedStr) {
  if (!seedStr) return "";
  try {
    const wrapKey = await deriveVaultWrapKey(seedStr);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify({ privJwk, pubJwk }));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, wrapKey, plain);
    return `VAULT:v1:${bufToB64(iv)}:${bufToB64(ct)}`;
  } catch (e) {
    return "";
  }
}

async function unwrapKeyPairFromVault(vaultStr, seedStr) {
  if (!vaultStr || !seedStr || !String(vaultStr).startsWith("VAULT:v1:")) return null;
  const parts = String(vaultStr).split(":");
  if (parts.length < 4) return null;
  try {
    const wrapKey = await deriveVaultWrapKey(seedStr);
    const iv = b64ToBuf(parts[2]);
    const ct = b64ToBuf(parts[3]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, wrapKey, ct);
    const obj = JSON.parse(new TextDecoder().decode(pt));
    if (obj && obj.privJwk && obj.pubJwk) return obj;
  } catch (e) {}
  return null;
}

async function ensureMyE2eeKeyPair() {
  if (!window.crypto || !window.crypto.subtle) return null;
  const myKey = String(STATE.dashData?.myCommKey || "").trim();
  if (!myKey) return null;
  const myKeyLow = myKey.toLowerCase();

  if (COMM_STATE.myKeyUser !== myKeyLow) {
    COMM_STATE.myKeyPair = null;
    COMM_STATE.myPubJwkStr = "";
    COMM_STATE.myFingerprint = "";
    COMM_STATE.myKeyUser = myKeyLow;
  }
  if (COMM_STATE.myKeyPair && COMM_STATE.myPubJwkStr) return COMM_STATE.myKeyPair;

  const storeKey = `gvh_e2ee_ecdh_${myKeyLow}`;
  const seedStr = String(STATE.dashData?.commKeySeed || "").trim();
  const serverVault = String(STATE.dashData?.myEncryptedPrivKey || "").trim();

  let privJwk = null, pubJwk = null;
  let restoredFromVault = false;

  // 1. PRIORITY: Restore user's synced encrypted vault keypair so PC + Mobile App ALWAYS share the exact same key!
  if (serverVault && seedStr) {
    const unwrapped = await unwrapKeyPairFromVault(serverVault, seedStr);
    if (unwrapped) {
      privJwk = unwrapped.privJwk;
      pubJwk = unwrapped.pubJwk;
      restoredFromVault = true;
      try { localStorage.setItem(storeKey, JSON.stringify({ privJwk, pubJwk })); } catch (e) {}
    }
  }

  // 2. Next, check localStorage for an existing keypair on this device
  if (!privJwk || !pubJwk) {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || "null");
      if (saved && saved.privJwk && saved.pubJwk) {
        privJwk = saved.privJwk;
        pubJwk = saved.pubJwk;
      }
    } catch (e) {}
  }

  // 3. Import or generate a fresh ECDH P-256 keypair
  let privateKey = null, publicKey = null;
  if (privJwk && pubJwk) {
    try {
      privateKey = await crypto.subtle.importKey("jwk", privJwk, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey", "deriveBits"]);
      publicKey = await crypto.subtle.importKey("jwk", pubJwk, { name: "ECDH", namedCurve: "P-256" }, true, []);
    } catch (e) { privJwk = null; pubJwk = null; }
  }

  if (!privateKey || !publicKey) {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey", "deriveBits"]);
    privateKey = kp.privateKey;
    publicKey = kp.publicKey;
    privJwk = await crypto.subtle.exportKey("jwk", privateKey);
    pubJwk = await crypto.subtle.exportKey("jwk", publicKey);
    try { localStorage.setItem(storeKey, JSON.stringify({ privJwk, pubJwk })); } catch (e) {}
  }

  let pubJwkStr = JSON.stringify(pubJwk);
  let fp = await computeKeyFingerprint(pubJwkStr);
  COMM_STATE.myKeyPair = { privateKey, publicKey };
  COMM_STATE.myKeyUser = myKeyLow;
  COMM_STATE.myPubJwkStr = pubJwkStr;
  COMM_STATE.myFingerprint = fp;

  // 4. Sync public key + encrypted private-key vault backup to server if missing or mismatched
  const meInDir = (STATE.dashData?.commDirectory || []).find(u => u.isSelf);
  const needsSync = !restoredFromVault && (!meInDir || meInDir.fingerprint !== fp || !serverVault);
  if (needsSync) {
    try {
      const encryptedPrivKey = seedStr ? await wrapKeyPairForVault(privJwk, pubJwk, seedStr) : "";
      const regRes = await apiCall({
        action: "registerCommPublicKey",
        publicKeyJwk: pubJwkStr,
        fingerprint: fp,
        encryptedPrivKey
      });
      // If another device already created a vault first, adopt THAT exact keypair immediately!
      if (regRes && regRes.ok && regRes.alreadyExists && regRes.encryptedPrivKey && seedStr) {
        const adopted = await unwrapKeyPairFromVault(regRes.encryptedPrivKey, seedStr);
        if (adopted) {
          privateKey = await crypto.subtle.importKey("jwk", adopted.privJwk, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey", "deriveBits"]);
          publicKey = await crypto.subtle.importKey("jwk", adopted.pubJwk, { name: "ECDH", namedCurve: "P-256" }, true, []);
          pubJwkStr = JSON.stringify(adopted.pubJwk);
          fp = await computeKeyFingerprint(pubJwkStr);
          COMM_STATE.myKeyPair = { privateKey, publicKey };
          COMM_STATE.myPubJwkStr = pubJwkStr;
          COMM_STATE.myFingerprint = fp;
          STATE.dashData.myEncryptedPrivKey = regRes.encryptedPrivKey;
          try { localStorage.setItem(storeKey, JSON.stringify({ privJwk: adopted.privJwk, pubJwk: adopted.pubJwk })); } catch (e) {}
        }
      } else if (regRes && regRes.ok && encryptedPrivKey) {
        STATE.dashData.myEncryptedPrivKey = encryptedPrivKey;
      }
    } catch (e) {}
  }
  return COMM_STATE.myKeyPair;
}

async function deriveSharedAesKey(peerPubJwkStr, threadKey) {
  await ensureMyE2eeKeyPair();
  const peerJwk = JSON.parse(peerPubJwkStr);
  const peerPubKey = await crypto.subtle.importKey("jwk", peerJwk, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sharedBits = await crypto.subtle.deriveBits({ name: "ECDH", public: peerPubKey }, COMM_STATE.myKeyPair.privateKey, 256);
  const baseKey = await crypto.subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode("DIXIT-SOCIETY-E2EE-V1"),
      info: new TextEncoder().encode(String(threadKey || "").toLowerCase())
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptChatPlaintext(plainText, peerPubJwkStr, threadKey) {
  const aesKey = await deriveSharedAesKey(peerPubJwkStr, threadKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, new TextEncoder().encode(plainText));
  return `E2EE:v1:${bufToB64(iv)}:${bufToB64(cipherBuf)}`;
}

async function decryptChatPayload(cipherPayload, peerPubJwkStr, threadKey) {
  if (!String(cipherPayload || "").startsWith("E2EE:v1:")) return "[Unrecognized Format]";
  const parts = cipherPayload.split(":");
  if (parts.length < 4) return "[Corrupted Ciphertext]";
  try {
    const aesKey = await deriveSharedAesKey(peerPubJwkStr, threadKey);
    const iv = b64ToBuf(parts[2]);
    const ct = b64ToBuf(parts[3]);
    const ptBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aesKey, ct);
    return new TextDecoder().decode(ptBuf);
  } catch (e) {
    return "🔒 [Encrypted with another device key]";
  }
}

function syncLiveCommAccess(nextAcc) {
  if (!nextAcc || !STATE.dashData) return false;
  const prev = STATE.dashData.myCommAccess || { mode: "NONE", canChat: false, canCall: false };
  const changed = (
    String(prev.mode || "NONE") !== String(nextAcc.mode || "NONE") ||
    Boolean(prev.canChat) !== Boolean(nextAcc.canChat) ||
    Boolean(prev.canCall) !== Boolean(nextAcc.canCall) ||
    Boolean(prev.canVideo) !== Boolean(nextAcc.canVideo)
  );
  if (!changed) return false;

  STATE.dashData.myCommAccess = nextAcc;
  buildTabs();

  const hasNow = Boolean(nextAcc.canChat || nextAcc.canCall);
  if (hasNow) {
    ensureMyE2eeKeyPair().catch(() => {});
    if (!STATE.dashData.commDirectory || !STATE.dashData.commDirectory.length) {
      refreshDashboard(false).catch(() => {});
    }
  }
  if (STATE.activeTab === "secureComm") {
    if (!hasNow) {
      STATE.activeTab = STATE.user?.role === "Securities" ? "secEntry" : "overview";
      buildTabs();
      renderActiveTab();
    } else {
      $("portalContent").innerHTML = viewSecureComm();
      initSecureCommTab();
    }
  }
  return true;
}

function initE2eeKeyAndCommWatch() {
  const acc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false };
  if (acc.canChat || acc.canCall) {
    ensureMyE2eeKeyPair().catch(() => {});
  }
  if (!COMM_STATE.globalCallWatchTimer) {
    let tickCount = 0;
    COMM_STATE.globalCallWatchTimer = setInterval(() => {
      if (!STATE.token || !STATE.user || document.hidden || VC_STATE.activeCallId) return;
      tickCount++;
      const curAcc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false };
      if (curAcc.canCall || curAcc.canChat) {
        pollIncomingVoiceCallNow();
      } else if (tickCount % 3 === 0) {
        // Lightweight live permission check every ~16.5s so newly granted Call & Chat tabs appear automatically
        pollIncomingVoiceCallNow(true);
      }
    }, 5500);
  }
}

function stopCommPolling() {
  if (COMM_STATE.chatPollTimer) { clearInterval(COMM_STATE.chatPollTimer); COMM_STATE.chatPollTimer = null; }
  if (COMM_STATE.callPollTimer) { clearInterval(COMM_STATE.callPollTimer); COMM_STATE.callPollTimer = null; }
  if (COMM_STATE.globalCallWatchTimer) { clearInterval(COMM_STATE.globalCallWatchTimer); COMM_STATE.globalCallWatchTimer = null; }
  cancelVoiceNoteRecording();
  document.body.classList.remove("dc-mobile-lock");
  COMM_STATE.myKeyPair = null;
  COMM_STATE.myKeyUser = "";
  COMM_STATE.myPubJwkStr = "";
  COMM_STATE.myFingerprint = "";
  COMM_STATE.selectedPeerKey = "";
  COMM_STATE.mobileChatOpen = false;
  COMM_STATE.messages = [];
  COMM_STATE.unreadByPeer = {};
  COMM_STATE.lastMsgByPeer = {};
  COMM_STATE.decryptedPreviewCache = {};
  COMM_STATE.localSentPlaintext = {};
  COMM_STATE.decryptedMediaCache = {};
  COMM_STATE.decryptedTextCache = {};
  COMM_STATE.pollInFlight = false;
  COMM_STATE.peerKeysSyncedOnce = false;
  COMM_STATE.lastRenderSig = "";
  COMM_STATE.attachMenuOpen = false;
  COMM_STATE.stickerDrawerOpen = false;
}

function viewSecureComm() {
  if (STATE.dashData && STATE.dashData.myCommAccess === undefined) {
    return `<div class="card" style="border-left:5px solid #d97706;">
      <h3>⚠️ Update Required on Google Apps Script (Code.gs)</h3>
      <p style="margin:0.45rem 0;color:#334155;font-size:0.9rem;">
        Your web portal is on <b>v1.7.1</b>, but your Google Apps Script backend (<code>Code.gs</code>) has not been redeployed to <b>v13.2</b> yet.
      </p>
      <button type="button" class="btn btn-success" onclick="refreshDashboard(true)">🔄 Refresh Now</button>
    </div>`;
  }

  const acc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false, mode: "NONE" };
  if (!acc.canChat && !acc.canCall) {
    return `<div class="card"><h3>🔒 Communication Not Assigned</h3><p class="muted-text">Admin has not enabled Call or Chat for your portal yet.</p></div>`;
  }

  if (COMM_STATE.sideTab === "chats" && !acc.canChat) COMM_STATE.sideTab = acc.canCall ? "calls" : "people";
  if (COMM_STATE.sideTab === "calls" && !acc.canCall) COMM_STATE.sideTab = acc.canChat ? "chats" : "people";

  const myAv = getAvatarMeta(STATE.user?.name || "Me");
  const totalUnread = Object.values(COMM_STATE.unreadByPeer || {}).reduce((s, n) => s + Number(n || 0), 0);
  const modeTag = acc.canVideo ? "Video + Call + Chat" : (acc.canChat && acc.canCall ? "Call + Chat" : (acc.canCall ? "Call Only" : "Chat Only"));

  return `
    <div id="dcShell" class="dc-shell ${COMM_STATE.mobileChatOpen ? "mobile-chat-open" : ""}">
      <div class="dc-sidebar">
        <div class="dc-side-topbar">
          <div class="dc-side-brand">
            <div class="dc-my-avatar">${esc(myAv.initials)}</div>
            <div style="min-width:0;">
              <div class="dc-side-title">Dixit Connect</div>
              <div id="commMyFpBadge" class="dc-side-sub">🔒 ${esc(modeTag)} • ${esc(COMM_STATE.myFingerprint || "E2EE Active")}</div>
            </div>
          </div>
          <div style="display:flex;gap:0.3rem;align-items:center;">
            ${acc.canCall ? `<button type="button" class="dc-icon-btn" title="Start Group Video / Audio Conference Call" onclick="openGroupCallPicker('new')">👥</button>` : ""}
            ${STATE.user?.role === "Admin" ? `<button type="button" class="dc-icon-btn" title="Assign Call & Chat Permissions" onclick="switchPortalTab('commAccessAdmin')">⚙️</button>` : ""}
            <button type="button" class="dc-icon-btn" title="Start New Chat / Call" onclick="switchCommSideTab('people')">➕</button>
          </div>
        </div>

        <div class="dc-mode-tabs">
          ${acc.canChat ? `<button id="dcTabChats" type="button" class="dc-mode-tab ${COMM_STATE.sideTab === "chats" ? "active" : ""}" onclick="switchCommSideTab('chats')">💬 Chats ${totalUnread > 0 ? `<span class="dc-tab-pill">${totalUnread}</span>` : ""}</button>` : ""}
          <button id="dcTabPeople" type="button" class="dc-mode-tab ${COMM_STATE.sideTab === "people" ? "active" : ""}" onclick="switchCommSideTab('people')">👥 People</button>
          ${acc.canCall ? `<button id="dcTabCalls" type="button" class="dc-mode-tab ${COMM_STATE.sideTab === "calls" ? "active" : ""}" onclick="switchCommSideTab('calls')">📞 Calls${(STATE.dashData?.commBadges?.totalMissedCalls || 0) > 0 ? ` <span class="dc-tab-pill pill-missed">${STATE.dashData.commBadges.totalMissedCalls}</span>` : ""}</button>` : ""}
        </div>

        <div class="dc-search-bar">
          <input id="commSearchInput" placeholder="🔍 Search or start new chat..." oninput="renderCommPeerList()" />
          <select id="commRoleFilter" onchange="renderCommPeerList()">
            <option value="ALL">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Head">Head</option>
            <option value="Account">Accounts</option>
            <option value="Committee">Committee</option>
            <option value="Member">Members</option>
            <option value="Tenant">Tenants</option>
            <option value="Securities">Guards</option>
          </select>
        </div>

        <div id="commPeerList" class="dc-list-scroll"></div>

        <button type="button" class="dc-fab" title="New Secure Chat or Call" onclick="switchCommSideTab('people')">${acc.canChat ? "💬" : "📞"}</button>
      </div>

      <div id="commMainPanel" class="dc-main">
        <div class="dc-empty-state">
          <div style="width:74px;height:74px;border-radius:999px;background:#e0e7ff;color:#3730a3;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 0.9rem;">🔐</div>
          <h3 style="margin:0;color:#1e1b4b;">Dixit Connect — Secure Society Messenger</h3>
          <p style="font-size:0.84rem;color:#475569;margin-top:0.45rem;line-height:1.55;">
            Select any authorized Resident, Committee Member, Admin, or Guard on the left to start a <b>Private Chat</b> or <b>In-App Voice Call</b> — with zero SIM usage and zero phone number exposure.
          </p>
          <div style="margin-top:0.85rem;font-size:0.75rem;color:#475569;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:0.55rem 0.75rem;display:inline-block;">
            <span class="comm-tick tick-sent">✓</span> Sent &nbsp;&bull;&nbsp;
            <span class="comm-tick tick-delivered">✓✓</span> Delivered &nbsp;&bull;&nbsp;
            <span class="comm-tick tick-seen">✓✓</span> Seen
          </div>
        </div>
      </div>
    </div>`;
}

function switchCommSideTab(tab) {
  COMM_STATE.sideTab = tab;
  ["chats", "people", "calls"].forEach(t => {
    const id = t === "chats" ? "dcTabChats" : (t === "people" ? "dcTabPeople" : "dcTabCalls");
    $(id)?.classList.toggle("active", COMM_STATE.sideTab === t);
  });
  if (tab === "calls") {
    markCommCallsSeenNow();
  }
  renderCommPeerList();
}

async function markCommCallsSeenNow() {
  const b = getNormalizedCommBadges();
  if (!b.totalMissedCalls) return;
  if (STATE.dashData?.commBadges) {
    STATE.dashData.commBadges.missedVoiceCalls = 0;
    STATE.dashData.commBadges.missedVideoCalls = 0;
    STATE.dashData.commBadges.totalMissedCalls = 0;
    STATE.dashData.commBadges.total = Number(STATE.dashData.commBadges.unreadChats || 0);
  }
  updateCommTabBadgeUI();
  try {
    const res = await apiCall({ action: "markCommCallsSeen" });
    if (res && res.ok && res.commBadges) applyIncomingCommBadges(res.commBadges);
  } catch (e) {}
}

function closeMobileCommChat() {
  COMM_STATE.mobileChatOpen = false;
  COMM_STATE.emojiOpen = false;
  cancelVoiceNoteRecording();
  $("dcShell")?.classList.remove("mobile-chat-open");
  document.body.classList.remove("dc-mobile-lock");
  renderCommPeerList();
}

async function initSecureCommTab() {
  await ensureMyE2eeKeyPair();
  if ($("commMyFpBadge") && COMM_STATE.myFingerprint) {
    const acc = STATE.dashData?.myCommAccess || {};
    const modeTag = acc.canVideo ? "Video + Call + Chat" : (acc.canChat && acc.canCall ? "Call + Chat" : (acc.canCall ? "Call Only" : "Chat Only"));
    $("commMyFpBadge").textContent = `🔒 ${modeTag} • ${COMM_STATE.myFingerprint}`;
  }
  renderCommPeerList();
  if (COMM_STATE.sideTab === "calls") {
    setTimeout(markCommCallsSeenNow, 1500);
  }
  if (COMM_STATE.selectedPeerKey) {
    renderSelectedPeerChatPanel();
  }
  if (!COMM_STATE.chatPollTimer) {
    COMM_STATE.chatPollTimer = setInterval(() => {
      if (STATE.activeTab === "secureComm" && STATE.token && !document.hidden) {
        pollSecureChatNow();
      }
    }, 3500);
  }
  pollSecureChatNow();
}

async function decryptChatMessageSmart(m, peer, isMine) {
  if (!m) return "";
  if (m.msgId && COMM_STATE.localSentPlaintext[m.msgId]) {
    return COMM_STATE.localSentPlaintext[m.msgId];
  }
  if (m.msgId && COMM_STATE.decryptedTextCache[m.msgId]) {
    return COMM_STATE.decryptedTextCache[m.msgId];
  }
  const cands = isMine
    ? [m.recipientPubKeyJwk, peer?.publicKeyJwk, m.senderPubKeyJwk]
    : [m.senderPubKeyJwk, peer?.publicKeyJwk, m.recipientPubKeyJwk];
  const uniquePubs = [...new Set(cands.map(x => String(x || "").trim()).filter(Boolean))];
  if (!uniquePubs.length) return "🔒 [Waiting for encryption key]";
  for (const pub of uniquePubs) {
    const pt = await decryptChatPayload(m.cipherPayload, pub, m.threadKey);
    if (pt && !pt.startsWith("🔒 [Encrypted with")) {
      if (m.msgId) COMM_STATE.decryptedTextCache[m.msgId] = pt;
      return pt;
    }
  }
  return "🔒 [Sent before multi-device sync — new messages will decrypt automatically]";
}

async function hydrateLastMessagePreviews() {
  const dir = STATE.dashData?.commDirectory || [];
  const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();
  const map = COMM_STATE.lastMsgByPeer || {};
  for (const peerKeyLow of Object.keys(map)) {
    const m = map[peerKeyLow];
    if (!m || !m.msgId) continue;
    const cacheKey = `${m.msgId}`;
    if (COMM_STATE.decryptedPreviewCache[cacheKey] && !COMM_STATE.decryptedPreviewCache[cacheKey].startsWith("🔒 [")) continue;
    const peer = dir.find(u => u.userKey.toLowerCase() === peerKeyLow);
    const isMine = String(m.senderKey || "").toLowerCase() === myKeyLow;
    const pt = await decryptChatMessageSmart(m, peer, isMine);
    if (pt.startsWith('{"t":"voice"')) {
      COMM_STATE.decryptedPreviewCache[cacheKey] = "🎤 Voice Message";
    } else if (pt.startsWith('{"t":"sticker_pack"')) {
      COMM_STATE.decryptedPreviewCache[cacheKey] = "✨ Sticker";
    } else if (pt.startsWith('{"t":"media"')) {
      try {
        const mo = JSON.parse(pt);
        const labels = { document: "📄 Document", image: "🖼️ Photo", video: "🎬 Video", audio: "🎧 Audio", sticker: "✨ Sticker" };
        COMM_STATE.decryptedPreviewCache[cacheKey] = `${labels[mo.k] || "📎 Attachment"}${mo.name ? ": " + mo.name.slice(0, 32) : ""}`;
      } catch (e) { COMM_STATE.decryptedPreviewCache[cacheKey] = "📎 Attachment"; }
    } else {
      COMM_STATE.decryptedPreviewCache[cacheKey] = pt.slice(0, 65);
    }
  }
}

function renderCommPeerList() {
  const listEl = $("commPeerList");
  if (!listEl) return;
  const myAcc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false };
  const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();
  const dir = (STATE.dashData?.commDirectory || []).filter(u => !u.isSelf);
  const q = ($("commSearchInput")?.value || "").trim().toLowerCase();
  const rFilter = $("commRoleFilter")?.value || "ALL";

  const totalUnread = Object.values(COMM_STATE.unreadByPeer || {}).reduce((s, n) => s + Number(n || 0), 0);
  const chatsTab = $("dcTabChats");
  if (chatsTab) {
    chatsTab.innerHTML = `💬 Chats${totalUnread > 0 ? ` <span class="dc-tab-pill">${totalUnread}</span>` : ""}`;
  }

  if (COMM_STATE.sideTab === "calls") {
    const groupBar = myAcc.canCall ? `
      <div style="padding:0.65rem 0.85rem;background:#eef2ff;border-bottom:1px solid #c7d2fe;display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
        <div>
          <div style="font-weight:800;font-size:0.84rem;color:#1e1b4b;">👥 Group &amp; Conference Call</div>
          <div style="font-size:0.72rem;color:#475569;">Multi-member ${myAcc.canVideo ? "Video &amp; Audio" : "Audio"} call</div>
        </div>
        <button type="button" class="btn btn-success" style="padding:0.38rem 0.78rem;font-size:0.76rem;white-space:nowrap;" onclick="openGroupCallPicker('new')">➕ New Group</button>
      </div>` : "";
    const calls = (COMM_STATE.callHistory || []).filter(c => {
      if (!q) return true;
      return `${c.peerName} ${c.peerRole} ${c.status}`.toLowerCase().includes(q);
    });
    if (!calls.length) {
      listEl.innerHTML = groupBar + `<div style="text-align:center;padding:2rem 1rem;color:#64748b;font-size:0.83rem;">No call history yet.<br><button type="button" class="btn btn-outline" style="margin-top:0.65rem;padding:0.35rem 0.75rem;font-size:0.78rem;" onclick="switchCommSideTab('people')">📞 Browse People to Call</button></div>`;
      return;
    }
    listEl.innerHTML = groupBar + calls.map(c => {
      const av = getAvatarMeta(c.peerName || "User");
      const isMissed = c.status === "Missed" || c.status === "Rejected";
      const arrow = c.direction === "outgoing"
        ? `<span style="color:#4338ca;font-weight:900;">↗</span>`
        : `<span style="color:${isMissed ? "#dc2626" : "#16a34a"};font-weight:900;">↙</span>`;
      const isVidLog = c.callType === "video";
      const peerObj = dir.find(u => u.userKey.toLowerCase() === String(c.peerKey || "").toLowerCase());
      const canCallBack = isVidLog
        ? (myAcc.canVideo && (!peerObj || peerObj.canVideo))
        : (myAcc.canCall && (!peerObj || peerObj.canCall));
      const cbAction = isVidLog ? `startOutgoingVideoCall('${esc(c.peerKey)}')` : `startOutgoingVoiceCall('${esc(c.peerKey)}')`;
      return `
        <div class="dc-row" onclick="${canCallBack ? cbAction : ""}">
          <div class="dc-avatar" style="background:${av.bg};">${esc(av.initials)}</div>
          <div class="dc-row-main">
            <div class="dc-row-top">
              <div class="dc-row-name">${esc(c.peerName || "Portal User")}</div>
              <div class="dc-row-time">${esc(formatCommListTime(c.createdAt))}</div>
            </div>
            <div class="dc-row-bottom">
              <div class="dc-row-preview">${arrow} ${isVidLog ? "📹 Video" : "📞 Voice"} • ${esc(c.direction === "outgoing" ? "Outgoing" : "Incoming")} • ${esc(c.status)}</div>
            </div>
          </div>
          ${canCallBack ? `<button type="button" class="dc-call-mini-btn" title="${isVidLog ? "Video Call Back" : "Voice Call Back"}" onclick="event.stopPropagation();${cbAction}">${isVidLog ? "📹" : "📞"}</button>` : ""}
        </div>`;
    }).join("");
    return;
  }

  let filtered = dir.filter(u => {
    if (rFilter !== "ALL" && u.roleKey !== rFilter) return false;
    if (q) {
      const hay = `${u.displayName} ${u.roleLabel} ${u.flatNo} ${u.subtitle}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (COMM_STATE.sideTab === "chats") {
    filtered.sort((a, b) => {
      const ma = COMM_STATE.lastMsgByPeer[a.userKey.toLowerCase()];
      const mb = COMM_STATE.lastMsgByPeer[b.userKey.toLowerCase()];
      const ta = ma ? (Date.parse(ma.createdAt) || 0) : 0;
      const tb = mb ? (Date.parse(mb.createdAt) || 0) : 0;
      if (tb !== ta) return tb - ta;
      return a.displayName.localeCompare(b.displayName);
    });
  }

  if (!filtered.length) {
    listEl.innerHTML = `<div style="text-align:center;padding:2rem 1rem;color:#64748b;font-size:0.83rem;">
      No authorized contacts found.${STATE.user?.role === "Admin" ? `<br><button type="button" class="btn btn-success" style="margin-top:0.7rem;padding:0.4rem 0.85rem;font-size:0.78rem;" onclick="switchPortalTab('commAccessAdmin')">⚙️ Assign Permissions to Portals</button>` : ""}
    </div>`;
    return;
  }

  listEl.innerHTML = filtered.map(u => {
    const kLow = u.userKey.toLowerCase();
    const active = u.userKey === COMM_STATE.selectedPeerKey;
    const unread = COMM_STATE.unreadByPeer[kLow] || 0;
    const lastM = COMM_STATE.lastMsgByPeer[kLow] || null;
    const av = getAvatarMeta(u.displayName);
    const allowCall = myAcc.canCall && u.canCall;

    let previewHtml = `<span style="color:#64748b;">${esc(u.roleLabel)}${u.flatNo ? ` • Flat ${esc(u.flatNo)}` : ""}</span>`;
    let timeTxt = "";
    if (lastM && COMM_STATE.sideTab === "chats") {
      timeTxt = formatCommListTime(lastM.createdAt);
      const isMine = String(lastM.senderKey || "").toLowerCase() === myKeyLow;
      const tick = isMine ? renderMsgTickSpan(lastM) + " " : "";
      const decPrev = COMM_STATE.decryptedPreviewCache[lastM.msgId] || "💬 New message";
      previewHtml = `${tick}${esc(decPrev)}`;
    }

    return `
      <div class="dc-row ${active ? "active" : ""}" onclick="selectCommPeer('${esc(u.userKey)}')">
        <div class="dc-avatar" style="background:${av.bg};">
          ${esc(av.initials)}
          <span class="dc-avatar-dot ${u.e2eeReady ? "ready" : ""}" title="${u.e2eeReady ? "E2EE Key Ready" : "Awaiting Login Key"}"></span>
        </div>
        <div class="dc-row-main">
          <div class="dc-row-top">
            <div class="dc-row-name">${esc(u.displayName)}</div>
            <div class="dc-row-time">${esc(timeTxt)}</div>
          </div>
          <div class="dc-row-bottom">
            <div class="dc-row-preview">${previewHtml}</div>
            ${unread > 0 ? `<span class="dc-unread-badge">${unread}</span>` : ""}
          </div>
        </div>
        ${(!myAcc.canChat && allowCall) ? `<button type="button" class="dc-call-mini-btn" title="Secure Voice Call" onclick="event.stopPropagation();startOutgoingVoiceCall('${esc(u.userKey)}')">📞</button>` : ""}
      </div>`;
  }).join("");
}

function selectCommPeer(userKey) {
  COMM_STATE.selectedPeerKey = userKey;
  COMM_STATE.lastRenderSig = "";
  COMM_STATE.mobileChatOpen = true;
  COMM_STATE.emojiOpen = false;
  COMM_STATE.messages = [];
  cancelVoiceNoteRecording();
  delete COMM_STATE.unreadByPeer[String(userKey || "").toLowerCase()];
  updateCommTabBadgeUI();
  $("dcShell")?.classList.add("mobile-chat-open");
  if (window.innerWidth <= 820) document.body.classList.add("dc-mobile-lock");
  renderCommPeerList();
  renderSelectedPeerChatPanel();
  pollSecureChatNow();
}

function renderSelectedPeerChatPanel() {
  const panel = $("commMainPanel");
  if (!panel) return;
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  if (!peer) return;

  const myAcc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false, canVideo: false };
  const allowCall = myAcc.canCall && peer.canCall;
  const allowVideo = myAcc.canVideo && peer.canVideo;
  const allowChat = myAcc.canChat && peer.canChat;
  const av = getAvatarMeta(peer.displayName);

  panel.innerHTML = `
    <div class="dc-chat-header">
      <div class="dc-chat-header-left">
        <button type="button" class="dc-back-btn" title="Back to Chats" onclick="closeMobileCommChat()">←</button>
        <div class="dc-avatar" style="width:40px;height:40px;font-size:0.86rem;background:${av.bg};">${esc(av.initials)}</div>
        <div style="min-width:0;">
          <div style="font-weight:800;font-size:0.96rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(peer.displayName)}</div>
          <div style="font-size:0.73rem;color:#c7d2fe;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${esc(peer.roleLabel)}${peer.flatNo ? ` • Flat ${esc(peer.flatNo)}` : ""}${peer.e2eeReady ? " • 🔒 E2EE Verified" : " • Key Pending"}
          </div>
        </div>
      </div>
      <div class="dc-chat-actions">
        ${allowVideo ? `<button type="button" class="dc-video-cta" title="Smooth HD Video Call (No SIM)" onclick="startOutgoingVideoCall('${esc(peer.userKey)}')">📹 <span class="dc-call-cta-txt">Video</span></button>` : ""}
        ${allowCall ? `<button type="button" class="dc-call-cta" title="Secure Voice Call (No SIM)" onclick="startOutgoingVoiceCall('${esc(peer.userKey)}')">📞 <span class="dc-call-cta-txt">Call</span></button>` : ""}
        <button type="button" class="dc-icon-btn" title="Chat Info" onclick="showPeerSecurityInfo('${esc(peer.userKey)}')">🔒</button>
      </div>
    </div>

    ${allowChat ? `
      <div id="commMessagesScroll" class="dc-messages-scroll">
        <div class="dc-sys-pill">💬 Dixit Connect — Private Society Messaging</div>
        <p class="muted-text" style="text-align:center;margin:auto;font-size:0.84rem;">Loading messages...</p>
      </div>

      ${peer.e2eeReady ? `
        <div id="dcUploadStrip" class="dc-upload-strip hidden">⏳ Uploading attachment...</div>
        <div id="dcRecStrip" class="dc-rec-strip hidden">
          <span id="dcRecTimer">🔴 Recording Voice Note... 0:00 (Max 10s)</span>
          <div style="display:flex;gap:0.4rem;">
            <button type="button" class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.75rem;" onclick="cancelVoiceNoteRecording()">Cancel</button>
            <button type="button" class="btn btn-success" style="padding:0.25rem 0.65rem;font-size:0.75rem;" onclick="stopAndSendVoiceNote()">➤ Send Voice</button>
          </div>
        </div>

        <div id="dcEmojiDrawer" class="dc-emoji-drawer ${COMM_STATE.emojiOpen ? "" : "hidden"}">
          <div class="dc-emoji-cats">
            <button type="button" class="dc-emoji-cat-btn ${COMM_STATE.emojiCat === "recent" ? "active" : ""}" onclick="setCommEmojiCat('recent')" title="Recent">🕒</button>
            <button type="button" class="dc-emoji-cat-btn ${COMM_STATE.emojiCat === "smileys" ? "active" : ""}" onclick="setCommEmojiCat('smileys')" title="Smileys">😀</button>
            <button type="button" class="dc-emoji-cat-btn ${COMM_STATE.emojiCat === "gestures" ? "active" : ""}" onclick="setCommEmojiCat('gestures')" title="People & Gestures">👋</button>
            <button type="button" class="dc-emoji-cat-btn ${COMM_STATE.emojiCat === "society" ? "active" : ""}" onclick="setCommEmojiCat('society')" title="Society & Office">🏢</button>
            <button type="button" class="dc-emoji-cat-btn ${COMM_STATE.emojiCat === "symbols" ? "active" : ""}" onclick="setCommEmojiCat('symbols')" title="Symbols">❤️</button>
          </div>
          <div id="dcEmojiGrid" class="dc-emoji-grid"></div>
        </div>

        <div id="dcStickerDrawer" class="dc-sticker-drawer ${COMM_STATE.stickerDrawerOpen ? "" : "hidden"}">
          <div class="dc-sticker-header">
            <strong style="font-size:0.82rem;color:#1e1b4b;">✨ Society &amp; Greeting Stickers</strong>
            <button type="button" class="btn btn-outline" style="padding:0.25rem 0.65rem;font-size:0.74rem;" onclick="triggerChatAttachPick('sticker')">🎨 Create Sticker from Photo</button>
          </div>
          <div id="dcStickerGrid" class="dc-sticker-grid"></div>
        </div>

        <div id="dcAttachMenu" class="dc-attach-menu ${COMM_STATE.attachMenuOpen ? "" : "hidden"}">
          <button type="button" class="dc-attach-item" onclick="triggerChatAttachPick('document')"><span class="dc-att-ico dc-att-doc">📄</span><span>Document</span></button>
          <button type="button" class="dc-attach-item" onclick="triggerChatAttachPick('media')"><span class="dc-att-ico dc-att-media">🖼️</span><span>Photos &amp; videos</span></button>
          <button type="button" class="dc-attach-item" onclick="triggerChatAttachPick('camera')"><span class="dc-att-ico dc-att-cam">📷</span><span>Camera</span></button>
          <button type="button" class="dc-attach-item" onclick="triggerChatAttachPick('audio')"><span class="dc-att-ico dc-att-audio">🎧</span><span>Audio</span></button>
          <button type="button" class="dc-attach-item" onclick="openCommStickerDrawer()"><span class="dc-att-ico dc-att-sticker">✨</span><span>New sticker</span></button>
        </div>

        <div id="dcComposerContextBar" class="dc-composer-context-bar hidden">
          <div style="min-width:0;flex:1;">
            <div id="dcCtxTitle" style="font-weight:900;color:#1e1b4b;">Replying</div>
            <div id="dcCtxSnippet" style="color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
          </div>
          <button type="button" class="close-btn" style="font-size:1.1rem;padding:0.1rem 0.45rem;" onclick="clearCommComposerContext()" aria-label="Cancel">&times;</button>
        </div>
        <form class="dc-composer" onsubmit="submitSecureChatMessage(event)">
          <div class="dc-composer-pill">
            <button id="dcAttachToggleBtn" type="button" class="dc-composer-icon" title="Attach Document, Photos & Videos, Camera, Audio, or Sticker" onclick="toggleCommAttachMenu(event)">📎</button>
            <button type="button" class="dc-composer-icon" title="Emoji Picker" onclick="toggleCommEmojiDrawer()">😊</button>
            <input id="commMsgInput" placeholder="Type a secure message..." autocomplete="off" oninput="onCommInputChange()" />
          </div>
          <button id="commSendBtn" type="button" class="dc-send-circle" title="Record Voice Note or Send" onclick="onCommPrimaryActionClick()">🎤</button>
          <input id="dcFileDoc" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" style="display:none;" onchange="handleChatAttachmentSelected(this,'document')" />
          <input id="dcFileMedia" type="file" accept="image/*,video/*" style="display:none;" onchange="handleChatAttachmentSelected(this,'media')" />
          <input id="dcFileCamera" type="file" accept="image/*" capture="environment" style="display:none;" onchange="handleChatAttachmentSelected(this,'camera')" />
          <input id="dcFileAudio" type="file" accept="audio/*" style="display:none;" onchange="handleChatAttachmentSelected(this,'audio')" />
          <input id="dcFileSticker" type="file" accept="image/*" style="display:none;" onchange="handleChatAttachmentSelected(this,'sticker')" />
        </form>
      ` : `
        <div style="padding:0.9rem;background:#fef3c7;border-top:1px solid #fcd34d;color:#92400e;font-size:0.83rem;text-align:center;">
          ⏳ <b>${esc(peer.displayName)}</b> hasn't activated their chat profile yet (they just need to log in once on the updated app).
          ${allowCall ? " You can still place a <b>Secure Voice Call</b> using the amber button above!" : ""}
        </div>
      `}
    ` : `
      <div class="dc-empty-state">
        <div style="width:74px;height:74px;border-radius:999px;background:#fef3c7;color:#b45309;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 0.85rem;">📞</div>
        <h3 style="margin:0;color:#1e1b4b;">Call-Only Mode Active</h3>
        <p style="font-size:0.85rem;color:#475569;margin-top:0.4rem;">Admin has granted Voice Call permission for this portal pair. Tap the button below to call securely without a SIM card.</p>
        ${allowCall ? `<button type="button" class="dc-call-cta" style="margin-top:0.9rem;padding:0.6rem 1.25rem;font-size:0.9rem;" onclick="startOutgoingVoiceCall('${esc(peer.userKey)}')">📞 Start Encrypted Voice Call</button>` : ""}
      </div>
    `}`;

  if (allowChat && peer.e2eeReady) {
    renderCommEmojiGrid();
    onCommInputChange();
  }
}

function showPeerSecurityInfo(peerUserKey) {
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === peerUserKey);
  if (!peer) return;
  alert(
    `🔒 End-to-End Encryption Security Details\n\n` +
    `Your Key Fingerprint: ${COMM_STATE.myFingerprint || "N/A"}\n` +
    `${peer.displayName}'s Fingerprint: ${peer.fingerprint || "Pending Login"}\n\n` +
    `• Chat Cipher: ECDH P-256 + HKDF-SHA256 + AES-256-GCM\n` +
    `• Voice Call: WebRTC Peer-to-Peer DTLS-SRTP\n` +
    `• Ticks: ✓ Sent | ✓✓ Delivered | Orange ✓✓ Seen`
  );
}

function toggleCommEmojiDrawer() {
  COMM_STATE.emojiOpen = !COMM_STATE.emojiOpen;
  if (COMM_STATE.emojiOpen) {
    COMM_STATE.attachMenuOpen = false;
    COMM_STATE.stickerDrawerOpen = false;
    $("dcAttachMenu")?.classList.add("hidden");
    $("dcStickerDrawer")?.classList.add("hidden");
  }
  $("dcEmojiDrawer")?.classList.toggle("hidden", !COMM_STATE.emojiOpen);
  if (COMM_STATE.emojiOpen) renderCommEmojiGrid();
}

const DC_STICKER_PACK = [
  { icon: "🙏", label: "Namaste", bg: "#fef3c7" },
  { icon: "👍", label: "Okay Done", bg: "#dcfce7" },
  { icon: "🎉", label: "Congratulations", bg: "#ede9fe" },
  { icon: "🎂", label: "Happy Birthday", bg: "#fce7f3" },
  { icon: "☀️", label: "Good Morning", bg: "#ffedd5" },
  { icon: "🌙", label: "Good Night", bg: "#e0e7ff" },
  { icon: "🤝", label: "Thank You", bg: "#ccfbf1" },
  { icon: "🏢", label: "Society Update", bg: "#dbeafe" },
  { icon: "🚗", label: "Parking Help", bg: "#fee2e2" },
  { icon: "🔔", label: "Reminder", bg: "#fef9c3" },
  { icon: "🪔", label: "Happy Festival", bg: "#ffedd5" },
  { icon: "✅", label: "Approved", bg: "#dcfce7" }
];

function toggleCommAttachMenu(ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  COMM_STATE.attachMenuOpen = !COMM_STATE.attachMenuOpen;
  if (COMM_STATE.attachMenuOpen) {
    COMM_STATE.emojiOpen = false;
    COMM_STATE.stickerDrawerOpen = false;
    $("dcEmojiDrawer")?.classList.add("hidden");
    $("dcStickerDrawer")?.classList.add("hidden");
  }
  $("dcAttachMenu")?.classList.toggle("hidden", !COMM_STATE.attachMenuOpen);
}

document.addEventListener("click", ev => {
  if (!COMM_STATE.attachMenuOpen) return;
  const menu = $("dcAttachMenu");
  const btn = $("dcAttachToggleBtn");
  if (!menu) return;
  if (menu.contains(ev.target) || (btn && btn.contains(ev.target))) return;
  COMM_STATE.attachMenuOpen = false;
  menu.classList.add("hidden");
});

function openCommStickerDrawer() {
  COMM_STATE.attachMenuOpen = false;
  COMM_STATE.emojiOpen = false;
  COMM_STATE.stickerDrawerOpen = true;
  $("dcAttachMenu")?.classList.add("hidden");
  $("dcEmojiDrawer")?.classList.add("hidden");
  $("dcStickerDrawer")?.classList.remove("hidden");
  const grid = $("dcStickerGrid");
  if (grid) {
    grid.innerHTML = DC_STICKER_PACK.map((st, idx) => `
      <button type="button" class="dc-sticker-tile" style="background:${st.bg};" onclick="sendPresetChatSticker(${idx})">
        <span class="st-ico">${st.icon}</span>
        <span class="st-lbl">${esc(st.label)}</span>
      </button>`).join("");
  }
}

function triggerChatAttachPick(kind) {
  COMM_STATE.attachMenuOpen = false;
  $("dcAttachMenu")?.classList.add("hidden");
  const map = {
    document: "dcFileDoc",
    media: "dcFileMedia",
    camera: "dcFileCamera",
    audio: "dcFileAudio",
    sticker: "dcFileSticker"
  };
  const inp = $(map[kind]);
  if (inp) {
    inp.value = "";
    inp.click();
  }
}

async function sendPresetChatSticker(idx) {
  const st = DC_STICKER_PACK[idx];
  if (!st) return;
  COMM_STATE.stickerDrawerOpen = false;
  $("dcStickerDrawer")?.classList.add("hidden");
  await sendEncryptedCommPayload(JSON.stringify({ t: "sticker_pack", icon: st.icon, label: st.label, bg: st.bg }));
}

async function encryptBinaryForThread(uint8Bytes, peerPubJwkStr, threadKey) {
  const aesKey = await deriveSharedAesKey(peerPubJwkStr, threadKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, uint8Bytes);
  return `E2EE_BLOB:v1:${bufToB64(iv)}:${bufToB64(ct)}`;
}

async function decryptBinaryForThread(blobStr, peerPubJwkStr, threadKey) {
  if (!String(blobStr || "").startsWith("E2EE_BLOB:v1:")) return null;
  const parts = String(blobStr).split(":");
  if (parts.length < 4) return null;
  try {
    const aesKey = await deriveSharedAesKey(peerPubJwkStr, threadKey);
    const iv = b64ToBuf(parts[2]);
    const ct = b64ToBuf(parts[3]);
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aesKey, ct);
    return new Uint8Array(plainBuf);
  } catch (e) {
    return null;
  }
}

function makeSquareStickerPngBytes(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = ev => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const size = 320;
        const c = document.createElement("canvas");
        c.width = size; c.height = size;
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, size, size);
        const rad = 42;
        ctx.beginPath();
        ctx.moveTo(rad, 0); ctx.lineTo(size - rad, 0); ctx.quadraticCurveTo(size, 0, size, rad);
        ctx.lineTo(size, size - rad); ctx.quadraticCurveTo(size, size, size - rad, size);
        ctx.lineTo(rad, size); ctx.quadraticCurveTo(0, size, 0, size - rad);
        ctx.lineTo(0, rad); ctx.quadraticCurveTo(0, 0, rad, 0);
        ctx.closePath(); ctx.clip();
        const s = Math.min(img.width, img.height);
        const sx = (img.width - s) / 2, sy = (img.height - s) / 2;
        ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
        c.toBlob(async blob => {
          if (!blob) return reject(new Error("Sticker conversion failed"));
          resolve(new Uint8Array(await blob.arrayBuffer()));
        }, "image/png", 0.9);
      };
      img.src = ev.target.result;
    };
    r.readAsDataURL(file);
  });
}

function formatChatFileSize(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

async function handleChatAttachmentSelected(inputEl, pickKind) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  inputEl.value = "";

  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  if (!peer || !peer.publicKeyJwk) {
    return alert("Recipient chat profile is not ready yet.");
  }

  let finalKind = pickKind;
  if (pickKind === "camera") finalKind = "image";
  else if (pickKind === "media") finalKind = /^video\//i.test(file.type || "") ? "video" : "image";

  const maxBytes = finalKind === "image" || finalKind === "sticker" ? 12 * 1024 * 1024 : 6 * 1024 * 1024;
  if (file.size > maxBytes) {
    return alert(`File is too large. Please choose a ${finalKind === "video" || finalKind === "audio" || finalKind === "document" ? "file under 6 MB" : "photo under 12 MB"}.`);
  }

  const btn = $("commSendBtn");
  const upStrip = $("dcUploadStrip");
  if (btn) { btn.disabled = true; btn.textContent = "⏳"; }
  if (upStrip) { upStrip.textContent = `🔒 Encrypting & uploading ${file.name || finalKind}...`; upStrip.classList.remove("hidden"); }
  COMM_STATE.stickerDrawerOpen = false;
  $("dcStickerDrawer")?.classList.add("hidden");

  try {
    let rawBytes = null;
    let outMime = file.type || "application/octet-stream";
    let outName = file.name || `${finalKind}_${Date.now()}`;

    if (finalKind === "sticker") {
      rawBytes = await makeSquareStickerPngBytes(file);
      outMime = "image/png";
      outName = outName.replace(/\.[^.]+$/, "") + "_sticker.png";
    } else if (finalKind === "image") {
      const b64Url = await fileToBase64(file, 1280, 0.82);
      const b64Clean = b64Url.includes(",") ? b64Url.split(",")[1] : b64Url;
      rawBytes = b64ToBuf(b64Clean);
      outMime = "image/jpeg";
    } else {
      rawBytes = new Uint8Array(await file.arrayBuffer());
    }

    if (rawBytes.length > 6 * 1024 * 1024) {
      return alert("Processed file exceeds 6 MB encrypted upload limit.");
    }

    const myKey = STATE.dashData?.myCommKey || "";
    const threadKey = [myKey.toLowerCase(), peer.userKey.toLowerCase()].sort().join("<->");
    const encryptedBlob = await encryptBinaryForThread(rawBytes, peer.publicKeyJwk, threadKey);

    const upRes = await apiCall({
      action: "uploadSecureChatAttachment",
      recipientKey: peer.userKey,
      kind: finalKind,
      encryptedBlob
    });
    if (!upRes || !upRes.ok || !upRes.fileId) {
      return alert(upRes?.error || "Could not upload encrypted attachment.");
    }

    const caption = ($("commMsgInput")?.value || "").trim();
    if (caption && $("commMsgInput")) $("commMsgInput").value = "";

    const localBlobUrl = URL.createObjectURL(new Blob([rawBytes], { type: outMime }));
    COMM_STATE.decryptedMediaCache[upRes.fileId] = { blobUrl: localBlobUrl, bytes: rawBytes, mime: outMime, name: outName };

    const manifest = JSON.stringify({
      t: "media",
      k: finalKind,
      name: outName,
      mime: outMime,
      size: rawBytes.length,
      fileId: upRes.fileId,
      cap: caption
    });
    await sendEncryptedCommPayload(manifest);
  } catch (err) {
    alert("Could not send encrypted attachment: " + (err.message || err));
  } finally {
    if (upStrip) upStrip.classList.add("hidden");
    if (btn) { btn.disabled = false; onCommInputChange(); }
  }
}

async function fetchAndDecryptChatMedia(msgId, fileId, mime, name, threadKey, pubKeys) {
  if (COMM_STATE.decryptedMediaCache[fileId]) return COMM_STATE.decryptedMediaCache[fileId];
  const res = await apiCall({ action: "getSecureChatAttachment", msgId, fileId });
  if (!res || !res.ok || !res.encryptedBlob) {
    throw new Error(res?.error || "Could not fetch encrypted attachment.");
  }
  let plainBytes = null;
  for (const pub of (pubKeys || [])) {
    if (!pub) continue;
    plainBytes = await decryptBinaryForThread(res.encryptedBlob, pub, threadKey);
    if (plainBytes) break;
  }
  if (!plainBytes) throw new Error("Could not decrypt attachment with active device key.");
  const blobUrl = URL.createObjectURL(new Blob([plainBytes], { type: mime || "application/octet-stream" }));
  const entry = { blobUrl, bytes: plainBytes, mime: mime || "application/octet-stream", name: name || "Attachment" };
  COMM_STATE.decryptedMediaCache[fileId] = entry;
  return entry;
}

async function onChatMediaActionClick(msgId, fileId, kind, mime, name, btnEl) {
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  const m = (COMM_STATE.messages || []).find(x => x.msgId === msgId);
  if (!m) return;
  const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();
  const isMine = String(m.senderKey || "").toLowerCase() === myKeyLow;
  const pubs = isMine
    ? [m.recipientPubKeyJwk, peer?.publicKeyJwk, m.senderPubKeyJwk]
    : [m.senderPubKeyJwk, peer?.publicKeyJwk, m.recipientPubKeyJwk];

  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "🔓 Decrypting..."; }
  try {
    const media = await fetchAndDecryptChatMedia(msgId, fileId, mime, name, m.threadKey, pubs);
    if (kind === "video") {
      const slot = document.getElementById(`dc_media_slot_${fileId}`);
      if (slot) {
        slot.innerHTML = `<video class="dc-media-video" controls autoplay playsinline src="${media.blobUrl}"></video>`;
      }
      return;
    }
    if (kind === "audio") {
      const slot = document.getElementById(`dc_media_slot_${fileId}`);
      if (slot) {
        slot.innerHTML = `<audio class="dc-media-audio" controls autoplay src="${media.blobUrl}"></audio>`;
      }
      return;
    }
    if (isInsideNativeAndroidApp() && typeof window.GvhAndroid.saveBase64File === "function") {
      window.GvhAndroid.saveBase64File(media.name, media.mime, bufToB64(media.bytes));
      return;
    }
    const a = document.createElement("a");
    a.href = media.blobUrl;
    a.download = media.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (err) {
    alert(err.message || "Decryption failed.");
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = kind === "video" ? "▶ Play Video" : (kind === "audio" ? "▶ Play Audio" : "📥 Download");
    }
  }
}

async function autoLoadInlineEncryptedImage(imgId, msgId, fileId, mime, name, threadKey, pubs) {
  try {
    const media = await fetchAndDecryptChatMedia(msgId, fileId, mime, name, threadKey, pubs);
    const imgEl = document.getElementById(imgId);
    if (imgEl && imgEl.src !== media.blobUrl) {
      imgEl.src = media.blobUrl;
      imgEl.onclick = () => window.open(media.blobUrl, "_blank");
    }
  } catch (e) {}
}

function setCommEmojiCat(cat) {
  COMM_STATE.emojiCat = cat;
  document.querySelectorAll(".dc-emoji-cat-btn").forEach((b, idx) => {
    const names = ["recent", "smileys", "gestures", "society", "symbols"];
    b.classList.toggle("active", names[idx] === cat);
  });
  renderCommEmojiGrid();
}

function renderCommEmojiGrid() {
  const grid = $("dcEmojiGrid");
  if (!grid) return;
  const list = COMM_STATE.emojiCat === "recent" ? COMM_STATE.recentEmojis : (DC_EMOJI_SETS[COMM_STATE.emojiCat] || DC_EMOJI_SETS.smileys);
  grid.innerHTML = list.map(em => `<button type="button" class="dc-emoji-btn" onclick="insertCommEmoji('${em}')">${em}</button>`).join("");
}

function insertCommEmoji(em) {
  const inp = $("commMsgInput");
  if (!inp) return;
  inp.value = (inp.value || "") + em;
  inp.focus();
  COMM_STATE.recentEmojis = [em, ...COMM_STATE.recentEmojis.filter(x => x !== em)].slice(0, 24);
  onCommInputChange();
}

function onCommInputChange() {
  const btn = $("commSendBtn");
  const inp = $("commMsgInput");
  if (!btn || !inp) return;
  if (COMM_STATE.voiceRecorder && COMM_STATE.voiceRecorder.state === "recording") {
    btn.textContent = "⏹";
    btn.classList.add("recording");
    return;
  }
  btn.classList.remove("recording");
  const hasText = Boolean((inp.value || "").trim());
  btn.textContent = hasText ? "➤" : "🎤";
  btn.title = hasText ? "Send Encrypted Message" : "Record Encrypted Voice Note (up to 10s)";
}

function onCommPrimaryActionClick() {
  const inp = $("commMsgInput");
  if (COMM_STATE.voiceRecorder && COMM_STATE.voiceRecorder.state === "recording") {
    stopAndSendVoiceNote();
    return;
  }
  if (inp && (inp.value || "").trim()) {
    submitSecureChatMessage();
  } else {
    startVoiceNoteRecording();
  }
}

async function startVoiceNoteRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    return alert("Voice note recording is not supported on this browser. You can still type encrypted text messages.");
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    COMM_STATE.voiceRecStream = stream;
    COMM_STATE.voiceChunks = [];
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : (MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "");
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 16000 } : { audioBitsPerSecond: 16000 });
    COMM_STATE.voiceRecorder = rec;
    COMM_STATE.voiceRecStartMs = Date.now();

    rec.ondataavailable = ev => { if (ev.data && ev.data.size > 0) COMM_STATE.voiceChunks.push(ev.data); };
    rec.start(250);

    $("dcRecStrip")?.classList.remove("hidden");
    onCommInputChange();

    clearInterval(COMM_STATE.voiceRecTimer);
    COMM_STATE.voiceRecTimer = setInterval(() => {
      const sec = Math.floor((Date.now() - COMM_STATE.voiceRecStartMs) / 1000);
      if ($("dcRecTimer")) $("dcRecTimer").textContent = `🔴 Recording Voice Note... 0:${String(sec).padStart(2, "0")} (Max 10s)`;
      if (sec >= 10) stopAndSendVoiceNote();
    }, 300);
  } catch (err) {
    alert("Microphone permission denied: " + (err.message || "Enable microphone to record voice notes."));
  }
}

function cancelVoiceNoteRecording() {
  clearInterval(COMM_STATE.voiceRecTimer);
  COMM_STATE.voiceRecTimer = null;
  try { if (COMM_STATE.voiceRecorder && COMM_STATE.voiceRecorder.state !== "inactive") COMM_STATE.voiceRecorder.stop(); } catch (e) {}
  try { if (COMM_STATE.voiceRecStream) COMM_STATE.voiceRecStream.getTracks().forEach(t => t.stop()); } catch (e) {}
  COMM_STATE.voiceRecorder = null;
  COMM_STATE.voiceRecStream = null;
  COMM_STATE.voiceChunks = [];
  $("dcRecStrip")?.classList.add("hidden");
  onCommInputChange();
}

async function stopAndSendVoiceNote() {
  const rec = COMM_STATE.voiceRecorder;
  if (!rec || rec.state === "inactive") return cancelVoiceNoteRecording();
  const durSec = Math.max(1, Math.min(10, Math.round((Date.now() - COMM_STATE.voiceRecStartMs) / 1000)));
  clearInterval(COMM_STATE.voiceRecTimer);
  COMM_STATE.voiceRecTimer = null;

  await new Promise(resolve => {
    rec.onstop = resolve;
    try { rec.stop(); } catch (e) { resolve(); }
  });
  try { if (COMM_STATE.voiceRecStream) COMM_STATE.voiceRecStream.getTracks().forEach(t => t.stop()); } catch (e) {}
  const mimeType = rec.mimeType || "audio/webm";
  const blob = new Blob(COMM_STATE.voiceChunks, { type: mimeType });
  COMM_STATE.voiceRecorder = null;
  COMM_STATE.voiceRecStream = null;
  COMM_STATE.voiceChunks = [];
  $("dcRecStrip")?.classList.add("hidden");
  onCommInputChange();

  if (blob.size < 200) return;
  if (blob.size > 32000) {
    return alert("Voice note was slightly too large for encrypted storage. Please keep voice notes under 8–10 seconds.");
  }
  const arrBuf = await blob.arrayBuffer();
  const payloadStr = JSON.stringify({ t: "voice", m: mimeType, d: durSec, b: bufToB64(arrBuf) });
  await sendEncryptedCommPayload(payloadStr);
}

function togglePlayVoiceNote(msgId, btnEl) {
  const b64 = btnEl?.dataset.audioB64 || "";
  const mime = btnEl?.dataset.audioMime || "audio/webm";
  if (!b64) return;
  if (COMM_STATE.activeAudioObj) {
    try { COMM_STATE.activeAudioObj.pause(); } catch (e) {}
    if (COMM_STATE.activeAudioObj._btn) COMM_STATE.activeAudioObj._btn.textContent = "▶";
    if (COMM_STATE.activeAudioObj._msgId === msgId) {
      COMM_STATE.activeAudioObj = null;
      return;
    }
  }
  const audio = new Audio(`data:${mime};base64,${b64}`);
  audio._msgId = msgId;
  audio._btn = btnEl;
  btnEl.textContent = "⏸";
  audio.onended = () => {
    btnEl.textContent = "▶";
    COMM_STATE.activeAudioObj = null;
  };
  audio.onerror = () => {
    btnEl.textContent = "▶";
    COMM_STATE.activeAudioObj = null;
  };
  COMM_STATE.activeAudioObj = audio;
  audio.play().catch(() => { btnEl.textContent = "▶"; });
}

async function pollSecureChatNow(forcePeerKeys = false) {
  if (!STATE.token || !STATE.user || COMM_STATE.pollInFlight) return;
  const myAcc = STATE.dashData?.myCommAccess || { canChat: false, canCall: false };
  if (!myAcc.canChat && !myAcc.canCall) return;
  COMM_STATE.pollInFlight = true;
  try {
    const needKeys = forcePeerKeys || !COMM_STATE.peerKeysSyncedOnce;
    const res = await apiCall({
      action: "getSecureChatUpdates",
      peerKey: COMM_STATE.selectedPeerKey || "",
      includeCalls: COMM_STATE.sideTab === "calls",
      includePeerKeys: needKeys
    });
    if (needKeys && res && res.ok) COMM_STATE.peerKeysSyncedOnce = true;
    if (!res || !res.ok) return;
    if (res.myCommAccess && syncLiveCommAccess(res.myCommAccess)) {
      return;
    }
    const activeAcc = STATE.dashData?.myCommAccess || myAcc;
    // Live-sync peer public keys so newly logged-in contacts unlock immediately without refreshing!
    let selectedPeerUnlocked = false;
    if (res.peerPubKeys && STATE.dashData?.commDirectory) {
      STATE.dashData.commDirectory.forEach(u => {
        const fresh = res.peerPubKeys[String(u.userKey || "").toLowerCase()];
        if (fresh && fresh.publicKeyJwk && fresh.publicKeyJwk !== u.publicKeyJwk) {
          const wasReady = u.e2eeReady;
          u.publicKeyJwk = fresh.publicKeyJwk;
          u.fingerprint = fresh.fingerprint || u.fingerprint;
          u.e2eeReady = true;
          if (!wasReady && u.userKey === COMM_STATE.selectedPeerKey) {
            selectedPeerUnlocked = true;
          }
        }
      });
    }
    COMM_STATE.unreadByPeer = res.unreadByPeer || {};
    COMM_STATE.lastMsgByPeer = res.lastMsgByPeer || {};
    COMM_STATE.callHistory = res.callHistory || [];
    if (res.commBadges) applyIncomingCommBadges(res.commBadges);
    if (selectedPeerUnlocked && STATE.activeTab === "secureComm") {
      renderSelectedPeerChatPanel();
    }
    if (res.incomingCall && res.incomingCall.callId) {
      handleIncomingVoiceCallOffer(res.incomingCall);
    } else if (res.incomingGroupCall && res.incomingGroupCall.roomId) {
      handleIncomingGroupCallInvite(res.incomingGroupCall);
    }
    if (STATE.activeTab === "secureComm") {
      await hydrateLastMessagePreviews();
      renderCommPeerList();
      if (COMM_STATE.selectedPeerKey && activeAcc.canChat) {
        COMM_STATE.messages = res.messages || [];
        await renderDecryptedMessages();
      }
    }
  } catch (e) {
  } finally {
    COMM_STATE.pollInFlight = false;
  }
}

async function renderDecryptedMessages() {
  const box = $("commMessagesScroll");
  if (!box) return;
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  if (!peer) return;
  const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();
  const msgs = COMM_STATE.messages || [];
  const sig = `${peer.userKey}|${msgs.length}|sel:${COMM_STATE.selectMode ? 1 : 0}:${[...(COMM_STATE.selectedMsgIds || [])].join(";")}|${msgs.map(m => `${m.msgId}:${m.deliveredAt ? 1 : 0}${m.readAt ? 1 : 0}:${m.editedAt || ""}`).join(",")}`;
  if (sig === COMM_STATE.lastRenderSig && box.children.length > 0) return;
  COMM_STATE.lastRenderSig = sig;

  const securityPill = `<div class="dc-sys-pill">💬 Dixit Connect &bull; <span class="comm-tick tick-sent">✓</span> Sent &nbsp;<span class="comm-tick tick-delivered">✓✓</span> Delivered &nbsp;<span class="comm-tick tick-seen">✓✓</span> Seen</div>`;

  if (!msgs.length) {
    box.innerHTML = `${securityPill}<p class="muted-text" style="text-align:center;margin:auto;font-size:0.84rem;">No messages yet. Say hello or tap 🎤 for a voice note!</p>`;
    return;
  }

  const wasAtBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 90;
  const rendered = [securityPill];
  let lastDateLabel = "";

  for (const m of msgs) {
    const dLabel = formatCommDateDivider(m.createdAt);
    if (dLabel && dLabel !== lastDateLabel) {
      lastDateLabel = dLabel;
      rendered.push(`<div class="dc-date-pill">${esc(dLabel)}</div>`);
    }

    const isMine = String(m.senderKey || "").toLowerCase() === myKeyLow;
    const pt = await decryptChatMessageSmart(m, peer, isMine);
    const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "";
    const tickHtml = isMine ? renderMsgTickSpan(m) : "";

    let displayText = pt;
    let replyMeta = null;
    let isForwarded = false;
    let isRichText = false;
    if (pt.startsWith('{"t":"rich"')) {
      try {
        const ro = JSON.parse(pt);
        displayText = String(ro.text || "");
        replyMeta = ro.reply || null;
        isForwarded = Boolean(ro.fwd);
        isRichText = true;
      } catch (e) {}
    }
    const isPlainTextMsg = isRichText || (!pt.startsWith('{"t":"voice"') && !pt.startsWith('{"t":"sticker_pack"') && !pt.startsWith('{"t":"media"'));
    const replyPreviewTxt = isPlainTextMsg
      ? displayText
      : (pt.startsWith('{"t":"voice"') ? "🎤 Voice Note" : (pt.startsWith('{"t":"sticker_pack"') ? "✨ Sticker" : "📎 Attachment"));
    COMM_STATE.parsedByMsgId[m.msgId] = {
      msgId: m.msgId,
      isMine,
      isPlainTextMsg,
      rawPayload: pt,
      text: displayText,
      snippet: replyPreviewTxt.slice(0, 90),
      senderName: isMine ? (STATE.user?.name || "You") : (peer?.displayName || m.senderName || "Contact"),
      createdAt: m.createdAt || ""
    };
    const fwdHtml = isForwarded ? `<div class="dc-fwd-tag">↪️ Forwarded</div>` : "";
    const quoteHtml = replyMeta
      ? `<div class="dc-reply-quote-box"><div class="dc-reply-quote-sender">${esc(replyMeta.sender || "Message")}</div><div class="dc-reply-quote-text">${esc(replyMeta.snippet || "")}</div></div>`
      : "";
    let contentHtml = `${fwdHtml}${quoteHtml}<div>${esc(displayText)}</div>`;
    const pubsForMedia = isMine
      ? [m.recipientPubKeyJwk, peer?.publicKeyJwk, m.senderPubKeyJwk]
      : [m.senderPubKeyJwk, peer?.publicKeyJwk, m.recipientPubKeyJwk];

    if (pt.startsWith('{"t":"voice"')) {
      try {
        const vo = JSON.parse(pt);
        const bars = [8, 15, 11, 20, 14, 22, 9, 17, 13, 19, 10, 16, 21, 12, 15, 9].map(h => `<span style="height:${h}px;"></span>`).join("");
        contentHtml = `
          <div class="dc-voice-bubble">
            <button type="button" class="dc-voice-play-btn" data-audio-b64="${esc(vo.b || "")}" data-audio-mime="${esc(vo.m || "audio/webm")}" onclick="togglePlayVoiceNote('${esc(m.msgId)}', this)">▶</button>
            <div class="dc-voice-wave">${bars}</div>
            <span class="dc-voice-dur">0:${String(vo.d || 1).padStart(2, "0")}</span>
          </div>`;
      } catch (e) {}
    } else if (pt.startsWith('{"t":"sticker_pack"')) {
      try {
        const st = JSON.parse(pt);
        contentHtml = `<div class="dc-sticker-sent-card" style="background:${esc(st.bg || "#eef2ff")};"><span class="st-big">${esc(st.icon || "✨")}</span><span class="st-txt">${esc(st.label || "")}</span></div>`;
      } catch (e) {}
    } else if (pt.startsWith('{"t":"media"')) {
      try {
        const mo = JSON.parse(pt);
        const cached = COMM_STATE.decryptedMediaCache[mo.fileId];
        const capHtml = mo.cap ? `<div style="margin-top:5px;">${esc(mo.cap)}</div>` : "";
        if (mo.k === "image" || mo.k === "sticker") {
          const imgId = `dc_img_${mo.fileId}`;
          const cls = mo.k === "sticker" ? "dc-media-sticker-img" : "dc-media-img";
          contentHtml = `
            <img id="${esc(imgId)}" class="${cls}" src="${cached ? cached.blobUrl : ""}" alt="${esc(mo.name || "Photo")}" ${cached ? `onclick="window.open('${cached.blobUrl}','_blank')"` : ""} />
            ${mo.k !== "sticker" ? `<div style="margin-top:4px;display:flex;justify-content:space-between;align-items:center;gap:6px;"><small style="color:#475569;font-size:0.7rem;">🔒 ${esc(formatChatFileSize(mo.size))}</small><button type="button" class="btn btn-outline" style="padding:0.18rem 0.5rem;font-size:0.7rem;" onclick="onChatMediaActionClick('${esc(m.msgId)}','${esc(mo.fileId)}','document','${esc(mo.mime)}','${esc(mo.name)}',this)">📥 Save</button></div>` : ""}
            ${capHtml}`;
          if (!cached) {
            setTimeout(() => autoLoadInlineEncryptedImage(imgId, m.msgId, mo.fileId, mo.mime, mo.name, m.threadKey, pubsForMedia), 40);
          }
        } else if (mo.k === "video") {
          contentHtml = `
            <div id="dc_media_slot_${esc(mo.fileId)}">
              ${cached
                ? `<video class="dc-media-video" controls playsinline src="${cached.blobUrl}"></video>`
                : `<div class="dc-media-doc-box"><span style="font-size:1.5rem;">🎬</span><div style="flex:1;min-width:0;"><div style="font-weight:800;font-size:0.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(mo.name || "Video")}</div><small class="muted-text">${esc(formatChatFileSize(mo.size))} • Video</small></div><button type="button" class="btn btn-success" style="padding:0.28rem 0.6rem;font-size:0.74rem;" onclick="onChatMediaActionClick('${esc(m.msgId)}','${esc(mo.fileId)}','video','${esc(mo.mime)}','${esc(mo.name)}',this)">▶ Play</button></div>`}
            </div>${capHtml}`;
        } else if (mo.k === "audio") {
          contentHtml = `
            <div id="dc_media_slot_${esc(mo.fileId)}">
              ${cached
                ? `<audio class="dc-media-audio" controls src="${cached.blobUrl}"></audio>`
                : `<div class="dc-media-doc-box"><span style="font-size:1.45rem;">🎧</span><div style="flex:1;min-width:0;"><div style="font-weight:800;font-size:0.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(mo.name || "Audio File")}</div><small class="muted-text">${esc(formatChatFileSize(mo.size))} • E2EE Audio</small></div><button type="button" class="btn btn-success" style="padding:0.28rem 0.6rem;font-size:0.74rem;" onclick="onChatMediaActionClick('${esc(m.msgId)}','${esc(mo.fileId)}','audio','${esc(mo.mime)}','${esc(mo.name)}',this)">▶ Play</button></div>`}
            </div>${capHtml}`;
        } else {
          contentHtml = `
            <div class="dc-media-doc-box">
              <span style="font-size:1.5rem;">📄</span>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:800;font-size:0.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(mo.name || "Document")}</div>
                <small class="muted-text">${esc(formatChatFileSize(mo.size))} • E2EE Encrypted</small>
              </div>
              <button type="button" class="btn btn-outline" style="padding:0.28rem 0.6rem;font-size:0.74rem;" onclick="onChatMediaActionClick('${esc(m.msgId)}','${esc(mo.fileId)}','document','${esc(mo.mime)}','${esc(mo.name)}',this)">📥 Download</button>
            </div>${capHtml}`;
        }
      } catch (e) {}
    }

        const createdMs = m.createdAt ? (Date.parse(m.createdAt) || 0) : 0;
    const canEditNow = isMine && isPlainTextMsg && !String(m.msgId || "").startsWith("TMP-") && createdMs > 0 && (Date.now() - createdMs) <= 120000;
    const canDeleteNow = isMine && !String(m.msgId || "").startsWith("TMP-");
    if (COMM_STATE.parsedByMsgId[m.msgId]) {
      COMM_STATE.parsedByMsgId[m.msgId].deliveredAt = m.deliveredAt || "";
      COMM_STATE.parsedByMsgId[m.msgId].readAt = m.readAt || "";
      COMM_STATE.parsedByMsgId[m.msgId].editedAt = m.editedAt || "";
      COMM_STATE.parsedByMsgId[m.msgId].canEditNow = canEditNow;
      COMM_STATE.parsedByMsgId[m.msgId].canDeleteNow = canDeleteNow;
    }
    const isSel = COMM_STATE.selectedMsgIds && COMM_STATE.selectedMsgIds.has(m.msgId);
    const editedTagHtml = m.editedAt ? `<span class="dc-edited-tag">(edited)</span>` : "";
    rendered.push(`
      <div class="dc-bubble ${isMine ? "mine" : "theirs"} ${isSel ? "dc-selected" : ""}"
           data-msg-id="${esc(m.msgId)}"
           onpointerdown="onChatBubblePointerDown(event,'${esc(m.msgId)}')"
           onpointerup="onChatBubblePointerUp()"
           onpointerleave="onChatBubblePointerUp()"
           onpointercancel="onChatBubblePointerUp()"
           oncontextmenu="onChatBubbleContextMenu(event,'${esc(m.msgId)}')"
           onclick="onChatBubbleClick(event,'${esc(m.msgId)}')">
        ${isSel ? `<span class="dc-sel-check-badge">✓</span>` : ""}
        <button type="button" class="dc-msg-menu-btn" title="Message Options" onclick="openChatMsgDropdown(event,'${esc(m.msgId)}')">⌄</button>
        ${contentHtml}
        <div class="dc-bubble-meta">${editedTagHtml}<span>${esc(timeStr)}</span>${tickHtml}</div>
      </div>`);
  }
  const selCount = COMM_STATE.selectedMsgIds ? COMM_STATE.selectedMsgIds.size : 0;
  if (selCount > 0) {
    rendered.push(`
      <div class="dc-multiselect-fab-wrap">
        <button type="button" class="dc-multiselect-cancel-fab" onclick="clearChatMultiSelect()">✕ Cancel (${selCount})</button>
        <button type="button" class="dc-multiselect-del-fab" onclick="deleteSelectedChatMessagesNow()">🗑️ Delete (${selCount})</button>
      </div>`);
  }
  box.innerHTML = rendered.join("");
  if (wasAtBottom) box.scrollTop = box.scrollHeight;
}

async function submitSecureChatMessage(e) {
  if (e && e.preventDefault) e.preventDefault();
  const inp = $("commMsgInput");
  const text = (inp?.value || "").trim();
  if (!text) return;

  if (COMM_STATE.editingMsg) {
    const ed = COMM_STATE.editingMsg;
    const createdMs = ed.createdAt ? (Date.parse(ed.createdAt) || 0) : 0;
    if (!createdMs || (Date.now() - createdMs) > 120000) {
      clearCommComposerContext();
      return alert("Edit time expired. Messages can only be edited within 2 minutes of sending.");
    }
    if (inp) inp.value = "";
    onCommInputChange();
    await saveEditedCommMessage(ed, text);
    return;
  }

  let payloadToSend = text;
  if (COMM_STATE.replyTo) {
    payloadToSend = JSON.stringify({
      t: "rich",
      text,
      reply: { sender: COMM_STATE.replyTo.senderName, snippet: COMM_STATE.replyTo.snippet }
    });
    clearCommComposerContext();
  }
  if (inp) inp.value = "";
  onCommInputChange();
  await sendEncryptedCommPayload(payloadToSend);
}

async function sendEncryptedCommPayload(plainPayload) {
  const btn = $("commSendBtn");
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  if (!peer || !peer.publicKeyJwk) {
    return alert("Recipient chat profile is not ready yet.");
  }

  const myKey = STATE.dashData?.myCommKey || "";
  const threadKey = [myKey.toLowerCase(), peer.userKey.toLowerCase()].sort().join("<->");

  const tempId = "TMP-" + Date.now();
  const nowIso = new Date().toISOString();
  COMM_STATE.localSentPlaintext[tempId] = plainPayload;
  COMM_STATE.messages = (COMM_STATE.messages || []).concat([{
    msgId: tempId,
    threadKey,
    senderKey: myKey,
    recipientKey: peer.userKey,
    cipherPayload: "",
    createdAt: nowIso,
    deliveredAt: "",
    readAt: ""
  }]);
  COMM_STATE.lastRenderSig = "";
  await renderDecryptedMessages();
  const scBox = $("commMessagesScroll");
  if (scBox) scBox.scrollTop = scBox.scrollHeight;

  if (btn) { btn.disabled = true; btn.textContent = "⏳"; }
  try {
    const cipherPayload = await encryptChatPlaintext(plainPayload, peer.publicKeyJwk, threadKey);
    const res = await apiCall({
      action: "sendSecureChatMessage",
      recipientKey: peer.userKey,
      recipientName: peer.displayName,
      recipientRole: peer.roleLabel,
      cipherPayload,
      senderPubKeyJwk: COMM_STATE.myPubJwkStr,
      recipientPubKeyJwk: peer.publicKeyJwk,
      recipientFingerprint: peer.fingerprint || ""
    });
    if (!res.ok) {
      COMM_STATE.messages = (COMM_STATE.messages || []).filter(m => m.msgId !== tempId);
      COMM_STATE.lastRenderSig = "";
      await renderDecryptedMessages();
      alert(res.error || "Could not send encrypted message.");
      return;
    }
    if (res.msgId) {
      COMM_STATE.localSentPlaintext[res.msgId] = plainPayload;
      COMM_STATE.decryptedTextCache[res.msgId] = plainPayload;
      const idxTmp = (COMM_STATE.messages || []).findIndex(m => m.msgId === tempId);
      if (idxTmp > -1) COMM_STATE.messages[idxTmp].msgId = res.msgId;
      COMM_STATE.lastRenderSig = "";
      await renderDecryptedMessages();
    }
    setTimeout(() => pollSecureChatNow(false), 350);
  } finally {
    if (btn) { btn.disabled = false; onCommInputChange(); }
  }
}

/* ==================== ULTRA-SMOOTH 5-SCREEN WEBRTC VOICE, VIDEO & GROUP CONFERENCE ENGINE ==================== */

let CALL_TONE_CTX = null;
let OUTGOING_RINGBACK_TIMER = null;
let INCOMING_MELODY_TIMER = null;
let CALL_ACTIVE_NODES = [];

function unlockCallAudioContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!CALL_TONE_CTX) CALL_TONE_CTX = new Ctx();
    if (CALL_TONE_CTX.state === "suspended") CALL_TONE_CTX.resume().catch(() => {});
    return CALL_TONE_CTX;
  } catch (e) {
    return null;
  }
}

function stopAllCallAudioNodes() {
  CALL_ACTIVE_NODES.forEach(n => {
    try { n.stop(); } catch (e) {}
    try { n.disconnect(); } catch (e) {}
  });
  CALL_ACTIVE_NODES = [];
}

function stopMelodyRingtone() {
  if (INCOMING_MELODY_TIMER) {
    clearInterval(INCOMING_MELODY_TIMER);
    INCOMING_MELODY_TIMER = null;
  }
  stopAllCallAudioNodes();
  stopVisitorRingtone();
  if (navigator.vibrate) try { navigator.vibrate(0); } catch (e) {}
}

function startMelodyRingtone() {
  stopMelodyRingtone();
  stopOutgoingRingbackTone();

  const notes = [
    [523.25, 0.00, 0.24],
    [659.25, 0.20, 0.24],
    [783.99, 0.40, 0.26],
    [987.77, 0.62, 0.34],
    [880.00, 0.96, 0.24],
    [783.99, 1.18, 0.30],
    [659.25, 1.48, 0.26],
    [587.33, 1.74, 0.38]
  ];

  const playMelodyPhrase = () => {
    try {
      const ctx = unlockCallAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      notes.forEach(([freq, offset, dur]) => {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        gain.connect(ctx.destination);

        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(freq, now + offset);
        osc1.connect(gain);
        osc1.start(now + offset);
        osc1.stop(now + offset + dur + 0.03);

        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.06, now + offset);
        g2.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(freq * 2, now + offset);
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.start(now + offset);
        osc2.stop(now + offset + dur + 0.03);

        CALL_ACTIVE_NODES.push(osc1, osc2);
      });
      if (navigator.vibrate) navigator.vibrate([320, 140, 320, 140, 240]);
    } catch (e) {}
  };

  playMelodyPhrase();
  INCOMING_MELODY_TIMER = setInterval(playMelodyPhrase, 2750);
}

function stopOutgoingRingbackTone() {
  if (OUTGOING_RINGBACK_TIMER) {
    clearInterval(OUTGOING_RINGBACK_TIMER);
    OUTGOING_RINGBACK_TIMER = null;
  }
  stopAllCallAudioNodes();
  $("vcAvatar")?.classList.remove("ringing-pulse");
  $("vcVideoWaitAvatar")?.classList.remove("ringing-pulse");
}

function startOutgoingRingbackTone() {
  stopOutgoingRingbackTone();
  stopMelodyRingtone();
  $("vcAvatar")?.classList.add("ringing-pulse");
  $("vcVideoWaitAvatar")?.classList.add("ringing-pulse");

  const playCallingMelody = () => {
    try {
      const ctx = unlockCallAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [
        [392.00, 0.00, 0.34],
        [493.88, 0.26, 0.34],
        [587.33, 0.52, 0.44]
      ].forEach(([freq, offset, dur]) => {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.14, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        gain.connect(ctx.destination);

        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.connect(gain);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.03);
        CALL_ACTIVE_NODES.push(osc);
      });
    } catch (e) {}
  };

  playCallingMelody();
  OUTGOING_RINGBACK_TIMER = setInterval(playCallingMelody, 2600);
}

function playCallStatusTone(kind) {
  try {
    const ctx = unlockCallAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = kind === "connected" ? [523.25, 659.25, 783.99] : [440, 329.63];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.1);
      gain.gain.setValueAtTime(0.14, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.15);
    });
  } catch (e) {}
}

const VC_STATE = {
  pc: null,
  localStream: null,
  remoteStream: null,
  activeCallId: "",
  callType: "voice",
  role: "",
  peerKey: "",
  peerName: "",
  peerRole: "",
  pendingOffer: null,
  pendingGroupInvite: null,
  addedIceSet: new Set(),
  muted: false,
  cameraOff: false,
  speakerOn: false,
  facingMode: "user",
  torchOn: false,
  qualityMode: "auto",
  adaptiveLevel: 0,
  goodIntervals: 0,
  prevLost: 0,
  prevSent: 0,
  statsTimer: null,
  ringTimeout: null,
  timerInt: null,
  seconds: 0
};

const GC_STATE = {
  activeRoomId: "",
  callType: "voice",
  localStream: null,
  participants: [],
  peers: {},
  seenSignalIds: [],
  pollTimer: null,
  timerInt: null,
  seconds: 0,
  muted: false,
  cameraOff: false,
  facingMode: "user",
  torchOn: false,
  pickerMode: "new",
  selectedKeys: new Set()
};

function getWebRtcConfig() {
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" }
  ];
  const cp = STATE.dashData?.commPermissions || {};
  if (cp.turnUrl) {
    const turnObj = { urls: cp.turnUrl };
    if (cp.turnUsername) turnObj.username = cp.turnUsername;
    if (cp.turnCredential) turnObj.credential = cp.turnCredential;
    iceServers.push(turnObj);
  }
  return {
    iceServers,
    bundlePolicy: "max-bundle",
    rtcpMuxPolicy: "require",
    iceCandidatePoolSize: 6
  };
}

function getSmoothVideoConstraints(facingMode = "user", qualityMode = "auto") {
  if (qualityMode === "hd") {
    return { facingMode: { ideal: facingMode }, width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } };
  }
  if (qualityMode === "lite") {
    return { facingMode: { ideal: facingMode }, width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 24 } };
  }
  return { facingMode: { ideal: facingMode }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };
}

async function acquireSmoothCallMedia(isVideo, facingMode = "user", qualityMode = "auto") {
  const audioConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  if (!isVideo) {
    return navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: getSmoothVideoConstraints(facingMode, qualityMode)
    });
    const vt = stream.getVideoTracks()[0];
    if (vt && "contentHint" in vt) { try { vt.contentHint = "motion"; } catch (e) {} }
    return stream;
  } catch (err) {
    const fallback = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }
    });
    const vt = fallback.getVideoTracks()[0];
    if (vt && "contentHint" in vt) { try { vt.contentHint = "motion"; } catch (e) {} }
    return fallback;
  }
}

function preferLowLatencyVideoCodecs(pc) {
  try {
    if (typeof RTCRtpReceiver === "undefined" || !RTCRtpReceiver.getCapabilities) return;
    const caps = RTCRtpReceiver.getCapabilities("video");
    if (!caps || !caps.codecs) return;
    const preferred = [], rest = [];
    caps.codecs.forEach(c => {
      const m = String(c.mimeType || "").toLowerCase();
      if (m === "video/vp8" || m === "video/h264") preferred.push(c);
      else rest.push(c);
    });
    const ordered = preferred.concat(rest);
    pc.getTransceivers().forEach(tr => {
      if (tr.sender?.track?.kind === "video" && typeof tr.setCodecPreferences === "function") {
        try { tr.setCodecPreferences(ordered); } catch (e) {}
      }
    });
  } catch (e) {}
}

async function applySmoothVideoSenderParams(pc, qualityMode = "auto", adaptiveLevel = 0, peerCount = 2) {
  if (!pc) return;
  const sender = pc.getSenders().find(s => s.track && s.track.kind === "video");
  if (!sender || typeof sender.getParameters !== "function") return;
  try {
    const params = sender.getParameters();
    if (!params.encodings || !params.encodings.length) params.encodings = [{}];

    let maxBitrate = 850000, maxFramerate = 30, scaleDown = 1.0;
    if (peerCount >= 5) {
      maxBitrate = 280000; maxFramerate = 20; scaleDown = 1.75;
    } else if (peerCount >= 3) {
      maxBitrate = 420000; maxFramerate = 24; scaleDown = 1.35;
    } else if (qualityMode === "hd") {
      maxBitrate = 1250000; maxFramerate = 30; scaleDown = 1.0;
    } else if (qualityMode === "lite") {
      maxBitrate = 380000; maxFramerate = 24; scaleDown = 1.5;
    } else {
      if (adaptiveLevel === 0) { maxBitrate = 850000; maxFramerate = 30; scaleDown = 1.0; }
      else if (adaptiveLevel === 1) { maxBitrate = 500000; maxFramerate = 28; scaleDown = 1.35; }
      else { maxBitrate = 300000; maxFramerate = 24; scaleDown = 1.75; }
    }

    params.degradationPreference = "maintain-framerate";
    params.encodings[0].maxBitrate = maxBitrate;
    params.encodings[0].maxFramerate = maxFramerate;
    params.encodings[0].scaleResolutionDownBy = scaleDown;
    params.encodings[0].priority = "high";
    params.encodings[0].networkPriority = "high";
    await sender.setParameters(params);
  } catch (e) {}
}

function startAdaptiveVideoWatchdog(pc) {
  if (VC_STATE.statsTimer) { clearInterval(VC_STATE.statsTimer); VC_STATE.statsTimer = null; }
  if (VC_STATE.callType !== "video" || !pc) return;
  VC_STATE.adaptiveLevel = 0; VC_STATE.goodIntervals = 0; VC_STATE.prevLost = 0; VC_STATE.prevSent = 0;

  VC_STATE.statsTimer = setInterval(async () => {
    if (!VC_STATE.pc || VC_STATE.pc !== pc || pc.connectionState !== "connected") return;
    try {
      const stats = await pc.getStats();
      let fps = 0, rttMs = 0, lost = 0, sent = 0;
      stats.forEach(rep => {
        if (rep.type === "inbound-rtp" && rep.kind === "video") {
          if (rep.framesPerSecond) fps = Math.round(rep.framesPerSecond);
          if (rep.packetsLost) lost += Number(rep.packetsLost || 0);
        }
        if (rep.type === "outbound-rtp" && rep.kind === "video") {
          if (!fps && rep.framesPerSecond) fps = Math.round(rep.framesPerSecond);
          if (rep.packetsSent) sent += Number(rep.packetsSent || 0);
        }
        if (rep.type === "candidate-pair" && rep.state === "succeeded" && rep.currentRoundTripTime) {
          rttMs = Math.round(rep.currentRoundTripTime * 1000);
        }
      });
      const dLost = Math.max(0, lost - VC_STATE.prevLost);
      const dSent = Math.max(1, sent - VC_STATE.prevSent);
      VC_STATE.prevLost = lost; VC_STATE.prevSent = sent;
      const lossRatio = dLost / Math.max(10, dSent);
      const congested = rttMs > 280 || lossRatio > 0.045;
      const severe = rttMs > 520 || lossRatio > 0.09;

      if (VC_STATE.qualityMode === "auto") {
        if (severe && VC_STATE.adaptiveLevel < 2) {
          VC_STATE.adaptiveLevel = 2; VC_STATE.goodIntervals = 0;
          await applySmoothVideoSenderParams(pc, "auto", 2, 2);
        } else if (congested && VC_STATE.adaptiveLevel < 1) {
          VC_STATE.adaptiveLevel = 1; VC_STATE.goodIntervals = 0;
          await applySmoothVideoSenderParams(pc, "auto", 1, 2);
        } else if (!congested && VC_STATE.adaptiveLevel > 0) {
          VC_STATE.goodIntervals++;
          if (VC_STATE.goodIntervals >= 3) {
            VC_STATE.adaptiveLevel--; VC_STATE.goodIntervals = 0;
            await applySmoothVideoSenderParams(pc, "auto", VC_STATE.adaptiveLevel, 2);
          }
        }
      }
      const badge = $("vcNetBadge");
      if (badge) {
        badge.classList.remove("hidden", "warn", "poor");
        const fpsLabel = fps > 0 ? ` ${fps}fps` : "";
        if (severe) { badge.classList.add("poor"); badge.textContent = `🔴 Adapting${fpsLabel}`; }
        else if (congested || VC_STATE.adaptiveLevel > 0) { badge.classList.add("warn"); badge.textContent = `🟡 Smooth Lite${fpsLabel}`; }
        else { badge.textContent = `🟢 HD Smooth${fpsLabel}`; }
      }
    } catch (e) {}
  }, 2500);
}

/* ==================== NATIVE EAR SPEAKER <-> LOUD SPEAKER ROUTING ==================== */

function setNativeKeepScreenOn(keepOn) {
  try {
    const nb = getNativeBridge();
    if (nb && typeof nb.setKeepScreenOn === "function") nb.setKeepScreenOn(Boolean(keepOn));
  } catch (e) {}
}

function applyAudioSpeakerMode(useLoudSpeaker) {
  VC_STATE.speakerOn = Boolean(useLoudSpeaker);
  try {
    const nb = getNativeBridge();
    if (nb && typeof nb.setAudioSpeakerMode === "function") nb.setAudioSpeakerMode(VC_STATE.speakerOn);
  } catch (e) {}

  const audioEls = [$("remoteVoiceAudio"), $("remoteCallVideo"), ...document.querySelectorAll("#groupAudioSink audio, #cgTileGrid video")];
  audioEls.forEach(el => {
    if (el && !el.muted) {
      try { el.volume = VC_STATE.speakerOn ? 1.0 : 0.72; } catch (e) {}
    }
  });

  if ($("vcSpeakerPill")) {
    $("vcSpeakerPill").textContent = VC_STATE.speakerOn ? "🔊 Loud Speaker Active" : "👂 Ear Speaker Active";
  }

  const spBtn = $("vcSpeakerBtn");
  if (spBtn) {
    spBtn.classList.toggle("active", VC_STATE.speakerOn);
    spBtn.innerHTML = VC_STATE.speakerOn
      ? `<span class="dock-ico">🔊</span><span class="dock-lbl">Loud</span>`
      : `<span class="dock-ico">👂</span><span class="dock-lbl">Earpiece</span>`;
  }
  const vspBtn = $("vcVidSpeakerBtn");
  if (vspBtn) {
    vspBtn.classList.toggle("active", VC_STATE.speakerOn);
    vspBtn.innerHTML = VC_STATE.speakerOn ? `🔊<span>Loud</span>` : `👂<span>Earpiece</span>`;
  }
  const gspBtn = $("cgSpeakerBtn");
  if (gspBtn) {
    gspBtn.classList.toggle("active", VC_STATE.speakerOn);
    gspBtn.innerHTML = VC_STATE.speakerOn
      ? `<span class="dock-ico">🔊</span><span class="dock-lbl">Loud</span>`
      : `<span class="dock-ico">👂</span><span class="dock-lbl">Earpiece</span>`;
  }
}

function toggleCallSpeakerMode() {
  applyAudioSpeakerMode(!VC_STATE.speakerOn);
}

function resetNativeAudioRoute() {
  try {
    const nb = getNativeBridge();
    if (nb && typeof nb.resetAudioMode === "function") nb.resetAudioMode();
  } catch (e) {}
}

/* ==================== 5-SCREEN CALL VIEW SWITCHER ==================== */

function setActiveCallScreen(mode) {
  $("vcIncomingScreen")?.classList.toggle("hidden", mode !== "incoming");
  $("vcAudioScreen")?.classList.toggle("hidden", mode !== "audio");
  $("vcVideoScreen")?.classList.toggle("hidden", mode !== "video");
  $("vcGroupScreen")?.classList.toggle("hidden", mode !== "group");
  $("vcBox")?.classList.toggle("is-wide-stage", mode === "video" || mode === "group");
  $("voiceCallModal")?.classList.remove("hidden");
  setNativeKeepScreenOn(true);
}

function showVoiceCallModal({ peerName, peerRole, statusText, isIncoming, isVideo = false, isGroup = false, participantCount = 0 }) {
  const av = getAvatarMeta(peerName || "User");

  if (isIncoming) {
    if ($("ciAvatar")) {
      $("ciAvatar").textContent = isGroup ? "👥" : av.initials;
      $("ciAvatar").style.background = isGroup ? "linear-gradient(135deg,#4f46e5,#1e1b4b)" : av.bg;
    }
    if ($("ciCallerName")) $("ciCallerName").textContent = peerName || "Society Caller";
    if ($("ciCallSubtitle")) {
      $("ciCallSubtitle").textContent = isGroup
        ? (isVideo ? `Incoming Group Video Call (${participantCount} members)` : `Incoming Audio Conference (${participantCount} members)`)
        : (isVideo ? "Incoming HD Video Call" : "Incoming Audio Call");
    }
    if ($("ciAnswerBtn")) {
      $("ciAnswerBtn").textContent = isVideo ? "📹" : "📞";
      $("ciAnswerBtn").style.transform = "translateY(0px)";
    }
    $("ciSlideTrack")?.classList.remove("is-dragging", "is-ready");
    $("ciQuickMsgSheet")?.classList.add("hidden");
    if ($("ciCustomDeclineInput")) $("ciCustomDeclineInput").value = "";
    if ($("ciAnswerLbl")) $("ciAnswerLbl").textContent = isVideo ? "Slide Up Video" : "Slide Up";
    if ($("ciAnswerHint")) {
      const hintTxt = isGroup
        ? "⬆️ Slide Up to Join Conference"
        : (isVideo ? "⬆️ Slide Up to Accept Video" : "⬆️ Slide Up to Answer");
      $("ciAnswerHint").textContent = hintTxt;
      $("ciAnswerHint").dataset.defaultHint = hintTxt;
    }
    initIncomingCallSlideGesture();
    setActiveCallScreen("incoming");
    return;
  }

  if (isVideo) {
    if ($("vcVideoWaitAvatar")) {
      $("vcVideoWaitAvatar").textContent = av.initials;
      $("vcVideoWaitAvatar").style.background = av.bg;
    }
    if ($("vcVideoWaitName")) $("vcVideoWaitName").textContent = peerName || "Calling...";
    if ($("vcVideoWaitStatus")) $("vcVideoWaitStatus").textContent = statusText || "Connecting video...";
    if ($("vcVideoPeerChip")) $("vcVideoPeerChip").textContent = `📹 ${peerName || "Video Call"}`;
    $("vcVideoTimerChip")?.classList.add("hidden");
    $("vcNetBadge")?.classList.add("hidden");
    $("vcRemoteWaitOverlay")?.classList.remove("hidden");
    if ($("vcCamBtn")) $("vcCamBtn").innerHTML = `📷<span>Cam On</span>`;
    VC_STATE.torchOn = false;
    updateVideoTorchButtonUI(false);
    if ($("vcVidMuteBtn")) { $("vcVidMuteBtn").classList.remove("active"); $("vcVidMuteBtn").innerHTML = `🎤<span>Mute</span>`; }
    if ($("vcQualitySel")) $("vcQualitySel").value = VC_STATE.qualityMode || "auto";
    setActiveCallScreen("video");
    applyAudioSpeakerMode(true);
    return;
  }

  if ($("vcPeerName")) $("vcPeerName").textContent = peerName || "Portal User";
  if ($("vcPeerRole")) $("vcPeerRole").textContent = peerRole || "Society Member";
  if ($("vcStatusText")) $("vcStatusText").textContent = statusText || "Calling...";
  if ($("vcAvatar")) {
    $("vcAvatar").textContent = av.initials;
    $("vcAvatar").style.background = av.bg;
  }
  $("vcTimer")?.classList.add("hidden");
  if ($("vcMuteBtn")) {
    $("vcMuteBtn").classList.remove("active");
    $("vcMuteBtn").innerHTML = `<span class="dock-ico">🎤</span><span class="dock-lbl">Mute</span>`;
  }
  const myAcc = STATE.dashData?.myCommAccess || {};
  const peerObj = (STATE.dashData?.commDirectory || []).find(u => u.userKey === VC_STATE.peerKey);
  const canUpVid = Boolean(myAcc.canVideo && (!peerObj || peerObj.canVideo));
  $("vcSwitchVidBtn")?.classList.toggle("disabled-soft", !canUpVid);

  setActiveCallScreen("audio");
  applyAudioSpeakerMode(false);
}

function attachLocalVideoPreview(stream) {
  const localVid = $("localCallVideo");
  if (!localVid) return;
  localVid.srcObject = stream || null;
  localVid.classList.toggle("mirrored", VC_STATE.facingMode === "user");
  if (stream) localVid.play().catch(() => {});
}

function toggleLocalPipCorner() {
  const el = $("localCallVideo");
  if (!el) return;
  const isBottom = el.classList.contains("pos-bottom");
  el.classList.toggle("pos-bottom", !isBottom);
  el.classList.toggle("pos-top", isBottom);
}

function showActiveCallInfo() {
  const mode = GC_STATE.activeRoomId
    ? `Group ${GC_STATE.callType === "video" ? "Video" : "Audio"} Conference (${GC_STATE.participants.filter(x => x.status === "Joined").length} joined)`
    : `${VC_STATE.callType === "video" ? "HD Video" : "Voice"} Call with ${VC_STATE.peerName}`;
  alert(`📞 Dixit Connect Call Info\n\n${mode}\nAudio Output: ${VC_STATE.speakerOn ? "🔊 Loud Speaker" : "👂 Ear Speaker"}`);
}

function startVoiceCallTimer() {
  if (VC_STATE.timerInt) return;
  VC_STATE.seconds = 0;
  if (VC_STATE.callType === "video") {
    $("vcVideoTimerChip")?.classList.remove("hidden");
  } else {
    $("vcTimer")?.classList.remove("hidden");
  }
  VC_STATE.timerInt = setInterval(() => {
    VC_STATE.seconds++;
    const mm = String(Math.floor(VC_STATE.seconds / 60)).padStart(2, "0");
    const ss = String(VC_STATE.seconds % 60).padStart(2, "0");
    const txt = `${mm}:${ss}`;
    if ($("vcTimer")) $("vcTimer").textContent = txt;
    if ($("vcVideoTimerChip")) $("vcVideoTimerChip").textContent = txt;
  }, 1000);
}

function cleanupVoiceCallResources(keepOverlayOpen = false) {
  stopMelodyRingtone();
  stopOutgoingRingbackTone();
  if (!keepOverlayOpen) {
    setNativeKeepScreenOn(false);
    resetNativeAudioRoute();
  }
  if (COMM_STATE.callPollTimer) { clearInterval(COMM_STATE.callPollTimer); COMM_STATE.callPollTimer = null; }
  if (VC_STATE.timerInt) { clearInterval(VC_STATE.timerInt); VC_STATE.timerInt = null; }
  if (VC_STATE.statsTimer) { clearInterval(VC_STATE.statsTimer); VC_STATE.statsTimer = null; }
  if (VC_STATE.ringTimeout) { clearTimeout(VC_STATE.ringTimeout); VC_STATE.ringTimeout = null; }
  try { if (VC_STATE.pc) { VC_STATE.pc.ontrack = null; VC_STATE.pc.onicecandidate = null; VC_STATE.pc.close(); } } catch (e) {}
  try { if (VC_STATE.localStream) VC_STATE.localStream.getTracks().forEach(t => t.stop()); } catch (e) {}
  const audioEl = $("remoteVoiceAudio");
  if (audioEl) audioEl.srcObject = null;
  const remVid = $("remoteCallVideo");
  if (remVid) remVid.srcObject = null;
  const locVid = $("localCallVideo");
  if (locVid) locVid.srcObject = null;

  VC_STATE.pc = null;
  VC_STATE.localStream = null;
  VC_STATE.remoteStream = null;
  VC_STATE.activeCallId = "";
  VC_STATE.callType = "voice";
  VC_STATE.role = "";
  VC_STATE.peerKey = "";
  VC_STATE.pendingOffer = null;
  VC_STATE.pendingGroupInvite = null;
  VC_STATE.addedIceSet = new Set();
  VC_STATE.muted = false;
  VC_STATE.cameraOff = false;
  VC_STATE.facingMode = "user";
  VC_STATE.torchOn = false;
  updateVideoTorchButtonUI(false);
  VC_STATE.adaptiveLevel = 0;

  $("ciQuickMsgSheet")?.classList.add("hidden");
  $("ciSlideTrack")?.classList.remove("is-dragging", "is-ready");
  if ($("ciAnswerBtn")) $("ciAnswerBtn").style.transform = "translateY(0px)";
  if (!keepOverlayOpen && !GC_STATE.activeRoomId) {
    $("vcBox")?.classList.remove("is-wide-stage");
    $("voiceCallModal")?.classList.add("hidden");
  }
}

function createVoicePeerConnection(callIdGetter) {
  const pc = new RTCPeerConnection(getWebRtcConfig());
  const gatheredIce = [];
  const remoteMediaStream = new MediaStream();
  VC_STATE.remoteStream = remoteMediaStream;

  pc.ontrack = ev => {
    const incomingStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : null;
    if (ev.track && !remoteMediaStream.getTracks().some(t => t.id === ev.track.id)) {
      remoteMediaStream.addTrack(ev.track);
    }
    const targetStream = incomingStream || remoteMediaStream;

    if (VC_STATE.callType === "video") {
      const remVid = $("remoteCallVideo");
      if (remVid) {
        if (remVid.srcObject !== targetStream) remVid.srcObject = targetStream;
        remVid.playsInline = true;
        remVid.play().catch(() => {});
        if (ev.track && ev.track.kind === "video") {
          $("vcRemoteWaitOverlay")?.classList.add("hidden");
        }
      }
    } else {
      const audioEl = $("remoteVoiceAudio");
      if (audioEl) {
        if (audioEl.srcObject !== targetStream) audioEl.srcObject = targetStream;
        audioEl.play().catch(() => {});
      }
    }
  };

  pc.onconnectionstatechange = () => {
    const st = pc.connectionState;
    if (st === "connected") {
      stopMelodyRingtone();
      stopOutgoingRingbackTone();
      playCallStatusTone("connected");
      if ($("vcStatusText")) $("vcStatusText").textContent = "Connected";
      if ($("vcVideoWaitStatus")) $("vcVideoWaitStatus").textContent = "Connected! Rendering smooth HD video...";
      startVoiceCallTimer();
      applyAudioSpeakerMode(VC_STATE.speakerOn);
      if (VC_STATE.callType === "video") {
        applySmoothVideoSenderParams(pc, VC_STATE.qualityMode, 0, 2);
        startAdaptiveVideoWatchdog(pc);
      }
    } else if (st === "disconnected" || st === "failed" || st === "closed") {
      if (VC_STATE.activeCallId) {
        if ($("vcStatusText")) $("vcStatusText").textContent = "Call Ended";
        setTimeout(() => cleanupVoiceCallResources(false), 900);
      }
    }
  };

  let trickleTimer = null;
  const trickleBatch = [];
  pc.onicecandidate = ev => {
    if (!ev.candidate) return;
    const cObj = ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate;
    gatheredIce.push(cObj);
    const cid = callIdGetter();
    if (cid) {
      trickleBatch.push(cObj);
      clearTimeout(trickleTimer);
      trickleTimer = setTimeout(() => {
        const toSend = trickleBatch.splice(0, trickleBatch.length);
        if (toSend.length && VC_STATE.activeCallId === cid) {
          apiCall({ action: "pushVoiceCallIce", callId: cid, candidates: toSend }).catch(() => {});
        }
      }, 220);
    }
  };

  return { pc, gatheredIce };
}

function waitForInitialIce(pc, maxWaitMs = 900) {
  return new Promise(resolve => {
    if (!pc || pc.iceGatheringState === "complete") return resolve();
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const t = setTimeout(finish, maxWaitMs);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") { clearTimeout(t); finish(); }
    });
  });
}

async function applyRemoteIceList(pc, iceList) {
  if (!pc || !Array.isArray(iceList)) return;
  for (const cand of iceList) {
    const sig = JSON.stringify(cand);
    if (VC_STATE.addedIceSet.has(sig)) continue;
    VC_STATE.addedIceSet.add(sig);
    try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
  }
}

async function startOutgoingVideoCall(peerUserKey) {
  return startOutgoingCallInternal(peerUserKey, "video");
}

async function startOutgoingVoiceCall(peerUserKey) {
  return startOutgoingCallInternal(peerUserKey, "voice");
}

async function startOutgoingCallInternal(peerUserKey, callType = "voice") {
  unlockCallAudioContext();
  const isVideo = callType === "video";
  const myAcc = STATE.dashData?.myCommAccess || { canCall: false, canVideo: false };
  if (isVideo && !myAcc.canVideo) return alert("Video Call is not enabled for your portal by Admin.");
  if (!isVideo && !myAcc.canCall) return alert("Voice Call is disabled for your portal by Admin.");
  const modalHidden = !$("voiceCallModal") || $("voiceCallModal").classList.contains("hidden");
  const pcDead = VC_STATE.pc && ["closed", "failed", "disconnected"].includes(VC_STATE.pc.connectionState);
  if (VC_STATE.activeCallId && (modalHidden || pcDead)) {
    cleanupVoiceCallResources(false);
  }
  if (GC_STATE.activeRoomId && modalHidden) {
    cleanupGroupCallResources();
  }
  if (VC_STATE.activeCallId || GC_STATE.activeRoomId) return alert("Another call is currently active on screen. End it first to place a new call.");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return alert("Camera/Microphone WebRTC calling requires HTTPS or the Dixit Society Android App (v1.6.0).");
  }

  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === peerUserKey);
  if (!peer) return alert("User not found in directory.");
  if (isVideo && !peer.canVideo) return alert("Recipient does not have Video Call enabled by Admin.");
  if (!isVideo && !peer.canCall) return alert("Recipient does not have Voice Call enabled by Admin.");

  VC_STATE.callType = callType;
  VC_STATE.peerKey = peer.userKey;
  VC_STATE.facingMode = "user";
  VC_STATE.cameraOff = false;

  showVoiceCallModal({
    peerName: peer.displayName,
    peerRole: `${peer.roleLabel}${peer.flatNo ? " • Flat " + peer.flatNo : ""}`,
    statusText: isVideo ? "Starting camera & microphone..." : "Calling...",
    isIncoming: false,
    isVideo
  });

  try {
    const stream = await acquireSmoothCallMedia(isVideo, VC_STATE.facingMode, VC_STATE.qualityMode);
    VC_STATE.localStream = stream;
    VC_STATE.role = "caller";
    VC_STATE.peerName = peer.displayName;
    VC_STATE.peerRole = peer.roleLabel;
    if (isVideo) attachLocalVideoPreview(stream);

    let createdCallId = "";
    const { pc, gatheredIce } = createVoicePeerConnection(() => createdCallId);
    VC_STATE.pc = pc;
    stream.getTracks().forEach(t => pc.addTrack(t, stream));
    if (isVideo) preferLowLatencyVideoCodecs(pc);

    const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: isVideo });
    await pc.setLocalDescription(offer);

    if ($("vcStatusText")) $("vcStatusText").textContent = "Calling...";
    await waitForInitialIce(pc, 450);

    const res = await apiCall({
      action: "initiateVoiceCall",
      callType,
      calleeKey: peer.userKey,
      calleeName: peer.displayName,
      calleeRole: peer.roleLabel,
      offerSdp: JSON.stringify(pc.localDescription),
      callerIce: gatheredIce
    });

    if (!res.ok) {
      cleanupVoiceCallResources(false);
      return alert(res.error || "Unable to place call.");
    }

    createdCallId = res.callId;
    VC_STATE.activeCallId = res.callId;
    if ($("vcStatusText")) $("vcStatusText").textContent = "🔊 Ringing...";
    if ($("vcVideoWaitStatus")) $("vcVideoWaitStatus").textContent = "🔊 Ringing on recipient's device...";
    startOutgoingRingbackTone();

    if (VC_STATE.ringTimeout) clearTimeout(VC_STATE.ringTimeout);
    VC_STATE.ringTimeout = setTimeout(() => {
      if (VC_STATE.activeCallId === createdCallId && (!VC_STATE.pc || VC_STATE.pc.connectionState !== "connected")) {
        const missedId = VC_STATE.activeCallId;
        cleanupVoiceCallResources(false);
        playCallStatusTone("ended");
        showLiveFlashToast("📵 No Answer", `${peer.displayName} did not pick up. You can call again anytime.`);
        apiCall({ action: "endVoiceCall", callId: missedId, status: "Missed" }).catch(() => {});
      }
    }, 45000);

    let remoteSet = false;
    let sigPollBusy = false;
    COMM_STATE.callPollTimer = setInterval(async () => {
      if (!VC_STATE.activeCallId || sigPollBusy) return;
      sigPollBusy = true;
      try {
        const pr = await apiCall({ action: "pollVoiceCallSignal", callId: VC_STATE.activeCallId });
        if (!pr || !pr.ok || !pr.call) return;
        const c = pr.call;
        if (c.status === "Rejected" || c.status === "Ended" || c.status === "Missed") {
          const decMsg = String(c.declineMessage || "").trim();
          cleanupVoiceCallResources(false);
          playCallStatusTone("ended");
          if (decMsg) {
            showLiveFlashToast(`💬 ${peer.displayName} Declined with Message`, `"${decMsg}"`);
          } else {
            showLiveFlashToast(c.status === "Rejected" ? "📵 Call Declined" : "📵 Call Ended", peer.displayName);
          }
          return;
        }
        if (c.status === "Answered" && c.answerSdp && !remoteSet) {
          remoteSet = true;
          if (VC_STATE.ringTimeout) { clearTimeout(VC_STATE.ringTimeout); VC_STATE.ringTimeout = null; }
          stopOutgoingRingbackTone();
          if ($("vcStatusText")) $("vcStatusText").textContent = "Connecting...";
          if ($("vcVideoWaitStatus")) $("vcVideoWaitStatus").textContent = "Connecting HD video...";
          await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(c.answerSdp)));
          if (isVideo) applySmoothVideoSenderParams(pc, VC_STATE.qualityMode, 0, 2);
        }
        if (remoteSet && c.calleeIce && c.calleeIce.length) {
          await applyRemoteIceList(pc, c.calleeIce);
        }
      } finally {
        sigPollBusy = false;
      }
    }, 850);
  } catch (err) {
    cleanupVoiceCallResources(false);
    alert("Could not start call: " + (err.message || "Camera/Microphone permission denied."));
  }
}

async function switchAudioCallToVideo() {
  const myAcc = STATE.dashData?.myCommAccess || {};
  const peerKey = VC_STATE.peerKey;
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === peerKey);
  if (!myAcc.canVideo) return alert("Video Call permission is not enabled for your portal by Admin.");
  if (peer && !peer.canVideo) return alert(`${peer.displayName} does not have Video Call permission enabled.`);
  if (!peerKey) return;
  const oldCallId = VC_STATE.activeCallId;
  cleanupVoiceCallResources(true);
  if (oldCallId) {
    await apiCall({ action: "endVoiceCall", callId: oldCallId, status: "Ended" }).catch(() => {});
  }
  await startOutgoingVideoCall(peerKey);
}

async function pollIncomingVoiceCallNow(allowPermSync = false) {
  if (!STATE.token || !STATE.user || VC_STATE.activeCallId || GC_STATE.activeRoomId) return;
  const myAcc = STATE.dashData?.myCommAccess || { canCall: false, canChat: false, canVideo: false };
  if (!allowPermSync && !myAcc.canCall && !myAcc.canChat && !myAcc.canVideo) return;
  try {
    const res = await apiCall({ action: "pollVoiceCallSignal" });
    if (!res || !res.ok) return;
    if (res.myCommAccess) syncLiveCommAccess(res.myCommAccess);
    if (res.commBadges) applyIncomingCommBadges(res.commBadges);
    if (res.incomingCall && res.incomingCall.callId) {
      handleIncomingVoiceCallOffer(res.incomingCall);
    } else if (res.incomingGroupCall && res.incomingGroupCall.roomId) {
      handleIncomingGroupCallInvite(res.incomingGroupCall);
    }
  } catch (e) {}
}

function handleIncomingVoiceCallOffer(callObj) {
  if (!callObj || !callObj.callId) return;
  if (VC_STATE.activeCallId === callObj.callId || VC_STATE.activeCallId || GC_STATE.activeRoomId) return;

  const isVideo = String(callObj.callType || "voice").toLowerCase() === "video";
  VC_STATE.activeCallId = callObj.callId;
  VC_STATE.callType = isVideo ? "video" : "voice";
  VC_STATE.role = "callee";
  VC_STATE.peerKey = callObj.callerKey || "";
  VC_STATE.pendingOffer = callObj;
  VC_STATE.pendingGroupInvite = null;
  VC_STATE.peerName = callObj.callerName || "Society Caller";
  VC_STATE.peerRole = `${callObj.callerRole || "Resident"}${callObj.callerFlat ? " • Flat " + callObj.callerFlat : ""}`;

  showVoiceCallModal({
    peerName: VC_STATE.peerName,
    peerRole: VC_STATE.peerRole,
    isIncoming: true,
    isVideo,
    isGroup: false
  });
  startMelodyRingtone();

  COMM_STATE.callPollTimer = setInterval(async () => {
    if (!VC_STATE.activeCallId) return;
    const pr = await apiCall({ action: "pollVoiceCallSignal", callId: VC_STATE.activeCallId });
    if (!pr || !pr.ok || !pr.call) return;
    if (pr.call.status === "Ended" || pr.call.status === "Missed" || pr.call.status === "Rejected") {
      cleanupVoiceCallResources(false);
      return;
    }
    if (VC_STATE.pc && pr.call.callerIce && pr.call.callerIce.length) {
      await applyRemoteIceList(VC_STATE.pc, pr.call.callerIce);
    }
  }, 1200);
}

function handleIncomingGroupCallInvite(inviteObj) {
  if (!inviteObj || !inviteObj.roomId) return;
  if (VC_STATE.activeCallId || GC_STATE.activeRoomId) return;
  if (VC_STATE.pendingGroupInvite && VC_STATE.pendingGroupInvite.roomId === inviteObj.roomId) return;

  const isVideo = inviteObj.callType === "video";
  VC_STATE.pendingGroupInvite = inviteObj;
  VC_STATE.pendingOffer = null;
  VC_STATE.callType = inviteObj.callType;
  VC_STATE.peerKey = inviteObj.hostKey || "";
  VC_STATE.peerName = inviteObj.hostName || "Society Host";

  showVoiceCallModal({
    peerName: `${inviteObj.hostName || "Host"} + ${Math.max(1, (inviteObj.participants || []).length - 1)} others`,
    peerRole: isVideo ? "Group Video Call" : "Audio Conference Call",
    isIncoming: true,
    isVideo,
    isGroup: true,
    participantCount: (inviteObj.participants || []).length
  });
  startMelodyRingtone();
}

async function acceptIncomingVoiceCall() {
  unlockCallAudioContext();
  stopMelodyRingtone();

  if (VC_STATE.pendingGroupInvite) {
    const inv = VC_STATE.pendingGroupInvite;
    VC_STATE.pendingGroupInvite = null;
    await joinGroupCallRoom(inv.roomId, inv.callType);
    return;
  }

  const offerObj = VC_STATE.pendingOffer;
  if (!offerObj || !offerObj.callId) return;
  const isVideo = VC_STATE.callType === "video";

  showVoiceCallModal({
    peerName: VC_STATE.peerName,
    peerRole: VC_STATE.peerRole,
    statusText: isVideo ? "Starting smooth HD video..." : "Connecting...",
    isIncoming: false,
    isVideo
  });

  try {
    const stream = await acquireSmoothCallMedia(isVideo, VC_STATE.facingMode, VC_STATE.qualityMode);
    VC_STATE.localStream = stream;
    if (isVideo) attachLocalVideoPreview(stream);

    const cid = offerObj.callId;
    const { pc, gatheredIce } = createVoicePeerConnection(() => cid);
    VC_STATE.pc = pc;
    stream.getTracks().forEach(t => pc.addTrack(t, stream));
    if (isVideo) preferLowLatencyVideoCodecs(pc);

    await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(offerObj.offerSdp)));
    await applyRemoteIceList(pc, offerObj.callerIce || []);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForInitialIce(pc, 900);

    const res = await apiCall({
      action: "answerVoiceCall",
      callId: cid,
      answerSdp: JSON.stringify(pc.localDescription),
      calleeIce: gatheredIce
    });

    if (!res.ok) {
      cleanupVoiceCallResources(false);
      return alert(res.error || "Could not answer call.");
    }
    if (isVideo) applySmoothVideoSenderParams(pc, VC_STATE.qualityMode, 0, 2);
    if (res.callerIce && res.callerIce.length) {
      await applyRemoteIceList(pc, res.callerIce);
    }
  } catch (err) {
    await apiCall({ action: "endVoiceCall", callId: offerObj.callId, status: "Ended" }).catch(() => {});
    cleanupVoiceCallResources(false);
    alert("Could not connect call: " + (err.message || "Camera/Microphone permission denied."));
  }
}

async function rejectIncomingVoiceCall() {
  stopMelodyRingtone();
  if (VC_STATE.pendingGroupInvite) {
    const rid = VC_STATE.pendingGroupInvite.roomId;
    VC_STATE.pendingGroupInvite = null;
    cleanupVoiceCallResources(false);
    await apiCall({ action: "respondGroupCall", roomId: rid, status: "Declined" }).catch(() => {});
    return;
  }
  const cid = VC_STATE.activeCallId;
  cleanupVoiceCallResources(false);
  if (cid) {
    await apiCall({ action: "endVoiceCall", callId: cid, status: "Rejected" }).catch(() => {});
  }
}

let CI_SLIDE_BOUND = false;
let CI_SLIDE_LOCKED = false;

function initIncomingCallSlideGesture() {
  const knob = $("ciAnswerBtn");
  const track = $("ciSlideTrack");
  if (!knob || !track || CI_SLIDE_BOUND) return;
  CI_SLIDE_BOUND = true;

  const MAX_UP = 86;       // Max upward drag distance (px)
  const TRIGGER_UP = 56;   // Threshold to answer call (px)
  let dragging = false;
  let activePointerId = null;
  let startY = 0;
  let currentDy = 0;

  const setHint = txt => {
    const h = $("ciAnswerHint");
    if (h) h.textContent = txt;
  };
  const getDefaultHint = () => $("ciAnswerHint")?.dataset?.defaultHint || "⬆️ Slide Up to Answer";

  const onStart = (clientY, pointerId = null) => {
    if (CI_SLIDE_LOCKED) return;
    dragging = true;
    activePointerId = pointerId;
    startY = clientY;
    currentDy = 0;
    knob.classList.remove("ci-nudge");
    track.classList.add("is-dragging");
    track.classList.remove("is-ready");
  };

  const onMove = (clientY) => {
    if (!dragging) return;
    const rawDy = clientY - startY; // Negative when dragging upward
    currentDy = Math.max(-MAX_UP, Math.min(0, rawDy));
    knob.style.transform = `translateY(${currentDy}px)`;
    const ready = currentDy <= -TRIGGER_UP;
    track.classList.toggle("is-ready", ready);
    if (ready) {
      const isVid = VC_STATE.callType === "video";
      setHint(VC_STATE.pendingGroupInvite ? "✅ Release to Join Conference" : (isVid ? "✅ Release to Accept Video" : "✅ Release to Answer"));
    } else {
      setHint(getDefaultHint());
    }
  };

  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    activePointerId = null;
    const didTrigger = currentDy <= -TRIGGER_UP;
    const wasTapOnly = Math.abs(currentDy) < 14;
    track.classList.remove("is-dragging", "is-ready");

    if (didTrigger) {
      CI_SLIDE_LOCKED = true;
      knob.style.transform = `translateY(-${MAX_UP}px)`;
      setTimeout(() => {
        CI_SLIDE_LOCKED = false;
        knob.style.transform = "translateY(0px)";
      }, 650);
      acceptIncomingVoiceCall();
      return;
    }

    knob.style.transform = "translateY(0px)";
    if (wasTapOnly) {
      setHint("⬆️ Slide Up the Green Button to Answer");
      knob.classList.remove("ci-nudge");
      void knob.offsetWidth;
      knob.classList.add("ci-nudge");
      setTimeout(() => {
        knob.classList.remove("ci-nudge");
        setHint(getDefaultHint());
      }, 950);
    } else {
      setHint(getDefaultHint());
    }
  };

  if (window.PointerEvent) {
    knob.addEventListener("pointerdown", ev => {
      if (ev.button !== undefined && ev.button !== 0) return;
      ev.preventDefault();
      try { knob.setPointerCapture(ev.pointerId); } catch (e) {}
      onStart(ev.clientY, ev.pointerId);
    });
    knob.addEventListener("pointermove", ev => {
      if (!dragging || (activePointerId !== null && ev.pointerId !== activePointerId)) return;
      ev.preventDefault();
      onMove(ev.clientY);
    });
    knob.addEventListener("pointerup", ev => {
      if (!dragging || (activePointerId !== null && ev.pointerId !== activePointerId)) return;
      try { knob.releasePointerCapture(ev.pointerId); } catch (e) {}
      onEnd();
    });
    knob.addEventListener("pointercancel", () => onEnd());
  } else {
    knob.addEventListener("touchstart", ev => {
      if (!ev.touches || !ev.touches.length) return;
      ev.preventDefault();
      onStart(ev.touches[0].clientY);
    }, { passive: false });
    knob.addEventListener("touchmove", ev => {
      if (!dragging || !ev.touches || !ev.touches.length) return;
      ev.preventDefault();
      onMove(ev.touches[0].clientY);
    }, { passive: false });
    knob.addEventListener("touchend", () => onEnd());
    knob.addEventListener("touchcancel", () => onEnd());
  }
}

function openDeclineWithMessageSheet() {
  $("ciQuickMsgSheet")?.classList.remove("hidden");
  setTimeout(() => $("ciCustomDeclineInput")?.focus(), 120);
}

function closeDeclineWithMessageSheet() {
  $("ciQuickMsgSheet")?.classList.add("hidden");
}

function submitCustomDeclineMessage(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  const txt = ($("ciCustomDeclineInput")?.value || "").trim();
  if (!txt) {
    $("ciCustomDeclineInput")?.focus();
    return;
  }
  sendDeclineWithMessage(txt);
}

async function sendDeclineWithMessage(msgText) {
  const cleanMsg = String(msgText || "").trim().slice(0, 220);
  if (!cleanMsg) return;

  const peerKey = VC_STATE.peerKey || VC_STATE.pendingOffer?.callerKey || "";
  const peerName = VC_STATE.peerName || VC_STATE.pendingOffer?.callerName || "Caller";
  const cid = VC_STATE.activeCallId;
  const grpInv = VC_STATE.pendingGroupInvite;

  stopMelodyRingtone();
  $("ciQuickMsgSheet")?.classList.add("hidden");
  if ($("ciCustomDeclineInput")) $("ciCustomDeclineInput").value = "";
  VC_STATE.pendingGroupInvite = null;
  cleanupVoiceCallResources(false);
  playCallStatusTone("ended");

  showLiveFlashToast(`💬 Declined & Sent to ${peerName}`, cleanMsg);

  // 1. Immediately reject the call and attach declineMessage so caller sees it live
  if (grpInv && grpInv.roomId) {
    apiCall({ action: "respondGroupCall", roomId: grpInv.roomId, status: "Declined" }).catch(() => {});
  } else if (cid) {
    apiCall({ action: "endVoiceCall", callId: cid, status: "Rejected", declineMessage: cleanMsg }).catch(() => {});
  }

  // 2. Also send as an encrypted Dixit Connect chat message so it stays in their chat thread!
  try {
    const myAcc = STATE.dashData?.myCommAccess || {};
    if (myAcc.canChat && peerKey) {
      const peer = (STATE.dashData?.commDirectory || []).find(
        u => String(u.userKey || "").toLowerCase() === String(peerKey).toLowerCase()
      );
      if (peer && peer.publicKeyJwk) {
        await ensureMyE2eeKeyPair();
        const myKey = STATE.dashData?.myCommKey || "";
        const threadKey = [myKey.toLowerCase(), peer.userKey.toLowerCase()].sort().join("<->");
        const chatBody = `📵 [Call Declined] ${cleanMsg}`;
        const cipherPayload = await encryptChatPlaintext(chatBody, peer.publicKeyJwk, threadKey);
        const res = await apiCall({
          action: "sendSecureChatMessage",
          recipientKey: peer.userKey,
          recipientName: peer.displayName,
          recipientRole: peer.roleLabel,
          cipherPayload,
          senderPubKeyJwk: COMM_STATE.myPubJwkStr,
          recipientPubKeyJwk: peer.publicKeyJwk,
          recipientFingerprint: peer.fingerprint || ""
        });
        if (res && res.ok && res.msgId) {
          COMM_STATE.localSentPlaintext[res.msgId] = chatBody;
          COMM_STATE.decryptedTextCache[res.msgId] = chatBody;
        }
      }
    }
  } catch (e) {}
}

async function declineCallWithQuickReply() {
  openDeclineWithMessageSheet();
}

function hangupActiveVoiceCall() {
  const cid = VC_STATE.activeCallId;
  cleanupVoiceCallResources(false);
  playCallStatusTone("ended");
  if (cid) {
    apiCall({ action: "endVoiceCall", callId: cid, status: "Ended" }).catch(() => {});
  }
}

function toggleVoiceCallMute() {
  if (!VC_STATE.localStream) return;
  VC_STATE.muted = !VC_STATE.muted;
  VC_STATE.localStream.getAudioTracks().forEach(t => { t.enabled = !VC_STATE.muted; });
  const aBtn = $("vcMuteBtn");
  if (aBtn) {
    aBtn.classList.toggle("active", VC_STATE.muted);
    aBtn.innerHTML = VC_STATE.muted
      ? `<span class="dock-ico">🔇</span><span class="dock-lbl">Unmute</span>`
      : `<span class="dock-ico">🎤</span><span class="dock-lbl">Mute</span>`;
  }
  const vBtn = $("vcVidMuteBtn");
  if (vBtn) {
    vBtn.classList.toggle("active", VC_STATE.muted);
    vBtn.innerHTML = VC_STATE.muted ? `🔇<span>Unmute</span>` : `🎤<span>Mute</span>`;
  }
}

function toggleVideoCallCamera() {
  if (!VC_STATE.localStream || VC_STATE.callType !== "video") return;
  VC_STATE.cameraOff = !VC_STATE.cameraOff;
  if (VC_STATE.cameraOff && VC_STATE.torchOn) {
    applyTrackTorchState(VC_STATE.localStream, false).catch(() => {});
    VC_STATE.torchOn = false;
  }
  VC_STATE.localStream.getVideoTracks().forEach(t => { t.enabled = !VC_STATE.cameraOff; });
  const btn = $("vcCamBtn");
  if (btn) {
    btn.classList.toggle("active", VC_STATE.cameraOff);
    btn.innerHTML = VC_STATE.cameraOff ? `🚫<span>Cam Off</span>` : `📷<span>Cam On</span>`;
  }
  const locVid = $("localCallVideo");
  if (locVid) locVid.style.opacity = VC_STATE.cameraOff ? "0.25" : "1";
  updateVideoTorchButtonUI(false);
}

async function acquireFlippedCameraTrack(localStream, prevFacing, nextFacing, qualityMode = "auto") {
  const oldTracks = localStream ? localStream.getVideoTracks() : [];
  const prevDeviceId = oldTracks[0]?.getSettings?.()?.deviceId || "";
  const dim = qualityMode === "hd" ? { w: 960, h: 540 } : (qualityMode === "lite" ? { w: 480, h: 360 } : { w: 640, h: 480 });

  // CRITICAL FOR ANDROID / SAMSUNG CAMERA2 HAL:
  // Stop & release the currently active camera BEFORE opening the opposite camera,
  // otherwise Android throws "NotReadableError: Could not start video source"!
  oldTracks.forEach(t => {
    try { t.stop(); } catch (e) {}
    try { localStream.removeTrack(t); } catch (e) {}
  });
  await new Promise(r => setTimeout(r, 120));

  const tryOpen = async (videoConstraints) => {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraints });
    const tr = s.getVideoTracks()[0];
    if (!tr) throw new Error("No video track returned");
    if ("contentHint" in tr) { try { tr.contentHint = "motion"; } catch (e) {} }
    return tr;
  };

  let lastErr = null;

  // Tier 1: Soft facingMode constraint
  try {
    return await tryOpen({ facingMode: { ideal: nextFacing }, width: { ideal: dim.w }, height: { ideal: dim.h }, frameRate: { ideal: 30 } });
  } catch (e1) {
    lastErr = e1;
  }

  // Tier 2: Enumerate physical cameras & select by label or distinct deviceId
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const cams = devs.filter(d => d.kind === "videoinput");
      if (cams.length > 0) {
        const wantBack = nextFacing === "environment";
        const rx = wantBack ? /back|rear|environment|world|outer/i : /front|user|selfie|inner/i;
        let target = cams.find(c => rx.test(String(c.label || "")) && (!prevDeviceId || c.deviceId !== prevDeviceId));
        if (!target && prevDeviceId) {
          target = cams.find(c => c.deviceId && c.deviceId !== prevDeviceId);
        }
        if (!target && cams.length > 1) {
          target = wantBack ? cams[cams.length - 1] : cams[0];
        }
        if (target && target.deviceId) {
          return await tryOpen({ deviceId: { exact: target.deviceId }, width: { ideal: dim.w }, height: { ideal: dim.h } });
        }
      }
    }
  } catch (e2) {
    lastErr = e2;
  }

  // Tier 3: Minimal facingMode constraint
  try {
    return await tryOpen({ facingMode: nextFacing });
  } catch (e3) {
    lastErr = e3;
  }

  // Rollback: Re-open previous camera so the active video call never goes black!
  try {
    const restoreTrack = prevDeviceId
      ? await tryOpen({ deviceId: { exact: prevDeviceId } })
      : await tryOpen({ facingMode: prevFacing });
    return { restoredTrack: restoreTrack, error: lastErr };
  } catch (e4) {
    try {
      const anyTrack = await tryOpen(true);
      return { restoredTrack: anyTrack, error: lastErr };
    } catch (e5) {
      throw lastErr || e5;
    }
  }
}

async function applyTrackTorchState(stream, enableTorch) {
  const track = stream?.getVideoTracks?.()[0];
  if (!track || track.readyState !== "live") {
    return { ok: false, error: "Rear camera stream is not active." };
  }
  if (typeof track.applyConstraints !== "function") {
    return { ok: false, unsupported: true, error: "Torch control is not supported by this browser." };
  }
  try {
    const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : null;
    if (caps && Object.prototype.hasOwnProperty.call(caps, "torch") && caps.torch === false) {
      return { ok: false, unsupported: true, error: "This camera lens does not report a torch flash." };
    }
  } catch (e) {}

  try {
    await track.applyConstraints({ advanced: [{ torch: Boolean(enableTorch) }] });
    return { ok: true };
  } catch (e1) {
    try {
      await track.applyConstraints({ torch: Boolean(enableTorch) });
      return { ok: true };
    } catch (e2) {
      return {
        ok: false,
        unsupported: true,
        error: e2?.message || e1?.message || "Torch light is not supported on this browser/device."
      };
    }
  }
}

function updateVideoTorchButtonUI(isGroup = false) {
  if (isGroup) {
    const btn = $("cgTorchBtn");
    if (!btn) return;
    const show = GC_STATE.callType === "video" && GC_STATE.facingMode === "environment" && !GC_STATE.cameraOff;
    btn.classList.toggle("hidden", !show);
    btn.classList.toggle("torch-on", show && Boolean(GC_STATE.torchOn));
    btn.innerHTML = GC_STATE.torchOn
      ? `<span class="dock-ico">🔦</span><span class="dock-lbl">Torch On</span>`
      : `<span class="dock-ico">🔦</span><span class="dock-lbl">Torch</span>`;
    return;
  }
  const btn = $("vcTorchBtn");
  if (!btn) return;
  const show = VC_STATE.callType === "video" && VC_STATE.facingMode === "environment" && !VC_STATE.cameraOff;
  btn.classList.toggle("hidden", !show);
  btn.classList.toggle("torch-on", show && Boolean(VC_STATE.torchOn));
  btn.innerHTML = VC_STATE.torchOn ? `🔦<span>Torch On</span>` : `🔦<span>Torch</span>`;
}

async function toggleVideoCallTorch() {
  if (!VC_STATE.localStream || VC_STATE.callType !== "video" || VC_STATE.facingMode !== "environment") return;
  if (VC_STATE.cameraOff) return;
  const next = !VC_STATE.torchOn;
  const res = await applyTrackTorchState(VC_STATE.localStream, next);
  if (res.ok) {
    VC_STATE.torchOn = next;
    updateVideoTorchButtonUI(false);
    showLiveFlashToast(next ? "🔦 Back Torch ON" : "🔦 Back Torch OFF", next ? "Rear camera flash light turned on" : "Rear camera flash light turned off");
  } else {
    VC_STATE.torchOn = false;
    updateVideoTorchButtonUI(false);
    alert("Could not turn on torch light: " + (res.error || "Not supported on this device/browser (supported on Android Chrome & Dixit Society Android App)."));
  }
}

async function toggleGroupCallTorch() {
  if (!GC_STATE.localStream || GC_STATE.callType !== "video" || GC_STATE.facingMode !== "environment") return;
  if (GC_STATE.cameraOff) return;
  const next = !GC_STATE.torchOn;
  const res = await applyTrackTorchState(GC_STATE.localStream, next);
  if (res.ok) {
    GC_STATE.torchOn = next;
    updateVideoTorchButtonUI(true);
    showLiveFlashToast(next ? "🔦 Back Torch ON" : "🔦 Back Torch OFF", next ? "Rear camera flash light turned on" : "Rear camera flash light turned off");
  } else {
    GC_STATE.torchOn = false;
    updateVideoTorchButtonUI(true);
    alert("Could not turn on torch light: " + (res.error || "Not supported on this device/browser."));
  }
}

async function flipVideoCallCamera() {
  if (!VC_STATE.pc || !VC_STATE.localStream || VC_STATE.callType !== "video") return;
  if (VC_STATE.flipInFlight) return;
  VC_STATE.flipInFlight = true;
  const prevFacing = VC_STATE.facingMode || "user";
  const nextFacing = prevFacing === "user" ? "environment" : "user";
  try {
    if (VC_STATE.torchOn) {
      await applyTrackTorchState(VC_STATE.localStream, false).catch(() => {});
      VC_STATE.torchOn = false;
    }
    const result = await acquireFlippedCameraTrack(VC_STATE.localStream, prevFacing, nextFacing, VC_STATE.qualityMode);
    const isRollback = Boolean(result && result.restoredTrack);
    const trackToUse = isRollback ? result.restoredTrack : result;
    if (!trackToUse) return;

    const sender = VC_STATE.pc.getSenders().find(s => (s.track && s.track.kind === "video") || (!s.track && s.dtmf === null));
    if (sender) await sender.replaceTrack(trackToUse);

    VC_STATE.localStream.addTrack(trackToUse);
    if (!isRollback) {
      VC_STATE.facingMode = nextFacing;
    }
    VC_STATE.cameraOff = false;
    VC_STATE.torchOn = false;
    if ($("vcCamBtn")) { $("vcCamBtn").classList.remove("active"); $("vcCamBtn").innerHTML = `📷<span>Cam On</span>`; }
    updateVideoTorchButtonUI(false);
    attachLocalVideoPreview(VC_STATE.localStream);
    await applySmoothVideoSenderParams(VC_STATE.pc, VC_STATE.qualityMode, VC_STATE.adaptiveLevel, 2);

    if (isRollback) {
      alert("Only one usable camera was detected on this device.");
    } else {
      showLiveFlashToast(
        nextFacing === "environment" ? "📷 Back Camera Active" : "🤳 Front Camera Active",
        nextFacing === "environment" ? "Switched to rear camera • Tap 🔦 Torch for flash light" : "Switched to front selfie camera"
      );
    }
  } catch (err) {
    alert("Could not switch camera: " + (err.message || "Camera busy or unavailable."));
  } finally {
    VC_STATE.flipInFlight = false;
  }
}

async function changeVideoCallQuality(mode) {
  VC_STATE.qualityMode = ["auto", "hd", "lite"].includes(mode) ? mode : "auto";
  VC_STATE.adaptiveLevel = 0;
  if (VC_STATE.pc && VC_STATE.callType === "video") {
    const vt = VC_STATE.localStream?.getVideoTracks?.()[0];
    if (vt && typeof vt.applyConstraints === "function") {
      try { await vt.applyConstraints(getSmoothVideoConstraints(VC_STATE.facingMode, VC_STATE.qualityMode)); } catch (e) {}
      if (VC_STATE.torchOn && VC_STATE.facingMode === "environment") { applyTrackTorchState(VC_STATE.localStream, true).catch(() => {}); }
    }
    await applySmoothVideoSenderParams(VC_STATE.pc, VC_STATE.qualityMode, 0, 2);
  }
}

/* ==================== GROUP VIDEO CALL & AUDIO CONFERENCE MANAGER ==================== */

function openGroupCallPicker(mode = "new") {
  GC_STATE.pickerMode = mode === "add" ? "add" : "new";
  GC_STATE.selectedKeys = new Set();
  if ($("gcpSearchInput")) $("gcpSearchInput").value = "";

  const isAdding = GC_STATE.pickerMode === "add";
  const myAcc = STATE.dashData?.myCommAccess || {};
  if ($("gcpModalTitle")) {
    $("gcpModalTitle").textContent = isAdding ? "👤+ Add Members to Conference" : "👥 Start Group / Conference Call";
  }
  if ($("gcpModalSub")) {
    $("gcpModalSub").textContent = isAdding
      ? "Select additional members to ring and join this call (up to 6 total)"
      : "Select up to 5 authorized members for an encrypted Audio Conference or Group Video Call";
  }

  const btns = $("gcpActionBtns");
  if (btns) {
    if (isAdding) {
      btns.innerHTML = `<button id="gcpSubmitAddBtn" type="button" class="btn btn-success" onclick="confirmAddMembersToCall()">➕ Add Selected to Call</button>`;
    } else {
      btns.innerHTML = `
        ${myAcc.canCall ? `<button type="button" class="btn btn-success" onclick="confirmStartNewGroupCall('voice')">📞 Audio Conference</button>` : ""}
        ${myAcc.canVideo ? `<button type="button" class="btn" style="background:#4338ca;color:#fff;" onclick="confirmStartNewGroupCall('video')">📹 Group Video Call</button>` : ""}`;
    }
  }

  renderGroupCallPickerList();
  $("groupCallPickerModal")?.classList.remove("hidden");
}

function closeGroupCallPicker() {
  $("groupCallPickerModal")?.classList.add("hidden");
}

function toggleGroupPickerUser(userKey, checked) {
  if (checked) {
    if (GC_STATE.selectedKeys.size >= 5) {
      alert("Up to 5 invitees (6 total participants) are supported for smooth conference calling.");
      renderGroupCallPickerList();
      return;
    }
    GC_STATE.selectedKeys.add(userKey);
  } else {
    GC_STATE.selectedKeys.delete(userKey);
  }
  if ($("gcpSelectedCount")) $("gcpSelectedCount").textContent = `Selected: ${GC_STATE.selectedKeys.size} / 5`;
}

function renderGroupCallPickerList() {
  const box = $("gcpMemberList");
  if (!box) return;
  const q = ($("gcpSearchInput")?.value || "").trim().toLowerCase();
  const dir = (STATE.dashData?.commDirectory || []).filter(u => !u.isSelf && u.canCall);

  const alreadyIn = new Set();
  if (GC_STATE.pickerMode === "add") {
    if (VC_STATE.peerKey) alreadyIn.add(VC_STATE.peerKey.toLowerCase());
    (GC_STATE.participants || []).forEach(pt => {
      if (pt.status === "Joined" || pt.status === "Ringing") alreadyIn.add(String(pt.userKey || "").toLowerCase());
    });
  }

  const needVideo = GC_STATE.pickerMode === "add" && (GC_STATE.activeRoomId ? GC_STATE.callType === "video" : VC_STATE.callType === "video");
  const list = dir.filter(u => {
    if (alreadyIn.has(u.userKey.toLowerCase())) return false;
    if (needVideo && !u.canVideo) return false;
    if (q) {
      const hay = `${u.displayName} ${u.roleLabel} ${u.flatNo}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if ($("gcpSelectedCount")) $("gcpSelectedCount").textContent = `Selected: ${GC_STATE.selectedKeys.size} / 5`;
  box.innerHTML = list.length ? list.map(u => {
    const av = getAvatarMeta(u.displayName);
    const chk = GC_STATE.selectedKeys.has(u.userKey);
    return `
      <label class="gcp-row">
        <input type="checkbox" ${chk ? "checked" : ""} onchange="toggleGroupPickerUser('${esc(u.userKey)}', this.checked)" />
        <div class="dc-avatar" style="width:36px;height:36px;font-size:0.78rem;background:${av.bg};">${esc(av.initials)}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:800;font-size:0.86rem;color:#0f172a;">${esc(u.displayName)}</div>
          <div style="font-size:0.73rem;color:#64748b;">${esc(u.roleLabel)}${u.flatNo ? ` • Flat ${esc(u.flatNo)}` : ""} ${u.canVideo ? "• 📹 Video Ready" : "• 📞 Audio"}</div>
        </div>
      </label>`;
  }).join("") : `<p class="muted-text" style="text-align:center;padding:1.5rem;">No additional authorized contacts available.</p>`;
}

async function confirmStartNewGroupCall(callType) {
  unlockCallAudioContext();
  const keys = [...GC_STATE.selectedKeys];
  if (!keys.length) return alert("Select at least 1 member to start a group / conference call.");
  const dir = STATE.dashData?.commDirectory || [];
  const invitees = keys.map(k => {
    const u = dir.find(x => x.userKey === k);
    return u ? { userKey: u.userKey, name: u.displayName, role: u.roleLabel, flatNo: u.flatNo } : null;
  }).filter(Boolean);

  closeGroupCallPicker();
  await startNewGroupCallRoom(callType, invitees);
}

async function confirmAddMembersToCall() {
  const keys = [...GC_STATE.selectedKeys];
  if (!keys.length) return alert("Select at least 1 member to add.");
  const dir = STATE.dashData?.commDirectory || [];
  const invitees = keys.map(k => {
    const u = dir.find(x => x.userKey === k);
    return u ? { userKey: u.userKey, name: u.displayName, role: u.roleLabel, flatNo: u.flatNo } : null;
  }).filter(Boolean);
  closeGroupCallPicker();

  if (GC_STATE.activeRoomId) {
    const res = await apiCall({ action: "inviteToGroupCall", roomId: GC_STATE.activeRoomId, invitees });
    if (!res.ok) alert(res.error || "Could not add members.");
    else {
      GC_STATE.participants = res.participants || GC_STATE.participants;
      renderGroupCallTiles();
    }
    return;
  }

  const callType = VC_STATE.callType || "voice";
  const curPeerKey = VC_STATE.peerKey;
  const curPeer = dir.find(x => x.userKey === curPeerKey);
  const allInv = curPeer
    ? [{ userKey: curPeer.userKey, name: curPeer.displayName, role: curPeer.roleLabel, flatNo: curPeer.flatNo }, ...invitees]
    : invitees;
  const oldCallId = VC_STATE.activeCallId;
  cleanupVoiceCallResources(true);
  if (oldCallId) {
    await apiCall({ action: "endVoiceCall", callId: oldCallId, status: "Ended" }).catch(() => {});
  }
  await startNewGroupCallRoom(callType, allInv);
}

async function startNewGroupCallRoom(callType, invitees) {
  const isVideo = callType === "video";
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return alert("Camera/Microphone WebRTC requires HTTPS or the Dixit Society Android App (v1.6.0).");
  }
  try {
    const stream = await acquireSmoothCallMedia(isVideo, "user", isVideo ? "lite" : "auto");
    GC_STATE.localStream = stream;
    GC_STATE.callType = callType;
    GC_STATE.muted = false;
    GC_STATE.cameraOff = false;
    GC_STATE.facingMode = "user";
    GC_STATE.peers = {};
    GC_STATE.seenSignalIds = [];

    const res = await apiCall({ action: "createGroupCallRoom", callType, invitees });
    if (!res || !res.ok || !res.room) {
      stream.getTracks().forEach(t => t.stop());
      GC_STATE.localStream = null;
      return alert(res?.error || "Could not create group conference room.");
    }

    GC_STATE.activeRoomId = res.room.roomId;
    GC_STATE.participants = res.room.participants || [];
    openGroupCallStageUI();
    startOutgoingRingbackTone();
    startGroupRoomPolling();
  } catch (err) {
    cleanupGroupCallResources();
    alert("Could not start group call: " + (err.message || "Camera/Mic permission denied."));
  }
}

async function joinGroupCallRoom(roomId, callType) {
  const isVideo = callType === "video";
  try {
    const stream = await acquireSmoothCallMedia(isVideo, "user", isVideo ? "lite" : "auto");
    GC_STATE.localStream = stream;
    GC_STATE.callType = callType;
    GC_STATE.muted = false;
    GC_STATE.cameraOff = false;
    GC_STATE.facingMode = "user";
    GC_STATE.peers = {};
    GC_STATE.seenSignalIds = [];

    const res = await apiCall({ action: "respondGroupCall", roomId, status: "Joined" });
    if (!res || !res.ok || !res.room) {
      stream.getTracks().forEach(t => t.stop());
      GC_STATE.localStream = null;
      return alert(res?.error || "Could not join group call.");
    }

    GC_STATE.activeRoomId = roomId;
    GC_STATE.participants = res.room.participants || [];
    openGroupCallStageUI();
    playCallStatusTone("connected");
    startGroupRoomPolling();
  } catch (err) {
    cleanupGroupCallResources();
    alert("Could not join group call: " + (err.message || "Camera/Mic permission denied."));
  }
}

function openGroupCallStageUI() {
  const isVideo = GC_STATE.callType === "video";
  $("cgFlipBtn")?.classList.toggle("hidden", !isVideo);
  $("cgCamBtn")?.classList.toggle("hidden", !isVideo);
  if ($("cgCamBtn")) { $("cgCamBtn").classList.remove("active"); $("cgCamBtn").innerHTML = `<span class="dock-ico">📷</span><span class="dock-lbl">Cam On</span>`; }
  if ($("cgMuteBtn")) { $("cgMuteBtn").classList.remove("active"); $("cgMuteBtn").innerHTML = `<span class="dock-ico">🎤</span><span class="dock-lbl">Mute</span>`; }

  setActiveCallScreen("group");
  applyAudioSpeakerMode(true);
  renderGroupCallTiles();

  if (GC_STATE.timerInt) clearInterval(GC_STATE.timerInt);
  GC_STATE.seconds = 0;
  GC_STATE.timerInt = setInterval(() => {
    GC_STATE.seconds++;
    const mm = String(Math.floor(GC_STATE.seconds / 60)).padStart(2, "0");
    const ss = String(GC_STATE.seconds % 60).padStart(2, "0");
    if ($("cgTimerChip")) $("cgTimerChip").textContent = `${mm}:${ss}`;
  }, 1000);
}

function renderGroupCallTiles() {
  const grid = $("cgTileGrid");
  if (!grid) return;
  const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();
  const isVideo = GC_STATE.callType === "video";
  const activeParts = (GC_STATE.participants || []).filter(p => p.status === "Joined" || p.status === "Ringing");
  const cnt = Math.max(1, Math.min(6, activeParts.length));

  grid.className = `cg-grid count-${cnt}`;
  if ($("cgSubtitleChip")) {
    const joinedCnt = activeParts.filter(p => p.status === "Joined").length;
    $("cgSubtitleChip").textContent = `${isVideo ? "📹 Group Video" : "📞 Audio Conference"} (${joinedCnt}/${activeParts.length})`;
  }

  if (activeParts.filter(p => p.status === "Joined").length >= 2) {
    stopOutgoingRingbackTone();
  }

  const wantedIds = new Set();
  activeParts.forEach(pt => {
    const kLow = String(pt.userKey || "").toLowerCase();
    const tileId = `cg_tile_${kLow.replace(/[^a-z0-9]/g, "_")}`;
    wantedIds.add(tileId);
    const isMe = kLow === myKeyLow;
    const av = getAvatarMeta(pt.name || "User");
    let tile = document.getElementById(tileId);

    if (!tile) {
      tile = document.createElement("div");
      tile.id = tileId;
      tile.className = "cg-tile";
      tile.innerHTML = `
        ${isVideo ? `<video class="${isMe ? "mirrored" : ""}" autoplay playsinline ${isMe ? "muted" : ""}></video>` : ""}
        <div class="cg-tile-avatar" style="background:${av.bg};">${esc(av.initials)}</div>
        <div class="cg-tile-status"></div>
        <div class="cg-tile-label">
          <span class="cg-tile-name">${esc(isMe ? `${pt.name} (You)` : pt.name)}</span>
        </div>`;
      grid.appendChild(tile);
    }

    const stEl = tile.querySelector(".cg-tile-status");
    const avEl = tile.querySelector(".cg-tile-avatar");
    const vidEl = tile.querySelector("video");

    if (stEl) {
      stEl.textContent = pt.status === "Ringing" ? "🔔 Ringing..." : (isMe ? (GC_STATE.muted ? "🔇 Muted" : "🟢 Connected") : "🟢 Connected");
    }

    if (isVideo && vidEl) {
      const targetStream = isMe ? GC_STATE.localStream : GC_STATE.peers[kLow]?.remoteStream;
      const hasVid = Boolean(targetStream && targetStream.getVideoTracks().length && (!isMe || !GC_STATE.cameraOff));
      if (targetStream && vidEl.srcObject !== targetStream) {
        vidEl.srcObject = targetStream;
        vidEl.play().catch(() => {});
      }
      vidEl.style.display = hasVid ? "block" : "none";
      if (avEl) avEl.style.display = hasVid ? "none" : "flex";
      if (stEl) stEl.style.display = hasVid ? "none" : "block";
    }
  });

  [...grid.children].forEach(ch => {
    if (!wantedIds.has(ch.id)) ch.remove();
  });
}

function getOrCreateGroupPeer(peerKey) {
  const kLow = String(peerKey || "").toLowerCase();
  if (GC_STATE.peers[kLow]) return GC_STATE.peers[kLow];

  const pc = new RTCPeerConnection(getWebRtcConfig());
  const remoteStream = new MediaStream();
  const peerState = { pc, peerKey, remoteStream, addedIce: new Set(), offerSent: false, audioEl: null };
  GC_STATE.peers[kLow] = peerState;

  if (GC_STATE.localStream) {
    GC_STATE.localStream.getTracks().forEach(t => pc.addTrack(t, GC_STATE.localStream));
  }
  if (GC_STATE.callType === "video") {
    preferLowLatencyVideoCodecs(pc);
  }

  pc.ontrack = ev => {
    if (ev.track && !remoteStream.getTracks().some(t => t.id === ev.track.id)) {
      remoteStream.addTrack(ev.track);
    }
    if (GC_STATE.callType !== "video") {
      if (!peerState.audioEl) {
        const a = document.createElement("audio");
        a.autoplay = true;
        a.playsInline = true;
        $("groupAudioSink")?.appendChild(a);
        peerState.audioEl = a;
      }
      if (peerState.audioEl.srcObject !== remoteStream) {
        peerState.audioEl.srcObject = remoteStream;
        peerState.audioEl.play().catch(() => {});
      }
    }
    renderGroupCallTiles();
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected" && GC_STATE.callType === "video") {
      const joinedCnt = (GC_STATE.participants || []).filter(p => p.status === "Joined").length;
      applySmoothVideoSenderParams(pc, "auto", 0, Math.max(2, joinedCnt));
    }
  };

  let iceTimer = null;
  const iceBatch = [];
  pc.onicecandidate = ev => {
    if (!ev.candidate || !GC_STATE.activeRoomId) return;
    iceBatch.push(ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate);
    clearTimeout(iceTimer);
    iceTimer = setTimeout(() => {
      const toSend = iceBatch.splice(0, iceBatch.length);
      if (toSend.length && GC_STATE.activeRoomId) {
        apiCall({
          action: "pushGroupCallSignal",
          roomId: GC_STATE.activeRoomId,
          toKey: peerKey,
          kind: "ice",
          payload: JSON.stringify(toSend)
        }).catch(() => {});
      }
    }, 280);
  };

  return peerState;
}

function startGroupRoomPolling() {
  if (GC_STATE.pollTimer) clearInterval(GC_STATE.pollTimer);
  const tick = async () => {
    if (!GC_STATE.activeRoomId) return;
    const res = await apiCall({
      action: "pollGroupCallRoom",
      roomId: GC_STATE.activeRoomId,
      seenIds: GC_STATE.seenSignalIds.slice(-120)
    });
    if (!res || !res.ok || !res.room) return;
    if (res.room.status === "Ended") {
      cleanupGroupCallResources();
      return;
    }

    GC_STATE.participants = res.room.participants || [];
    const myKeyLow = String(STATE.dashData?.myCommKey || "").toLowerCase();

    const joinedPeers = GC_STATE.participants.filter(p => p.status === "Joined" && String(p.userKey || "").toLowerCase() !== myKeyLow);
    for (const jp of joinedPeers) {
      const pLow = String(jp.userKey || "").toLowerCase();
      if (myKeyLow < pLow) {
        const ps = getOrCreateGroupPeer(jp.userKey);
        if (!ps.offerSent) {
          ps.offerSent = true;
          try {
            const offer = await ps.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: GC_STATE.callType === "video" });
            await ps.pc.setLocalDescription(offer);
            await apiCall({
              action: "pushGroupCallSignal",
              roomId: GC_STATE.activeRoomId,
              toKey: jp.userKey,
              kind: "offer",
              payload: JSON.stringify(ps.pc.localDescription)
            });
          } catch (e) {}
        }
      }
    }

    for (const sig of (res.signals || [])) {
      GC_STATE.seenSignalIds.push(sig.signalId);
      const ps = getOrCreateGroupPeer(sig.fromKey);
      try {
        if (sig.kind === "offer") {
          await ps.pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(sig.payload)));
          const ans = await ps.pc.createAnswer();
          await ps.pc.setLocalDescription(ans);
          await apiCall({
            action: "pushGroupCallSignal",
            roomId: GC_STATE.activeRoomId,
            toKey: sig.fromKey,
            kind: "answer",
            payload: JSON.stringify(ps.pc.localDescription)
          });
        } else if (sig.kind === "answer") {
          if (ps.pc.signalingState === "have-local-offer") {
            await ps.pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(sig.payload)));
          }
        } else if (sig.kind === "ice") {
          const arr = JSON.parse(sig.payload);
          if (Array.isArray(arr)) {
            for (const cand of arr) {
              const s = JSON.stringify(cand);
              if (ps.addedIce.has(s)) continue;
              ps.addedIce.add(s);
              try { await ps.pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
            }
          }
        }
      } catch (e) {}
    }

    const joinedSet = new Set(joinedPeers.map(x => String(x.userKey || "").toLowerCase()));
    Object.keys(GC_STATE.peers).forEach(kLow => {
      if (!joinedSet.has(kLow)) {
        try { GC_STATE.peers[kLow].pc.close(); } catch (e) {}
        try { GC_STATE.peers[kLow].audioEl?.remove(); } catch (e) {}
        delete GC_STATE.peers[kLow];
      }
    });

    renderGroupCallTiles();
  };

  tick();
  GC_STATE.pollTimer = setInterval(tick, 1300);
}

function toggleGroupCallMute() {
  if (!GC_STATE.localStream) return;
  GC_STATE.muted = !GC_STATE.muted;
  GC_STATE.localStream.getAudioTracks().forEach(t => { t.enabled = !GC_STATE.muted; });
  const btn = $("cgMuteBtn");
  if (btn) {
    btn.classList.toggle("active", GC_STATE.muted);
    btn.innerHTML = GC_STATE.muted
      ? `<span class="dock-ico">🔇</span><span class="dock-lbl">Unmute</span>`
      : `<span class="dock-ico">🎤</span><span class="dock-lbl">Mute</span>`;
  }
  renderGroupCallTiles();
}

function toggleGroupCallCamera() {
  if (!GC_STATE.localStream || GC_STATE.callType !== "video") return;
  GC_STATE.cameraOff = !GC_STATE.cameraOff;
  if (GC_STATE.cameraOff && GC_STATE.torchOn) {
    applyTrackTorchState(GC_STATE.localStream, false).catch(() => {});
    GC_STATE.torchOn = false;
  }
  GC_STATE.localStream.getVideoTracks().forEach(t => { t.enabled = !GC_STATE.cameraOff; });
  const btn = $("cgCamBtn");
  if (btn) {
    btn.classList.toggle("active", GC_STATE.cameraOff);
    btn.innerHTML = GC_STATE.cameraOff
      ? `<span class="dock-ico">🚫</span><span class="dock-lbl">Cam Off</span>`
      : `<span class="dock-ico">📷</span><span class="dock-lbl">Cam On</span>`;
  }
  updateVideoTorchButtonUI(true);
  renderGroupCallTiles();
}

async function flipGroupCallCamera() {
  if (!GC_STATE.localStream || GC_STATE.callType !== "video") return;
  if (GC_STATE.flipInFlight) return;
  GC_STATE.flipInFlight = true;
  const prevFacing = GC_STATE.facingMode || "user";
  const nextFacing = prevFacing === "user" ? "environment" : "user";
  try {
    if (GC_STATE.torchOn) {
      await applyTrackTorchState(GC_STATE.localStream, false).catch(() => {});
      GC_STATE.torchOn = false;
    }
    const result = await acquireFlippedCameraTrack(GC_STATE.localStream, prevFacing, nextFacing, "lite");
    const isRollback = Boolean(result && result.restoredTrack);
    const trackToUse = isRollback ? result.restoredTrack : result;
    if (!trackToUse) return;

    Object.values(GC_STATE.peers).forEach(ps => {
      const sender = ps.pc.getSenders().find(s => (s.track && s.track.kind === "video") || (!s.track && s.dtmf === null));
      if (sender) sender.replaceTrack(trackToUse).catch(() => {});
    });
    GC_STATE.localStream.addTrack(trackToUse);
    if (!isRollback) {
      GC_STATE.facingMode = nextFacing;
    }
    GC_STATE.cameraOff = false;
    GC_STATE.torchOn = false;
    updateVideoTorchButtonUI(true);
    renderGroupCallTiles();
    if (isRollback) {
      alert("Only one usable camera was detected on this device.");
    }
  } catch (err) {
    alert("Could not switch camera: " + (err.message || "Camera busy or unavailable."));
  } finally {
    GC_STATE.flipInFlight = false;
  }
}

async function leaveGroupCallRoom() {
  const rid = GC_STATE.activeRoomId;
  cleanupGroupCallResources();
  playCallStatusTone("ended");
  if (rid) {
    await apiCall({ action: "respondGroupCall", roomId: rid, status: "Left" }).catch(() => {});
  }
}

function cleanupGroupCallResources() {
  stopMelodyRingtone();
  stopOutgoingRingbackTone();
  setNativeKeepScreenOn(false);
  resetNativeAudioRoute();
  if (GC_STATE.pollTimer) { clearInterval(GC_STATE.pollTimer); GC_STATE.pollTimer = null; }
  if (GC_STATE.timerInt) { clearInterval(GC_STATE.timerInt); GC_STATE.timerInt = null; }
  Object.values(GC_STATE.peers || {}).forEach(ps => {
    try { ps.pc.close(); } catch (e) {}
    try { ps.audioEl?.remove(); } catch (e) {}
  });
  try { if (GC_STATE.localStream) GC_STATE.localStream.getTracks().forEach(t => t.stop()); } catch (e) {}
  if ($("cgTileGrid")) $("cgTileGrid").innerHTML = "";
  if ($("groupAudioSink")) $("groupAudioSink").innerHTML = "";
  GC_STATE.activeRoomId = "";
  GC_STATE.localStream = null;
  GC_STATE.participants = [];
  GC_STATE.peers = {};
  GC_STATE.seenSignalIds = [];
  GC_STATE.muted = false;
  GC_STATE.cameraOff = false;
  GC_STATE.facingMode = "user";
  GC_STATE.torchOn = false;
  updateVideoTorchButtonUI(true);
  $("vcBox")?.classList.remove("is-wide-stage");
  $("voiceCallModal")?.classList.add("hidden");
}
/* ==================== SOCIETY ELECTION PORTAL UI (WINNERS SHOWCASE, LIVE RESULTS, VOTER STATUS & BALLOT) ==================== */

const EL_STATE = {
  subTab: "", // "winners" | "ballot" | "results" | "voterStatus" | "admin"
  voterSearch: "",
  lastUpdatedStr: "",
  pollInFlight: false,
  countdownTimer: null,
  livePollTimer: null,
  celebratedCycle: "",
  ghPhotos: [],
  ghFolderName: "Candidate",
  ghRepoSlug: "",
  drivePhotos: [],
  driveFolderName: "Candidate",
  selectedChoices: {}
};

function stopElectionTimers() {
  if (EL_STATE.countdownTimer) { clearInterval(EL_STATE.countdownTimer); EL_STATE.countdownTimer = null; }
  if (EL_STATE.livePollTimer) { clearInterval(EL_STATE.livePollTimer); EL_STATE.livePollTimer = null; }
}

function getCandidatePhotoSrcList(cand) {
  const base = window.location.href.split("?")[0].split("#")[0].replace(/[^/]*$/, "");
  const out = [];
  const pUrl = String(cand?.photoUrl || "").trim();
  const pFile = String(cand?.photoFile || "").trim();
  const cName = String(cand?.name || "").trim();

  // 1. Primary: GitHub `Candidate` folder using candidate name (exact requirement!)
  if (cName) {
    const encName = encodeURIComponent(cName);
    const encLower = encodeURIComponent(cName.toLowerCase());
    const exts = [".jpg", ".jpeg", ".png", ".webp", ".JPG", ".JPEG", ".PNG"];
    exts.forEach(ext => out.push(`${base}Candidate/${encName}${ext}`));
    [".jpg", ".png", ".jpeg"].forEach(ext => out.push(`${base}Candidate/${encLower}${ext}`));
  }

  // 2. Explicit photoFile if provided by Admin (prioritizing Candidate/)
  if (pFile) {
    if (pFile.startsWith("http") || pFile.startsWith("data:")) {
      out.push(pFile);
    } else {
      const clean = pFile.replace(/^\/+/, "");
      const encClean = clean.split("/").map(encodeURIComponent).join("/");
      out.push(`${base}Candidate/${encClean}`);
      out.push(`${base}Canditates/${encClean}`);
      out.push(`${base}Candidates/${encClean}`);
      out.push(`${base}Photos/${encClean}`);
      out.push(`${base}${encClean}`);
    }
  }

  // 3. Explicit photoUrl (Drive upload or GitHub raw URL)
  if (pUrl && (pUrl.startsWith("http") || pUrl.startsWith("data:"))) {
    out.push(pUrl);
  }

  // 4. Secondary folder fallbacks by candidate name
  if (cName) {
    const encName = encodeURIComponent(cName);
    [".jpg", ".png", ".jpeg"].forEach(ext => {
      out.push(`${base}Candidates/${encName}${ext}`);
      out.push(`${base}Canditates/${encName}${ext}`);
      out.push(`${base}Photos/${encName}${ext}`);
    });
  }
  return [...new Set(out)];
}

function renderCandidatePortraitHtml(cand, sizeClass = "el-cand-photo-wrap", fallbackMode = "default") {
  const av = getAvatarMeta(cand?.name || "C");
  const cands = getCandidatePhotoSrcList(cand);
  if (!cands.length) {
    if (fallbackMode === "winnerGold") {
      return `<div class="${sizeClass}"><div class="el-win-initials-gold">${esc(av.initials)}</div></div>`;
    }
    if (fallbackMode === "livePeach") {
      return `<div class="${sizeClass}">${esc(av.initials)}</div>`;
    }
    return `<div class="${sizeClass}" style="background:${av.bg};">${esc(av.initials)}</div>`;
  }
  const encList = esc(JSON.stringify(cands));
  const bgStyle = (fallbackMode === "winnerGold" || fallbackMode === "livePeach") ? "" : `style="background:${av.bg};"`;
  return `
    <div class="${sizeClass}" ${bgStyle}>
      <img src="${esc(cands[0])}" data-fbs="${encList}" data-fb-idx="0" data-fb-mode="${esc(fallbackMode)}" alt="${esc(cand?.name || "Candidate")}"
           onerror="handleCandPhotoFallback(this,'${esc(av.initials)}')" />
    </div>`;
}

function handleCandPhotoFallback(imgEl, initials) {
  try {
    const list = JSON.parse(imgEl.dataset.fbs || "[]");
    const nextIdx = Number(imgEl.dataset.fbIdx || 0) + 1;
    if (nextIdx < list.length) {
      imgEl.dataset.fbIdx = String(nextIdx);
      imgEl.src = list[nextIdx];
      return;
    }
  } catch (e) {}
  const mode = imgEl.dataset.fbMode || "default";
  const p = imgEl.parentElement;
  if (!p) return;
  if (mode === "winnerGold") {
    p.innerHTML = `<div class="el-win-initials-gold">${esc(initials || "?")}</div>`;
  } else {
    p.innerHTML = esc(initials || "?");
  }
}

function renderGoldenCrownSvg() {
  return `
    <svg class="el-win-crown-svg" viewBox="0 0 64 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M8 34L5 14L20 23L32 7L44 23L59 14L56 34H8Z" fill="url(#crownGoldGrad)" stroke="#7c2d12" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="9" y="34" width="46" height="6.5" rx="3" fill="#f59e0b" stroke="#7c2d12" stroke-width="2.4"/>
      <circle cx="5" cy="12" r="3.2" fill="#fde047" stroke="#7c2d12" stroke-width="2"/>
      <circle cx="32" cy="6" r="3.6" fill="#fde047" stroke="#7c2d12" stroke-width="2"/>
      <circle cx="59" cy="12" r="3.2" fill="#fde047" stroke="#7c2d12" stroke-width="2"/>
      <circle cx="22" cy="28" r="2.2" fill="#dc2626"/>
      <circle cx="32" cy="26" r="2.6" fill="#16a34a"/>
      <circle cx="42" cy="28" r="2.2" fill="#2563eb"/>
      <defs>
        <linearGradient id="crownGoldGrad" x1="32" y1="7" x2="32" y2="35" gradientUnits="userSpaceOnUse">
          <stop stop-color="#fde047"/>
          <stop offset="1" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
    </svg>`;
}

function buildHomeElectionBannerHtml() {
  const el = STATE.dashData?.election;
  if (!el || !el.enabled || !el.canAccessPage) return "";
  const cfg = el.config || {};
  const isAdmin = STATE.user?.role === "Admin";
  if (!isAdmin && !el.isEligibleVoter) return "";

  const isEnded = el.phase === "ENDED";
  const isSched = el.phase === "SCHEDULED";
  const pill = isEnded ? "🏆 ELECTION RESULTS DECLARED" : (isSched ? "⏳ UPCOMING SOCIETY ELECTION" : "🗳️ SOCIETY ELECTION LIVE — CAST YOUR VOTE");
  const sub = isEnded
    ? "Voting has closed! Tap below to view the official Elected Winners & final tally."
    : (isSched
      ? `Voting opens on ${cfg.startIso ? new Date(cfg.startIso).toLocaleString("en-IN") : "scheduled time"}. Preview candidates now.`
      : (el.hasVotedOnline
        ? "✅ Your vote is recorded! Tap to watch live election results & voter status."
        : (el.isOfflineExcluded
          ? "📄 Your flat is marked as Voted Offline (Paper Ballot). Tap to view live results."
          : "Your confidential ballot is waiting! Cast your vote before voting closes.")));

  return `
    <div class="el-home-banner">
      <div style="flex:1;min-width:220px;">
        <span class="el-phase-pill ${isEnded ? "el-phase-ended" : (isSched ? "el-phase-sched" : "el-phase-live")}">${pill}</span>
        <h3 style="margin:0.45rem 0 0.2rem;color:#ffffff;">${esc(cfg.title || "Society Managing Committee Election")}</h3>
        <div style="font-size:0.84rem;color:#e0e7ff;">${esc(sub)}</div>
      </div>
      <button type="button" class="btn" style="background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#1e1b4b;font-weight:900;padding:0.65rem 1.2rem;border-radius:12px;" onclick="switchPortalTab('electionPortal')">
        ${isEnded ? "🏆 View Winners" : (el.hasVotedOnline || isAdmin ? "📊 Open Election" : "🗳️ Cast Vote Now")}
      </button>
    </div>`;
}

function toLocalDatetimeInputVal(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function switchElectionSubTab(tab) {
  EL_STATE.subTab = tab;
  if (STATE.activeTab === "electionPortal") {
    $("portalContent").innerHTML = viewElectionPortal();
    initElectionPortalTab();
  }
}

function formatElectionTimeNow() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
}

function viewElectionPortal() {
  const el = STATE.dashData?.election;
  const isAdmin = STATE.user?.role === "Admin";
  if (!el || (!isAdmin && (!el.enabled || !el.canAccessPage))) {
    return `<div class="card"><h3>🗳️ Society Election</h3><p class="muted-text">No active election is currently enabled for your portal.</p></div>`;
  }

  const brand = getSocietyBrand();
  const cfg = el.config || {};
  const phase = el.phase || "DISABLED";
  const posts = el.posts || [];
  const t = el.turnout || { totalEligibleVoters: 0, onlineBallots: 0, offlineBallots: 0, pendingVoters: 0, totalBallots: 0, turnoutPct: 0 };
  const vs = el.voterStatus || {
    totalFlats: t.totalEligibleVoters || 0,
    votedTotal: t.totalBallots || 0,
    votedOnlineCount: t.onlineBallots || 0,
    votedOfflineCount: t.offlineBallots || 0,
    notYetVotedCount: Math.max(0, (t.totalEligibleVoters || 0) - (t.totalBallots || 0)),
    votedOnline: [],
    votedOffline: [],
    notYetVoted: []
  };

  if (!EL_STATE.lastUpdatedStr) EL_STATE.lastUpdatedStr = formatElectionTimeNow();

  const allWinners = [];
  posts.forEach(p => {
    (p.winners || []).forEach(w => allWinners.push({ post: p.post, isTie: p.isTie, margin: p.margin, cand: w }));
  });
  const showResultsBlock = isAdmin || phase === "ENDED" || cfg.showLiveResults;
  const hasWinnersTab = (phase === "ENDED" && allWinners.length > 0) || (isAdmin && allWinners.length > 0);
  const hasBallotTab = el.isEligibleVoter && (phase === "LIVE" || phase === "SCHEDULED");

  // Pick smart default sub-tab
  const validTabs = [];
  if (hasWinnersTab) validTabs.push("winners");
  if (hasBallotTab) validTabs.push("ballot");
  if (showResultsBlock) validTabs.push("results");
  validTabs.push("voterStatus");
  if (isAdmin) validTabs.push("admin");

  if (!EL_STATE.subTab || !validTabs.includes(EL_STATE.subTab)) {
    if (phase === "ENDED" && hasWinnersTab) EL_STATE.subTab = "winners";
    else if (el.canCastVoteNow && hasBallotTab) EL_STATE.subTab = "ballot";
    else if (phase === "DISABLED" && isAdmin) EL_STATE.subTab = "admin";
    else if (showResultsBlock) EL_STATE.subTab = "results";
    else EL_STATE.subTab = validTabs[0] || "voterStatus";
  }

  const phaseBadge = phase === "LIVE"
    ? `<span class="el-phase-pill el-phase-live">● VOTING LIVE</span>`
    : (phase === "SCHEDULED"
      ? `<span class="el-phase-pill el-phase-sched">⏳ SCHEDULED</span>`
      : (phase === "ENDED"
        ? `<span class="el-phase-pill el-phase-ended">🏆 VOTING CLOSED — RESULTS DECLARED</span>`
        : `<span class="el-phase-pill el-phase-off">○ ELECTION DISABLED</span>`));

  const heroHtml = `
    <div class="el-hero-card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.85rem;align-items:center;">
        <div style="flex:1;min-width:230px;">
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;margin-bottom:0.45rem;">
            ${phaseBadge}
            <span class="badge" style="background:rgba(255,255,255,0.16);color:#f8fafc;">${cfg.mode === "ONLINE_OFFLINE" ? "🌐 Online + 📄 Offline Mode" : "🌐 Online Mode"}</span>
            <span class="badge" style="background:rgba(255,255,255,0.16);color:#fde68a;">${cfg.allowTenantsVote ? "🔑 Members + 🏠 Tenants" : "🔑 Members (Flat Owners) Only"}</span>
          </div>
          <h2 style="margin:0;color:#ffffff;font-size:1.4rem;">🗳️ ${esc(cfg.title || "Managing Committee Election")}</h2>
          ${cfg.description ? `<p style="margin:0.35rem 0 0;font-size:0.85rem;color:#c7d2fe;">${esc(cfg.description)}</p>` : ""}
          <div style="font-size:0.78rem;color:#cbd5e1;margin-top:0.45rem;">
            ${cfg.startIso ? `🟢 Start: <b>${esc(new Date(cfg.startIso).toLocaleString("en-IN"))}</b>` : ""}
            ${cfg.endIso ? ` &nbsp;|&nbsp; 🔴 End: <b>${esc(new Date(cfg.endIso).toLocaleString("en-IN"))}</b>` : ""}
          </div>
        </div>
        <div class="el-countdown-box">
          <div id="elCountdownLabel" style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.06em;color:#c7d2fe;font-weight:800;">
            ${phase === "SCHEDULED" ? "Voting Opens In" : (phase === "LIVE" ? "Voting Closes In" : (phase === "ENDED" ? "Election Status" : "Election Disabled"))}
          </div>
          <div id="elCountdownVal" class="el-countdown-time">${phase === "ENDED" ? "TIME'S UP!" : (phase === "DISABLED" ? "OFF" : "--:--:--")}</div>
          <div style="font-size:0.72rem;color:#cbd5e1;margin-top:4px;">Turnout: <b>${vs.votedTotal}</b> / ${vs.totalFlats} (${t.turnoutPct}%)</div>
        </div>
      </div>
    </div>`;

  const subNavHtml = `
    <div class="el-subnav-bar">
      ${hasWinnersTab ? `<button type="button" class="el-subnav-btn ${EL_STATE.subTab === "winners" ? "active-gold" : ""}" onclick="switchElectionSubTab('winners')">🏆 Elected Winners</button>` : ""}
      ${hasBallotTab ? `<button type="button" class="el-subnav-btn ${EL_STATE.subTab === "ballot" ? "active" : ""}" onclick="switchElectionSubTab('ballot')">🗳️ Cast Vote${el.hasVotedOnline ? " (✓ Voted)" : ""}</button>` : ""}
      ${showResultsBlock ? `<button type="button" class="el-subnav-btn ${EL_STATE.subTab === "results" ? "active" : ""}" onclick="switchElectionSubTab('results')">📊 ${phase === "ENDED" ? "Final Results" : "Live Results"}</button>` : ""}
      <button type="button" class="el-subnav-btn ${EL_STATE.subTab === "voterStatus" ? "active" : ""}" onclick="switchElectionSubTab('voterStatus')">📋 Voter Status (${vs.votedTotal}/${vs.totalFlats})</button>
      ${isAdmin ? `<button type="button" class="el-subnav-btn ${EL_STATE.subTab === "admin" ? "active" : ""}" onclick="switchElectionSubTab('admin')">⚙️ Election Admin</button>` : ""}
    </div>`;

  // 1. WINNERS SHOWCASE (Matches Screenshot 1: Cream/Gold stage, Crown, Candidate Photo or Gold Initials, Elected • X Votes, Sprinkle Celebration!)
  const winnersHtml = `
    <div id="elWinnersStage" class="el-winners-stage-v2">
      <h2 class="el-win-main-title">${esc(brand.siteTitle.toUpperCase())} — Elected Winners</h2>
      <p class="el-win-main-sub">Congratulations to the winning representatives!</p>
      <button type="button" class="el-sprinkle-btn" onclick="launchElectionConfettiBurst(true)">Sprinkle Celebration</button>

      ${allWinners.length ? `
        <div class="el-winners-grid-v2">
          ${allWinners.map((w, idx) => `
            <div class="el-win-card-v2" style="animation-delay:${idx * 0.09}s;">
              <span class="el-win-post-pill">${esc(w.post)}${w.isTie ? " (TIE)" : ""}</span>
              ${renderGoldenCrownSvg()}
              ${renderCandidatePortraitHtml(w.cand, "el-win-portrait-box", "winnerGold")}
              <div class="el-win-name-v2">${esc(w.cand.name)}</div>
              <span class="el-win-elected-pill">${w.isTie ? "Tied" : "Elected"} &bull; ${Number(w.cand.totalVotes || 0)} Vote${Number(w.cand.totalVotes || 0) === 1 ? "" : "s"}</span>
            </div>`).join("")}
        </div>` : `<p class="muted-text" style="margin-top:1.2rem;">No votes recorded yet to declare winners.</p>`}
    </div>`;

  // 2. LIVE / FINAL POLLING RESULTS BY POST (Matches Screenshot 2: 4 KPI cards + 3-Col Post Cards + LEADING pill + Green/Orange bars!)
  const liveResultsHtml = `
    <div class="el-kpi-grid-4">
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">TOTAL FLATS</div>
        <div class="el-kpi-clean-val">${vs.totalFlats}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">VOTES CAST</div>
        <div class="el-kpi-clean-val val-green">${vs.votedTotal}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">PENDING FLATS</div>
        <div class="el-kpi-clean-val">${vs.notYetVotedCount}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">VOTER TURNOUT</div>
        <div class="el-kpi-clean-val val-orange">${t.turnoutPct}%</div>
      </div>
    </div>

    <div class="el-section-head-row">
      <h3 class="el-section-title-v2">${phase === "ENDED" ? "Final Polling Results by Post" : "Live Polling Results by Post"}</h3>
      <div class="el-refresh-meta-wrap">
        <span id="elLiveUpdatedTxt" class="el-refresh-stamp">${phase === "LIVE" ? "Auto-refresh (3s) &bull; " : ""}Updated ${esc(EL_STATE.lastUpdatedStr)}</span>
        <button type="button" class="el-soft-refresh-btn" onclick="refreshElectionStateNow(false)">Refresh Results</button>
        ${isAdmin ? `<button type="button" class="btn btn-success" style="padding:0.48rem 0.9rem;font-size:0.82rem;" onclick="exportConfidentialElectionExcel()">📥 Export Excel</button>` : ""}
      </div>
    </div>

    ${posts.length ? `
      <div class="el-live-post-grid">
        ${posts.map(p => {
          const sorted = p.candidates.slice().sort((a, b) => b.totalVotes - a.totalVotes);
          const topVotes = sorted.length ? Number(sorted[0].totalVotes || 0) : 0;
          return `
            <div class="el-live-post-card">
              <h4 class="el-live-post-title">${esc(p.post)}</h4>
              ${sorted.map(c => {
                const isLead = topVotes > 0 && Number(c.totalVotes || 0) === topVotes;
                const pctInt = Math.round(Number(c.pct || 0));
                return `
                  <div class="el-live-cand-row">
                    <div class="el-live-cand-top">
                      <div class="el-live-cand-left">
                        ${renderCandidatePortraitHtml(c, "el-live-avatar", "livePeach")}
                        <span class="el-live-cand-name">${esc(c.name)}</span>
                        ${isLead ? `<span class="el-leading-pill">${phase === "ENDED" ? "WINNER" : "LEADING"}</span>` : ""}
                      </div>
                      <div class="el-live-cand-right">
                        <div class="el-live-votes-main">${Number(c.totalVotes || 0)} (${pctInt}%)</div>
                        <div class="el-live-votes-sub">Online: ${Number(c.onlineVotes || 0)} &bull; Offline: ${Number(c.offlineVotes || 0)}</div>
                      </div>
                    </div>
                    <div class="el-live-bar-track">
                      <div class="el-live-bar-fill ${isLead ? "is-leading" : "is-other"}" style="width:${Math.min(100, Math.max(0, Number(c.pct || 0)))}%;"></div>
                    </div>
                  </div>`;
              }).join("")}
            </div>`;
        }).join("")}
      </div>` : `<div class="card"><p class="muted-text">No nominated candidates found for this election yet.</p></div>`}`;

  // 3. VOTER PARTICIPATION LIST / VOTER STATUS (Matches Screenshot 3: 5 KPI Cards + Search + 3-Column Voted Online / Voted Offline / Not Yet Voted!)
  const voterStatusHtml = `
    <div class="el-kpi-grid-5">
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">TOTAL FLATS</div>
        <div class="el-kpi-clean-val">${vs.totalFlats}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">VOTED (TOTAL)</div>
        <div class="el-kpi-clean-val val-green">${vs.votedTotal}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">VOTED ONLINE</div>
        <div class="el-kpi-clean-val val-blue">${vs.votedOnlineCount}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">VOTED OFFLINE</div>
        <div class="el-kpi-clean-val val-amber">${vs.votedOfflineCount}</div>
      </div>
      <div class="el-kpi-clean-card">
        <div class="el-kpi-clean-lbl">NOT YET VOTED</div>
        <div class="el-kpi-clean-val val-orange">${vs.notYetVotedCount}</div>
      </div>
    </div>

    <div class="el-section-head-row" style="margin-bottom:0.85rem;">
      <div>
        <h3 class="el-section-title-v2">Voter Participation List</h3>
        <div style="font-size:0.85rem;color:#475569;margin-top:3px;">
          Online voters, offline voters, and pending flats are separated below. Candidate choices remain strictly confidential.
        </div>
      </div>
      <div class="el-refresh-meta-wrap">
        <span id="elVsUpdatedTxt" class="el-refresh-stamp">Auto-refresh (3s) &bull; Updated ${esc(EL_STATE.lastUpdatedStr)}</span>
        <button type="button" class="el-soft-refresh-btn" onclick="refreshElectionStateNow(false)">Refresh</button>
      </div>
    </div>

    <input id="elVoterSearchInp" class="el-voter-search-bar" value="${esc(EL_STATE.voterSearch)}" placeholder="Search by flat number or resident name..." oninput="onElectionVoterSearchInput(this.value)" />

    <div id="elVoterColumnsWrap">${renderElectionVoterStatusColumnsHtml(vs)}</div>`;

  // 4. VOTER BALLOT SECTION (Cast Confidential Vote)
  let voterBallotHtml = "";
  if (el.isEligibleVoter) {
    if (phase === "SCHEDULED") {
      voterBallotHtml = `
        <div class="card" style="border-left:5px solid #f59e0b;background:#fffbeb;">
          <h3 style="margin:0;color:#92400e;">⏳ Voting Opens Soon</h3>
          <p style="margin:0.35rem 0 0;color:#78350f;font-size:0.88rem;">Voting will automatically open at <b>${cfg.startIso ? esc(new Date(cfg.startIso).toLocaleString("en-IN")) : "the scheduled time"}</b>. You can preview the nominated candidates below.</p>
        </div>`;
    } else if (el.hasVotedOnline) {
      voterBallotHtml = `
        <div class="card" style="border-left:5px solid #16a34a;background:#f0fdf4;">
          <h3 style="margin:0;color:#166534;">✅ Your Vote Has Been Cast Securely!</h3>
          <p style="margin:0.35rem 0 0;color:#15803d;font-size:0.88rem;">
            Thank you for participating in <b>${esc(cfg.title)}</b>. Your ballot is locked and confidential${el.myVoteTime ? ` (Recorded at ${esc(new Date(el.myVoteTime).toLocaleString("en-IN"))})` : ""}.
          </p>
          <div style="margin-top:0.75rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-success" onclick="switchElectionSubTab('results')">📊 View Live Results</button>
            <button type="button" class="btn btn-outline" onclick="switchElectionSubTab('voterStatus')">📋 View Voter Status</button>
          </div>
        </div>`;
    } else if (el.isOfflineExcluded) {
      voterBallotHtml = `
        <div class="card" style="border-left:5px solid #d97706;background:#fffbeb;">
          <h3 style="margin:0;color:#92400e;">📄 Offline Paper Ballot Recorded — Flat ${esc(STATE.user.flatNo)}</h3>
          <p style="margin:0.35rem 0 0;color:#92400e;font-size:0.88rem;">
            Your flat has been marked as <b>Voted Offline</b> by the Election Admin, so online voting is disabled to prevent duplicate voting.
          </p>
        </div>`;
    } else if (posts.length && phase === "LIVE") {
      voterBallotHtml = `
        <div class="card" style="border:2px solid #4338ca;">
          <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;margin-bottom:0.65rem;">
            <div>
              <h3 style="margin:0;color:#1e1b4b;">🗳️ Cast Your Confidential Ballot</h3>
              <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">Select one candidate for each post below, then click <b>Submit Confidential Vote</b>. Votes cannot be changed once submitted.</p>
            </div>
          </div>
          <form onsubmit="submitElectionBallot(event)">
            ${posts.map(p => `
              <div class="el-post-card">
                <div class="flex-between">
                  <h4 style="margin:0;color:#312e81;font-size:1.05rem;">🏛️ Post: ${esc(p.post)}</h4>
                  <span class="badge">${p.candidates.length} Candidate(s)</span>
                </div>
                <div class="el-cand-grid">
                  ${p.candidates.map(c => {
                    const isSel = EL_STATE.selectedChoices[p.post] === c.candidateId;
                    return `
                      <label class="el-cand-card ${isSel ? "selected" : ""}" onclick="selectElectionCandidate('${esc(p.post)}','${esc(c.candidateId)}', this)">
                        <input type="radio" name="el_post_${esc(p.post)}" value="${esc(c.candidateId)}" ${isSel ? "checked" : ""} style="position:absolute;top:12px;right:12px;width:20px;height:20px;margin:0;" />
                        ${renderCandidatePortraitHtml(c, "el-cand-photo-wrap", "default")}
                        <div style="font-weight:800;font-size:0.96rem;color:#0f172a;">${esc(c.name)}</div>
                        ${c.flatNo ? `<div style="font-size:0.78rem;color:#4338ca;font-weight:700;margin-top:2px;">Flat ${esc(c.flatNo)}</div>` : ""}
                        ${c.slogan ? `<div style="font-size:0.76rem;color:#64748b;margin-top:4px;font-style:italic;">"${esc(c.slogan)}"</div>` : ""}
                      </label>`;
                  }).join("")}
                </div>
              </div>`).join("")}
            <button id="elCastVoteBtn" type="submit" class="btn btn-success" style="width:100%;padding:0.85rem;font-size:1rem;font-weight:800;">✓ Submit Confidential Vote</button>
          </form>
        </div>`;
    }
  }

  // Render active sub-tab cleanly
  let activeBodyHtml = "";
  if (EL_STATE.subTab === "winners") activeBodyHtml = winnersHtml;
  else if (EL_STATE.subTab === "ballot") activeBodyHtml = voterBallotHtml;
  else if (EL_STATE.subTab === "results") activeBodyHtml = liveResultsHtml;
  else if (EL_STATE.subTab === "voterStatus") activeBodyHtml = voterStatusHtml;
  else if (EL_STATE.subTab === "admin" && isAdmin) activeBodyHtml = buildAdminElectionControlHtml(el);
  else activeBodyHtml = liveResultsHtml;

  return `${heroHtml}${subNavHtml}${activeBodyHtml}`;
}

function renderElectionVoterStatusColumnsHtml(vs) {
  const q = String(EL_STATE.voterSearch || "").trim().toLowerCase();
  const filterArr = arr => (arr || []).filter(item => {
    if (!q) return true;
    const flatLabel = `flat ${item.flatNo}`.toLowerCase();
    return `${flatLabel} ${item.flatNo} ${item.name}`.toLowerCase().includes(q);
  });

  const onlineList = filterArr(vs.votedOnline);
  const offlineList = filterArr(vs.votedOffline);
  const pendingList = filterArr(vs.notYetVoted);

  const renderTableRows = (list, emptyMsg) => list.length
    ? list.map(it => `<tr><td><b>Flat ${esc(it.flatNo)}</b></td><td>${esc(it.name)}</td></tr>`).join("")
    : `<tr><td colspan="2" style="text-align:center;color:#64748b;padding:1.4rem;">${esc(emptyMsg)}</td></tr>`;

  return `
    <div class="el-voter-status-grid">
      <div class="el-vs-col-card col-online">
        <div class="el-vs-col-head">
          <h4>Voted Online</h4>
          <span class="el-vs-count-pill pill-online">${onlineList.length}</span>
        </div>
        <div class="el-vs-table-wrap">
          <table>
            <thead><tr><th>FLAT NO.</th><th>MEMBER NAME</th></tr></thead>
            <tbody>${renderTableRows(onlineList, "No online votes yet.")}</tbody>
          </table>
        </div>
      </div>

      <div class="el-vs-col-card col-offline">
        <div class="el-vs-col-head">
          <h4>Voted Offline</h4>
          <span class="el-vs-count-pill pill-offline">${offlineList.length}</span>
        </div>
        <div class="el-vs-table-wrap">
          <table>
            <thead><tr><th>FLAT NO.</th><th>MEMBER NAME</th></tr></thead>
            <tbody>${renderTableRows(offlineList, "No offline votes marked.")}</tbody>
          </table>
        </div>
      </div>

      <div class="el-vs-col-card col-pending">
        <div class="el-vs-col-head">
          <h4>Not Yet Voted</h4>
          <span class="el-vs-count-pill pill-pending">${pendingList.length}</span>
        </div>
        <div class="el-vs-table-wrap">
          <table>
            <thead><tr><th>FLAT NO.</th><th>MEMBER NAME</th></tr></thead>
            <tbody>${renderTableRows(pendingList, "All eligible flats have voted!")}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

function onElectionVoterSearchInput(val) {
  EL_STATE.voterSearch = String(val || "");
  const vs = STATE.dashData?.election?.voterStatus;
  const wrap = $("elVoterColumnsWrap");
  if (wrap && vs) {
    wrap.innerHTML = renderElectionVoterStatusColumnsHtml(vs);
  }
}

function buildAdminElectionControlHtml(el) {
  const cfg = el.config || {};
  const cands = el.candidates || [];
  const audit = el.voterAudit || [];
  const isHybrid = cfg.mode === "ONLINE_OFFLINE";

  return `
    <div class="card" style="border-left:5px solid #4338ca;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0;color:#1e1b4b;">⚙️ Admin Election Control &amp; Auto-Schedule</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.83rem;">
            Enabling Election immediately reveals the <b>Society Election</b> page to eligible voters and schedules the 3 automated notifications (Start, Mid-Time &amp; Final Minutes).
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;font-weight:800;font-size:0.84rem;margin:0;cursor:pointer;background:#eef2ff;padding:0.4rem 0.8rem;border-radius:999px;border:1.5px solid #a5b4fc;color:#1e1b4b;">
            <input id="elEnabledChk" type="checkbox" ${cfg.enabled ? "checked" : ""} style="width:17px;height:17px;margin:0;" />
            <span>Enabled</span>
          </label>
          <button type="button" class="btn ${cfg.enabled ? "btn-danger" : "btn-success"}" style="padding:0.42rem 0.9rem;font-size:0.82rem;font-weight:800;" onclick="quickToggleAdminElection(${cfg.enabled ? "false" : "true"}, this)">
            ${cfg.enabled ? "⛔ Disable Election Now" : "✅ Enable Election Now"}
          </button>
        </div>
      </div>

      <form onsubmit="submitElectionConfig(event)">
        <div class="grid grid-3" style="gap:0.75rem;">
          <div>
            <label for="elTitleInp">Election Title *</label>
            <input id="elTitleInp" required value="${esc(cfg.title || "Managing Committee Election")}" />
          </div>
          <div>
            <label for="elModeSel">Election Mode *</label>
            <select id="elModeSel" onchange="onElectionModeChange()">
              <option value="ONLINE" ${cfg.mode === "ONLINE" ? "selected" : ""}>🌐 Online Voting Only</option>
              <option value="ONLINE_OFFLINE" ${cfg.mode === "ONLINE_OFFLINE" ? "selected" : ""}>🌐 Online + 📄 Offline (Hybrid)</option>
            </select>
          </div>
          <div>
            <label for="elFinalRemMin">3rd Reminder (Minutes Before End)</label>
            <input id="elFinalRemMin" type="number" min="2" max="180" value="${Number(cfg.finalReminderMinutes || 15)}" />
          </div>
          <div>
            <label for="elStartInp">Auto-Start Date &amp; Time *</label>
            <input id="elStartInp" type="datetime-local" value="${esc(toLocalDatetimeInputVal(cfg.startIso))}" />
          </div>
          <div>
            <label for="elEndInp">Auto-End Date &amp; Time *</label>
            <input id="elEndInp" type="datetime-local" value="${esc(toLocalDatetimeInputVal(cfg.endIso))}" />
          </div>
          <div>
            <label for="elDescInp">Election Instructions / Note</label>
            <input id="elDescInp" value="${esc(cfg.description || "")}" placeholder="Short instructions for voters" />
          </div>
        </div>

        <div style="display:flex;gap:1.25rem;flex-wrap:wrap;margin:0.85rem 0;">
          <label style="display:inline-flex;align-items:center;gap:0.45rem;cursor:pointer;font-weight:700;font-size:0.85rem;margin:0;">
            <input id="elAllowTenantsChk" type="checkbox" ${cfg.allowTenantsVote ? "checked" : ""} style="width:17px;height:17px;margin:0;" />
            <span>🏠 Allow Active Tenants to Cast Vote (Otherwise Flat Owners / Members Only)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:0.45rem;cursor:pointer;font-weight:700;font-size:0.85rem;margin:0;">
            <input id="elShowLiveChk" type="checkbox" ${cfg.showLiveResults ? "checked" : ""} style="width:17px;height:17px;margin:0;" />
            <span>📊 Show Live Results to Voters During Voting</span>
          </label>
        </div>

        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;">
          <button id="elSaveCfgBtn" type="submit" class="btn btn-success">✓ Save &amp; Activate Election Schedule</button>
          <button type="button" class="btn btn-outline" onclick="startFreshElectionCycle()">🔄 Start Fresh Election Cycle (Reset Votes)</button>
        </div>
      </form>

      <div class="el-notif-strip">
        <div class="el-notif-card">
          <div>
            <div style="font-weight:800;font-size:0.8rem;">1️⃣ Start Notification</div>
            <small class="muted-text">${cfg.notifStartSent ? "✅ Sent to eligible voters" : "⏳ Auto-sends at Start Time"}</small>
          </div>
          <button type="button" class="btn btn-outline" style="padding:0.26rem 0.55rem;font-size:0.72rem;" onclick="triggerManualElectionNotif('START')">Send Now</button>
        </div>
        <div class="el-notif-card">
          <div>
            <div style="font-weight:800;font-size:0.8rem;">2️⃣ Mid-Time Reminder</div>
            <small class="muted-text">${cfg.notifMidSent ? "✅ Sent at halfway mark" : "⏳ Auto-sends at 50% time"}</small>
          </div>
          <button type="button" class="btn btn-outline" style="padding:0.26rem 0.55rem;font-size:0.72rem;" onclick="triggerManualElectionNotif('MID')">Send Now</button>
        </div>
        <div class="el-notif-card">
          <div>
            <div style="font-weight:800;font-size:0.8rem;">3️⃣ Final Minutes Alert</div>
            <small class="muted-text">${cfg.notifFinalSent ? "✅ Sent before closing" : `⏳ Auto-sends ${cfg.finalReminderMinutes || 15}m before end`}</small>
          </div>
          <button type="button" class="btn btn-outline" style="padding:0.26rem 0.55rem;font-size:0.72rem;" onclick="triggerManualElectionNotif('FINAL')">Send Now</button>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h3>📝 Add Nomination Candidate</h3>
        <form onsubmit="submitElectionCandidate(event)">
          <div class="grid grid-2" style="gap:0.65rem;">
            <div>
              <label for="elCandPost">Contesting Post *</label>
              <input id="elCandPost" list="elPostSuggestions" required placeholder="e.g., President" />
              <datalist id="elPostSuggestions">
                <option value="President"></option>
                <option value="Vice-President"></option>
                <option value="Secretary"></option>
                <option value="Treasurer"></option>
                <option value="Joint Secretary"></option>
                <option value="Executive Member"></option>
              </datalist>
            </div>
            <div>
              <label for="elCandFlat">Flat No.</label>
              <input id="elCandFlat" placeholder="e.g., 401" />
            </div>
          </div>
          <label for="elCandName">Candidate Full Name *</label>
          <input id="elCandName" required placeholder="Enter nominee full name" />
          <label for="elCandSlogan">Manifesto / Slogan (Optional)</label>
          <input id="elCandSlogan" placeholder="e.g., Transparent Governance & Better Amenities" />

          <div style="background:#f8fafc;border:1.5px solid #c7d2fe;border-radius:12px;padding:0.8rem;margin:0.65rem 0;">
            <div class="flex-between" style="flex-wrap:wrap;gap:0.4rem;margin-bottom:0.45rem;">
              <strong style="font-size:0.82rem;color:#1e1b4b;">🖼️ Candidate Photo — GitHub <code>Candidate</code> Folder (Auto-matched by Candidate Name!)</strong>
              <button type="button" class="btn btn-outline" style="padding:0.22rem 0.6rem;font-size:0.72rem;" onclick="loadGitHubCanditatesPhotos(true)">🔄 Reload GitHub Folder</button>
            </div>
            <div id="elGhStatusLine" style="font-size:0.73rem;color:#475569;margin-bottom:0.35rem;">Scanning GitHub <code>Candidate/</code> folder...</div>
            <div id="elGhPhotoStrip" class="el-gh-photo-strip"></div>
            <label for="elCandGhPhotoSelect" style="margin-top:0.45rem;">Pick Photo from GitHub <code>Candidate</code> Folder (Optional — auto-loads <code>Candidate/&lt;Candidate Name&gt;.jpg/.png</code>)</label>
            <select id="elCandGhPhotoSelect" onchange="onGitHubCandPhotoSelect()">
              <option value="">-- Loading photos from GitHub Candidate folder... --</option>
            </select>
            <input type="hidden" id="elCandPhotoUrlHidden" value="" />
            <label for="elCandPhotoFile" style="margin-top:0.4rem;">Selected Photo Filename (inside GitHub <code>Candidate/</code>)</label>
            <input id="elCandPhotoFile" placeholder="Leave blank to auto-match Candidate/<Candidate Name>.jpg/.png" />
            <details style="margin-top:0.45rem;">
              <summary style="cursor:pointer;font-size:0.75rem;font-weight:700;color:#4338ca;">Or Upload a New Photo Directly (Optional Fallback)</summary>
              <input id="elCandPhotoUpload" type="file" accept="image/*" style="margin-top:0.35rem;" />
            </details>
          </div>

          <button id="elAddCandBtn" type="submit" class="btn btn-success">+ Add Nomination Candidate</button>
        </form>
      </div>

      <div class="card">
        <div class="flex-between" style="flex-wrap:wrap;gap:0.4rem;margin-bottom:0.5rem;">
          <h3 style="margin:0;">👥 Nominated Candidates (${cands.length})</h3>
          <button type="button" class="btn btn-outline" style="padding:0.24rem 0.6rem;font-size:0.74rem;" onclick="triggerCandLibPhotoUpload()">📤 Upload to Canditates Library</button>
        </div>
        <input id="elLibUploadInp" type="file" accept="image/*" style="display:none;" onchange="handleCandLibPhotoUpload(this)" />
        <input id="elCandRowPhotoInp" type="file" accept="image/*" style="display:none;" onchange="handleCandRowPhotoUpload(this)" />

        <div id="elDriveLibWrap" style="margin-bottom:0.75rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:0.55rem 0.65rem;">
          <div class="flex-between" style="margin-bottom:0.3rem;">
            <strong style="font-size:0.76rem;color:#1e1b4b;">🗂️ Project Uploaded <code>Canditates</code> Library (Upload &amp; Delete Here)</strong>
            <button type="button" class="btn btn-outline" style="padding:0.15rem 0.45rem;font-size:0.68rem;" onclick="loadProjectCandLibrary(true)">🔄 Refresh</button>
          </div>
          <div id="elDriveLibStrip" class="el-gh-photo-strip" style="margin-top:0.2rem;"></div>
        </div>

        <div class="dash-scroll-table" style="max-height:360px;">
          <table>
            <thead><tr><th>Candidate</th><th>Post</th><th>Photo Controls</th><th>Action</th></tr></thead>
            <tbody>
              ${cands.length ? cands.map(c => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:0.45rem;">
                      ${renderCandidatePortraitHtml(c, "comm-pos-thumb")}
                      <div><b>${esc(c.name)}</b>${c.flatNo ? `<br><small class="muted-text">Flat ${esc(c.flatNo)}</small>` : ""}</div>
                    </div>
                  </td>
                  <td><span class="badge">${esc(c.post)}</span></td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-outline" style="padding:0.2rem 0.48rem;font-size:0.72rem;" onclick="triggerCandRowPhotoChange('${esc(c.candidateId)}')">📷 Photo</button>
                    ${(c.photoFile || c.photoUrl) ? `<button type="button" class="btn btn-danger" style="padding:0.2rem 0.48rem;font-size:0.72rem;" onclick="deleteCandidatePhotoAction('${esc(c.candidateId)}')">🗑️ Del Photo</button>` : ""}
                  </td>
                  <td><button type="button" class="btn btn-danger" style="padding:0.22rem 0.52rem;font-size:0.72rem;" onclick="removeElectionCandidate('${esc(c.candidateId)}')">Delete</button></td>
                </tr>`).join("") : `<tr><td colspan="4" class="muted-text" style="text-align:center;">No candidates nominated yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="elOfflinePanel" class="card ${isHybrid ? "" : "hidden"}" style="border-left:5px solid #d97706;">
      <h3 style="margin:0 0 0.4rem;color:#92400e;">📄 Online + Offline Reconciliation (Paper Ballots &amp; Flat Exclusions)</h3>
      <p class="muted-text" style="font-size:0.83rem;margin:0 0 0.8rem;">
        Flats listed below are blocked from online voting so they cannot double-vote, and manual paper-ballot counts are merged automatically into live &amp; final totals.
      </p>
      <form onsubmit="submitElectionOfflineData(event)">
        <label for="elExcludedFlatsInp">Offline Paper-Ballot Excluded Flats (Comma-separated, e.g., 101, 204, 305)</label>
        <input id="elExcludedFlatsInp" value="${esc((cfg.offlineExcludedFlats || []).join(", "))}" placeholder="e.g., 101, 204, 305" />

        ${cands.length ? `
          <div style="margin-top:0.75rem;overflow-x:auto;">
            <table>
              <thead><tr><th>Post</th><th>Candidate</th><th>Online Votes</th><th>Offline Paper Votes</th></tr></thead>
              <tbody>
                ${cands.map(c => {
                  const found = (el.posts || []).flatMap(p => p.candidates).find(x => x.candidateId === c.candidateId);
                  return `<tr>
                    <td><span class="badge">${esc(c.post)}</span></td>
                    <td><b>${esc(c.name)}</b></td>
                    <td><b>${found ? found.onlineVotes : 0}</b></td>
                    <td><input type="number" min="0" class="el-off-vote-inp" data-cid="${esc(c.candidateId)}" value="${Number(c.offlineVotes || 0)}" style="width:110px;margin:0;padding:0.35rem 0.5rem;" /></td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>` : ""}

        <button id="elSaveOfflineBtn" type="submit" class="btn btn-success" style="margin-top:0.85rem;">✓ Save Offline Votes &amp; Exclusions</button>
      </form>
    </div>

    <div class="card">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.5rem;margin-bottom:0.6rem;">
        <h3 style="margin:0;">📋 Confidential Voter Turnout Audit (${audit.length} Online Ballots)</h3>
        <small class="muted-text">Individual candidate selections are strictly hidden to guarantee secret ballot confidentiality.</small>
      </div>
      <div class="dash-scroll-table" style="max-height:260px;">
        <table>
          <thead><tr><th>#</th><th>Flat No.</th><th>Voter Name</th><th>Role</th><th>Mode</th><th>Cast At</th></tr></thead>
          <tbody>
            ${audit.length ? audit.map((v, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><b>${esc(v.flatNo || "—")}</b></td>
                <td>${esc(v.voterName)}</td>
                <td><span class="badge">${esc(v.voterRole)}</span></td>
                <td><span class="badge" style="background:#dcfce7;color:#166534;">${esc(v.mode)}</span></td>
                <td><small>${esc(v.castAt ? new Date(v.castAt).toLocaleString("en-IN") : "—")}</small></td>
              </tr>`).join("") : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No online votes cast yet in this election cycle.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;
}

function initElectionPortalTab() {
  stopElectionTimers();
  const el = STATE.dashData?.election;
  if (!el) return;
  const cfg = el.config || {};

  // Auto-load candidate photos from GitHub `Canditates` folder for Admin
  if (STATE.user?.role === "Admin") {
    if (EL_STATE.ghPhotos.length) renderGitHubCanditatesPickerUI();
    else loadGitHubCanditatesPhotos(false);
    if (EL_STATE.drivePhotos.length) renderProjectCandLibraryStrip();
    else loadProjectCandLibrary(false);
  }

  // Launch multi-burst celebration confetti automatically once when results are declared!
  if (el.phase === "ENDED" && (el.posts || []).some(p => (p.winners || []).length > 0)) {
    const key = `${cfg.cycleId || "EL"}_ended`;
    if (EL_STATE.celebratedCycle !== key) {
      EL_STATE.celebratedCycle = key;
      setTimeout(() => launchElectionConfettiBurst(true), 250);
    }
  }

  // 1-second live countdown clock with automatic transition when time's up!
  const tickClock = () => {
    const valEl = $("elCountdownVal");
    const lblEl = $("elCountdownLabel");
    if (!valEl) return;
    if (!cfg.enabled) { valEl.textContent = "OFF"; return; }
    const now = Date.now();
    const sMs = cfg.startIso ? (Date.parse(cfg.startIso) || 0) : 0;
    const eMs = cfg.endIso ? (Date.parse(cfg.endIso) || 0) : 0;

    let targetMs = 0;
    let targetPhase = "LIVE";
    if (sMs > 0 && now < sMs) {
      targetMs = sMs;
      targetPhase = "SCHEDULED";
      if (lblEl) lblEl.textContent = "Voting Opens In";
    } else if (eMs > 0 && now < eMs) {
      targetMs = eMs;
      targetPhase = "LIVE";
      if (lblEl) lblEl.textContent = "Voting Closes In";
    } else if (eMs > 0 && now >= eMs) {
      valEl.textContent = "TIME'S UP!";
      if (lblEl) lblEl.textContent = "Election Closed";
      if (el.phase !== "ENDED") {
        stopElectionTimers();
        refreshElectionStateNow();
      }
      return;
    } else {
      valEl.textContent = "LIVE NOW";
      return;
    }

    const diff = Math.max(0, targetMs - now);
    if (diff === 0 && targetPhase !== el.phase) {
      refreshElectionStateNow();
      return;
    }
    const sec = Math.floor(diff / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = n => String(n).padStart(2, "0");
    valEl.textContent = d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  };
  tickClock();
  EL_STATE.countdownTimer = setInterval(tickClock, 1000);

  // Auto-refresh Voter Status every 3 seconds (and Live Results every 3 seconds while LIVE) with in-flight lock
  const shouldAutoPoll = (EL_STATE.subTab === "voterStatus") || (el.phase === "LIVE" && EL_STATE.subTab === "results");
  if (shouldAutoPoll) {
    EL_STATE.livePollTimer = setInterval(() => {
      if (STATE.activeTab === "electionPortal" && !document.hidden && !EL_STATE.pollInFlight) {
        refreshElectionStateNow(true);
      }
    }, 3000);
  }
}

async function refreshElectionStateNow(silent = false) {
  if (EL_STATE.pollInFlight) return;
  EL_STATE.pollInFlight = true;
  try {
    const res = await apiCall({ action: "getElectionState" });
    if (res && res.ok && res.election) {
      const prevPhase = STATE.dashData?.election?.phase;
      STATE.dashData.election = res.election;
      EL_STATE.lastUpdatedStr = formatElectionTimeNow();
      if (prevPhase !== "ENDED" && res.election.phase === "ENDED") {
        EL_STATE.subTab = "winners";
      }
      buildTabs();
      if (STATE.activeTab === "electionPortal") {
        const activeId = document.activeElement?.id || "";
        const selStart = document.activeElement?.selectionStart;
        $("portalContent").innerHTML = viewElectionPortal();
        initElectionPortalTab();
        if (activeId === "elVoterSearchInp") {
          const inp = $("elVoterSearchInp");
          if (inp) {
            inp.focus();
            if (typeof selStart === "number") inp.setSelectionRange(selStart, selStart);
          }
        }
      }
    }
  } catch (e) {
    if (!silent) alert("Could not refresh election data.");
  } finally {
    EL_STATE.pollInFlight = false;
  }
}

function selectElectionCandidate(post, candId, cardEl) {
  EL_STATE.selectedChoices[post] = candId;
  const parent = cardEl?.parentElement;
  if (parent) {
    parent.querySelectorAll(".el-cand-card").forEach(c => c.classList.remove("selected"));
  }
  cardEl?.classList.add("selected");
  const radio = cardEl?.querySelector("input[type='radio']");
  if (radio) radio.checked = true;
}

async function submitElectionBallot(e) {
  e.preventDefault();
  const el = STATE.dashData?.election;
  const posts = el?.posts || [];
  const choices = {};
  for (const p of posts) {
    const checked = document.querySelector(`input[name="el_post_${CSS.escape(p.post)}"]:checked`)?.value || EL_STATE.selectedChoices[p.post];
    if (!checked) {
      return alert(`Please select a candidate for "${p.post}" before submitting.`);
    }
    choices[p.post] = checked;
  }
  if (!confirm("Confirm submitting your confidential ballot? Once cast, your vote cannot be changed.")) return;

  const btn = $("elCastVoteBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Recording Confidential Vote..."; }
  try {
    const res = await apiCall({ action: "castElectionVote", choices });
    alert(res.ok ? res.message : res.error);
    if (res.ok && res.election) {
      EL_STATE.selectedChoices = {};
      EL_STATE.subTab = "results";
      EL_STATE.lastUpdatedStr = formatElectionTimeNow();
      STATE.dashData.election = res.election;
      buildTabs();
      $("portalContent").innerHTML = viewElectionPortal();
      initElectionPortalTab();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Submit Confidential Vote"; }
  }
}

function onElectionModeChange() {
  const mode = $("elModeSel")?.value || "ONLINE";
  $("elOfflinePanel")?.classList.toggle("hidden", mode !== "ONLINE_OFFLINE");
}

async function submitElectionConfig(e, startNewCycle = false) {
  if (e && e.preventDefault) e.preventDefault();
  const startRaw = $("elStartInp")?.value || "";
  const endRaw = $("elEndInp")?.value || "";
  const startIso = startRaw ? new Date(startRaw).toISOString() : "";
  const endIso = endRaw ? new Date(endRaw).toISOString() : "";

  const btn = $("elSaveCfgBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Election Schedule..."; }
  try {
    const res = await apiCall({
      action: "saveElectionConfig",
      enabled: Boolean($("elEnabledChk")?.checked),
      title: ($("elTitleInp")?.value || "Managing Committee Election").trim(),
      description: ($("elDescInp")?.value || "").trim(),
      mode: $("elModeSel")?.value || "ONLINE",
      allowTenantsVote: Boolean($("elAllowTenantsChk")?.checked),
      showLiveResults: Boolean($("elShowLiveChk")?.checked),
      startIso,
      endIso,
      finalReminderMinutes: Number($("elFinalRemMin")?.value || 15),
      offlineExcludedFlats: ($("elExcludedFlatsInp")?.value || "").trim(),
      startNewCycle
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok && res.election) {
      STATE.dashData.election = res.election;
      EL_STATE.celebratedCycle = "";
      buildTabs();
      $("portalContent").innerHTML = viewElectionPortal();
      initElectionPortalTab();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save & Activate Election Schedule"; }
  }
}

async function startFreshElectionCycle() {
  if (!confirm("Start a brand-new Election Cycle? Previous cycle votes stay archived in the Google Sheet while turnout & tallies reset to 0 for the new election.")) return;
  await submitElectionConfig(null, true);
}

async function triggerManualElectionNotif(stage) {
  if (!confirm(`Send the ${stage} election notification right now to all eligible voters?`)) return;
  const res = await apiCall({ action: "sendElectionReminderManual", stage });
  alert(res.ok ? res.message : res.error);
  if (res.ok && res.election) {
    STATE.dashData.election = res.election;
    $("portalContent").innerHTML = viewElectionPortal();
    initElectionPortalTab();
  }
}

function detectGitHubRepoForPortal() {
  const host = String(window.location.hostname || "").toLowerCase();
  const pathParts = String(window.location.pathname || "").split("/").filter(Boolean);
  if (host.endsWith(".github.io")) {
    const owner = host.replace(".github.io", "");
    const repo = pathParts.length ? pathParts[0] : `${owner}.github.io`;
    return { owner, repo };
  }
  return { owner: "socities", repo: "web" };
}

async function loadGitHubCanditatesPhotos(showToast = false) {
  const statusEl = $("elGhStatusLine");
  if (statusEl) statusEl.textContent = "⏳ Loading candidate images from GitHub Candidate folder...";
  const { owner, repo } = detectGitHubRepoForPortal();
  EL_STATE.ghRepoSlug = `${owner}/${repo}`;
  const base = window.location.href.replace(/[^/]*$/, "");
  const folderCandidates = ["Candidate", "candidate", "Candidates", "Canditates", "candidates", "canditates"];
  let loaded = [];
  let matchedFolder = "Candidate";

  for (const folder of folderCandidates) {
    try {
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(folder)}`;
      const resp = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });
      if (!resp.ok) continue;
      const items = await resp.json();
      if (!Array.isArray(items)) continue;
      const imgs = items
        .filter(it => it && it.type === "file" && /\.(jpg|jpeg|png|webp|gif)$/i.test(String(it.name || "")))
        .map(it => ({
          name: String(it.name || ""),
          folder,
          pagesUrl: `${base}${folder}/${encodeURIComponent(it.name)}`,
          rawUrl: String(it.download_url || `${base}${folder}/${encodeURIComponent(it.name)}`)
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      loaded = imgs;
      matchedFolder = folder;
      if (imgs.length) break;
    } catch (e) {}
  }

  EL_STATE.ghPhotos = loaded;
  EL_STATE.ghFolderName = matchedFolder;
  renderGitHubCanditatesPickerUI();
  if (showToast) {
    alert(loaded.length
      ? `Loaded ${loaded.length} photo(s) from GitHub folder "${owner}/${repo}/${matchedFolder}"!`
      : `No images found yet in GitHub folder "${owner}/${repo}/Canditates". Upload candidate photos into the Canditates folder on GitHub or type the filename manually.`);
  }
}

function renderGitHubCanditatesPickerUI() {
  const sel = $("elCandGhPhotoSelect");
  const strip = $("elGhPhotoStrip");
  const statusEl = $("elGhStatusLine");
  const list = EL_STATE.ghPhotos || [];
  const curFile = ($("elCandPhotoFile")?.value || "").trim().toLowerCase();

  if (statusEl) {
    statusEl.innerHTML = list.length
      ? `✅ Found <b>${list.length}</b> photo(s) in GitHub <code>${esc(EL_STATE.ghRepoSlug)}/${esc(EL_STATE.ghFolderName)}</code> — click any photo below:`
      : `ℹ️ GitHub folder <code>${esc(EL_STATE.ghRepoSlug || "socities/web")}/Canditates</code> has no images detected yet (you can still enter a filename or upload below).`;
  }

  if (sel) {
    sel.innerHTML = `<option value="">-- Select from GitHub '${esc(EL_STATE.ghFolderName)}' (${list.length} photos) --</option>` +
      list.map(p => `<option value="${esc(p.pagesUrl)}" data-name="${esc(p.name)}" ${p.name.toLowerCase() === curFile ? "selected" : ""}>🖼️ ${esc(p.name)}</option>`).join("");
  }

  if (strip) {
    strip.innerHTML = list.length ? list.map((p, idx) => `
      <button type="button" class="el-gh-thumb ${p.name.toLowerCase() === curFile ? "selected" : ""}" onclick="pickGitHubCandPhotoIdx(${idx})" title="${esc(p.name)}">
        <img src="${esc(p.rawUrl)}" onerror="this.src='${esc(p.pagesUrl)}'" alt="${esc(p.name)}" />
        <span>${esc(p.name)}</span>
      </button>`).join("") : "";
  }
}

function pickGitHubCandPhotoIdx(idx) {
  const p = (EL_STATE.ghPhotos || [])[idx];
  if (!p) return;
  if ($("elCandPhotoFile")) $("elCandPhotoFile").value = p.name;
  if ($("elCandPhotoUrlHidden")) $("elCandPhotoUrlHidden").value = p.pagesUrl;
  if ($("elCandGhPhotoSelect")) $("elCandGhPhotoSelect").value = p.pagesUrl;
  const nmEl = $("elCandName");
  if (nmEl && !nmEl.value.trim()) {
    nmEl.value = p.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  }
  renderGitHubCanditatesPickerUI();
}

function onGitHubCandPhotoSelect() {
  const sel = $("elCandGhPhotoSelect");
  if (!sel || !sel.value) return;
  const opt = sel.options[sel.selectedIndex];
  const nm = opt?.dataset?.name || "";
  if ($("elCandPhotoFile") && nm) $("elCandPhotoFile").value = nm;
  if ($("elCandPhotoUrlHidden")) $("elCandPhotoUrlHidden").value = sel.value;
  const nmEl = $("elCandName");
  if (nmEl && !nmEl.value.trim() && nm) {
    nmEl.value = nm.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  }
  renderGitHubCanditatesPickerUI();
}

async function submitElectionCandidate(e) {
  e.preventDefault();
  const btn = $("elAddCandBtn");
  const upFile = $("elCandPhotoUpload")?.files?.[0];
  let photoUpload = null;
  if (upFile) {
    if (upFile.size > 5 * 1024 * 1024) return alert("Candidate photo must be under 5 MB.");
    photoUpload = {
      fileName: upFile.name,
      mimeType: "image/jpeg",
      base64: await fileToBase64(upFile, 640, 0.85)
    };
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Nomination..."; }
  try {
    const res = await apiCall({
      action: "saveElectionCandidate",
      post: ($("elCandPost")?.value || "").trim(),
      name: ($("elCandName")?.value || "").trim(),
      flatNo: ($("elCandFlat")?.value || "").trim(),
      slogan: ($("elCandSlogan")?.value || "").trim(),
      photoFile: ($("elCandPhotoFile")?.value || "").trim(),
      photoUrl: ($("elCandPhotoUrlHidden")?.value || $("elCandGhPhotoSelect")?.value || "").trim(),
      photoUpload
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok && res.election) {
      STATE.dashData.election = res.election;
      EL_STATE.drivePhotos = []; // Refresh folder list if new photo uploaded
      $("portalContent").innerHTML = viewElectionPortal();
      initElectionPortalTab();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "+ Add Nomination Candidate"; }
  }
}

async function removeElectionCandidate(candId) {
  if (!confirm("Remove this candidate nomination?")) return;
  const res = await apiCall({ action: "deleteElectionCandidate", candidateId: candId });
  alert(res.ok ? res.message : res.error);
  if (res.ok && res.election) {
    STATE.dashData.election = res.election;
    $("portalContent").innerHTML = viewElectionPortal();
    initElectionPortalTab();
  }
}

async function submitElectionOfflineData(e) {
  e.preventDefault();
  const offlineVotesByCandidate = {};
  document.querySelectorAll(".el-off-vote-inp").forEach(inp => {
    const cid = inp.dataset.cid;
    if (cid) offlineVotesByCandidate[cid] = Math.max(0, Math.floor(Number(inp.value || 0)));
  });
  const btn = $("elSaveOfflineBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Offline Data..."; }
  try {
    const res = await apiCall({
      action: "saveElectionOfflineData",
      offlineExcludedFlats: ($("elExcludedFlatsInp")?.value || "").trim(),
      offlineVotesByCandidate
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok && res.election) {
      STATE.dashData.election = res.election;
      $("portalContent").innerHTML = viewElectionPortal();
      initElectionPortalTab();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Save Offline Votes & Exclusions"; }
  }
}

function exportConfidentialElectionExcel() {
  const el = STATE.dashData?.election;
  if (!el) return alert("No election data available.");
  const brand = getSocietyBrand();
  const cfg = el.config || {};
  const t = el.turnout || {};
  const fn = `${brand.shortCode}_Election_Results_${getLocalTodayIso()}.xlsx`;
  if (typeof XLSX === "undefined") return alert("Excel library still loading. Please try again.");

  const sumAoA = [
    [`${brand.fullName.toUpperCase()} — CONFIDENTIAL ELECTION REPORT`],
    [`Election: ${cfg.title || "Managing Committee Election"} | Cycle: ${cfg.cycleId || ""}`],
    ["Metric", "Value"],
    ["Election Mode", cfg.mode === "ONLINE_OFFLINE" ? "Online + Offline" : "Online Only"],
    ["Voter Eligibility", cfg.allowTenantsVote ? "Members (Flat Owners) + Active Tenants" : "Members (Flat Owners) Only"],
    ["Start Time", cfg.startIso || "—"],
    ["End Time", cfg.endIso || "—"],
    ["Total Eligible Voters", Number(t.totalEligibleVoters || 0)],
    ["Online Ballots Cast", Number(t.onlineBallots || 0)],
    ["Offline Excluded Flats", Number(t.offlineBallots || 0)],
    ["Total Turnout", `${Number(t.totalBallots || 0)} (${Number(t.turnoutPct || 0)}%)`]
  ];

  const tallyAoA = [["Post", "Candidate Name", "Flat No.", "Online Votes", "Offline Votes", "Total Votes", "Vote Share (%)", "Result"]];
  (el.posts || []).forEach(p => {
    const winIds = new Set((p.winners || []).map(w => w.candidateId));
    p.candidates.slice().sort((a, b) => b.totalVotes - a.totalVotes).forEach(c => {
      tallyAoA.push([
        sanitizeExcelCell(p.post),
        sanitizeExcelCell(c.name),
        sanitizeExcelCell(c.flatNo || "—"),
        Number(c.onlineVotes || 0),
        Number(c.offlineVotes || 0),
        Number(c.totalVotes || 0),
        Number(c.pct || 0),
        winIds.has(c.candidateId) ? (p.isTie ? "TIE" : "WINNER") : ""
      ]);
    });
  });

  // Strictly confidential turnout audit — NO individual candidate choices exported!
  const auditAoA = [["Sr. No.", "Flat No.", "Voter Name", "Portal Role", "Voting Mode", "Timestamp"]];
  (el.voterAudit || []).forEach((v, i) => {
    auditAoA.push([i + 1, sanitizeExcelCell(v.flatNo), sanitizeExcelCell(v.voterName), sanitizeExcelCell(v.voterRole), sanitizeExcelCell(v.mode), sanitizeExcelCell(v.castAt)]);
  });
  (cfg.offlineExcludedFlats || []).forEach(f => {
    auditAoA.push([auditAoA.length, sanitizeExcelCell(f), "Offline Paper Ballot Flat", "Member", "Offline", "Excluded from Online"]);
  });

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.aoa_to_sheet(sumAoA); ws1["!cols"] = [{ wch: 32 }, { wch: 44 }];
  const ws2 = XLSX.utils.aoa_to_sheet(tallyAoA); ws2["!cols"] = [{ wch: 22 }, { wch: 26 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
  const ws3 = XLSX.utils.aoa_to_sheet(auditAoA); ws3["!cols"] = [{ wch: 8 }, { wch: 12 }, { wch: 26 }, { wch: 14 }, { wch: 14 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, ws1, "Summary");
  XLSX.utils.book_append_sheet(wb, ws2, "Post-Wise Tally");
  XLSX.utils.book_append_sheet(wb, ws3, "Confidential Turnout");
  saveExcelWorkbook(wb, fn);
}

/* ==================== MULTI-BURST WINNERS CONFETTI & VICTORY FANFARE ==================== */

function playElectionVictoryFanfare() {
  try {
    const ctx = unlockCallAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [[523.25, 0.0, 0.16], [659.25, 0.14, 0.16], [783.99, 0.28, 0.18], [1046.5, 0.44, 0.45]].forEach(([f, off, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + off);
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.linearRampToValueAtTime(0.18, now + off + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.03);
    });
  } catch (e) {}
}

function launchElectionConfettiBurst(withSound = false) {
  if (withSound) playElectionVictoryFanfare();
  const existing = document.getElementById("elConfettiCanvas");
  if (existing) existing.remove();

  const canvas = document.createElement("canvas");
  canvas.id = "elConfettiCanvas";
  canvas.className = "el-confetti-canvas";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const colors = ["#fbbf24", "#f59e0b", "#6366f1", "#38bdf8", "#34d399", "#f43f5e", "#ffffff"];
  const particles = [];

  const spawnBurst = (cx, cy, count) => {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 11;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 4.5,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        rot: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 14,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.0
      });
    }
  };

  // Multi-burst staggered fireworks explosion (matches Society Election Portal effect!)
  spawnBurst(canvas.width * 0.5, canvas.height * 0.35, 95);
  setTimeout(() => spawnBurst(canvas.width * 0.25, canvas.height * 0.42, 70), 320);
  setTimeout(() => spawnBurst(canvas.width * 0.75, canvas.height * 0.42, 70), 620);
  setTimeout(() => spawnBurst(canvas.width * 0.5, canvas.height * 0.28, 85), 980);

  let frames = 0;
  const step = () => {
    frames++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.vx *= 0.988;
      p.rot += p.vRot;
      p.life -= 0.009;
      if (p.life <= 0 || p.y > canvas.height + 40) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if ((particles.length > 0 || frames < 95) && frames < 260) {
      requestAnimationFrame(step);
    } else {
      canvas.remove();
    }
  };
  requestAnimationFrame(step);
}
/* ==================== ELECTION CANDIDATES LIBRARY UPLOAD / DELETE HELPERS ==================== */

let EL_ROW_PHOTO_CAND_ID = "";

async function loadProjectCandLibrary(showToast = false) {
  try {
    const res = await apiCall({ action: "listCandidateFolderPhotos" });
    if (res && res.ok) {
      EL_STATE.drivePhotos = res.photos || [];
      renderProjectCandLibraryStrip();
      if (showToast) alert(`Loaded ${EL_STATE.drivePhotos.length} uploaded photo(s) from project Canditates library.`);
    }
  } catch (e) {}
}

function renderProjectCandLibraryStrip() {
  const strip = $("elDriveLibStrip");
  if (!strip) return;
  const list = EL_STATE.drivePhotos || [];
  if (!list.length) {
    strip.innerHTML = `<small class="muted-text" style="padding:0.25rem;">No uploaded candidate photos yet. Click <b>📤 Upload to Canditates Library</b> above.</small>`;
    return;
  }
  strip.innerHTML = list.map((p, idx) => `
    <div class="el-gh-thumb" style="width:92px;">
      <img src="${esc(p.thumbUrl)}" alt="${esc(p.name)}" onclick="pickDriveCandLibIdx(${idx})" title="Click to select for new candidate" />
      <span title="${esc(p.name)}">${esc(p.name)}</span>
      <button type="button" class="btn btn-danger" style="padding:0.12rem 0.35rem;font-size:0.64rem;width:100%;margin-top:3px;" onclick="deleteCandLibPhoto('${esc(p.fileId)}','${esc(p.name)}')">🗑️ Delete</button>
    </div>`).join("");
}

function pickDriveCandLibIdx(idx) {
  const p = (EL_STATE.drivePhotos || [])[idx];
  if (!p) return;
  if ($("elCandPhotoFile")) $("elCandPhotoFile").value = p.name;
  if ($("elCandPhotoUrlHidden")) $("elCandPhotoUrlHidden").value = p.thumbUrl;
  const nmEl = $("elCandName");
  if (nmEl && !nmEl.value.trim()) nmEl.value = p.name.replace(/^\d+_/, "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  alert(`Selected photo "${p.name}" for the new candidate form.`);
}

function triggerCandLibPhotoUpload() {
  const inp = $("elLibUploadInp");
  if (inp) { inp.value = ""; inp.click(); }
}

async function handleCandLibPhotoUpload(inputEl) {
  const f = inputEl?.files?.[0];
  if (!f) return;
  inputEl.value = "";
  if (f.size > 5 * 1024 * 1024) return alert("Photo must be under 5 MB.");
  try {
    const b64 = await fileToBase64(f, 640, 0.85);
    const res = await apiCall({
      action: "uploadCandidateLibraryPhoto",
      labelName: f.name,
      photo: { fileName: f.name, mimeType: "image/jpeg", base64: b64 }
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      EL_STATE.drivePhotos = res.photos || [];
      renderProjectCandLibraryStrip();
    }
  } catch (err) {
    alert("Upload failed: " + (err.message || err));
  }
}

async function deleteCandLibPhoto(fileId, name) {
  if (!confirm(`Delete candidate photo "${name}" permanently from the Canditates library?`)) return;
  const res = await apiCall({ action: "deleteCandidateLibraryPhoto", fileId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    EL_STATE.drivePhotos = res.photos || [];
    if (res.election) STATE.dashData.election = res.election;
    if (STATE.activeTab === "electionPortal") {
      $("portalContent").innerHTML = viewElectionPortal();
      initElectionPortalTab();
    }
  }
}

function triggerCandRowPhotoChange(candId) {
  EL_ROW_PHOTO_CAND_ID = candId;
  const inp = $("elCandRowPhotoInp");
  if (inp) { inp.value = ""; inp.click(); }
}

async function handleCandRowPhotoUpload(inputEl) {
  const f = inputEl?.files?.[0];
  if (!f || !EL_ROW_PHOTO_CAND_ID) return;
  inputEl.value = "";
  if (f.size > 5 * 1024 * 1024) return alert("Photo must be under 5 MB.");
  const b64 = await fileToBase64(f, 640, 0.85);
  const res = await apiCall({
    action: "updateCandidatePhoto",
    candidateId: EL_ROW_PHOTO_CAND_ID,
    photoUpload: { fileName: f.name, mimeType: "image/jpeg", base64: b64 }
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok && res.election) {
    STATE.dashData.election = res.election;
    EL_STATE.drivePhotos = [];
    $("portalContent").innerHTML = viewElectionPortal();
    initElectionPortalTab();
  }
}

async function deleteCandidatePhotoAction(candId) {
  if (!confirm("Delete this candidate's photo?")) return;
  const res = await apiCall({ action: "updateCandidatePhoto", candidateId: candId, deleteOnly: true });
  alert(res.ok ? res.message : res.error);
  if (res.ok && res.election) {
    STATE.dashData.election = res.election;
    EL_STATE.drivePhotos = [];
    $("portalContent").innerHTML = viewElectionPortal();
    initElectionPortalTab();
  }
}

/* ==================== ADMIN MEMBERS & TENANTS MANAGER + PREVIOUS RECORDS ARCHIVE ==================== */

const RM_STATE = {
  subTab: "members",
  editingMember: null,
  editingTenant: null
};

function viewResidentManager() {
  if (STATE.user?.role !== "Admin") {
    return `<div class="card"><h3>🔒 Restricted</h3><p class="muted-text">Only Admin and Master Admin can manage Members, Tenants &amp; Previous Records.</p></div>`;
  }
  const mCnt = (STATE.dashData?.flats || []).length;
  const tCnt = (STATE.dashData?.tenants || []).length;
  const hCnt = (STATE.dashData?.residentHistory || []).length;

  return `
    <div class="card" style="border-left:5px solid #312e81;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0;color:#1e1b4b;">👥 Members &amp; Tenants Manager (Direct Google Sheet Sync + Permanent History Archive)</h3>
          <p class="muted-text" style="margin:0.2rem 0 0;font-size:0.84rem;">
            Add, edit, or delete Flat Owners (<b>FLAT Details</b>) and Tenants (<b>Tenant</b>) directly in Google Sheets. Every edited or deleted record is <b>automatically preserved in Previous Records Archive</b> (<code>Member_Tenant_History</code>) and remains visible only to Admin users.
          </p>
        </div>
      </div>

      <div class="rm-subtabs">
        <button type="button" class="rm-subtab-btn ${RM_STATE.subTab === "members" ? "active" : ""}" onclick="switchResidentSubTab('members')">🔑 Flat Owners / Members (${mCnt})</button>
        <button type="button" class="rm-subtab-btn ${RM_STATE.subTab === "tenants" ? "active" : ""}" onclick="switchResidentSubTab('tenants')">🏠 Active Tenants (${tCnt})</button>
        <button type="button" class="rm-subtab-btn ${RM_STATE.subTab === "history" ? "active" : ""}" onclick="switchResidentSubTab('history')">📜 Previous Records Archive (${hCnt})</button>
      </div>

      <div id="rmSubContent"></div>
    </div>`;
}

function switchResidentSubTab(tab) {
  RM_STATE.subTab = tab;
  RM_STATE.editingMember = null;
  RM_STATE.editingTenant = null;
  if (STATE.activeTab === "residentManager") {
    $("portalContent").innerHTML = viewResidentManager();
    renderResidentManagerContent();
  }
}

function renderResidentManagerContent() {
  const box = $("rmSubContent");
  if (!box) return;

  if (RM_STATE.subTab === "members") {
    const ed = RM_STATE.editingMember;
    const flats = STATE.dashData?.flats || [];
    box.innerHTML = `
      <div class="card" style="background:#f8fafc;border:1.5px solid #cbd5e1;">
        <h4 style="margin:0 0 0.65rem;color:#1e1b4b;">${ed ? `✏️ Edit Flat Owner — Flat ${esc(ed.flatNo)} (Previous record auto-archived)` : "➕ Add New Flat Owner / Member (to FLAT Details Sheet)"}</h4>
        <form onsubmit="submitAdminMemberForm(event)">
          <div class="grid grid-3" style="gap:0.7rem;">
            <div><label>Tower / Wing</label><input id="rmMemTower" value="${esc(ed ? ed.tower : "")}" placeholder="e.g., A / Main" /></div>
            <div><label>Flat No. *</label><input id="rmMemFlat" required value="${esc(ed ? ed.flatNo : "")}" placeholder="e.g., 401" /></div>
            <div><label>Owner / Member Full Name *</label><input id="rmMemName" required value="${esc(ed ? ed.ownerName : "")}" placeholder="Enter owner full name" /></div>
            <div><label>Mobile Number (10 digits)</label><input id="rmMemMobile" value="${esc(ed ? ed.mobile : "")}" placeholder="10-digit mobile" /></div>
            <div><label>Flat Type (e.g., 2BHK / 3BHK)</label><input id="rmMemType" value="${esc(ed ? ed.flatType : "")}" placeholder="e.g., 3BHK" /></div>
            <div>
              <label>Flat Occupancy Status</label>
              <select id="rmMemStatus">
                <option value="Open" ${(!ed || String(ed.flatStatus || "Open").toLowerCase() !== "closed") ? "selected" : ""}>Open / Occupied</option>
                <option value="Closed" ${(ed && String(ed.flatStatus || "").toLowerCase() === "closed") ? "selected" : ""}>Closed / Locked</option>
              </select>
            </div>
            <div><label>${ed ? "New Password (Optional)" : "Initial Password (Defaults to Flat@<No>)"}</label><input id="rmMemPass" type="text" placeholder="${ed ? "Leave blank to keep existing" : "Optional min 4 chars"}" /></div>
            <div style="grid-column:span 2;"><label>Reason / Remarks (Recorded in Previous Records Archive)</label><input id="rmMemReason" placeholder="e.g., Ownership transfer / Name correction / Mobile update" /></div>
          </div>
          <div style="margin-top:0.8rem;display:flex;gap:0.55rem;flex-wrap:wrap;">
            <button id="rmMemSaveBtn" type="submit" class="btn btn-success">${ed ? "✓ Update Member & Archive Previous Record" : "✓ Add Member to Google Sheet"}</button>
            ${ed ? `<button type="button" class="btn btn-outline" onclick="cancelEditAdminMember()">Cancel Edit</button>` : ""}
          </div>
        </form>
      </div>

      <div class="flex-between" style="margin-bottom:0.5rem;flex-wrap:wrap;gap:0.5rem;">
        <h4 style="margin:0;">All Active Members in <code>FLAT Details</code> (${flats.length})</h4>
        <input id="rmMemSearch" placeholder="Search Flat No., Name, Mobile..." oninput="filterRmMembersTable()" style="width:240px;margin:0;padding:0.4rem 0.65rem;font-size:0.82rem;" />
      </div>
      <div class="dash-scroll-table" style="max-height:420px;">
        <table>
          <thead><tr><th>Flat No.</th><th>Tower</th><th>Owner / Member Name</th><th>Mobile</th><th>Type &amp; Status</th><th>Actions</th></tr></thead>
          <tbody id="rmMemTbody"></tbody>
        </table>
      </div>`;
    filterRmMembersTable();
    return;
  }

  if (RM_STATE.subTab === "tenants") {
    const ed = RM_STATE.editingTenant;
    const flats = STATE.dashData?.flats || [];
    const tenants = STATE.dashData?.tenants || [];
    const flatOpts = flats.map(f => `<option value="${esc(f.flatNo)}" data-owner="${esc(f.ownerName)}" ${ed && ed["Flat No."] === f.flatNo ? "selected" : ""}>Flat ${esc(f.flatNo)} — ${esc(f.ownerName)}</option>`).join("");

    box.innerHTML = `
      <div class="card" style="background:#f8fafc;border:1.5px solid #cbd5e1;">
        <h4 style="margin:0 0 0.65rem;color:#1e1b4b;">${ed ? `✏️ Edit Tenant — ${esc(ed["Tenant Name"])} (Flat ${esc(ed["Flat No."])}) • Previous record auto-archived` : "➕ Add New Active Tenant (to Tenant Sheet)"}</h4>
        <form onsubmit="submitAdminTenantForm(event)">
          <div class="grid grid-3" style="gap:0.7rem;">
            <div>
              <label>Flat No. *</label>
              <select id="rmTenFlat" required onchange="onRmTenantFlatPick()">
                <option value="">-- Select Flat --</option>
                ${flatOpts}
              </select>
            </div>
            <div><label>Flat Owner Name</label><input id="rmTenOwner" value="${esc(ed ? (ed["Flat Owner"] || "") : "")}" placeholder="Auto-filled from flat" /></div>
            <div><label>Tenant Full Name *</label><input id="rmTenName" required value="${esc(ed ? (ed["Tenant Name"] || "") : "")}" placeholder="Enter tenant full name" /></div>
            <div><label>Tenant Mobile (10 digits)</label><input id="rmTenMobile" value="${esc(ed ? (ed["Mobile Number"] || "") : "")}" placeholder="10-digit mobile" /></div>
            <div><label>Tower / Wing</label><input id="rmTenTower" value="${esc(ed ? (ed["Tower/ Wing"] || "") : "")}" placeholder="Optional" /></div>
            <div><label>${ed ? "New Password (Optional)" : "Initial Password (Defaults to Tenant@123)"}</label><input id="rmTenPass" type="text" placeholder="${ed ? "Leave blank to keep existing" : "Optional min 4 chars"}" /></div>
            <div><label>Rent Deed Start Date</label><input id="rmTenStart" type="date" value="${esc(ed ? String(ed["Rent Deed Start Date"] || "").slice(0, 10) : "")}" /></div>
            <div><label>Rent Deed End Date</label><input id="rmTenEnd" type="date" value="${esc(ed ? String(ed["Rent Deed End Date"] || "").slice(0, 10) : "")}" /></div>
            <div>
              <label>Police Verification Status</label>
              <select id="rmTenPvStat">
                ${["Verified", "Submitted", "Pending"].map(v => `<option value="${v}" ${(ed && String(ed["Police Verification Status"] || "") === v) ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
            <div><label>PV Document (Optional PDF/Image)</label><input id="rmTenPvFile" type="file" accept="image/*,.pdf" /></div>
            <div style="grid-column:span 2;"><label>Reason / Remarks (Recorded in Previous Records Archive)</label><input id="rmTenReason" placeholder="e.g., Lease renewal / Name spelling fix / Mobile updated" /></div>
          </div>
          <div style="margin-top:0.8rem;display:flex;gap:0.55rem;flex-wrap:wrap;">
            <button id="rmTenSaveBtn" type="submit" class="btn btn-success">${ed ? "✓ Update Tenant & Archive Previous Record" : "✓ Add Tenant to Google Sheet"}</button>
            ${ed ? `<button type="button" class="btn btn-outline" onclick="cancelEditAdminTenant()">Cancel Edit</button>` : ""}
          </div>
        </form>
      </div>

      <div class="flex-between" style="margin-bottom:0.5rem;flex-wrap:wrap;gap:0.5rem;">
        <h4 style="margin:0;">Active Tenants in <code>Tenant</code> Sheet (${tenants.length})</h4>
        <input id="rmTenSearch" placeholder="Search Flat, Tenant Name, Owner..." oninput="filterRmTenantsTable()" style="width:240px;margin:0;padding:0.4rem 0.65rem;font-size:0.82rem;" />
      </div>
      <div class="dash-scroll-table" style="max-height:420px;">
        <table>
          <thead><tr><th>Flat</th><th>Tenant Name</th><th>Flat Owner</th><th>Mobile</th><th>Rent Tenure</th><th>PV Status</th><th>Actions</th></tr></thead>
          <tbody id="rmTenTbody"></tbody>
        </table>
      </div>`;
    filterRmTenantsTable();
    return;
  }

  const hist = STATE.dashData?.residentHistory || [];
  box.innerHTML = `
    <div class="flex-between" style="flex-wrap:wrap;gap:0.55rem;margin-bottom:0.75rem;">
      <div>
        <h4 style="margin:0;color:#1e1b4b;">📜 Previous Members &amp; Tenants Archive (<code>Member_Tenant_History</code> — ${hist.length} Records)</h4>
        <small class="muted-text">Permanent audit log of every edited, deleted, vacated, or restored Member &amp; Tenant record.</small>
      </div>
      <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
        <select id="rmHistTypeFilter" onchange="filterRmHistoryTable()" style="width:155px;margin:0;padding:0.38rem 0.55rem;font-size:0.8rem;">
          <option value="ALL">All Types</option>
          <option value="Member">Previous Members</option>
          <option value="Tenant">Previous Tenants</option>
        </select>
        <input id="rmHistSearch" placeholder="Search Flat, Name, Reason..." oninput="filterRmHistoryTable()" style="width:210px;margin:0;padding:0.38rem 0.65rem;font-size:0.8rem;" />
        <button type="button" class="btn btn-success" style="padding:0.38rem 0.75rem;font-size:0.78rem;" onclick="exportResidentHistoryExcel()">📥 Export Excel</button>
      </div>
    </div>
    <div class="dash-scroll-table" style="max-height:480px;">
      <table>
        <thead><tr><th>Date &amp; Action</th><th>Type</th><th>Flat</th><th>Previous Name &amp; Details</th><th>Change Summary &amp; Reason</th><th>By</th><th>Restore</th></tr></thead>
        <tbody id="rmHistTbody"></tbody>
      </table>
    </div>`;
  filterRmHistoryTable();
}

function filterRmMembersTable() {
  const tbody = $("rmMemTbody");
  if (!tbody) return;
  const q = ($("rmMemSearch")?.value || "").trim().toLowerCase();
  const list = (STATE.dashData?.flats || []).filter(f => {
    if (!q) return true;
    return `${f.flatNo} ${f.tower} ${f.ownerName} ${f.mobile} ${f.flatType}`.toLowerCase().includes(q);
  });
  tbody.innerHTML = list.length ? list.map(f => `
    <tr>
      <td><b>Flat ${esc(f.flatNo)}</b></td>
      <td>${esc(f.tower || "—")}</td>
      <td><b>${esc(f.ownerName)}</b></td>
      <td>${esc(f.mobile || "—")}</td>
      <td><span class="badge">${esc(f.flatType || "—")}</span> <span class="badge" style="background:${String(f.flatStatus).toLowerCase() === "closed" ? "#fee2e2;color:#991b1b" : "#dcfce7;color:#166534"};">${esc(f.flatStatus || "Open")}</span></td>
      <td style="white-space:nowrap;">
        <button type="button" class="btn btn-outline" style="padding:0.25rem 0.55rem;font-size:0.76rem;" onclick="startEditAdminMember('${esc(f.flatNo)}')">✏️ Edit</button>
        <button type="button" class="btn btn-danger" style="padding:0.25rem 0.55rem;font-size:0.76rem;" onclick="deleteAdminMemberAction(${Number(f.rowIndex || 0)},'${esc(f.flatNo)}','${esc(f.ownerName)}')">🗑️ Delete</button>
      </td>
    </tr>`).join("") : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No matching members found.</td></tr>`;
}

function startEditAdminMember(flatNo) {
  const f = (STATE.dashData?.flats || []).find(x => String(x.flatNo) === String(flatNo));
  if (!f) return;
  RM_STATE.editingMember = Object.assign({}, f);
  renderResidentManagerContent();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditAdminMember() {
  RM_STATE.editingMember = null;
  renderResidentManagerContent();
}

async function submitAdminMemberForm(e) {
  e.preventDefault();
  const ed = RM_STATE.editingMember;
  const btn = $("rmMemSaveBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving to Google Sheet..."; }
  try {
    const res = await apiCall({
      action: "adminSaveMember",
      mode: ed ? "edit" : "add",
      rowIndex: ed ? Number(ed.rowIndex || 0) : 0,
      originalFlatNo: ed ? ed.flatNo : "",
      tower: ($("rmMemTower")?.value || "").trim(),
      flatNo: ($("rmMemFlat")?.value || "").trim(),
      ownerName: ($("rmMemName")?.value || "").trim(),
      mobile: ($("rmMemMobile")?.value || "").trim(),
      flatType: ($("rmMemType")?.value || "").trim(),
      flatStatus: $("rmMemStatus")?.value || "Open",
      password: ($("rmMemPass")?.value || "").trim(),
      reason: ($("rmMemReason")?.value || "").trim()
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      RM_STATE.editingMember = null;
      localStorage.removeItem("gvh_public_cache");
      await refreshDashboard(true);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function deleteAdminMemberAction(rowIndex, flatNo, ownerName) {
  const reason = prompt(`Delete Member "${ownerName}" (Flat ${flatNo}) from FLAT Details Google Sheet?\n\nTheir previous record will be saved permanently in Previous Records Archive.\nEnter reason (optional):`, "Ownership transferred / Removed by Admin");
  if (reason === null) return;
  const res = await apiCall({ action: "adminDeleteMember", rowIndex, flatNo, reason });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}

function onRmTenantFlatPick() {
  const sel = $("rmTenFlat");
  if (!sel) return;
  const opt = sel.options[sel.selectedIndex];
  const owner = opt?.dataset?.owner || "";
  if (owner && $("rmTenOwner")) $("rmTenOwner").value = owner;
}

function filterRmTenantsTable() {
  const tbody = $("rmTenTbody");
  if (!tbody) return;
  const q = ($("rmTenSearch")?.value || "").trim().toLowerCase();
  const list = (STATE.dashData?.tenants || []).filter(t => {
    if (!q) return true;
    return `${t["Flat No."]} ${t["Tenant Name"]} ${t["Flat Owner"]} ${t["Mobile Number"]}`.toLowerCase().includes(q);
  });
  tbody.innerHTML = list.length ? list.map(t => `
    <tr>
      <td><b>Flat ${esc(t["Flat No."])}</b></td>
      <td><b>${esc(t["Tenant Name"])}</b></td>
      <td>${esc(t["Flat Owner"] || "—")}</td>
      <td>${esc(t["Mobile Number"] || "—")}</td>
      <td><small>${esc(String(t["Rent Deed Start Date"] || "").slice(0, 10) || "—")} → ${esc(String(t["Rent Deed End Date"] || "").slice(0, 10) || "Ongoing")}</small></td>
      <td><span class="badge">${esc(t["Police Verification Status"] || "Pending")}</span></td>
      <td style="white-space:nowrap;">
        <button type="button" class="btn btn-outline" style="padding:0.25rem 0.55rem;font-size:0.76rem;" onclick="startEditAdminTenant(${Number(t._row || 0)},'${esc(t["Tenant ID"] || "")}')">✏️ Edit</button>
        <button type="button" class="btn btn-danger" style="padding:0.25rem 0.55rem;font-size:0.76rem;" onclick="deleteAdminTenantAction(${Number(t._row || 0)},'${esc(t["Tenant ID"] || "")}','${esc(t["Flat No."])}','${esc(t["Tenant Name"])}')">🗑️ Delete</button>
      </td>
    </tr>`).join("") : `<tr><td colspan="7" class="muted-text" style="text-align:center;">No active tenants found.</td></tr>`;
}

function startEditAdminTenant(rowIdx, tenantId) {
  const t = (STATE.dashData?.tenants || []).find(x => (tenantId && String(x["Tenant ID"]) === String(tenantId)) || Number(x._row) === Number(rowIdx));
  if (!t) return;
  RM_STATE.editingTenant = Object.assign({}, t);
  renderResidentManagerContent();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditAdminTenant() {
  RM_STATE.editingTenant = null;
  renderResidentManagerContent();
}

async function submitAdminTenantForm(e) {
  e.preventDefault();
  const ed = RM_STATE.editingTenant;
  const btn = $("rmTenSaveBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Tenant..."; }
  try {
    let pvFile = null;
    const f = $("rmTenPvFile")?.files?.[0];
    if (f) {
      if (f.size > 8 * 1024 * 1024) return alert("PV document must be under 8 MB.");
      pvFile = { fileName: f.name, mimeType: f.type || "application/pdf", base64: await readRawFileAsBase64(f) };
    }
    const payload = {
      action: ed ? "adminEditTenant" : "saveTenantDetails",
      rowIndex: ed ? Number(ed._row || 0) : 0,
      tenantId: ed ? String(ed["Tenant ID"] || "") : "",
      tower: ($("rmTenTower")?.value || "").trim(),
      flatNo: ($("rmTenFlat")?.value || "").trim(),
      flatOwner: ($("rmTenOwner")?.value || "").trim(),
      tenantName: ($("rmTenName")?.value || "").trim(),
      tenantMobile: ($("rmTenMobile")?.value || "").trim(),
      tenantPassword: ($("rmTenPass")?.value || "").trim(),
      startDate: $("rmTenStart")?.value || "",
      endDate: $("rmTenEnd")?.value || "",
      policeStatus: $("rmTenPvStat")?.value || "Pending",
      tenantStatus: "Active",
      reason: ($("rmTenReason")?.value || "").trim(),
      pvFile
    };
    const res = await apiCall(payload);
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      RM_STATE.editingTenant = null;
      localStorage.removeItem("gvh_public_cache");
      await refreshDashboard(true);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function deleteAdminTenantAction(rowIdx, tenantId, flatNo, tenantName) {
  const reason = prompt(`Delete Tenant "${tenantName}" (Flat ${flatNo}) from Tenant Google Sheet?\n\nTheir complete previous record will be preserved in Previous Records Archive.\nEnter reason (optional):`, "Tenant vacated / Deleted by Admin");
  if (reason === null) return;
  const res = await apiCall({ action: "deleteTenant", rowIndex: rowIdx, tenantId, flatNo, tenantName, reason });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}

function filterRmHistoryTable() {
  const tbody = $("rmHistTbody");
  if (!tbody) return;
  const tf = $("rmHistTypeFilter")?.value || "ALL";
  const q = ($("rmHistSearch")?.value || "").trim().toLowerCase();
  const list = (STATE.dashData?.residentHistory || []).filter(h => {
    if (tf !== "ALL" && h.recordType !== tf) return false;
    if (q) {
      const hay = `${h.flatNo} ${h.name} ${h.ownerName} ${h.mobile} ${h.action} ${h.reason} ${h.newSummary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  tbody.innerHTML = list.length ? list.map(h => {
    const dt = h.archivedAt ? (h.archivedAt.includes("T") ? new Date(h.archivedAt).toLocaleString("en-IN") : h.archivedAt) : "—";
    const actBg = h.action === "DELETED" ? "#fee2e2;color:#991b1b" : (h.action === "RESTORED" ? "#dcfce7;color:#166534" : "#fef3c7;color:#92400e");
    const canRestore = h.action === "DELETED" || h.action === "VACATED";
    return `
      <tr>
        <td><small>${esc(dt)}</small><br><span class="badge" style="background:${actBg};">${esc(h.action)}</span></td>
        <td><span class="badge" style="background:${h.recordType === "Member" ? "#e0e7ff;color:#3730a3" : "#dbeafe;color:#1e40af"};">${esc(h.recordType)}</span></td>
        <td><b>Flat ${esc(h.flatNo)}</b>${h.tower ? `<br><small class="muted-text">${esc(h.tower)}</small>` : ""}</td>
        <td>
          <b>${esc(h.name)}</b>
          ${h.mobile ? `<br><small class="muted-text">📞 ${esc(h.mobile)}</small>` : ""}
          ${h.recordType === "Tenant" && h.ownerName ? `<br><small class="muted-text">Owner: ${esc(h.ownerName)}</small>` : ""}
          ${h.rentStart || h.rentEnd ? `<br><small class="muted-text">Tenure: ${esc(h.rentStart || "—")} → ${esc(h.rentEnd || "—")}</small>` : ""}
          ${h.pvDoc ? `<br><a href="${esc(h.pvDoc)}" target="_blank" rel="noopener" style="font-size:0.72rem;">📄 PV Doc</a>` : ""}
        </td>
        <td><small>${esc(h.newSummary || "—")}</small>${h.reason ? `<br><small style="color:#4338ca;font-weight:700;">Reason: ${esc(h.reason)}</small>` : ""}</td>
        <td><small>${esc(h.actionBy || "Admin")}</small></td>
        <td>${canRestore ? `<button type="button" class="btn btn-outline" style="padding:0.24rem 0.55rem;font-size:0.72rem;" onclick="restoreArchivedResidentAction('${esc(h.historyId)}')">♻️ Restore</button>` : "—"}</td>
      </tr>`;
  }).join("") : `<tr><td colspan="7" class="muted-text" style="text-align:center;padding:1.4rem;">No archived previous records yet.</td></tr>`;
}

async function restoreArchivedResidentAction(historyId) {
  const rec = (STATE.dashData?.residentHistory || []).find(x => x.historyId === historyId);
  if (!rec) return;
  if (!confirm(`Restore ${rec.recordType} "${rec.name}" (Flat ${rec.flatNo}) back to the live Google Sheet?`)) return;
  const res = await apiCall({
    action: "restoreArchivedResident",
    historyId: rec.historyId,
    recordType: rec.recordType,
    oldSnapshotJson: rec.oldSnapshotJson
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    localStorage.removeItem("gvh_public_cache");
    await refreshDashboard(true);
  }
}

function exportResidentHistoryExcel() {
  const hist = STATE.dashData?.residentHistory || [];
  if (!hist.length) return alert("No archived previous records to export.");
  if (typeof XLSX === "undefined") return alert("Excel library loading, please retry.");
  const brand = getSocietyBrand();
  const aoa = [
    [`${brand.fullName.toUpperCase()} — PREVIOUS MEMBERS & TENANTS ARCHIVE`],
    ["Archived At", "Action", "Type", "Flat No.", "Tower", "Previous Name", "Owner Name", "Mobile", "Flat Type", "Rent Start", "Rent End", "PV Status", "Change Summary", "Reason", "Action By"]
  ];
  hist.forEach(h => {
    aoa.push([
      sanitizeExcelCell(h.archivedAt), sanitizeExcelCell(h.action), sanitizeExcelCell(h.recordType),
      sanitizeExcelCell(h.flatNo), sanitizeExcelCell(h.tower), sanitizeExcelCell(h.name),
      sanitizeExcelCell(h.ownerName), sanitizeExcelCell(h.mobile), sanitizeExcelCell(h.flatType),
      sanitizeExcelCell(h.rentStart), sanitizeExcelCell(h.rentEnd), sanitizeExcelCell(h.pvStatus),
      sanitizeExcelCell(h.newSummary), sanitizeExcelCell(h.reason), sanitizeExcelCell(h.actionBy)
    ]);
  });
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [22, 12, 10, 10, 10, 22, 20, 14, 10, 12, 12, 12, 28, 24, 18].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws, "Previous Records");
  saveExcelWorkbook(wb, `${brand.shortCode}_Previous_Members_Tenants_Archive_${getLocalTodayIso()}.xlsx`);
}
/* ==================== ADMIN FORCE LOGOUT ALL DEVICES ==================== */

async function adminForceLogoutAction(scope = "ALL", keepSelf = true) {
  const msg = keepSelf
    ? "Force logout ALL users (Members, Tenants, Committee, Guards & other Admins) from all logged-in mobile apps & web browsers right now?\n\n(Your current Admin device will stay logged in.)"
    : "Force logout EVERYONE across all devices — INCLUDING your own current Admin session?";
  if (!confirm(msg)) return;
  const res = await apiCall({ action: "adminForceLogoutDevices", scope, keepSelf });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    if (res.loggedOutSelf) {
      logout("All device sessions were logged out by Admin.");
    } else {
      if (STATE.dashData) STATE.dashData.activeSessionsCount = Number(res.activeSessionsCount || 1);
      if (STATE.activeTab === "adminCms") renderActiveTab();
    }
  }
}

async function adminForceLogoutByRole() {
  const targetRole = $("flRoleSel")?.value || "Member";
  if (!confirm(`Force logout ALL logged-in "${targetRole}" devices right now?`)) return;
  const res = await apiCall({ action: "adminForceLogoutDevices", scope: "ROLE", targetRole, keepSelf: true });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    if (STATE.dashData && res.activeSessionsCount !== undefined) STATE.dashData.activeSessionsCount = Number(res.activeSessionsCount);
    if (STATE.activeTab === "adminCms") renderActiveTab();
  }
}

/* ==================== IPHONE (IOS) NATIVE PROFILE DOWNLOAD FIX (NO RAW XML!) ==================== */

function downloadIosAppProfile(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (IOS_APP_DOWNLOAD_URL) {
    window.open(IOS_APP_DOWNLOAD_URL, "_blank", "noopener");
    return;
  }
  const ua = navigator.userAgent || "";
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isSafari = isIos && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);

  if (isIos && !isSafari) {
    alert("Apple iOS only installs app profiles from Safari.\n\nPlease open this portal link in Safari, then tap 'Install iPhone App Profile' (or tap Share ⬆️ → Add to Home Screen).");
  }

  const dataUri = "data:application/x-apple-aspen-config;base64," + IOS_MOBILECONFIG_B64;
  if (isIos) {
    window.location.href = dataUri;
  } else {
    const a = document.createElement("a");
    a.href = dataUri;
    a.download = "Dixit-Society-iOS.mobileconfig";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

/* ==================== LAZY LOAD RESIDENT HISTORY ARCHIVE (FAST PORTAL LOGIN!) ==================== */

let RESIDENT_HISTORY_LOADED_ONCE = false;
async function autoLoadResidentHistoryIfNeeded() {
  if (STATE.user?.role !== "Admin") return;
  if (RESIDENT_HISTORY_LOADED_ONCE && (STATE.dashData?.residentHistory || []).length > 0) return;
  try {
    const res = await apiCall({ action: "getResidentHistory" });
    if (res && res.ok) {
      STATE.dashData.residentHistory = res.residentHistory || [];
      RESIDENT_HISTORY_LOADED_ONCE = true;
      if (STATE.activeTab === "residentManager") {
        $("portalContent").innerHTML = viewResidentManager();
        renderResidentManagerContent();
      }
    }
  } catch (e) {}
}

/* ==================== FLAT OWNER PAGE 8 TENANT KYSM APPROVAL MODAL ==================== */

let ACTIVE_OWNER_KYSM_REVIEW = null;

function openOwnerKysmReviewModal(idx = 0) {
  const list = STATE.dashData?.ownerPendingTenantKysms || [];
  const rec = list[idx];
  if (!rec) return;
  ACTIVE_OWNER_KYSM_REVIEW = rec;
  const fd = rec.formData || {};
  const famList = (fd.family || []).filter(f => String(f.name || "").trim());
  const vehList = (fd.vehicles || []).filter(v => String(v.regNo || v.model || "").trim());
  const todayIso = getLocalTodayIso();

  if ($("okrTitle")) $("okrTitle").textContent = `📋 Page 8 Owner Approval — Tenant ${rec.applicantName} (Flat ${rec.flatNo})`;
  if ($("okrSub")) $("okrSub").textContent = `Record ${rec.recordNo || ""} • Submitted by Tenant for your approval`;

  const body = $("okrBody");
  if (body) {
    body.innerHTML = `
      <div class="kysm-subcard" style="background:#f8fafc;">
        <strong style="color:#1e1b4b;">👤 Tenant Submitted KYSM Summary (Pages 1–7)</strong>
        <div class="grid grid-2" style="margin-top:0.5rem;font-size:0.84rem;gap:0.45rem;">
          <div><b>Tenant Name:</b> ${esc(fd.headName || rec.applicantName)}</div>
          <div><b>Mobile:</b> ${esc(fd.contactNo || rec.contactNo || "—")}</div>
          <div><b>Flat No.:</b> ${esc(rec.flatNo)}</div>
          <div><b>Emergency Contact:</b> ${esc(fd.emg1Name || "—")} (${esc(fd.emg1Phone || "—")})</div>
          <div><b>Family Members:</b> ${famList.length ? esc(famList.map(f => `${f.name} (${f.relation || ""})`).join(", ")) : "None listed"}</div>
          <div><b>Vehicles:</b> ${vehList.length ? esc(vehList.map(v => `${v.type || ""} ${v.model || ""} [${v.regNo || ""}]`).join(", ")) : "None listed"}</div>
        </div>
        ${rec.folderUrl && String(rec.folderUrl).startsWith("http") ? `<div style="margin-top:0.5rem;"><a class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.76rem;text-decoration:none;" href="${esc(rec.folderUrl)}" target="_blank" rel="noopener">📂 View Tenant Uploaded IDs &amp; Docs</a></div>` : ""}
      </div>

      <div class="kysm-sec-title" style="margin-top:0.85rem;">Page 8 of 8 — Flat Owner Undertaking &amp; Approval</div>
      <div class="kysm-subcard">
        <ol class="kysm-decl-list">
          <li>Yes, I, as the legal owner of Flat No. <b>${esc(rec.flatNo)}</b>, acknowledge and confirm that the tenant's information is true and accurate, that I have rented/leased the flat after completing necessary legal verifications, and assume responsibility for their conduct.</li>
          <li>Yes, I ensure that the tenant/lessee will adhere to Society Rules &amp; Regulations (Ref No. ${esc(getSocietyBrand().rulesBookletRef)}), and I shall withdraw possession rights if found guilty after repeated society complaints.</li>
          <li>Yes, I affirm that in the event of any damage to society or member property, the tenant/lessee (and failing them, I as the flat owner) shall bear repair or replacement expenses.</li>
          <li>Yes, I assure that before granting or withdrawing possession rights of my flat to a tenant/lessee, I shall obtain an official NOC from the society.</li>
        </ol>

        <form onsubmit="submitOwnerKysmApproval(event)">
          <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;margin:0.65rem 0;">
            <input type="checkbox" id="okrAcceptChk" required style="width:18px;height:18px;margin:0;" />
            <span><b>I confirm &amp; approve Page 8 Owner Undertaking for Tenant ${esc(rec.applicantName)} *</b></span>
          </label>
          <div class="grid grid-3" style="gap:0.6rem;">
            <div><label>Owner Name *</label><input id="okrOwnerName" required value="${esc(STATE.user?.name || "")}" /></div>
            <div><label>Date *</label><input id="okrDate" type="date" required value="${todayIso}" /></div>
            <div><label>Place *</label><input id="okrPlace" required value="Jaipur" /></div>
          </div>
          <label style="margin-top:0.4rem;">Upload Owner Signature (Optional Image)</label>
          <input id="okrSignFile" type="file" accept="image/*" />
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;margin-top:0.85rem;">
            <button id="okrApproveBtn" type="submit" class="btn btn-success" style="flex:1;">✅ Approve Tenant KYSM (Page 8)</button>
            <button type="button" class="btn btn-danger" onclick="sendBackTenantKysmForRefill()">↩️ Send Back to Re-Fill</button>
          </div>
        </form>
      </div>`;
  }
  $("ownerKysmReviewModal")?.classList.remove("hidden");
}

function closeOwnerKysmReviewModal() {
  $("ownerKysmReviewModal")?.classList.add("hidden");
  ACTIVE_OWNER_KYSM_REVIEW = null;
}

async function submitOwnerKysmApproval(e) {
  e.preventDefault();
  const rec = ACTIVE_OWNER_KYSM_REVIEW;
  if (!rec) return;
  const btn = $("okrApproveBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Approving Page 8..."; }
  try {
    let ownerSignFile = null;
    const f = $("okrSignFile")?.files?.[0];
    if (f) {
      ownerSignFile = { fileName: f.name, mimeType: "image/jpeg", base64: await fileToBase64(f, 500, 0.8) };
    }
    const res = await apiCall({
      action: "decideTenantKysmByOwner",
      kysmId: rec.kysmId,
      decision: "Approved",
      ownerDeclName: ($("okrOwnerName")?.value || STATE.user?.name || "").trim(),
      ownerDeclDate: $("okrDate")?.value || getLocalTodayIso(),
      ownerDeclPlace: ($("okrPlace")?.value || "Jaipur").trim(),
      ownerSignFile
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      closeOwnerKysmReviewModal();
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✅ Approve Tenant KYSM (Page 8)"; }
  }
}

async function sendBackTenantKysmForRefill() {
  const rec = ACTIVE_OWNER_KYSM_REVIEW;
  if (!rec) return;
  const remark = prompt(`Enter remark for Tenant ${rec.applicantName} explaining what needs correction in their KYSM form:`, "Please upload clear ID proof / update family & vehicle details and re-submit.");
  if (remark === null) return;
  const res = await apiCall({
    action: "decideTenantKysmByOwner",
    kysmId: rec.kysmId,
    decision: "Refill",
    remark
  });
  alert(res.ok ? res.message : res.error);
  if (res.ok) {
    closeOwnerKysmReviewModal();
    await refreshDashboard(true);
  }
}

/* ==================== MENT SERVICE: SOCIETY MAINTENANCE JOBS & GUIDELINES HUB ==================== */

const MENT_JOB_CATEGORIES = [
  "Lift / Elevator Servicing & AMC",
  "Overhead & Underground Water Tank Cleaning",
  "Sewage Treatment Plant (STP) Servicing",
  "DG Set / Power Backup Maintenance",
  "Electrical Panel & Common Area Lighting",
  "Plumbing, Booster Pump & Main Pipeline Repair",
  "Fire Fighting System & Extinguisher Refilling",
  "CCTV, Intercom & Boom Barrier Maintenance",
  "Terrace / External Wall Waterproofing & Seepage",
  "Building Painting & Exterior Touch-Up",
  "Civil, Plaster, Tile & Staircase Repair",
  "Gardening, Lawn & Landscaping",
  "Pest Control, Fogging & Anti-Termite Treatment",
  "Clubhouse, Gym & Community Hall Maintenance",
  "Swimming Pool Filtration & Cleaning",
  "Solar Panel & Inverter Servicing",
  "Basement Parking, Markings & Driveway Repair",
  "Security Cabin, Main Gate & Fabrication Work",
  "Waste Management & Garbage Chute Cleaning",
  "Rainwater Harvesting Pit Cleaning",
  "Other (Specify Custom)"
];

let EDITING_MAINT_JOB = null;
let EDITING_MAINT_GUIDE = null;

function viewMaintenanceHub() {
  const canEdit = STATE.user?.role === "Admin" || STATE.user?.subRole === "Ment";
  const isAdmin = STATE.user?.role === "Admin";
  const isApprover = isAdmin || STATE.user?.subRole === "Account" || STATE.user?.subRole === "Head";
  const jobs = STATE.dashData?.maintenanceJobs || [];
  const guides = STATE.dashData?.maintenanceGuidelines || [];
  const chgReqs = STATE.dashData?.maintChangeRequests || [];
  const proposals = jobs.filter(j => j.stage === "Proposal");
  const ongoing = jobs.filter(j => j.stage === "Ongoing");
  const upcoming = jobs.filter(j => j.stage === "Upcoming");
  const completed = jobs.filter(j => j.stage === "Completed");
  const ed = EDITING_MAINT_JOB;
  const edG = EDITING_MAINT_GUIDE;
  const edIsOther = ed && !MENT_JOB_CATEGORIES.includes(ed.category);
  const todayIso = getLocalTodayIso();
  const isEdCompleted = ed && ed.stage === "Completed";

  const renderJobCard = j => {
    const stCls = j.stage === "Proposal" ? "stage-proposal" : (j.stage === "Ongoing" ? "stage-ongoing" : (j.stage === "Upcoming" ? "stage-upcoming" : "stage-completed"));
    const stBadge = j.stage === "Proposal"
      ? `<span class="badge" style="background:#ede9fe;color:#5b21b6;">📋 PROPOSAL (NEAR FUTURE)</span>`
      : (j.stage === "Ongoing"
        ? `<span class="badge" style="background:#fef3c7;color:#92400e;">🔧 ONGOING (${j.progressPct}%)</span>`
        : (j.stage === "Upcoming"
          ? `<span class="badge" style="background:#e0e7ff;color:#3730a3;">📅 UPCOMING</span>`
          : `<span class="badge" style="background:#dcfce7;color:#166534;">✅ COMPLETED (Exact Cost)</span>`));
    const accBadge = j.stage === "Completed" && j.accountStatus
      ? `<span class="badge" style="margin-left:4px;background:${j.accountStatus === "Returned by Account" ? "#fee2e2;color:#991b1b" : (j.accountStatus === "Verified by Account" ? "#dcfce7;color:#166534" : "#e0f2fe;color:#0369a1")};">${esc(j.accountStatus)}</span>`
      : "";
    const canDirectEdit = isAdmin || (canEdit && (j.stage !== "Completed" || j.accountStatus === "Returned by Account"));
    const canDirectDelete = isAdmin || (canEdit && j.stage !== "Completed");
    const needTwoStage = canEdit && !isAdmin && j.stage === "Completed" && j.accountStatus !== "Returned by Account";

    return `
      <div class="ment-job-card ${stCls}">
        <div class="flex-between" style="flex-wrap:wrap;gap:0.45rem;">
          <div>
            ${stBadge}
            <span class="badge" style="margin-left:4px;">${esc(j.category)}</span>
            ${accBadge}
            <h4 style="margin:0.4rem 0 0.15rem;color:#0f172a;">${esc(j.title)}</h4>
          </div>
          ${j.costAmount > 0 ? `<div style="text-align:right;"><div style="font-size:0.7rem;color:#64748b;font-weight:700;">${j.stage === "Completed" ? "Exact Approved Cost" : `${esc(j.costPrecision)} Cost`}</div><div style="font-weight:900;font-size:1.05rem;color:#b45309;">₹${Number(j.costAmount).toLocaleString("en-IN")}</div></div>` : ""}
        </div>
        ${j.description ? `<p style="margin:0.35rem 0;font-size:0.85rem;color:#334155;">${esc(j.description)}</p>` : ""}
        ${j.accountRemark && j.stage === "Completed" ? `<div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:0.4rem 0.6rem;font-size:0.8rem;color:#991b1b;margin:0.35rem 0;"><b>Account Remark:</b> ${esc(j.accountRemark)}</div>` : ""}
        <div class="event-meta-row">
          ${j.startDate ? `<span class="event-meta-chip">🟢 Start (${esc(j.startPrecision)}): ${esc(j.startDate)}</span>` : ""}
          ${j.endDate ? `<span class="event-meta-chip">🔴 End / Tenure (${esc(j.endPrecision)}): ${esc(j.endDate)}</span>` : ""}
          ${j.vendor ? `<span class="event-meta-chip">👷 Vendor: ${esc(j.vendor)}</span>` : ""}
        </div>
        ${j.attachmentUrl && String(j.attachmentUrl).startsWith("http") ? `<div style="margin-top:0.45rem;"><a class="btn btn-outline" style="padding:0.22rem 0.6rem;font-size:0.75rem;text-decoration:none;" href="${esc(j.attachmentUrl)}" target="_blank" rel="noopener">📎 ${esc(j.attachmentName || "View Attachment")}</a></div>` : ""}
        ${j.stage === "Ongoing" ? `<div class="ment-prog-track"><div class="ment-prog-fill" style="width:${j.progressPct}%;"></div></div>` : ""}
        <div class="flex-between" style="margin-top:0.55rem;flex-wrap:wrap;gap:0.4rem;">
          <small class="muted-text">Updated by ${esc(j.updatedBy || "Maintenance Team")}</small>
          <div style="display:flex;gap:0.38rem;flex-wrap:wrap;">
            ${canDirectEdit ? `<button type="button" class="btn btn-outline" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="editMaintenanceJob('${esc(j.jobId)}')">${j.accountStatus === "Returned by Account" ? "🔁 Re-Check &amp; Edit" : "✏️ Edit"}</button>` : ""}
            ${canDirectDelete ? `<button type="button" class="btn btn-danger" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="removeMaintenanceJob('${esc(j.jobId)}')">🗑️ Delete</button>` : ""}
            ${needTwoStage ? `
              <button type="button" class="btn btn-outline" style="padding:0.22rem 0.55rem;font-size:0.74rem;border-color:#d97706;color:#92400e;" onclick="requestCompletedJobApproval('${esc(j.jobId)}','EDIT')">📝 Request Edit (2-Stage)</button>
              <button type="button" class="btn btn-danger" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="requestCompletedJobApproval('${esc(j.jobId)}','DELETE')">🗑️ Request Delete (2-Stage)</button>
            ` : ""}
          </div>
        </div>
      </div>`;
  };

  const pendingChgReqs = chgReqs.filter(r => r.finalStatus === "Pending");
  const approvalsCardHtml = (isApprover || canEdit) && pendingChgReqs.length ? `
    <div class="card" style="border-left:5px solid #d97706;background:#fffbeb;margin-bottom:1rem;">
      <h3 style="margin:0 0 0.5rem;color:#92400e;">🔐 Completed Job Edit / Delete Requests (2-Stage: Account &amp; Head / Admin)</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Job</th><th>Action</th><th>Reason</th><th>Requested By</th><th>Account</th><th>Head</th><th>Decision</th></tr></thead>
          <tbody>
            ${pendingChgReqs.map(r => `
              <tr>
                <td><b>${esc(r.jobTitle)}</b></td>
                <td><span class="badge">${esc(r.actionType)}</span></td>
                <td>${esc(r.reason)}</td>
                <td>${esc(r.requestedBy)}</td>
                <td><span class="badge">${esc(r.accountApproval)}</span></td>
                <td><span class="badge">${esc(r.headApproval)}</span></td>
                <td style="white-space:nowrap;">
                  ${isApprover ? `
                    <button type="button" class="btn btn-success" style="padding:0.25rem 0.55rem;font-size:0.74rem;" onclick="decideCompletedJobReqAction('${esc(r.reqId)}','Approved')">✓ Approve</button>
                    <button type="button" class="btn btn-danger" style="padding:0.25rem 0.55rem;font-size:0.74rem;" onclick="decideCompletedJobReqAction('${esc(r.reqId)}','Rejected')">✕ Reject</button>
                  ` : `<small class="muted-text">Waiting approval</small>`}
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>` : "";

  const formsHtml = canEdit ? `
    <div class="grid grid-3" style="margin-bottom:1.1rem;gap:0.9rem;">
      <div class="card" style="border-top:4px solid #7c3aed;">
        <h3>📋 1. Proposal of Near Future Maintenance Job</h3>
        <form onsubmit="submitMaintenanceProposal(event)">
          <label for="mpCategory">Maintenance Job Type *</label>
          <select id="mpCategory" onchange="onMaintPropCatChange()">
            ${MENT_JOB_CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
          </select>
          <div id="mpCustomCatWrap" class="hidden">
            <label for="mpCustomCat">Custom Type *</label>
            <input id="mpCustomCat" placeholder="Enter custom type" />
          </div>
          <label for="mpTitle">Proposal Headline / Work Title *</label>
          <input id="mpTitle" required placeholder="e.g., Solar Inverter Upgrade Proposal" />
          <label for="mpDesc">Proposal Justification &amp; Scope *</label>
          <textarea id="mpDesc" rows="3" required placeholder="Explain scope, benefits & vendor quotes..."></textarea>
          <div class="grid grid-2" style="gap:0.5rem;">
            <div><label for="mpTargetDate">Proposed Start / Window</label><input id="mpTargetDate" type="date" value="${todayIso}" /></div>
            <div><label for="mpCost">Approx Estimate (₹)</label><input id="mpCost" type="number" min="0" placeholder="e.g., 45000" /></div>
          </div>
          <label for="mpVendor">Proposed Vendor / Quotation Ref</label>
          <input id="mpVendor" placeholder="Optional vendor name" />
          <label for="mpAttFile">📎 Proposal / Quotation Attachment (PDF/Image, max 8 MB)</label>
          <input id="mpAttFile" type="file" accept="image/*,.pdf" />
          <button id="mpSaveBtn" type="submit" class="btn" style="background:#7c3aed;color:#fff;margin-top:0.4rem;">📋 Save Maintenance Proposal</button>
        </form>
      </div>

      <div class="card" style="border-top:4px solid #d97706;">
        <h3>🛠️ 2. ${ed ? `Edit Job — ${esc(ed.title)}` : "Add Ongoing / Upcoming / Completed Job"}</h3>
        <form onsubmit="submitMaintenanceJob(event)">
          <div class="grid grid-2" style="gap:0.5rem;">
            <div>
              <label for="mjStage">Job Status / Stage *</label>
              <select id="mjStage" required onchange="onMaintStageChange()">
                <option value="Proposal" ${(ed && ed.stage === "Proposal") ? "selected" : ""}>📋 Proposal (Near Future)</option>
                <option value="Ongoing" ${(!ed || ed.stage === "Ongoing") ? "selected" : ""}>🔧 Ongoing Job</option>
                <option value="Upcoming" ${(ed && ed.stage === "Upcoming") ? "selected" : ""}>📅 Upcoming Job</option>
                <option value="Completed" ${(ed && ed.stage === "Completed") ? "selected" : ""}>✅ Completed Job (To Accounts)</option>
              </select>
            </div>
            <div>
              <label for="mjProgress">Progress (%)</label>
              <input id="mjProgress" type="number" min="0" max="100" value="${ed ? Number(ed.progressPct || 0) : 25}" />
            </div>
          </div>

          <label for="mjCategory">Maintenance Job Type *</label>
          <select id="mjCategory" onchange="onMaintCatChange()">
            ${MENT_JOB_CATEGORIES.map(c => `<option value="${esc(c)}" ${(ed && (ed.category === c || (edIsOther && c === "Other (Specify Custom)"))) ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          <div id="mjCustomCatWrap" class="${edIsOther ? "" : "hidden"}">
            <label for="mjCustomCat">Custom Job Type *</label>
            <input id="mjCustomCat" value="${edIsOther ? esc(ed.category) : ""}" placeholder="Enter custom maintenance category" />
          </div>

          <label for="mjTitle">Job Title *</label>
          <input id="mjTitle" required value="${ed ? esc(ed.title) : ""}" placeholder="e.g., Block A Tank Cleaning" />

          <label for="mjDesc">Work Scope / Details</label>
          <textarea id="mjDesc" rows="2" placeholder="Work details, affected areas...">${ed ? esc(ed.description) : ""}</textarea>

          <div class="grid grid-2" style="gap:0.5rem;">
            <div><label for="mjStart">Start Date</label><input id="mjStart" type="date" value="${ed ? esc(ed.startDate) : todayIso}" /></div>
            <div>
              <label for="mjStartPrec">Start Precision</label>
              <select id="mjStartPrec">
                <option value="Exact" ${(!ed || ed.startPrecision === "Exact") ? "selected" : ""}>Exact Date</option>
                <option value="Approx" ${(ed && ed.startPrecision === "Approx") ? "selected" : ""}>Approx Date</option>
              </select>
            </div>
            <div><label for="mjEnd">Close / End Date or Tenure *</label><input id="mjEnd" value="${ed ? esc(ed.endDate) : ""}" placeholder="e.g., 2026-12-22" required /></div>
            <div>
              <label for="mjEndPrec">End Precision</label>
              <select id="mjEndPrec">
                <option value="Exact" ${(ed && ed.endPrecision === "Exact") ? "selected" : ""}>Exact</option>
                <option value="Approx" ${(!ed || ed.endPrecision === "Approx") ? "selected" : ""}>Approx</option>
              </select>
            </div>
            <div><label for="mjCost">Expenditure Costing (₹)</label><input id="mjCost" type="number" min="0" value="${ed ? Number(ed.costAmount || 0) : ""}" placeholder="e.g., 18500" /></div>
            <div>
              <label for="mjCostPrec">Costing Precision</label>
              <select id="mjCostPrec" ${isEdCompleted ? "disabled" : ""}>
                <option value="Approx" ${(!ed || (ed.costPrecision === "Approx" && !isEdCompleted)) ? "selected" : ""}>Approx Estimate</option>
                <option value="Exact" ${(isEdCompleted || (ed && ed.costPrecision === "Exact")) ? "selected" : ""}>Exact Approved Cost</option>
              </select>
            </div>
          </div>

          <label for="mjVendor">Contractor / Vendor Name</label>
          <input id="mjVendor" value="${ed ? esc(ed.vendor) : ""}" placeholder="Optional vendor name" />

          <label for="mjAttFile">📎 Attachment (${ed && ed.attachmentName ? `Current: ${esc(ed.attachmentName)}` : "Bill / Work Order PDF or Image"})</label>
          <input id="mjAttFile" type="file" accept="image/*,.pdf" />
          ${ed && ed.attachmentUrl ? `
            <label style="display:flex;align-items:center;gap:0.45rem;margin:0.3rem 0 0.45rem;cursor:pointer;font-size:0.78rem;color:#991b1b;font-weight:700;">
              <input id="mjRemoveAttChk" type="checkbox" style="width:16px;height:16px;margin:0;" />
              <span>Remove existing attachment (${esc(ed.attachmentName || "file")})</span>
            </label>` : ""}

          <label style="display:flex;align-items:center;gap:0.45rem;margin:0.45rem 0 0.65rem;cursor:pointer;font-size:0.8rem;font-weight:700;">
            <input id="mjNotifyChk" type="checkbox" checked style="width:16px;height:16px;margin:0;" />
            <span>🔔 Notify residents</span>
          </label>

          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button id="mjSaveBtn" type="submit" class="btn btn-success">${ed ? "✓ Update Job" : "✓ Save Maintenance Job"}</button>
            ${ed ? `<button type="button" class="btn btn-outline" onclick="cancelEditMaintJob()">Cancel</button>` : ""}
          </div>
        </form>
      </div>

      <div class="card" style="border-top:4px solid #312e81;">
        <h3>📢 3. ${edG ? `Edit Guideline — ${esc(edG.title)}` : "Publish Advice, Suggestions & Guidelines"}</h3>
        <form onsubmit="submitMaintGuideline(event)">
          <label for="mgCategory">Advisory Category</label>
          <select id="mgCategory">
            ${["Maintenance Guideline", "Resident Advice & Precaution", "Suggestion / Best Practice", "Water / Power Shutdown Advisory", "Lift / Safety Guideline"].map(c => `<option ${(edG && edG.category === c) ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          <label for="mgTarget">Target Audience</label>
          <select id="mgTarget">
            <option value="All" ${(!edG || edG.targetPortal === "All") ? "selected" : ""}>All Portals (Members, Tenants &amp; Committee)</option>
            <option value="Member" ${(edG && edG.targetPortal === "Member") ? "selected" : ""}>Members (Flat Owners) Only</option>
            <option value="Tenant" ${(edG && edG.targetPortal === "Tenant") ? "selected" : ""}>Tenants Only</option>
          </select>
          <label for="mgTitle">Headline / Subject *</label>
          <input id="mgTitle" required value="${edG ? esc(edG.title) : ""}" placeholder="e.g., Water Conservation Guidelines" />
          <label for="mgMsg">Detailed Advice, Suggestions &amp; Guidelines *</label>
          <textarea id="mgMsg" rows="4" required placeholder="Write instructions or precautions...">${edG ? esc(edG.message) : ""}</textarea>
          <label for="mgAttFile">📎 Attachment (${edG && edG.attachmentName ? `Current: ${esc(edG.attachmentName)}` : "PDF or Image, max 8 MB"})</label>
          <input id="mgAttFile" type="file" accept="image/*,.pdf" />
          ${edG && edG.attachmentUrl ? `
            <label style="display:flex;align-items:center;gap:0.45rem;margin:0.35rem 0 0.5rem;cursor:pointer;font-size:0.78rem;color:#991b1b;font-weight:700;">
              <input id="mgRemoveAttChk" type="checkbox" style="width:16px;height:16px;margin:0;" />
              <span>Remove existing attachment (${esc(edG.attachmentName || "file")})</span>
            </label>` : ""}
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.45rem;">
            <button id="mgPubBtn" type="submit" class="btn" style="background:#312e81;color:#fff;">${edG ? "✓ Update Guideline" : "📢 Publish Guideline"}</button>
            ${edG ? `<button type="button" class="btn btn-outline" onclick="cancelEditMaintGuideline()">Cancel</button>` : ""}
          </div>
        </form>
      </div>
    </div>` : "";

  return `
    ${approvalsCardHtml}
    ${formsHtml}
    <div class="grid grid-3" style="gap:0.9rem;">
      <div class="card">
        <h3>📋 Proposals of Near Future Jobs (${proposals.length})</h3>
        ${proposals.length ? proposals.map(renderJobCard).join("") : `<p class="muted-text">No near-future proposals listed yet.</p>`}
      </div>
      <div class="card">
        <h3>🔧 Ongoing Maintenance Jobs (${ongoing.length})</h3>
        ${ongoing.length ? ongoing.map(renderJobCard).join("") : `<p class="muted-text">No ongoing maintenance work right now.</p>`}
      </div>
      <div class="card">
        <h3>📅 Upcoming Scheduled Jobs (${upcoming.length})</h3>
        ${upcoming.length ? upcoming.map(renderJobCard).join("") : `<p class="muted-text">No upcoming maintenance scheduled yet.</p>`}
      </div>
    </div>

    <div class="card" style="margin-top:1rem;">
      <h3>📘 Maintenance Advice, Suggestions &amp; Guidelines (${guides.length})</h3>
      ${guides.length ? guides.map(g => `
        <div class="event-item-card" style="border-left-color:#d97706;">
          <div class="flex-between" style="flex-wrap:wrap;gap:0.4rem;">
            <div>
              <span class="badge" style="background:#fef3c7;color:#92400e;">${esc(g.category)}</span>
              <span class="badge">${esc(g.targetPortal)} • ${esc(g.date)}</span>
              ${g.status === "Hidden" ? `<span class="badge" style="background:#fee2e2;color:#991b1b;">Hidden</span>` : ""}
              <h4 style="margin:0.35rem 0 0;color:#1e1b4b;">${esc(g.title)}</h4>
            </div>
            ${canEdit ? `
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                <button type="button" class="btn btn-outline" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="editMaintGuideline('${esc(g.guideId)}')">✏️ Edit</button>
                <button type="button" class="btn btn-outline" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="toggleMaintGuidelineAction('${esc(g.guideId)}')">${g.status === "Hidden" ? "Show" : "Hide"}</button>
                <button type="button" class="btn btn-danger" style="padding:0.22rem 0.55rem;font-size:0.74rem;" onclick="deleteMaintGuidelineAction('${esc(g.guideId)}')">🗑️ Delete</button>
              </div>` : ""}
          </div>
          <p style="margin:0.4rem 0 0;color:#334155;white-space:pre-wrap;">${esc(g.message)}</p>
          ${g.attachmentUrl && String(g.attachmentUrl).startsWith("http") ? `<div style="margin-top:0.5rem;"><a class="btn btn-outline" style="padding:0.28rem 0.68rem;font-size:0.78rem;text-decoration:none;display:inline-flex;align-items:center;gap:0.3rem;" href="${esc(g.attachmentUrl)}" target="_blank" rel="noopener">📎 ${esc(g.attachmentName || "View Attachment")}</a></div>` : ""}
          <small class="muted-text" style="display:block;margin-top:0.4rem;">Shared by: ${esc(g.postedBy || "Maintenance Secretary")}</small>
        </div>`).join("") : `<p class="muted-text">No maintenance guidelines published yet.</p>`}
    </div>

    ${completed.length ? `
      <div class="card" style="margin-top:1rem;">
        <h3>✅ Completed Maintenance Jobs (${completed.length}) — Forwarded to Account Consumption</h3>
        ${completed.slice(0, 20).map(renderJobCard).join("")}
      </div>` : ""}`;
}

function onMaintCatChange() {
  const isOther = $("mjCategory")?.value === "Other (Specify Custom)";
  $("mjCustomCatWrap")?.classList.toggle("hidden", !isOther);
}

function editMaintenanceJob(jobId) {
  const j = (STATE.dashData?.maintenanceJobs || []).find(x => x.jobId === jobId);
  if (!j) return;
  EDITING_MAINT_JOB = Object.assign({}, j);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditMaintJob() {
  EDITING_MAINT_JOB = null;
  renderActiveTab();
}

function onMaintStageChange() {
  const st = $("mjStage")?.value || "Ongoing";
  const cp = $("mjCostPrec");
  if (cp) {
    if (st === "Completed") {
      cp.value = "Exact";
      cp.disabled = true;
    } else {
      cp.disabled = false;
    }
  }
  if (st === "Completed" && $("mjProgress")) $("mjProgress").value = 100;
}

function onMaintPropCatChange() {
  const isOther = $("mpCategory")?.value === "Other (Specify Custom)";
  $("mpCustomCatWrap")?.classList.toggle("hidden", !isOther);
}

async function submitMaintenanceProposal(e) {
  e.preventDefault();
  const catSel = $("mpCategory")?.value || "General Maintenance";
  const category = catSel === "Other (Specify Custom)" ? (($("mpCustomCat")?.value || "").trim() || "Other Maintenance") : catSel;
  const btn = $("mpSaveBtn");
  let attachment = null;
  const f = $("mpAttFile")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) return alert("Attachment must be under 8 MB.");
    const isImg = /^image\//i.test(f.type || "");
    attachment = { fileName: f.name, mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"), base64: isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f) };
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Proposal..."; }
  try {
    const res = await apiCall({
      action: "saveMaintenanceJob",
      stage: "Proposal",
      category,
      title: ($("mpTitle")?.value || "").trim(),
      description: ($("mpDesc")?.value || "").trim(),
      vendor: ($("mpVendor")?.value || "").trim(),
      startDate: $("mpTargetDate")?.value || "",
      startPrecision: "Approx",
      endDate: "Proposed",
      endPrecision: "Approx",
      costAmount: Number($("mpCost")?.value || 0),
      costPrecision: "Approx",
      progressPct: 0,
      notifyResidents: false,
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📋 Save Maintenance Proposal"; }
  }
}

async function submitMaintenanceJob(e) {
  e.preventDefault();
  const catSel = $("mjCategory")?.value || "General Maintenance";
  const category = catSel === "Other (Specify Custom)"
    ? (($("mjCustomCat")?.value || "").trim() || "Other Maintenance")
    : catSel;
  const stage = $("mjStage")?.value || "Ongoing";
  const costPrecision = stage === "Completed" ? "Exact" : ($("mjCostPrec")?.value || "Approx");
  let attachment = null;
  const f = $("mjAttFile")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) return alert("Attachment must be under 8 MB.");
    const isImg = /^image\//i.test(f.type || "");
    attachment = { fileName: f.name, mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"), base64: isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f) };
  }
  const btn = $("mjSaveBtn");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Saving Job..."; }
  try {
    const res = await apiCall({
      action: "saveMaintenanceJob",
      jobId: EDITING_MAINT_JOB ? EDITING_MAINT_JOB.jobId : "",
      stage,
      category,
      title: ($("mjTitle")?.value || "").trim(),
      description: ($("mjDesc")?.value || "").trim(),
      vendor: ($("mjVendor")?.value || "").trim(),
      startDate: $("mjStart")?.value || "",
      startPrecision: $("mjStartPrec")?.value || "Exact",
      endDate: ($("mjEnd")?.value || "").trim(),
      endPrecision: $("mjEndPrec")?.value || "Approx",
      costAmount: Number($("mjCost")?.value || 0),
      costPrecision,
      progressPct: Number($("mjProgress")?.value || 0),
      notifyResidents: Boolean($("mjNotifyChk")?.checked),
      removeAttachment: Boolean($("mjRemoveAttChk")?.checked),
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      EDITING_MAINT_JOB = null;
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = EDITING_MAINT_JOB ? "✓ Update Job" : "✓ Save Maintenance Job"; }
  }
}

async function removeMaintenanceJob(jobId) {
  if (!confirm("Delete this maintenance job permanently?")) return;
  const res = await apiCall({ action: "deleteMaintenanceJob", jobId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

function editMaintGuideline(guideId) {
  const g = (STATE.dashData?.maintenanceGuidelines || []).find(x => x.guideId === guideId);
  if (!g) return;
  EDITING_MAINT_GUIDE = Object.assign({}, g);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditMaintGuideline() {
  EDITING_MAINT_GUIDE = null;
  renderActiveTab();
}

async function submitMaintGuideline(e) {
  e.preventDefault();
  const btn = $("mgPubBtn");
  const isEditing = Boolean(EDITING_MAINT_GUIDE);
  let attachment = null;
  const f = $("mgAttFile")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) return alert("Attachment must be under 8 MB.");
    const isImg = /^image\//i.test(f.type || "");
    attachment = {
      fileName: f.name,
      mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"),
      base64: isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f)
    };
  }
  if (btn) { btn.disabled = true; btn.textContent = isEditing ? "⏳ Updating..." : "⏳ Publishing..."; }
  try {
    const res = await apiCall({
      action: "publishMaintenanceGuideline",
      guideId: isEditing ? EDITING_MAINT_GUIDE.guideId : "",
      removeAttachment: Boolean($("mgRemoveAttChk")?.checked),
      category: $("mgCategory")?.value || "Maintenance Guideline",
      targetPortal: $("mgTarget")?.value || "All",
      title: ($("mgTitle")?.value || "").trim(),
      message: ($("mgMsg")?.value || "").trim(),
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      EDITING_MAINT_GUIDE = null;
      await refreshDashboard(true);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = EDITING_MAINT_GUIDE ? "✓ Update Maintenance Guideline" : "📢 Publish Maintenance Guideline"; }
  }
}

async function toggleMaintGuidelineAction(guideId) {
  const res = await apiCall({ action: "toggleMaintenanceGuideline", guideId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function deleteMaintGuidelineAction(guideId) {
  if (!confirm("Delete this maintenance guideline permanently?")) return;
  const res = await apiCall({ action: "deleteMaintenanceGuideline", guideId });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}
/* ==================== V12.2.6: LIVE DASHBOARD DATE, RUNNING TIME, TEMPERATURE & LOCATION ==================== */

const DASH_LIVE_META = {
  clockTimer: null,
  weatherFetchedAt: 0,
  fetching: false,
  tempText: "Loading...",
  weatherIcon: "🌤️",
  weatherDesc: "",
  locationText: "Detecting location..."
};

function getWeatherInfoFromWmoCode(code) {
  const c = Number(code);
  if (c === 0) return { icon: "☀️", label: "Clear" };
  if (c === 1 || c === 2) return { icon: "🌤️", label: "Partly Cloudy" };
  if (c === 3) return { icon: "☁️", label: "Cloudy" };
  if (c === 45 || c === 48) return { icon: "🌫️", label: "Foggy" };
  if ([51, 53, 55, 56, 57].includes(c)) return { icon: "🌦️", label: "Drizzle" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(c)) return { icon: "🌧️", label: "Rain" };
  if ([71, 73, 75, 77, 85, 86].includes(c)) return { icon: "❄️", label: "Snow" };
  if ([95, 96, 99].includes(c)) return { icon: "⛈️", label: "Thunderstorm" };
  return { icon: "🌡️", label: "Live" };
}

function renderLiveDashMetaBarHtml() {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
  return `
    <div id="dashLiveMetaBar" class="dash-live-meta-bar">
      <div class="dlm-chip dlm-date">
        <span class="dlm-ico">📅</span>
        <div>
          <div class="dlm-lbl">Date</div>
          <div id="dlmDateVal" class="dlm-val">${esc(dateStr)}</div>
        </div>
      </div>
      <div class="dlm-chip dlm-time">
        <span class="dlm-ico">🕒</span>
        <div>
          <div class="dlm-lbl">Live Time</div>
          <div id="dlmTimeVal" class="dlm-val">${esc(timeStr)}</div>
        </div>
      </div>
      <div class="dlm-chip dlm-temp">
        <span id="dlmWeatherIco" class="dlm-ico">${DASH_LIVE_META.weatherIcon}</span>
        <div>
          <div class="dlm-lbl">Temperature</div>
          <div id="dlmTempVal" class="dlm-val">${esc(DASH_LIVE_META.tempText)}</div>
        </div>
      </div>
      <div class="dlm-chip dlm-loc">
        <span class="dlm-ico">📍</span>
        <div style="min-width:0;flex:1;">
          <div class="dlm-lbl">Current Location</div>
          <div id="dlmLocVal" class="dlm-val dlm-loc-text">${esc(DASH_LIVE_META.locationText)}</div>
        </div>
        <button type="button" class="dlm-refresh-btn" onclick="refreshLiveDashWeatherAndLoc(true)" title="Refresh Location & Temperature">🔄</button>
      </div>
    </div>`;
}

function updateLiveDashClockDom() {
  const dEl = $("dlmDateVal");
  const tEl = $("dlmTimeVal");
  if (!dEl && !tEl) return;
  const now = new Date();
  if (dEl) dEl.textContent = now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
  if (tEl) tEl.textContent = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
}

function updateLiveDashWeatherDom() {
  if ($("dlmWeatherIco")) $("dlmWeatherIco").textContent = DASH_LIVE_META.weatherIcon || "🌤️";
  if ($("dlmTempVal")) $("dlmTempVal").textContent = DASH_LIVE_META.tempText;
  if ($("dlmLocVal")) $("dlmLocVal").textContent = DASH_LIVE_META.locationText;
}

function initLiveDashMetaBar() {
  updateLiveDashClockDom();
  updateLiveDashWeatherDom();
  if (!DASH_LIVE_META.clockTimer) {
    DASH_LIVE_META.clockTimer = setInterval(updateLiveDashClockDom, 1000);
  }
  const stale = !DASH_LIVE_META.weatherFetchedAt || (Date.now() - DASH_LIVE_META.weatherFetchedAt) > 600000;
  if (stale && !DASH_LIVE_META.fetching) {
    refreshLiveDashWeatherAndLoc(false);
  }
}

async function fetchOpenMeteoTemp(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code&timezone=auto`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error("Weather unavailable");
  const json = await resp.json();
  const cur = json?.current || {};
  const temp = cur.temperature_2m;
  const wi = getWeatherInfoFromWmoCode(cur.weather_code);
  if (typeof temp === "number") {
    DASH_LIVE_META.weatherIcon = wi.icon;
    DASH_LIVE_META.weatherDesc = wi.label;
    DASH_LIVE_META.tempText = `${Math.round(temp * 10) / 10}°C (${wi.label})`;
  }
}

async function refreshLiveDashWeatherAndLoc(forceGpsPrompt = false) {
  if (DASH_LIVE_META.fetching) return;
  DASH_LIVE_META.fetching = true;
  if (forceGpsPrompt) {
    DASH_LIVE_META.tempText = "Updating...";
    DASH_LIVE_META.locationText = "Detecting...";
    updateLiveDashWeatherDom();
  }

  let lat = null;
  let lon = null;
  let locLabel = "";

  const tryGps = async () => {
    if (!navigator.geolocation) return false;
    if (!forceGpsPrompt && navigator.permissions && navigator.permissions.query) {
      try {
        const perm = await navigator.permissions.query({ name: "geolocation" });
        if (perm.state !== "granted") return false;
      } catch (e) {
        return false;
      }
    }
    return new Promise(resolve => {
      navigator.geolocation.getCurrentPosition(
        pos => {
          lat = pos.coords.latitude;
          lon = pos.coords.longitude;
          resolve(true);
        },
        () => resolve(false),
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
      );
    });
  };

  try {
    const gotGps = await tryGps();
    if (gotGps && lat !== null && lon !== null) {
      try {
        const rev = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`);
        if (rev.ok) {
          const rj = await rev.json();
          const parts = [rj.locality || rj.city, rj.principalSubdivision].filter(Boolean);
          locLabel = [...new Set(parts)].join(", ");
        }
      } catch (e) {}
    }

    if (lat === null || lon === null) {
      try {
        const ipRes = await fetch("https://get.geojs.io/v1/ip/geo.json");
        if (ipRes.ok) {
          const ij = await ipRes.json();
          if (ij.latitude && ij.longitude) {
            lat = Number(ij.latitude);
            lon = Number(ij.longitude);
            const parts = [ij.city, ij.region].filter(Boolean);
            locLabel = [...new Set(parts)].join(", ");
          }
        }
      } catch (e) {}
    }

    if (lat === null || lon === null) {
      lat = 26.9124;
      lon = 75.7873;
      locLabel = locLabel || "Jaipur, Rajasthan";
    }

    DASH_LIVE_META.locationText = locLabel || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    await fetchOpenMeteoTemp(lat, lon);
    DASH_LIVE_META.weatherFetchedAt = Date.now();
  } catch (e) {
    if (!DASH_LIVE_META.tempText || DASH_LIVE_META.tempText === "Loading..." || DASH_LIVE_META.tempText === "Updating...") {
      DASH_LIVE_META.tempText = "Unavailable";
    }
    if (!DASH_LIVE_META.locationText || DASH_LIVE_META.locationText === "Detecting location..." || DASH_LIVE_META.locationText === "Detecting...") {
      DASH_LIVE_META.locationText = "Location unavailable";
    }
  } finally {
    DASH_LIVE_META.fetching = false;
    updateLiveDashWeatherDom();
  }
}
/* ==================== V12.3: CHAT MESSAGE COPY, REPLY, FORWARD, EDIT (2 MIN) & DELETE ==================== */

function copyCommMessage(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info || !info.text) return;
  try {
    if (window.GvhAndroid && typeof window.GvhAndroid.copyText === "function") {
      window.GvhAndroid.copyText(info.text);
    } else if (window.GvhIos && typeof window.GvhIos.copyText === "function") {
      window.GvhIos.copyText(info.text);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(info.text).catch(() => {});
    }
  } catch (e) {}
  showLiveFlashToast("📋 Message Copied", info.text.slice(0, 80));
}

function clearCommComposerContext() {
  COMM_STATE.replyTo = null;
  COMM_STATE.editingMsg = null;
  const bar = $("dcComposerContextBar");
  if (bar) {
    bar.classList.add("hidden");
    bar.classList.remove("is-edit");
  }
}

function startReplyCommMessage(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info) return;
  COMM_STATE.editingMsg = null;
  COMM_STATE.replyTo = { msgId, senderName: info.senderName, snippet: info.snippet };
  const bar = $("dcComposerContextBar");
  if (bar) {
    bar.classList.remove("hidden", "is-edit");
    if ($("dcCtxTitle")) $("dcCtxTitle").textContent = `↩️ Replying to ${info.senderName}`;
    if ($("dcCtxSnippet")) $("dcCtxSnippet").textContent = info.snippet;
  }
  $("commMsgInput")?.focus();
}

function startEditCommMessage(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info || !info.isMine || !info.isPlainTextMsg) return;
  const createdMs = info.createdAt ? (Date.parse(info.createdAt) || 0) : 0;
  if (!createdMs || (Date.now() - createdMs) > 120000) {
    return alert("Edit time expired. You can only edit your own sent message within 2 minutes.");
  }
  COMM_STATE.replyTo = null;
  COMM_STATE.editingMsg = { msgId, createdAt: info.createdAt, rawPayload: info.rawPayload };
  const bar = $("dcComposerContextBar");
  if (bar) {
    bar.classList.remove("hidden");
    bar.classList.add("is-edit");
    if ($("dcCtxTitle")) $("dcCtxTitle").textContent = "✏️ Editing Message (Allowed within 2 minutes)";
    if ($("dcCtxSnippet")) $("dcCtxSnippet").textContent = info.snippet;
  }
  const inp = $("commMsgInput");
  if (inp) {
    inp.value = info.text || "";
    inp.focus();
    onCommInputChange();
  }
}

async function saveEditedCommMessage(ed, newText) {
  const peer = (STATE.dashData?.commDirectory || []).find(u => u.userKey === COMM_STATE.selectedPeerKey);
  if (!peer || !peer.publicKeyJwk) {
    clearCommComposerContext();
    return alert("Recipient chat profile is not ready yet.");
  }
  let finalPlain = newText;
  if (ed.rawPayload && ed.rawPayload.startsWith('{"t":"rich"')) {
    try {
      const parsed = JSON.parse(ed.rawPayload);
      parsed.text = newText;
      finalPlain = JSON.stringify(parsed);
    } catch (e) {}
  }

  const myKey = STATE.dashData?.myCommKey || "";
  const threadKey = [myKey.toLowerCase(), peer.userKey.toLowerCase()].sort().join("<->");
  clearCommComposerContext();

  try {
    const cipherPayload = await encryptChatPlaintext(finalPlain, peer.publicKeyJwk, threadKey);
    const res = await apiCall({
      action: "editSecureChatMessage",
      msgId: ed.msgId,
      cipherPayload
    });
    if (!res || !res.ok) {
      return alert(res?.error || "Could not edit message.");
    }
    COMM_STATE.localSentPlaintext[ed.msgId] = finalPlain;
    COMM_STATE.decryptedTextCache[ed.msgId] = finalPlain;
    const target = (COMM_STATE.messages || []).find(m => m.msgId === ed.msgId);
    if (target) {
      target.cipherPayload = cipherPayload;
      target.editedAt = res.editedAt || new Date().toISOString();
    }
    COMM_STATE.lastRenderSig = "";
    await renderDecryptedMessages();
    showLiveFlashToast("✏️ Message Edited", "Updated for both sender and receiver.");
  } catch (err) {
    alert("Could not edit message: " + (err.message || err));
  }
}

function openCommForwardModal(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info) return;
  COMM_STATE.forwardPayload = info;
  if ($("cfPreviewBox")) $("cfPreviewBox").textContent = info.isPlainTextMsg ? info.text : info.snippet;
  if ($("cfSearchInput")) $("cfSearchInput").value = "";
  renderCommForwardList();
  $("commForwardModal")?.classList.remove("hidden");
}

function closeCommForwardModal() {
  $("commForwardModal")?.classList.add("hidden");
  COMM_STATE.forwardPayload = null;
}

function renderCommForwardList() {
  const box = $("cfUserList");
  if (!box) return;
  const q = ($("cfSearchInput")?.value || "").trim().toLowerCase();
  const dir = (STATE.dashData?.commDirectory || []).filter(u => !u.isSelf && u.canChat && u.publicKeyJwk);
  const filtered = dir.filter(u => !q || `${u.displayName} ${u.roleLabel} ${u.flatNo}`.toLowerCase().includes(q));
  box.innerHTML = filtered.length ? filtered.map(u => `
    <div class="dc-fwd-user-row">
      <div style="min-width:0;">
        <div style="font-weight:800;font-size:0.86rem;color:#0f172a;">${esc(u.displayName)}</div>
        <small class="muted-text">${esc(u.roleLabel)}${u.flatNo ? ` • Flat ${esc(u.flatNo)}` : ""}</small>
      </div>
      <button type="button" class="btn btn-success" style="padding:0.32rem 0.72rem;font-size:0.78rem;" onclick="executeForwardCommMessage('${esc(u.userKey)}', this)">↪️ Send</button>
    </div>`).join("") : `<p class="muted-text" style="text-align:center;padding:1rem;">No active chat contacts found.</p>`;
}

async function executeForwardCommMessage(targetUserKey, btnEl) {
  const info = COMM_STATE.forwardPayload;
  const target = (STATE.dashData?.commDirectory || []).find(u => u.userKey === targetUserKey);
  if (!info || !target || !target.publicKeyJwk) return;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳"; }
  try {
    const plainPayload = info.isPlainTextMsg
      ? JSON.stringify({ t: "rich", text: info.text, fwd: true })
      : info.rawPayload;
    const myKey = STATE.dashData?.myCommKey || "";
    const threadKey = [myKey.toLowerCase(), target.userKey.toLowerCase()].sort().join("<->");
    const cipherPayload = await encryptChatPlaintext(plainPayload, target.publicKeyJwk, threadKey);
    const res = await apiCall({
      action: "sendSecureChatMessage",
      recipientKey: target.userKey,
      recipientName: target.displayName,
      recipientRole: target.roleLabel,
      cipherPayload,
      senderPubKeyJwk: COMM_STATE.myPubJwkStr,
      recipientPubKeyJwk: target.publicKeyJwk,
      recipientFingerprint: target.fingerprint || ""
    });
    if (!res || !res.ok) {
      alert(res?.error || "Could not forward message.");
      return;
    }
    if (res.msgId) {
      COMM_STATE.localSentPlaintext[res.msgId] = plainPayload;
      COMM_STATE.decryptedTextCache[res.msgId] = plainPayload;
    }
    closeCommForwardModal();
    showLiveFlashToast("↪️ Message Forwarded", `Sent to ${target.displayName}`);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "↪️ Send"; }
  }
}

function openCommDeleteModal(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info || !info.isMine) return;
  COMM_STATE.deleteMsgId = msgId;
  if ($("cdMsgPreview")) $("cdMsgPreview").textContent = info.isPlainTextMsg ? info.text : info.snippet;
  $("commDeleteModal")?.classList.remove("hidden");
}

function closeCommDeleteModal() {
  $("commDeleteModal")?.classList.add("hidden");
  COMM_STATE.deleteMsgId = "";
}

async function confirmDeleteCommMessage(mode) {
  const msgId = COMM_STATE.deleteMsgId;
  if (!msgId) return;
  closeCommDeleteModal();

  COMM_STATE.messages = (COMM_STATE.messages || []).filter(m => m.msgId !== msgId);
  COMM_STATE.lastRenderSig = "";
  await renderDecryptedMessages();

  const res = await apiCall({ action: "deleteSecureChatMessage", msgId, mode });
  if (!res || !res.ok) {
    alert(res?.error || "Could not delete message.");
    await pollSecureChatNow(false);
    return;
  }
  showLiveFlashToast(
    mode === "everyone" ? "🗑️ Deleted for Everyone" : "🙈 Deleted for You",
    mode === "everyone" ? "Removed from both sender and receiver chats." : "Removed from your chat view only."
  );
}
/* ==================== V13.0: FORGOT PASSWORD (OTP + ADMIN REQUEST) ==================== */

function openForgotPasswordModal() {
  $("authModal")?.classList.add("hidden");
  switchForgotPwdTab("otp");
  onForgotRoleChange();
  if ($("fpStatusMsg")) $("fpStatusMsg").textContent = "";
  $("fpOtpVerifyBox")?.classList.add("hidden");
  $("forgotPwdModal")?.classList.remove("hidden");
}

function closeForgotPasswordModal() {
  stopForgotPwdOtpAutoReader();
  $("forgotPwdModal")?.classList.add("hidden");
}

function switchForgotPwdTab(tab) {
  const isOtp = tab !== "admin";
  $("fpTabOtpBtn")?.classList.toggle("active", isOtp);
  $("fpTabAdminBtn")?.classList.toggle("active", !isOtp);
  $("fpOtpSection")?.classList.toggle("hidden", !isOtp);
  $("fpAdminSection")?.classList.toggle("hidden", isOtp);
  if ($("fpStatusMsg")) $("fpStatusMsg").textContent = "";
}

function onForgotRoleChange() {
  const role = $("fpRole")?.value || "Member";
  const sel = $("fpLoginIdSelect");
  const inp = $("fpLoginIdInput");
  const pub = STATE.publicData || {};
  let opts = [];
  const flatsArr = pub.publicFlats || pub.flats || [];
  const tenantsArr = pub.publicTenants || pub.tenants || [];
  const posArr = pub.publicPositions || pub.positions || [];
  const secArr = pub.publicSecurities || pub.securities || [];
  if (role === "Member") {
    opts = flatsArr.map(f => ({ v: f.flatNo, l: `Flat ${f.flatNo}${f.ownerName ? " — " + f.ownerName : ""}` }));
  } else if (role === "Tenant") {
    opts = tenantsArr.map(t => ({ v: `${t.tenantName}::${t.flatNo}`, l: `${t.tenantName} (Flat ${t.flatNo})` }));
  } else if (role === "Society") {
    opts = posArr.map(p => ({ v: p.position, l: `${p.position}${p.name ? " — " + p.name : ""}` }));
  } else if (role === "Securities") {
    opts = secArr.map(s => ({ v: s.username, l: `${s.name || s.username} (${s.username})` }));
  }
  if (opts.length && sel && inp) {
    sel.innerHTML = opts.map(o => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join("");
    sel.classList.remove("hidden");
    inp.classList.add("hidden");
  } else if (sel && inp) {
    sel.classList.add("hidden");
    inp.classList.remove("hidden");
  }
}

function getForgotSelectedLoginId() {
  const sel = $("fpLoginIdSelect");
  if (sel && !sel.classList.contains("hidden")) return (sel.value || "").trim();
  return ($("fpLoginIdInput")?.value || "").trim();
}

async function requestForgotPwdOtp() {
  const role = $("fpRole")?.value || "Member";
  const loginId = getForgotSelectedLoginId();
  const mobile = ($("fpOtpMobile")?.value || "").replace(/\D/g, "").slice(-10);
  const btn = $("fpSendOtpBtn");
  const msg = $("fpStatusMsg");
  if (!loginId || mobile.length !== 10) {
    if (msg) { msg.className = "form-msg error-text"; msg.textContent = "Please select your account and enter a 10-digit registered mobile number."; }
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Sending OTP..."; }
  try {
    const res = await apiCall({ action: "requestPasswordOtp", role, loginId, mobile });
    if (!res.ok) {
      if (msg) { msg.className = "form-msg error-text"; msg.textContent = res.error || "Could not send OTP."; }
      return;
    }
    if (msg) msg.textContent = "";
    if ($("fpOtpHint")) $("fpOtpHint").textContent = res.fallbackHint || "OTP sent! Enter 6-digit code below.";
    $("fpOtpVerifyBox")?.classList.remove("hidden");
    startForgotPwdOtpAutoReader();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📲 Resend 6-Digit OTP"; }
  }
}

async function verifyForgotPwdOtp() {
  const role = $("fpRole")?.value || "Member";
  const loginId = getForgotSelectedLoginId();
  const mobile = ($("fpOtpMobile")?.value || "").replace(/\D/g, "").slice(-10);
  const otp = ($("fpOtpCode")?.value || "").replace(/\D/g, "").trim();
  const newPassword = ($("fpNewPass")?.value || "").trim();
  const btn = $("fpVerifyOtpBtn");
  const msg = $("fpStatusMsg");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Verifying..."; }
  try {
    const res = await apiCall({ action: "verifyPasswordOtpReset", role, loginId, mobile, otp, newPassword });
    if (msg) {
      msg.className = res.ok ? "form-msg success-text" : "form-msg error-text";
      msg.textContent = res.ok ? res.message : res.error;
    }
    if (res.ok) {
      stopForgotPwdOtpAutoReader();
      alert(res.message);
      closeForgotPasswordModal();
      openAuthModal("login");
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Verify OTP & Reset Password"; }
  }
}

async function submitForgotPwdAdminRequest() {
  const role = $("fpRole")?.value || "Member";
  const loginId = getForgotSelectedLoginId();
  const mobile = ($("fpAdmMobile")?.value || "").replace(/\D/g, "").slice(-10);
  const note = ($("fpAdmNote")?.value || "").trim();
  const btn = $("fpReqAdminBtn");
  const msg = $("fpStatusMsg");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Sending Request..."; }
  try {
    const res = await apiCall({ action: "requestAdminPasswordReset", role, loginId, mobile, note });
    if (msg) {
      msg.className = res.ok ? "form-msg success-text" : "form-msg error-text";
      msg.textContent = res.ok ? res.message : res.error;
    }
    if (res.ok) {
      alert(res.message);
      closeForgotPasswordModal();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📩 Send Password Reset Request to Admin"; }
  }
}

function buildAdminPasswordResetRequestsHtml() {
  const reqs = (STATE.dashData?.passwordResetRequests || []).filter(r => r.status === "Pending");
  if (!reqs.length) return "";
  return `
    <div class="card" style="border-left:5px solid #dc2626;background:#fef2f2;margin-bottom:1rem;">
      <h3 style="margin:0 0 0.55rem;color:#991b1b;">🔑 Pending Forgot-Password Requests (${reqs.length})</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Role</th><th>User / Flat</th><th>Mobile</th><th>Note</th><th>Assign New Password</th></tr></thead>
          <tbody>
            ${reqs.map(r => `
              <tr>
                <td><span class="badge">${esc(r.role)}</span></td>
                <td><b>${esc(r.userName)}</b><br><small class="muted-text">${esc(r.loginId)}</small></td>
                <td>${esc(r.mobile || "—")}</td>
                <td>${esc(r.note || "—")}</td>
                <td style="white-space:nowrap;">
                  <input id="pwrNew_${esc(r.resetId)}" placeholder="New password" style="width:130px;margin:0 4px 0 0;padding:0.3rem 0.5rem;font-size:0.78rem;" />
                  <button type="button" class="btn btn-success" style="padding:0.28rem 0.6rem;font-size:0.75rem;" onclick="resolveAdminPwdReset('${esc(r.resetId)}','Approved')">✓ Assign</button>
                  <button type="button" class="btn btn-danger" style="padding:0.28rem 0.55rem;font-size:0.75rem;" onclick="resolveAdminPwdReset('${esc(r.resetId)}','Rejected')">✕ Reject</button>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
}

async function resolveAdminPwdReset(resetId, decision) {
  const newPassword = ($("pwrNew_" + resetId)?.value || "").trim();
  if (decision === "Approved" && newPassword.length < 4) return alert("Enter a new password of at least 4 characters.");
  const res = await apiCall({ action: "adminResolvePasswordReset", resetId, decision, newPassword });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: 3-4 SECOND DASHBOARD LIVE AUTO-REFRESH ==================== */

let DASH_AUTO_REFRESH_TIMER = null;
let DASH_AUTO_REFRESH_BUSY = false;

function startDashboardLiveAutoRefresh() {
  if (DASH_AUTO_REFRESH_TIMER) return;
  DASH_AUTO_REFRESH_TIMER = setInterval(async () => {
    if (!STATE.token || !STATE.user || document.hidden || DASH_AUTO_REFRESH_BUSY) return;
    if (STATE.activeTab !== "overview" && STATE.activeTab !== "secEntry") return;
    const openModal = document.querySelector(".modal-backdrop:not(.hidden), .call-overlay:not(.hidden)");
    if (openModal) return;
    const tag = String(document.activeElement?.tagName || "").toUpperCase();
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;

    DASH_AUTO_REFRESH_BUSY = true;
    try {
      const res = await apiCall({ action: "getDashboardData" });
      if (res && res.ok) {
        const prevSig = JSON.stringify({
          bank: STATE.dashData?.accounts?.bankBalance,
          rec: (STATE.dashData?.accounts?.receives || []).length,
          exp: (STATE.dashData?.accounts?.expenses || []).length,
          vis: (STATE.dashData?.visitorRequests || []).length,
          prompts: (STATE.dashData?.myReceiptMonthPrompts || []).length,
          mJobs: (STATE.dashData?.maintenanceJobs || []).length,
          claims: (STATE.dashData?.pocketClaims || []).length,
          elPhase: STATE.dashData?.election?.phase
        });
        STATE.dashData = res;
        const nextSig = JSON.stringify({
          bank: res.accounts?.bankBalance,
          rec: (res.accounts?.receives || []).length,
          exp: (res.accounts?.expenses || []).length,
          vis: (res.visitorRequests || []).length,
          prompts: (res.myReceiptMonthPrompts || []).length,
          mJobs: (res.maintenanceJobs || []).length,
          claims: (res.pocketClaims || []).length,
          elPhase: res.election?.phase
        });
        updateNotifBellUI(false);
        if (prevSig !== nextSig) {
          buildTabs();
          renderActiveTab();
        }
      }
    } catch (e) {
    } finally {
      DASH_AUTO_REFRESH_BUSY = false;
    }
  }, 4000);
}

/* ==================== V13.0: QUICK ELECTION ENABLE/DISABLE ==================== */

async function quickToggleAdminElection(enableFlag, btnEl) {
  if (btnEl?.disabled) return;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Updating..."; }
  try {
    const res = await apiCall({ action: "toggleElectionEnabled", enabled: Boolean(enableFlag) });
    alert(res.ok ? res.message : res.error);
    if (res.ok && res.election) {
      STATE.dashData.election = res.election;
      buildTabs();
      if (STATE.activeTab === "electionPortal") {
        $("portalContent").innerHTML = viewElectionPortal();
        initElectionPortalTab();
      }
    }
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

/* ==================== V13.0: COMPLETED JOB 2-STAGE REQUESTS & ACCOUNT CONSUMPTION PANEL ==================== */

async function requestCompletedJobApproval(jobId, actionType) {
  const j = (STATE.dashData?.maintenanceJobs || []).find(x => x.jobId === jobId);
  if (!j) return;
  const reason = prompt(`Enter reason to ${actionType} Completed Job "${j.title}" (Requires Account & Head, or Admin 2-stage approval):`, "");
  if (!reason || !reason.trim()) return;
  let extra = {};
  if (actionType === "EDIT") {
    const newTitle = prompt("New Job Title (keep as-is if unchanged):", j.title);
    if (newTitle === null) return;
    const newCost = prompt("New Exact Approved Cost (₹):", String(j.costAmount || 0));
    if (newCost === null) return;
    const newDesc = prompt("Updated Description:", j.description || "");
    if (newDesc === null) return;
    extra = { title: newTitle.trim(), costAmount: Number(newCost || 0), description: newDesc.trim(), endDate: j.endDate, vendor: j.vendor };
  }
  const res = await apiCall(Object.assign({ action: "requestCompletedMaintJobChange", jobId, actionType, reason: reason.trim() }, extra));
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function decideCompletedJobReqAction(reqId, decision) {
  const remark = decision === "Rejected" ? (prompt("Rejection remark:", "") || "") : "";
  const res = await apiCall({ action: "decideCompletedMaintJobChange", reqId, decision, remark });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function accountReviewCompletedJobAction(jobId, decision) {
  const remark = decision === "Return"
    ? prompt("Enter issue / remark for Ment to re-check this Completed Job:", "Please verify the exact approved bill amount & attach invoice copy.")
    : "Verified in Account Consumption List";
  if (decision === "Return" && remark === null) return;
  const res = await apiCall({ action: "accountReviewCompletedMaintJob", jobId, decision, remark });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: COMMITTEE POCKET ADVANCE & REIMBURSEMENT CLAIMS ==================== */

let EDITING_POCKET_CLAIM = null;

function viewPocketClaimsTab() {
  const claims = STATE.dashData?.pocketClaims || [];
  const isApprover = STATE.user?.role === "Admin" || STATE.user?.subRole === "Account" || STATE.user?.subRole === "Head";
  const ed = EDITING_POCKET_CLAIM;
  const todayIso = getLocalTodayIso();

  return `
    <div class="card" style="border-left:5px solid #4338ca;margin-bottom:1rem;">
      <h3>💳 ${ed ? `Re-Submit Pocket Advance Claim — ${esc(ed.title)}` : "Record Pocket Advance Payment & Request Reimbursement Claim"}</h3>
      <p class="muted-text" style="font-size:0.83rem;margin:0 0 0.75rem;">
        Any committee member who paid for society work from their own pocket can submit a claim here. Requires <b>2-Stage Approval (Account + Head, or Admin)</b>. Approved claims automatically appear in <b>Account → Record Expense</b> for reimbursement (not treated as Handover).
      </p>
      <form onsubmit="submitPocketClaimForm(event)" class="grid grid-2" style="gap:0.65rem;">
        <div><label for="pcTitle">Society Job / Purpose *</label><input id="pcTitle" required value="${ed ? esc(ed.title) : ""}" placeholder="e.g., Emergency Water Pump Capacitor Purchase" /></div>
        <div><label for="pcAmount">Amount Paid From Pocket (₹) *</label><input id="pcAmount" type="number" min="1" step="0.01" required value="${ed ? Number(ed.amount || 0) : ""}" placeholder="e.g., 2450" /></div>
        <div><label for="pcDate">Spent Date *</label><input id="pcDate" type="date" required value="${ed ? esc(ed.spentDate) : todayIso}" /></div>
        <div><label for="pcAtt">📎 Bill / Payment Proof (PDF or Image)</label><input id="pcAtt" type="file" accept="image/*,.pdf" /></div>
        <div style="grid-column:1 / -1;"><label for="pcDesc">Details / Vendor / Bill No.</label><textarea id="pcDesc" rows="2" placeholder="Describe items purchased or vendor details...">${ed ? esc(ed.description) : ""}</textarea></div>
        <div style="grid-column:1 / -1;display:flex;gap:0.55rem;flex-wrap:wrap;">
          <button id="pcSubmitBtn" type="submit" class="btn btn-success">${ed ? "🔁 Re-Submit Claim for Approval" : "✓ Submit Pocket Claim"}</button>
          ${ed ? `<button type="button" class="btn btn-outline" onclick="cancelEditPocketClaim()">Cancel</button>` : ""}
        </div>
      </form>
    </div>

    <div class="card">
      <h3>📋 Committee Pocket Advance Claims (${claims.length})</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Date</th><th>Committee Member</th><th>Job / Purpose</th><th>Amount</th><th>Bill</th><th>Account / Head Approval</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${claims.length ? claims.map(c => {
              const canResubmit = c.status === "Re-Check Requested" && (c.claimantName.toLowerCase() === String(STATE.user?.name || "").toLowerCase() || STATE.user?.role === "Admin");
              const canDecide = isApprover && (c.status === "Pending Approval");
              const stCol = c.status === "Paid" ? "#dcfce7;color:#166534" : (c.status === "Approved - Ready for Payment" ? "#dbeafe;color:#1d4ed8" : (c.status === "Re-Check Requested" ? "#fef3c7;color:#92400e" : (c.status === "Rejected" ? "#fee2e2;color:#991b1b" : "#f1f5f9;color:#334155")));
              return `
                <tr>
                  <td>${esc(c.spentDate)}</td>
                  <td><b>${esc(c.claimantName)}</b><br><small class="muted-text">${esc(c.claimantPosition)}</small></td>
                  <td><b>${esc(c.title)}</b>${c.description ? `<br><small class="muted-text">${esc(c.description)}</small>` : ""}${c.remark ? `<br><small style="color:#b45309;font-weight:700;">Remark: ${esc(c.remark)}</small>` : ""}</td>
                  <td style="font-weight:900;color:#b45309;">₹${Number(c.amount || 0).toLocaleString("en-IN")}</td>
                  <td>${c.attachmentUrl ? `<a class="btn btn-outline" style="padding:0.2rem 0.5rem;font-size:0.74rem;text-decoration:none;" href="${esc(c.attachmentUrl)}" target="_blank" rel="noopener">📎 Bill</a>` : "—"}</td>
                  <td><small>Acct: <b>${esc(c.accountApproval)}</b><br>Head: <b>${esc(c.headApproval)}</b></small></td>
                  <td><span class="badge" style="background:${stCol};">${esc(c.status)}</span></td>
                  <td style="white-space:nowrap;">
                    ${canDecide ? `
                      <button type="button" class="btn btn-success" style="padding:0.24rem 0.5rem;font-size:0.73rem;" onclick="decidePocketClaimAction('${esc(c.claimId)}','Approved')">✓ Approve</button>
                      <button type="button" class="btn btn-outline" style="padding:0.24rem 0.5rem;font-size:0.73rem;border-color:#d97706;color:#92400e;" onclick="decidePocketClaimAction('${esc(c.claimId)}','Recheck')">↩️ Re-Check</button>
                      <button type="button" class="btn btn-danger" style="padding:0.24rem 0.5rem;font-size:0.73rem;" onclick="decidePocketClaimAction('${esc(c.claimId)}','Rejected')">✕ Reject</button>
                    ` : ""}
                    ${canResubmit ? `<button type="button" class="btn btn-outline" style="padding:0.24rem 0.55rem;font-size:0.73rem;" onclick="startEditPocketClaim('${esc(c.claimId)}')">🔁 Edit &amp; Re-Submit</button>` : ""}
                    ${STATE.user?.role === "Admin" ? ` <button type="button" class="btn btn-danger" style="padding:0.24rem 0.45rem;font-size:0.72rem;" title="Remove from Portal View (Keep in Sheet)" onclick="adminSoftDeleteUiEntry('POCKET_CLAIM','${esc(c.claimId)}','Claim ${esc(c.title)}')">🗑️</button>` : ""}
                  </td>
                </tr>`;
            }).join("") : `<tr><td colspan="8" style="text-align:center;" class="muted-text">No pocket advance claims yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;
}

function startEditPocketClaim(claimId) {
  const c = (STATE.dashData?.pocketClaims || []).find(x => x.claimId === claimId);
  if (!c) return;
  EDITING_POCKET_CLAIM = Object.assign({}, c);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEditPocketClaim() {
  EDITING_POCKET_CLAIM = null;
  renderActiveTab();
}

async function submitPocketClaimForm(e) {
  e.preventDefault();
  const btn = $("pcSubmitBtn");
  let attachment = null;
  const f = $("pcAtt")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) return alert("Attachment must be under 8 MB.");
    const isImg = /^image\//i.test(f.type || "");
    attachment = { fileName: f.name, mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"), base64: isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f) };
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Submitting..."; }
  try {
    const res = await apiCall({
      action: "submitPocketClaim",
      claimId: EDITING_POCKET_CLAIM ? EDITING_POCKET_CLAIM.claimId : "",
      title: ($("pcTitle")?.value || "").trim(),
      amount: Number($("pcAmount")?.value || 0),
      spentDate: $("pcDate")?.value || getLocalTodayIso(),
      description: ($("pcDesc")?.value || "").trim(),
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) {
      EDITING_POCKET_CLAIM = null;
      await refreshDashboard(true);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function decidePocketClaimAction(claimId, decision) {
  const remark = (decision === "Recheck" || decision === "Rejected")
    ? prompt(`Enter remark for ${decision}:`, decision === "Recheck" ? "Please attach clear bill / verify amount and re-submit." : "")
    : "";
  if ((decision === "Recheck" || decision === "Rejected") && remark === null) return;
  const res = await apiCall({ action: "decidePocketClaim", claimId, decision, remark });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: ACCOUNT CONSUMPTION, APPROVED CLAIMS & RESIDENT RECEIPT PANELS ==================== */

function buildAccountV13ActionPanelsHtml() {
  const completedJobs = (STATE.dashData?.maintenanceJobs || []).filter(j => j.stage === "Completed");
  const readyClaims = (STATE.dashData?.pocketClaims || []).filter(c => c.status === "Approved - Ready for Payment");
  const pendResRecs = (STATE.dashData?.residentReceiptRequests || []).filter(r => r.status === "Pending Account Approval");
  const cashHolders = (STATE.dashData?.accounts?.cashHoldings || []).filter(h => h.amount > 0);
  const payModes = ["Society Bank Transfer / UPI", "Society Cheque", ...cashHolders.map(h => `Cash - ${h.holder}`)];

  let html = "";

  if (pendResRecs.length) {
    html += `
      <div class="card" style="border-left:5px solid #16a34a;background:#f0fdf4;margin-bottom:1rem;">
        <h3 style="margin:0 0 0.5rem;color:#166534;">🧾 Resident Self-Submitted Receipts Awaiting Account Approval (${pendResRecs.length})</h3>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>Flat</th><th>Payer</th><th>Date / Month</th><th>Amount</th><th>Mode / Ref</th><th>Receipt Slip</th><th>Action</th></tr></thead>
            <tbody>
              ${pendResRecs.map(r => `
                <tr>
                  <td><b>Flat ${esc(r.flatNo)}</b></td>
                  <td>${esc(r.payerName)} <span class="badge">${esc(r.payerRole)}</span></td>
                  <td>${esc(r.date)}<br><small class="muted-text">${esc(r.coveredMonths)}</small></td>
                  <td style="font-weight:900;color:#15803d;">₹${Number(r.amount || 0).toLocaleString("en-IN")}</td>
                  <td>${esc(r.paymentMode)}${r.refNo ? `<br><small>${esc(r.refNo)}</small>` : ""}</td>
                  <td>${r.attachmentUrl ? `<a class="btn btn-outline" style="padding:0.2rem 0.5rem;font-size:0.74rem;text-decoration:none;" href="${esc(r.attachmentUrl)}" target="_blank" rel="noopener">📎 Slip</a>` : "—"}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-success" style="padding:0.25rem 0.6rem;font-size:0.75rem;" onclick="decideResidentReceiptAction('${esc(r.subId)}','Approved')">✓ Approve &amp; Credit</button>
                    <button type="button" class="btn btn-danger" style="padding:0.25rem 0.55rem;font-size:0.75rem;" onclick="decideResidentReceiptAction('${esc(r.subId)}','Rejected')">✕ Reject</button>
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (readyClaims.length) {
    html += `
      <div class="card" style="border-left:5px solid #4338ca;background:#eef2ff;margin-bottom:1rem;">
        <h3 style="margin:0 0 0.5rem;color:#1e1b4b;">💳 Approved Committee Pocket Claims — Ready to Pay in Account-Expences (Non-Handover) (${readyClaims.length})</h3>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>Committee Member</th><th>Job / Purpose</th><th>Amount</th><th>Bill</th><th>Pay Mode</th><th>Pay as Expense</th></tr></thead>
            <tbody>
              ${readyClaims.map(c => `
                <tr>
                  <td><b>${esc(c.claimantName)}</b><br><small>${esc(c.claimantPosition)}</small></td>
                  <td><b>${esc(c.title)}</b><br><small class="muted-text">${esc(c.spentDate)}</small></td>
                  <td style="font-weight:900;color:#b45309;">₹${Number(c.amount || 0).toLocaleString("en-IN")}</td>
                  <td>${c.attachmentUrl ? `<a class="btn btn-outline" style="padding:0.2rem 0.5rem;font-size:0.74rem;text-decoration:none;" href="${esc(c.attachmentUrl)}" target="_blank" rel="noopener">📎 Bill</a>` : "—"}</td>
                  <td>
                    <select id="pcPayMode_${esc(c.claimId)}" style="margin:0;padding:0.3rem 0.45rem;font-size:0.76rem;">
                      ${payModes.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join("")}
                    </select>
                  </td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-success" style="padding:0.28rem 0.65rem;font-size:0.76rem;" onclick="payPocketClaimFromAccount('${esc(c.claimId)}')">💸 Pay &amp; Record Expense</button>
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (completedJobs.length) {
    html += `
      <div class="card" style="border-left:5px solid #d97706;background:#fffbeb;margin-bottom:1rem;">
        <h3 style="margin:0 0 0.5rem;color:#92400e;">🛠️ Completed Maintenance Jobs — Account Consumption List (${completedJobs.length})</h3>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>Job Title &amp; Category</th><th>Vendor / Date</th><th>Exact Approved Cost</th><th>Attachment</th><th>Status</th><th>Account Action</th></tr></thead>
            <tbody>
              ${completedJobs.slice(0, 15).map(j => `
                <tr>
                  <td><b>${esc(j.title)}</b><br><small class="muted-text">${esc(j.category)}</small></td>
                  <td>${esc(j.vendor || "—")}<br><small>${esc(j.endDate || "—")}</small></td>
                  <td style="font-weight:900;color:#b45309;">₹${Number(j.costAmount || 0).toLocaleString("en-IN")}</td>
                  <td>${j.attachmentUrl ? `<a class="btn btn-outline" style="padding:0.2rem 0.5rem;font-size:0.74rem;text-decoration:none;" href="${esc(j.attachmentUrl)}" target="_blank" rel="noopener">📎 Doc</a>` : "—"}</td>
                  <td><span class="badge">${esc(j.accountStatus || "Submitted to Account")}</span>${j.accountRemark ? `<br><small style="color:#991b1b;">${esc(j.accountRemark)}</small>` : ""}</td>
                  <td style="white-space:nowrap;">
                    ${j.accountStatus !== "Verified by Account" ? `<button type="button" class="btn btn-success" style="padding:0.24rem 0.55rem;font-size:0.74rem;" onclick="accountReviewCompletedJobAction('${esc(j.jobId)}','Verified')">✓ Verify</button>` : ""}
                    <button type="button" class="btn btn-danger" style="padding:0.24rem 0.55rem;font-size:0.74rem;" onclick="accountReviewCompletedJobAction('${esc(j.jobId)}','Return')">↩️ Return to Ment</button>
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  return html;
}

async function payPocketClaimFromAccount(claimId) {
  const mode = $("pcPayMode_" + claimId)?.value || "Society Bank Transfer / UPI";
  const refNo = prompt("Optional Transaction / UTR / Voucher Reference No.:", "") || "";
  const res = await apiCall({ action: "payApprovedPocketClaim", claimId, mode, refNo, date: getLocalTodayIso() });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: RESIDENT SELF-SUBMITTED RECEIPTS & SAME-MONTH DASHBOARD PROMPTS ==================== */

function renderMyReceiptMonthPromptsHtml() {
  const prompts = STATE.dashData?.myReceiptMonthPrompts || [];
  if (!prompts.length) return "";
  return prompts.map(p => {
    const isRej = p.status === "Rejected";
    return `
      <div class="receipt-status-banner ${isRej ? "is-rejected" : ""}">
        <strong style="font-size:0.92rem;">
          ${isRej ? `❌ Maintenance Payment Receipt Rejected by Account (Flat ${esc(p.flatNo)})` : `✅ Maintenance Payment Receipt Approved by Account (Flat ${esc(p.flatNo)})`}
        </strong>
        <div style="font-size:0.84rem;margin-top:3px;">
          Amount: <b>₹${Number(p.amount || 0).toLocaleString("en-IN")}</b> (${esc(p.coveredMonths || p.date)})
          ${p.accountRemark ? ` — <b>Account Remark:</b> ${esc(p.accountRemark)}` : ""}
        </div>
      </div>`;
  }).join("");
}

function buildResidentSelfReceiptSectionHtml() {
  const myReqs = STATE.dashData?.residentReceiptRequests || [];
  const todayIso = getLocalTodayIso();
  const curYM = todayIso.slice(0, 7);
  return `
    <div class="card" style="border-left:5px solid #16a34a;margin-bottom:1.1rem;">
      <h3>🧾 Record My Maintenance Payment Receipt (Flat ${esc(STATE.user?.flatNo || "")})</h3>
      <p class="muted-text" style="font-size:0.83rem;margin:0 0 0.75rem;">
        Upload your payment details &amp; transaction screenshot/slip. Once verified and approved by <b>Account</b>, it will be officially credited to your flat ledger.
      </p>
      <form onsubmit="submitResidentSelfReceiptForm(event)" class="grid grid-3" style="gap:0.65rem;">
        <div><label for="rrDate">Payment Date *</label><input id="rrDate" type="date" required value="${todayIso}" max="${todayIso}" /></div>
        <div><label for="rrMonths">Covered Month(s) *</label><input id="rrMonths" required value="${curYM}" placeholder="e.g., ${curYM}" /></div>
        <div><label for="rrAmount">Amount Paid (₹) *</label><input id="rrAmount" type="number" min="1" step="0.01" required placeholder="e.g., 1500" /></div>
        <div>
          <label for="rrMode">Payment Mode *</label>
          <select id="rrMode">
            <option>UPI / GPay / PhonePe</option>
            <option>NEFT / IMPS / Bank Transfer</option>
            <option>Cheque</option>
            <option>Cash</option>
          </select>
        </div>
        <div><label for="rrRef">Transaction ID / UTR / Ref No.</label><input id="rrRef" placeholder="Optional UTR / Ref" /></div>
        <div><label for="rrAtt">📎 Payment Receipt Slip (Image / PDF)</label><input id="rrAtt" type="file" accept="image/*,.pdf" /></div>
        <div style="grid-column:1 / -1;"><label for="rrRemarks">Remarks (Optional)</label><input id="rrRemarks" placeholder="e.g., Monthly maintenance paid via UPI" /></div>
        <div style="grid-column:1 / -1;"><button id="rrSubmitBtn" type="submit" class="btn btn-success">✓ Submit Receipt for Account Approval</button></div>
      </form>
      ${myReqs.length ? `
        <div style="margin-top:0.9rem;overflow-x:auto;">
          <table>
            <thead><tr><th>Date</th><th>Month(s)</th><th>Amount</th><th>Mode / Ref</th><th>Slip</th><th>Status &amp; Remark</th></tr></thead>
            <tbody>
              ${myReqs.slice(0, 10).map(r => `
                <tr>
                  <td>${esc(r.date)}</td>
                  <td>${esc(r.coveredMonths)}</td>
                  <td style="font-weight:800;">₹${Number(r.amount || 0).toLocaleString("en-IN")}</td>
                  <td>${esc(r.paymentMode)}${r.refNo ? ` (${esc(r.refNo)})` : ""}</td>
                  <td>${r.attachmentUrl ? `<a class="btn btn-outline" style="padding:0.18rem 0.5rem;font-size:0.74rem;text-decoration:none;" href="${esc(r.attachmentUrl)}" target="_blank" rel="noopener">📎 View</a>` : "—"}</td>
                  <td><span class="badge" style="background:${r.status === "Approved" ? "#dcfce7;color:#166534" : (r.status === "Rejected" ? "#fee2e2;color:#991b1b" : "#fef3c7;color:#92400e")};">${esc(r.status)}</span>${r.accountRemark ? `<br><small class="muted-text">${esc(r.accountRemark)}</small>` : ""}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>` : ""}
    </div>`;
}

async function submitResidentSelfReceiptForm(e) {
  e.preventDefault();
  const btn = $("rrSubmitBtn");
  let attachment = null;
  const f = $("rrAtt")?.files?.[0];
  if (f) {
    if (f.size > 8 * 1024 * 1024) return alert("Attachment must be under 8 MB.");
    const isImg = /^image\//i.test(f.type || "");
    attachment = { fileName: f.name, mimeType: isImg ? "image/jpeg" : (f.type || "application/pdf"), base64: isImg ? await fileToBase64(f, 1200, 0.8) : await readRawFileAsBase64(f) };
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Submitting Receipt..."; }
  try {
    const res = await apiCall({
      action: "submitResidentMaintenanceReceipt",
      date: $("rrDate")?.value || getLocalTodayIso(),
      coveredMonths: ($("rrMonths")?.value || "").trim(),
      amount: Number($("rrAmount")?.value || 0),
      paymentMode: $("rrMode")?.value || "UPI",
      refNo: ($("rrRef")?.value || "").trim(),
      remarks: ($("rrRemarks")?.value || "").trim(),
      attachment
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✓ Submit Receipt for Account Approval"; }
  }
}

async function decideResidentReceiptAction(subId, decision) {
  const remark = decision === "Rejected"
    ? prompt("Enter rejection reason for resident:", "Transaction reference / amount mismatch. Please re-check and submit again.")
    : "Verified & Approved";
  if (decision === "Rejected" && remark === null) return;
  const res = await apiCall({ action: "decideResidentMaintenanceReceipt", subId, decision, remark });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: ADMIN CMS BACKUP, SECURITIES TABS, SMS OTP & SOFT-DELETE RESTORE ==================== */

function buildAdminBackupAndHiddenPanelHtml() {
  const bm = STATE.dashData?.backupMeta || {};
  const hidden = STATE.dashData?.appHiddenRecords || [];
  const smsUrl = STATE.dashData?.adminSmsOtpWebhookUrl || "";
  return `
    <div class="card" style="border-left:5px solid #0284c7;background:#f0f9ff;margin-bottom:1rem;">
      <div class="flex-between" style="flex-wrap:wrap;gap:0.75rem;align-items:center;">
        <div style="flex:1;min-width:240px;">
          <h3 style="margin:0;color:#0c4a6e;">🛡️ Automated Data Backup &amp; Safety Center</h3>
          <p class="muted-text" style="margin:0.25rem 0 0;font-size:0.83rem;color:#0369a1;">
            Automatically snapshots your entire Google Sheet database into Google Drive daily at 2:00 AM (retains latest 14 backups).
            ${bm.lastBackupAt ? `<br><b>Last Backup:</b> ${esc(bm.lastBackupName || "")} (${esc(new Date(bm.lastBackupAt).toLocaleString("en-IN"))})` : ""}
          </p>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-success" onclick="runAdminBackupNow(this)">💾 Backup Now</button>
          <button type="button" class="btn ${bm.autoBackupEnabled ? "btn-danger" : "btn-outline"}" onclick="toggleAdminAutoBackup(${bm.autoBackupEnabled ? "false" : "true"}, this)">
            ${bm.autoBackupEnabled ? "⏸ Pause Daily Auto-Backup" : "⏰ Enable Daily Auto-Backup (2 AM)"}
          </button>
          ${bm.backupFolderUrl ? `<a class="btn btn-outline" style="text-decoration:none;" href="${esc(bm.backupFolderUrl)}" target="_blank" rel="noopener">📁 Open Drive Backups</a>` : ""}
        </div>
      </div>
      <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid #bae6fd;display:flex;gap:0.55rem;flex-wrap:wrap;align-items:flex-end;">
        <div style="flex:1;min-width:240px;">
          <label for="adminSmsWebhookInp" style="font-size:0.76rem;color:#0c4a6e;font-weight:800;">Optional SMS OTP Gateway Webhook URL (Use {MOBILE} and {OTP} placeholders)</label>
          <input id="adminSmsWebhookInp" value="${esc(smsUrl)}" placeholder="https://www.fast2sms.com/dev/bulkV2?...&numbers={MOBILE}&variables_values={OTP}" style="margin:0;font-size:0.8rem;" />
        </div>
        <button type="button" class="btn btn-outline" style="padding:0.45rem 0.85rem;font-size:0.8rem;" onclick="saveAdminSmsOtpConfig()">✓ Save SMS Gateway</button>
      </div>
    </div>
    ${hidden.length ? `
      <div class="card" style="border-left:5px solid #64748b;margin-bottom:1rem;">
        <h3 style="margin:0 0 0.45rem;">🗂️ Entries Deleted From Portal Only (Safely Preserved in Google Sheet / Excel) (${hidden.length})</h3>
        <div style="max-height:220px;overflow-y:auto;">
          <table>
            <thead><tr><th>Type</th><th>Record</th><th>Hidden By</th><th>Action</th></tr></thead>
            <tbody>
              ${hidden.map(h => `
                <tr>
                  <td><span class="badge">${esc(h.recordType)}</span></td>
                  <td><b>${esc(h.label)}</b><br><small class="muted-text">${esc(h.recordKey)}</small></td>
                  <td>${esc(h.hiddenBy)}</td>
                  <td><button type="button" class="btn btn-outline" style="padding:0.22rem 0.6rem;font-size:0.75rem;" onclick="adminRestoreUiEntry('${esc(h.recordType)}','${esc(h.recordKey)}')">♻️ Restore to Portal</button></td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>` : ""}`;
}

async function saveAdminSecTabVisibility(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Saving..."; }
  try {
    const res = await apiCall({
      action: "saveSecuritiesTabVisibility",
      showRules: Boolean($("secShowRulesChk")?.checked),
      showMaint: Boolean($("secShowMaintChk")?.checked)
    });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "✓ Save Securities Tabs"; }
  }
}

async function runAdminBackupNow(btnEl) {
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Creating Backup..."; }
  try {
    const res = await apiCall({ action: "adminRunDataBackupNow" });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = "💾 Backup Now"; }
  }
}

async function toggleAdminAutoBackup(enable, btnEl) {
  if (btnEl) btnEl.disabled = true;
  try {
    const res = await apiCall({ action: "adminToggleAutoBackup", enabled: Boolean(enable) });
    alert(res.ok ? res.message : res.error);
    if (res.ok) await refreshDashboard(true);
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

async function saveAdminSmsOtpConfig() {
  const res = await apiCall({ action: "adminSaveSmsOtpConfig", smsOtpWebhookUrl: ($("adminSmsWebhookInp")?.value || "").trim() });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function adminSoftDeleteUiEntry(recordType, recordKey, label) {
  if (!confirm(`Remove "${label}" from the App / Portal display?\n\n(Note: The original row will NOT be deleted from your Google Sheet / Excel database.)`)) return;
  const res = await apiCall({ action: "adminSoftDeleteRecord", recordType, recordKey, label });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

async function adminRestoreUiEntry(recordType, recordKey) {
  const res = await apiCall({ action: "adminRestoreSoftDeletedRecord", recordType, recordKey });
  alert(res.ok ? res.message : res.error);
  if (res.ok) await refreshDashboard(true);
}

/* ==================== V13.0: FORMATTED FILLED KYSM POP-UP WINDOW ==================== */

function openMyFormattedKysmPopup() {
  const mk = STATE.dashData?.myKysm;
  if (!mk || !mk.formData) return alert("No filled KYSM form data available yet.");
  renderFormattedKysmPopupWindow(mk);
}

function openFormattedKysmPopup(rosterIdx) {
  const r = (STATE.dashData?.kysmRoster || [])[rosterIdx];
  if (!r || !r.formData) return alert("This resident has not filled the KYSM form yet.");
  renderFormattedKysmPopupWindow(r);
}

function renderFormattedKysmPopupWindow(rec) {
  const fd = rec.formData || {};
  const brand = getSocietyBrand();
  const fam = (fd.family || []).filter(x => String(x?.name || "").trim());
  const veh = (fd.vehicles || []).filter(x => String(x?.regNo || x?.model || "").trim());
  const pets = (fd.pets || []).filter(x => String(x?.name || x?.breed || x?.type || "").trim());
  const help = (fd.supportStaff || fd.maids || []).filter(x => String(x?.name || "").trim());

  const w = window.open("", "KYSM_Form_View_" + Date.now(), "width=920,height=780,scrollbars=yes,resizable=yes");
  if (!w) return alert("Pop-up was blocked by your browser. Please allow pop-ups for this site to view the filled KYSM form.");

  const safe = v => esc(String(v ?? "—").trim() || "—");
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>KYSM Form — Flat ${safe(rec.flatNo)} (${safe(rec.applicantName)})</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 20px; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 2px solid #1e1b4b; border-radius: 12px; padding: 26px 30px; box-shadow: 0 12px 30px rgba(0,0,0,0.12); }
  .hdr { text-align: center; border-bottom: 3px double #b45309; padding-bottom: 12px; margin-bottom: 18px; }
  .hdr h1 { margin: 0; font-size: 20px; color: #1e1b4b; letter-spacing: 0.04em; }
  .hdr h2 { margin: 4px 0 0; font-size: 14px; color: #b45309; text-transform: uppercase; }
  .meta-bar { display: flex; justify-content: space-between; font-size: 12px; background: #eef2ff; padding: 8px 12px; border-radius: 8px; margin-bottom: 16px; font-weight: 700; }
  .sec-hdr { background: #1e1b4b; color: #fff; font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 6px; margin: 16px 0 10px; letter-spacing: 0.03em; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 10px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
  th { background: #f8fafc; font-weight: 800; color: #334155; }
  .kv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; font-size: 13px; }
  .kv-row { border-bottom: 1px dotted #cbd5e1; padding: 4px 0; }
  .kv-row b { color: #334155; }
  .toolbar { max-width: 820px; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 8px; }
  .tbtn { border: none; padding: 8px 16px; border-radius: 8px; font-weight: 800; cursor: pointer; font-size: 13px; }
  .tbtn-print { background: #1e1b4b; color: #fff; }
  .tbtn-close { background: #e2e8f0; color: #0f172a; }
  @media print { .toolbar { display: none; } body { background: #fff; padding: 0; } .sheet { box-shadow: none; border: 1px solid #000; } }
</style>
</head>
<body>
  <div class="toolbar">
    <button class="tbtn tbtn-print" onclick="window.print()">🖨️ Print / Save PDF</button>
    <button class="tbtn tbtn-close" onclick="window.close()">Close</button>
  </div>
  <div class="sheet">
    <div class="hdr">
      <h1>${safe(brand.siteTitle)}</h1>
      <h2>Know Your Society Member (KYSM) — Official Filled Record</h2>
    </div>
    <div class="meta-bar">
      <span>Flat No.: ${safe(rec.flatNo)}</span>
      <span>Role: ${safe(rec.role)}</span>
      <span>Record No.: ${safe(rec.recordNo || rec.kysmId)}</span>
      <span>Status: ${safe(rec.status)}</span>
    </div>

    <div class="sec-hdr">1. Applicant &amp; Flat Residency Details</div>
    <div class="kv-grid">
      <div class="kv-row"><b>Full Name:</b> ${safe(fd.headName || rec.applicantName)}</div>
      <div class="kv-row"><b>Occupancy Type:</b> ${safe(fd.existenceType || rec.role)}</div>
      <div class="kv-row"><b>Contact No.:</b> ${safe(fd.contactNo || rec.contactNo)}</div>
      <div class="kv-row"><b>Email:</b> ${safe(fd.email)}</div>
      <div class="kv-row"><b>DOB / Gender:</b> ${safe(fd.dob)} / ${safe(fd.gender)}</div>
      <div class="kv-row"><b>Blood Group:</b> ${safe(fd.bloodGroup)}</div>
      <div class="kv-row"><b>Profession:</b> ${safe(fd.profession)}</div>
      <div class="kv-row"><b>Permanent Address:</b> ${safe([fd.permAddress, fd.permCity, fd.permState, fd.permPin].filter(Boolean).join(", "))}</div>
    </div>

    <div class="sec-hdr">2. Family Members (${fam.length})</div>
    <table>
      <thead><tr><th>#</th><th>Name</th><th>Relation</th><th>Age / DOB</th><th>Blood Group</th><th>Mobile</th></tr></thead>
      <tbody>
        ${fam.length ? fam.map((f, i) => `<tr><td>${i + 1}</td><td>${safe(f.name)}</td><td>${safe(f.relation)}</td><td>${safe(f.age || f.dob)}</td><td>${safe(f.bloodGroup)}</td><td>${safe(f.phone || f.mobile)}</td></tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:#64748b;">No additional family members listed.</td></tr>`}
      </tbody>
    </table>

    <div class="sec-hdr">3. Vehicles Registered (${veh.length})</div>
    <table>
      <thead><tr><th>#</th><th>Type</th><th>Model / Make</th><th>Registration No.</th><th>Fuel / Color</th></tr></thead>
      <tbody>
        ${veh.length ? veh.map((v, i) => `<tr><td>${i + 1}</td><td>${safe(v.type)}</td><td>${safe(v.model)}</td><td><b>${safe(v.regNo)}</b></td><td>${safe([v.fuel, v.color].filter(Boolean).join(" / "))}</td></tr>`).join("") : `<tr><td colspan="5" style="text-align:center;color:#64748b;">No vehicles listed.</td></tr>`}
      </tbody>
    </table>

    <div class="sec-hdr">4. Domestic Support Staff (${help.length}) &amp; Pets (${pets.length})</div>
    <div class="kv-grid">
      <div class="kv-row"><b>Support Staff:</b> ${help.length ? help.map(h => `${safe(h.name)} (${safe(h.role || h.type)})`).join(", ") : "None"}</div>
      <div class="kv-row"><b>Pets:</b> ${pets.length ? pets.map(p => `${safe(p.name || p.type)} (${safe(p.breed)})`).join(", ") : "None"}</div>
    </div>

    <div class="sec-hdr">5. Emergency Contacts &amp; Declaration</div>
    <div class="kv-grid">
      <div class="kv-row"><b>Emergency Contact 1:</b> ${safe(fd.emg1Name)} (${safe(fd.emg1Phone)})</div>
      <div class="kv-row"><b>Emergency Contact 2:</b> ${safe(fd.emg2Name)} (${safe(fd.emg2Phone)})</div>
      <div class="kv-row"><b>Declaration Signed By:</b> ${safe(fd.declName || fd.headName || rec.applicantName)}</div>
      <div class="kv-row"><b>Date / Place:</b> ${safe(fd.declDate || String(rec.updatedAt || "").slice(0, 10))} / ${safe(fd.declPlace || "Jaipur")}</div>
      ${fd.ownerDeclName ? `<div class="kv-row" style="grid-column:1/-1;"><b>Flat Owner Page 8 Approval:</b> Approved by ${safe(fd.ownerDeclName)} on ${safe(fd.ownerDeclDate)} (${safe(fd.ownerDeclPlace)})</div>` : ""}
    </div>
  </div>
</body>
</html>`;
  w.document.open();
  w.document.write(html);
  w.document.close();
}

/* ==================== V13.0: DIXIT CONNECT (v) DROPDOWN MENU, MESSAGE INFO & LONG-PRESS MULTI-SELECT ==================== */

function closeChatMsgDropdown() {
  const el = document.getElementById("dcActiveMsgDropdown");
  if (el) el.remove();
}

document.addEventListener("click", ev => {
  if (!ev.target.closest?.("#dcActiveMsgDropdown") && !ev.target.closest?.(".dc-msg-menu-btn")) {
    closeChatMsgDropdown();
  }
});

function openChatMsgDropdown(ev, msgId) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  closeChatMsgDropdown();
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info) return;

  const menu = document.createElement("div");
  menu.id = "dcActiveMsgDropdown";
  menu.className = "dc-msg-dropdown";

  const items = [];
  if (info.isPlainTextMsg) items.push({ label: "📋 Copy", fn: () => copyCommMessage(msgId) });
  items.push({ label: "📋 Paste to Input", fn: () => pasteIntoChatInput() });
  items.push({ label: "↩️ Reply", fn: () => startReplyCommMessage(msgId) });
  items.push({ label: "↪️ Forward", fn: () => openCommForwardModal(msgId) });
  items.push({ label: "ℹ️ Message Info", fn: () => openCommMsgInfoModal(msgId) });
  if (info.canEditNow) items.push({ label: "✏️ Edit (≤2 min)", fn: () => startEditCommMessage(msgId) });
  items.push({ label: "☑️ Select Message", fn: () => toggleChatMsgSelection(msgId) });
  if (info.canDeleteNow) items.push({ label: "🗑️ Delete", danger: true, fn: () => openCommDeleteModal(msgId) });

  items.forEach(it => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dc-msg-dd-item" + (it.danger ? " is-danger" : "");
    b.textContent = it.label;
    b.onclick = e => { e.stopPropagation(); closeChatMsgDropdown(); it.fn(); };
    menu.appendChild(b);
  });

  document.body.appendChild(menu);
  const rect = ev.currentTarget.getBoundingClientRect();
  const mw = menu.offsetWidth || 180;
  const mh = menu.offsetHeight || 220;
  const left = Math.max(8, Math.min(window.innerWidth - mw - 8, rect.right - mw));
  const top = (rect.bottom + mh + 10 > window.innerHeight) ? Math.max(8, rect.top - mh - 4) : (rect.bottom + 4);
  menu.style.left = left + "px";
  menu.style.top = top + "px";
}

async function pasteIntoChatInput() {
  const inp = $("commMsgInput");
  if (!inp) return;
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        inp.value = (inp.value ? inp.value + " " : "") + clip;
        inp.focus();
        onCommInputChange();
        return;
      }
    }
  } catch (e) {}
  inp.focus();
  showLiveFlashToast("📋 Paste Ready", "Long-press or press Ctrl+V inside the message box.");
}

function openCommMsgInfoModal(msgId) {
  const info = COMM_STATE.parsedByMsgId?.[msgId];
  if (!info) return;
  const fmt = iso => iso ? new Date(iso).toLocaleString("en-IN") : "—";
  const body = $("commMsgInfoBody");
  if (body) {
    body.innerHTML = `
      <div class="dc-fwd-preview">${esc(info.isPlainTextMsg ? info.text : info.snippet)}</div>
      <div style="font-size:0.86rem;line-height:1.75;color:#1e293b;">
        <div><b>Sender:</b> ${esc(info.senderName)}</div>
        <div><b>Sent At:</b> ${esc(fmt(info.createdAt))}</div>
        <div><b>Delivered At:</b> ${esc(fmt(info.deliveredAt))}</div>
        <div><b>Read / Seen At:</b> ${esc(fmt(info.readAt))}</div>
        ${info.editedAt ? `<div><b>Edited At:</b> ${esc(fmt(info.editedAt))}</div>` : ""}
      </div>
      <button type="button" class="btn btn-outline full-width" style="margin-top:0.85rem;" onclick="closeCommMsgInfoModal()">Close</button>`;
  }
  $("commMsgInfoModal")?.classList.remove("hidden");
}

function closeCommMsgInfoModal() {
  $("commMsgInfoModal")?.classList.add("hidden");
}

function onChatBubblePointerDown(ev, msgId) {
  if (ev.target.closest?.(".dc-msg-menu-btn, button, a, video, audio")) return;
  if (COMM_STATE.longPressTimer) clearTimeout(COMM_STATE.longPressTimer);
  COMM_STATE.longPressTimer = setTimeout(() => {
    COMM_STATE.longPressTimer = null;
    toggleChatMsgSelection(msgId);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
  }, 480);
}

function onChatBubblePointerUp() {
  if (COMM_STATE.longPressTimer) {
    clearTimeout(COMM_STATE.longPressTimer);
    COMM_STATE.longPressTimer = null;
  }
}

function onChatBubbleContextMenu(ev, msgId) {
  ev.preventDefault();
  toggleChatMsgSelection(msgId);
}

function onChatBubbleClick(ev, msgId) {
  if (!COMM_STATE.selectMode) return;
  if (ev.target.closest?.(".dc-msg-menu-btn")) return;
  ev.preventDefault();
  toggleChatMsgSelection(msgId);
}

function toggleChatMsgSelection(msgId) {
  if (!COMM_STATE.selectedMsgIds) COMM_STATE.selectedMsgIds = new Set();
  if (COMM_STATE.selectedMsgIds.has(msgId)) COMM_STATE.selectedMsgIds.delete(msgId);
  else COMM_STATE.selectedMsgIds.add(msgId);
  COMM_STATE.selectMode = COMM_STATE.selectedMsgIds.size > 0;
  COMM_STATE.lastRenderSig = "";
  renderDecryptedMessages();
}

function clearChatMultiSelect() {
  if (COMM_STATE.selectedMsgIds) COMM_STATE.selectedMsgIds.clear();
  COMM_STATE.selectMode = false;
  COMM_STATE.lastRenderSig = "";
  renderDecryptedMessages();
}

async function deleteSelectedChatMessagesNow() {
  const ids = [...(COMM_STATE.selectedMsgIds || [])].filter(id => !String(id).startsWith("TMP-"));
  if (!ids.length) { clearChatMultiSelect(); return; }
  const allMine = ids.every(id => COMM_STATE.parsedByMsgId?.[id]?.isMine);
  let mode = "me";
  if (allMine) {
    const forAll = confirm(`Delete ${ids.length} selected message(s)?\n\nClick OK to Delete for EVERYONE (sender & receiver).\nClick Cancel to Delete for ME ONLY.`);
    mode = forAll ? "everyone" : "me";
  } else {
    if (!confirm(`Delete ${ids.length} selected message(s) from your chat view?`)) return;
  }

  const idSet = new Set(ids);
  COMM_STATE.messages = (COMM_STATE.messages || []).filter(m => !idSet.has(m.msgId));
  clearChatMultiSelect();

  const res = await apiCall({ action: "deleteSecureChatMessagesBatch", msgIds: ids, mode });
  if (!res || !res.ok) {
    alert(res?.error || "Could not delete selected messages.");
    await pollSecureChatNow(false);
    return;
  }
  showLiveFlashToast("🗑️ Messages Deleted", `${ids.length} message(s) removed (${mode === "everyone" ? "for everyone" : "for you"}).`);
}
/* ==================== V13.1: OTP PERMISSION AUTO-READ (WEBOTP + ANDROID SMS CONSENT), COPY & PASTE ==================== */

let FP_WEB_OTP_ABORT = null;
let FP_IOS_CLIP_RESOLVER = null;

function extractSixDigitOtp(rawText) {
  const txt = String(rawText || "");
  const m = txt.match(/\b(\d{6})\b/);
  if (m && m[1]) return m[1];
  const digits = txt.replace(/\D/g, "");
  return digits.length >= 6 ? digits.slice(0, 6) : digits;
}

function setFpOtpAutoStatus(text, isDone = false) {
  const el = $("fpOtpAutoStatus");
  if (!el) return;
  if (!text) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.textContent = text;
  el.classList.remove("hidden");
  el.classList.toggle("is-done", Boolean(isDone));
}

function applyReceivedOtpCode(rawVal, sourceLabel = "SMS", autoCopy = true) {
  const code = extractSixDigitOtp(rawVal);
  if (!code || code.length < 4) return false;
  const inp = $("fpOtpCode");
  if (inp) {
    inp.value = code.slice(0, 6);
  }
  if (autoCopy) {
    try {
      if (window.GvhAndroid && typeof window.GvhAndroid.copyText === "function") {
        window.GvhAndroid.copyText(code);
      } else if (window.GvhIos && typeof window.GvhIos.copyText === "function") {
        window.GvhIos.copyText(code);
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
    } catch (e) {}
  }
  setFpOtpAutoStatus(`✅ OTP ${code} auto-filled from ${sourceLabel} & copied!`, true);
  showLiveFlashToast("✅ OTP Pasted", `6-digit OTP (${code}) filled from ${sourceLabel}.`);
  setTimeout(() => $("fpNewPass")?.focus(), 120);
  return true;
}

window.onGvhAutoOtpReceived = function (rawSmsOrOtp) {
  applyReceivedOtpCode(rawSmsOrOtp, "SMS Permission", true);
};

window.onGvhNativeClipboardText = function (clipText) {
  if (typeof FP_IOS_CLIP_RESOLVER === "function") {
    const fn = FP_IOS_CLIP_RESOLVER;
    FP_IOS_CLIP_RESOLVER = null;
    fn(String(clipText || ""));
  }
};

function stopForgotPwdOtpAutoReader() {
  if (FP_WEB_OTP_ABORT) {
    try { FP_WEB_OTP_ABORT.abort(); } catch (e) {}
    FP_WEB_OTP_ABORT = null;
  }
  if (window.GvhAndroid && typeof window.GvhAndroid.stopSmsOtpListener === "function") {
    try { window.GvhAndroid.stopSmsOtpListener(); } catch (e) {}
  }
}

function startForgotPwdOtpAutoReader(userTriggered = false) {
  stopForgotPwdOtpAutoReader();

  // 1. Native Android App: Google Play Services SMS User Consent API (shows OS Allow/Deny prompt)
  if (window.GvhAndroid && typeof window.GvhAndroid.startSmsOtpListener === "function") {
    try {
      window.GvhAndroid.startSmsOtpListener();
      setFpOtpAutoStatus("📲 Waiting for SMS OTP — tap 'Allow' on the Android permission popup to auto-copy & paste.", false);
      return;
    } catch (e) {}
  }

  // 2. Android Chrome / Supported Mobile Browsers: WebOTP API (asks SMS permission & auto-fills)
  if ("OTPCredential" in window && navigator.credentials && typeof navigator.credentials.get === "function") {
    try {
      const ac = new AbortController();
      FP_WEB_OTP_ABORT = ac;
      setFpOtpAutoStatus("📲 Ready to auto-read SMS OTP — tap 'Allow' if your browser asks permission, or tap '📋 Paste OTP'.", false);
      navigator.credentials.get({
        otp: { transport: ["sms"] },
        signal: ac.signal
      }).then(otpCred => {
        if (otpCred && otpCred.code) {
          applyReceivedOtpCode(otpCred.code, "SMS Auto-Read", true);
        }
      }).catch(() => {});
      return;
    } catch (e) {}
  }

  if (userTriggered) {
    setFpOtpAutoStatus("ℹ️ Your browser supports keyboard SMS AutoFill or 1-tap '📋 Paste OTP' after copying the SMS.", false);
    $("fpOtpCode")?.focus();
  }
}

function triggerOtpSmsPermissionAndRead() {
  startForgotPwdOtpAutoReader(true);
}

async function pasteOtpFromClipboard() {
  let clipText = "";
  try {
    if (window.GvhAndroid && typeof window.GvhAndroid.readClipboard === "function") {
      clipText = String(window.GvhAndroid.readClipboard() || "");
    } else if (window.GvhIos && typeof window.GvhIos.readClipboard === "function") {
      clipText = await new Promise(resolve => {
        FP_IOS_CLIP_RESOLVER = resolve;
        try { window.GvhIos.readClipboard(); } catch (e) { resolve(""); }
        setTimeout(() => {
          if (FP_IOS_CLIP_RESOLVER) {
            FP_IOS_CLIP_RESOLVER = null;
            resolve("");
          }
        }, 1200);
      });
    } else if (navigator.clipboard && typeof navigator.clipboard.readText === "function") {
      // Automatically prompts browser for Clipboard Read Permission if not yet granted
      clipText = await navigator.clipboard.readText();
    } else {
      $("fpOtpCode")?.focus();
      alert("Tap inside the OTP box and select Paste (or press Ctrl+V) to paste your OTP.");
      return;
    }
  } catch (err) {
    $("fpOtpCode")?.focus();
    alert("Please allow Clipboard permission when prompted, or long-press the OTP box and tap Paste.");
    return;
  }

  const code = extractSixDigitOtp(clipText);
  if (!code || code.length < 4) {
    alert("No 6-digit OTP found in your clipboard yet. Copy the OTP SMS first, then tap '📋 Paste OTP'.");
    return;
  }
  applyReceivedOtpCode(code, "Clipboard", false);
}

function copyCurrentOtpField() {
  const val = extractSixDigitOtp($("fpOtpCode")?.value || "");
  if (!val) return alert("OTP field is empty.");
  try {
    if (window.GvhAndroid && typeof window.GvhAndroid.copyText === "function") {
      window.GvhAndroid.copyText(val);
    } else if (window.GvhIos && typeof window.GvhIos.copyText === "function") {
      window.GvhIos.copyText(val);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
  } catch (e) {}
  showLiveFlashToast("📄 OTP Copied", `Copied ${val} to clipboard.`);
}

function handleOtpInputPaste(ev) {
  try {
    const pasted = (ev.clipboardData || window.clipboardData)?.getData("text") || "";
    const code = extractSixDigitOtp(pasted);
    if (code) {
      ev.preventDefault();
      if ($("fpOtpCode")) $("fpOtpCode").value = code.slice(0, 6);
      setFpOtpAutoStatus(`✅ Extracted & pasted OTP ${code.slice(0, 6)}!`, true);
      if (code.length === 6) setTimeout(() => $("fpNewPass")?.focus(), 80);
    }
  } catch (e) {}
}

function handleOtpInputClean(el) {
  if (!el) return;
  const digits = String(el.value || "").replace(/\D/g, "").slice(0, 6);
  if (el.value !== digits) el.value = digits;
  if (digits.length === 6) {
    setFpOtpAutoStatus(`✅ 6-digit OTP entered.`, true);
  }
}

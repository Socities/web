/**
 * GOLDEN VALLEY HEIGHTS RESIDENTIAL WELFARE SOCIETY
 * COMPLETE GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * Deploy as Web App: Execute as "Me" | Who has access: "Anyone"
 */

const BACKEND_VERSION = "2026.12.16-v12.2.3-call-settings-users-list-fix";
const SESSION_TTL_SECONDS = 21600; // 6-hour L1 script cache (backed by 90-day User_Sessions sheet)
const SESSION_DAYS = 90;
const SESSION_DURATION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const PASSWORD_EXPIRY_DAYS = 90;
const PASSWORD_EXPIRY_MS = PASSWORD_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
const ADMIN_USERNAME = "admin";
const DEFAULT_ADMIN_PASSWORD = "Admin@2026";
const DEFAULT_ELEVATED_ID_HASH = "9f4c2a8e7b1d603f$1ae4b505f08a53b1ece6a01d2c5625410b94403ea96b556c66ad4676d92627a2";
const DEFAULT_ELEVATED_PASS_HASH = "a81d5f3e92c4b617$5aec9c59ac1a1a804018a8c40013337c1d08cfb412af5bc8f2fef6216837cd9e";
const DEFAULT_MONTHLY_MAINTENANCE = 1500;

const SHEETS = {
  FLATS: "FLAT Details",
  POSITIONS: "Society Positions",
  TENANT: "Tenant",
  RECEIVE: "Account-receive",
  EXPENSES: "Account-Expences",
  UPCOMING_EXP: "Upcoming_Expenses",
  CASH_BANK: "Cash_Bank_Log",
  OLD_ACC: "Old Account",
  MAINT_RATES: "Maintenance_Rates",
  KYSM: "KYSM",
  POLLING: "Polling",
  POLL_VOTES: "Poll_Votes",
  NOTICES: "Notices",
  NOTICE_READS: "Notice_Reads",
  EVENTS: "Society_Events",
  EVENT_READS: "Event_Reads",
  SIGNUPS: "Pending_Signups",
  SETTINGS: "Site_Settings",
  AUDIT: "Audit_Log",
  PUSH_DEVICES: "Push_Devices",
  NOTIF_LOG: "Notifications_Log",
  SECURITIES: "Securities",
  VISITOR_REQ: "Visitor_Requests",
  PREAPPROVED: "Preapproved_Guests",
  USER_SESSIONS: "User_Sessions",
  RULES_HANDBOOK: "Rules_Handbook",
  COMM_KEYS: "Comm_Public_Keys",
  SECURE_CHAT: "Secure_Chat_Messages",
  COMM_CALLS: "Comm_Call_Signals",
  GROUP_ROOMS: "Comm_Group_Rooms",
  GROUP_SIGNALS: "Comm_Group_Signals",
  ELECTION_CANDIDATES: "Election_Candidates",
  ELECTION_VOTES: "Election_Votes",
  RESIDENT_HISTORY: "Member_Tenant_History",
  MAINT_JOBS: "Maintenance_Jobs",
  MAINT_GUIDELINES: "Maintenance_Guidelines"
};

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_TTL_SECONDS = 900; // 15-minute brute-force lockout

const KYSM_HEADERS = [
  "KYSM ID", "Record No", "Flat No.", "Role", "Applicant Name", "Existence Type",
  "Contact No.", "Status", "Current Page", "Local Folder Path", "Refill Remark",
  "Form Data JSON", "Submitted At", "Updated At", "Updated By",
  "Form Data JSON 2", "Form Data JSON 3", "Form Data JSON 4",
  "Head Photo URL", "Head Aadhar URL", "Residency Docs URLs",
  "Family Photos URLs", "Support Docs URLs", "Signatures URLs", "All Attachments URLs"
];

/* ==================== PERFORMANCE CACHE ==================== */

function getCacheVersion() {
  const c = CacheService.getScriptCache();
  let v = c.get("GVH_CACHE_VER");
  if (!v) {
    v = String(Date.now());
    c.put("GVH_CACHE_VER", v, 21600);
  }
  return v;
}

function getCachedJson(key) {
  try {
    const c = CacheService.getScriptCache();
    const raw = c.get(key);
    if (!raw) return null;
    if (raw.startsWith("__CHUNKED__:")) {
      const n = Number(raw.split(":")[1] || 0);
      if (!n) return null;
      const keys = [];
      for (let i = 0; i < n; i++) keys.push(key + "__c" + i);
      const parts = c.getAll(keys);
      let full = "";
      for (let i = 0; i < n; i++) {
        const piece = parts[key + "__c" + i];
        if (piece === undefined) return null;
        full += piece;
      }
      return JSON.parse(full);
    }
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function setCachedJson(key, obj, ttlSeconds = 120) {
  try {
    const c = CacheService.getScriptCache();
    const str = JSON.stringify(obj);
    if (str.length < 95000) {
      c.put(key, str, ttlSeconds);
      return;
    }
    if (str.length < 360000) {
      const chunkSize = 90000;
      const chunks = Math.ceil(str.length / chunkSize);
      const batch = {};
      batch[key] = "__CHUNKED__:" + chunks;
      for (let i = 0; i < chunks; i++) {
        batch[key + "__c" + i] = str.slice(i * chunkSize, (i + 1) * chunkSize);
      }
      c.putAll(batch, ttlSeconds);
    }
  } catch (e) {}
}

function clearPortalCache() {
  const c = CacheService.getScriptCache();
  c.removeAll(["PUBLIC_DATA", "SHEET_SNAPSHOT", "PENDENCY_CACHE"]);
  c.put("GVH_CACHE_VER", String(Date.now()), 21600);
}

/* ==================== SHEET, FAST-READ & DATE HELPERS ==================== */

function findSheetCI(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) ||
    ss.getSheets().find(s => s.getName().trim().toLowerCase() === String(name).trim().toLowerCase()) ||
    null;
}

function pickPopulatedSheet(candidates) {
  if (candidates.length === 1) return candidates[0];
  let best = candidates[0];
  let bestScore = -1;
  candidates.forEach(sh => {
    const lr = sh.getLastRow();
    const lc = sh.getLastColumn();
    const score = (lr > 1 ? lr * 100 : 0) + lc;
    if (score > bestScore) {
      bestScore = score;
      best = sh;
    }
  });
  return best;
}

function getOrCreateSheet(sheetName, defaultHeaders) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = findSheetCI(sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    if (defaultHeaders && defaultHeaders.length) sh.appendRow(defaultHeaders);
  } else if (defaultHeaders && defaultHeaders.length) {
    if (sh.getLastRow() === 0) {
      sh.appendRow(defaultHeaders);
    } else {
      const row1 = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
      const row1IsEmpty = row1.every(c => String(c || "").trim() === "");
      const firstCell = String(row1[0] || "").trim().toLowerCase();
      const expectedFirst = String(defaultHeaders[0]).trim().toLowerCase();
      if (row1IsEmpty) {
        sh.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
      } else if (firstCell !== expectedFirst) {
        sh.insertRowBefore(1);
        sh.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
      }
    }
  }
  return sh;
}

function getExpensesSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const candidates = sheets.filter(s => {
    const n = s.getName().trim().toLowerCase().replace(/\s+/g, "");
    return n === "account-expenses" || n === "account-expences" ||
           n === "account-expense" || n === "account-expence" ||
           n === "expenses" || n === "expences";
  });
  return candidates.length ? pickPopulatedSheet(candidates) : ss.insertSheet(SHEETS.EXPENSES);
}

function getReceiptsSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const candidates = sheets.filter(s => {
    const n = s.getName().trim().toLowerCase().replace(/\s+/g, "");
    return n === "account-receive" || n === "account-receives" || n === "account-receipts";
  });
  return candidates.length ? pickPopulatedSheet(candidates) : ss.insertSheet(SHEETS.RECEIVE);
}

function getTenantSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const candidates = sheets.filter(s => {
    const n = s.getName().trim().toLowerCase();
    return n === "tenant" || n === "tanent";
  });
  if (candidates.length) return pickPopulatedSheet(candidates);
  const sh = ss.insertSheet(SHEETS.TENANT);
  sh.appendRow([
    "Tenant ID", "Sr. No.", "Tower/ Wing", "Flat No.", "Tenant Name", "Flat Owner",
    "Password", "Rent Deed Start Date", "Rent Deed End Date",
    "Police Verification Status", "PV Doc", "Tenant Status"
  ]);
  return sh;
}

function getCashBankSheet() {
  return getOrCreateSheet(SHEETS.CASH_BANK, [
    "Log ID", "Date", "Transaction Type", "Amount", "From Person",
    "To Person / Holder", "Reference / Slip No.", "Remarks", "Entered By", "Timestamp",
    "Recipient Role", "Payment Mode"
  ]);
}

function getSignupsSheet() {
  return getOrCreateSheet(SHEETS.SIGNUPS, [
    "Request ID", "Requested Role", "Login ID / Flat No", "Full Name",
    "Mobile", "Password", "Status", "Requested At"
  ]);
}

function ensureSheetColumns(sh, minCols) {
  if (!sh || !minCols) return;
  const maxC = sh.getMaxColumns();
  if (maxC < minCols) {
    sh.insertColumnsAfter(maxC, minCols - maxC);
  }
}

function getOrCreateNoticeSheet(allSheets) {
  const sh = getOrCreateSheet(SHEETS.NOTICES, [
    "Notice ID", "Title", "Message", "Target Portal", "Posted By", "Date", "Status",
    "Attachment URL", "Attachment Name", "Target Recipients JSON"
  ], allSheets);
  const existingCols = sh.getLastColumn();
  const headers = existingCols > 0 ? sh.getRange(1, 1, 1, existingCols).getValues()[0].map(h => String(h || "").trim()) : [];
  const needed = ["Status", "Attachment URL", "Attachment Name", "Target Recipients JSON"];
  needed.forEach(colName => {
    if (!headers.includes(colName)) {
      const nextCol = sh.getLastColumn() + 1;
      ensureSheetColumns(sh, nextCol);
      sh.getRange(1, nextCol).setValue(colName);
      headers.push(colName);
    }
  });
  return sh;
}

function getNoticeReadsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.NOTICE_READS, [
    "Notice ID", "Reader Role", "Flat No.", "Reader Name", "Login ID", "Seen At"
  ], allSheets);
}

let _EXEC_SETTINGS_CACHE = null;
function getSettingsMap(forceFresh) {
  if (!forceFresh && _EXEC_SETTINGS_CACHE) return _EXEC_SETTINGS_CACHE;
  const cached = !forceFresh ? getCachedJson("SITE_SETTINGS_MAP") : null;
  if (cached && typeof cached === "object") {
    _EXEC_SETTINGS_CACHE = cached;
    return cached;
  }
  const settings = {};
  const setSh = findSheetCI(SHEETS.SETTINGS);
  if (setSh && setSh.getLastRow() > 1) {
    setSh.getDataRange().getValues().slice(1).forEach(r => {
      if (r[0]) settings[String(r[0]).trim()] = r[1];
    });
  }
  _EXEC_SETTINGS_CACHE = settings;
  setCachedJson("SITE_SETTINGS_MAP", settings, 180);
  return settings;
}


function getSocietyBrandGAS(settingsMap) {
  const s = settingsMap || getSettingsMap();
  const siteTitle = String(s.siteTitle || "").trim() || "GOLDEN VALLEY HEIGHTS";
  const headerSubtitle = String(s.headerSubtitle || "").trim() || "Residential Welfare Society";
  const rawShort = String(s.societyShortCode || "").trim();
  const autoShort = siteTitle.split(/\s+/).filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 8) || "SOC";
  const shortCode = rawShort || (siteTitle.toUpperCase() === "GOLDEN VALLEY HEIGHTS" ? "GVHRWS" : autoShort);
  const fullName = headerSubtitle && !siteTitle.toLowerCase().includes(headerSubtitle.toLowerCase())
    ? `${siteTitle} ${headerSubtitle}`
    : siteTitle;
  return { siteTitle, headerSubtitle, fullName, shortCode };
}

function uploadAccountAttachmentToDrive(attObj, recordKind, refTag) {
  if (!attObj || !attObj.base64) return { url: "", name: "" };
  const rawB64 = String(attObj.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 8 * 1024 * 1024) {
    throw new Error("Attachment exceeds 8 MB limit.");
  }
  const origName = String(attObj.fileName || "Attachment").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(attObj.mimeType || "application/pdf");
  const brand = getSocietyBrandGAS();
  const folderName = `${brand.shortCode}_Account_Attachments`;
  const it = DriveApp.getFoldersByName(folderName);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  const cleanKind = String(recordKind || "DOC").toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const cleanRef = String(refTag || Date.now()).replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 40);
  const savedName = `${cleanKind}_${cleanRef}_${Date.now()}_${origName}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, savedName));
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return { url: file.getUrl(), name: origName, fileId: file.getId() };
}

function sheetToObjects(sh, maxCols) {
  if (!sh || sh.getLastRow() < 2) return [];
  const lastCol = maxCols ? Math.min(sh.getLastColumn(), maxCols) : sh.getLastColumn();
  if (lastCol < 1) return [];
  const rows = sh.getRange(1, 1, sh.getLastRow(), lastCol).getValues();
  const headers = rows[0].map(h => String(h || "").trim());
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => {
      if (h && h.toLowerCase() !== "category list") obj[h] = r[i];
    });
    return obj;
  });
}

function readSheetFast(sh, maxCols, alsoReadColZ) {
  if (!sh || sh.getLastRow() < 1) return { rows: [], colZ: [], matrix: [] };
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastCol < 1) return { rows: [], colZ: [], matrix: [] };

  const readCols = alsoReadColZ
    ? Math.max(Math.min(lastCol, maxCols || lastCol), lastCol >= 26 ? 26 : lastCol)
    : Math.min(lastCol, maxCols || lastCol);
  const matrix = sh.getRange(1, 1, lastRow, readCols).getValues();
  const dataCols = Math.min(readCols, maxCols || readCols);
  const headers = matrix[0].slice(0, dataCols).map(h => String(h || "").trim());

  const rows = [];
  for (let r = 1; r < matrix.length; r++) {
    const obj = {};
    for (let c = 0; c < dataCols; c++) {
      const h = headers[c];
      if (h && h.toLowerCase() !== "category list") obj[h] = matrix[r][c];
    }
    rows.push(obj);
  }

  const colZ = [];
  if (alsoReadColZ) {
    const seen = new Set();
    const pushCat = (val, isHeaderRow) => {
      const v = String(val || "").trim();
      if (!v || (isHeaderRow && v.toLowerCase().includes("category"))) return;
      if (!seen.has(v)) { seen.add(v); colZ.push(v); }
    };
    if (readCols >= 26) {
      for (let r = 0; r < matrix.length; r++) pushCat(matrix[r][25], r === 0);
    }
    if (!colZ.length) {
      const catListCol = matrix[0].findIndex(h => String(h || "").trim().toLowerCase() === "category list");
      if (catListCol > -1) {
        for (let r = 1; r < matrix.length; r++) pushCat(matrix[r][catListCol], false);
      }
    }
  }
  return { rows, colZ, matrix };
}

function getTodayStrings() {
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  const now = new Date();
  return {
    todayStr: Utilities.formatDate(now, tz, "yyyy-MM-dd"),
    currentYM: Utilities.formatDate(now, tz, "yyyy-MM")
  };
}

function formatDateYMD(val) {
  if (!val) return "";
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, "yyyy-MM-dd");
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return !isNaN(d.getTime()) ? Utilities.formatDate(d, tz, "yyyy-MM-dd") : s.slice(0, 10);
}

function formatDateYM(val) {
  const ymd = formatDateYMD(val);
  return /^\d{4}-\d{2}/.test(ymd) ? ymd.slice(0, 7) : "";
}

function normalizeCoveredMonths(val) {
  if (!val) return [];
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  if (val instanceof Date && !isNaN(val.getTime())) {
    return [Utilities.formatDate(val, tz, "yyyy-MM")];
  }
  return String(val)
    .split(",")
    .map(part => {
      const s = part.trim();
      if (!s) return "";
      if (/^\d{4}-\d{2}$/.test(s)) return s;
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 7);
      const d = new Date(s);
      if (!isNaN(d.getTime())) return Utilities.formatDate(d, tz, "yyyy-MM");
      return s;
    })
    .filter(Boolean);
}

function expandMonthRange(fromYM, toYM) {
  if (!fromYM) return [];
  if (!toYM || toYM < fromYM) return [fromYM];
  const [fy, fm] = fromYM.split("-").map(Number);
  const [ty, tm] = toYM.split("-").map(Number);
  const months = [];
  let y = fy, m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) { m = 1; y++; }
    if (months.length > 60) break;
  }
  return months;
}

/* ==================== MAINTENANCE RATES & PREVIOUS PENDENCY HELPERS ==================== */

function getMaintenanceRatesSheet() {
  const sh = getOrCreateSheet(SHEETS.MAINT_RATES, [
    "Flat Type", "Monthly Rate", "Closed Flat %", "Updated By", "Updated At"
  ]);
  if (sh.getLastRow() <= 1) {
    const { todayStr } = getTodayStrings();
    [
      ["2BHK", 1300, 50, "System", todayStr],
      ["3BHK", 1500, 50, "System", todayStr],
      ["House", 1500, 50, "System", todayStr]
    ].forEach(r => sh.appendRow(r));
  }
  return sh;
}

function getMaintenanceRatesData(rateSheet) {
  const sh = rateSheet || getMaintenanceRatesSheet();
  const rows = readSheetFast(sh, 6, false).rows.filter(r => String(r["Flat Type"] || "").trim());
  const byKey = {};
  const list = rows.map(r => {
    const flatType = String(r["Flat Type"] || "").trim();
    const rate = Number(r["Monthly Rate"] || 0);
    const closedPct = Number(r["Closed Flat %"] !== "" && r["Closed Flat %"] !== undefined ? r["Closed Flat %"] : 50);
    const key = flatType.toUpperCase().replace(/\s+/g, "");
    byKey[key] = { flatType, rate, closedPct };
    return {
      flatType,
      rate,
      closedPct,
      updatedBy: String(r["Updated By"] || ""),
      updatedAt: formatDateYMD(r["Updated At"])
    };
  });
  return { list, byKey };
}

function calculateFlatMonthlyRate(flatTypeRaw, statusRaw, ratesByKey) {
  const typeClean = String(flatTypeRaw || "").trim();
  const key = typeClean.toUpperCase().replace(/\s+/g, "");
  let rule = ratesByKey[key];
  if (!rule) {
    if (key.includes("2BHK")) rule = ratesByKey["2BHK"] || { rate: 1300, closedPct: 50 };
    else if (key.includes("3BHK")) rule = ratesByKey["3BHK"] || { rate: 1500, closedPct: 50 };
    else if (key.includes("HOUSE")) rule = ratesByKey["HOUSE"] || { rate: 1500, closedPct: 50 };
    else rule = ratesByKey["3BHK"] || { rate: DEFAULT_MONTHLY_MAINTENANCE, closedPct: 50 };
  }
  const st = String(statusRaw || "").trim().toLowerCase();
  const isClosed = /closed|vacant|locked|empty|half|unoccupied/.test(st);
  const multiplier = isClosed ? (Number(rule.closedPct || 50) / 100) : 1;
  return {
    flatType: typeClean || "3BHK",
    flatStatus: String(statusRaw || "Open").trim() || "Open",
    isClosed,
    baseRate: Number(rule.rate || 0),
    applicableRate: Math.round(Number(rule.rate || 0) * multiplier * 100) / 100
  };
}

function saveMaintenanceRates({ rates, startMonth }, user) {
  if (!Array.isArray(rates) || !rates.length) {
    return { ok: false, error: "At least one rate row is required." };
  }
  const sh = getMaintenanceRatesSheet();
  const { todayStr } = getTodayStrings();
  sh.clearContents();
  sh.appendRow(["Flat Type", "Monthly Rate", "Closed Flat %", "Updated By", "Updated At"]);
  rates.forEach(r => {
    const ft = String(r.flatType || "").trim();
    const amt = Number(r.rate || 0);
    const pct = Number(r.closedPct !== undefined ? r.closedPct : 50);
    if (ft && amt >= 0) sh.appendRow([ft, amt, pct, user.name, "'" + todayStr]);
  });
  if (startMonth && /^\d{4}-\d{2}$/.test(String(startMonth).trim())) {
    saveSettingsKeys({ maintenanceStartMonth: String(startMonth).trim() });
  }
  clearPortalCache();
  logAudit(user.name, user.subRole, "UPDATE_MAINT_RATES", JSON.stringify(rates));
  return { ok: true, message: "Maintenance rates saved to Maintenance_Rates database sheet." };
}

function ensureOldAccountColumns(sh) {
  const required = [
    "Record Type", "Flat No.", "Owner Name", "Description",
    "Opening Balance / Pending Amount", "Status", "Updated Date",
    "Pendency ID", "Pending Months", "Rate Per Month", "Updated By"
  ];
  if (sh.getLastRow() === 0) {
    sh.appendRow(required);
    return required;
  }
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim());
  const lower = headers.map(h => h.toLowerCase());
  required.forEach(col => {
    if (!lower.includes(col.toLowerCase())) {
      headers.push(col);
      lower.push(col.toLowerCase());
      sh.getRange(1, headers.length).setValue(col);
    }
  });
  return headers;
}

function getQuickFlatPendency(flatNo) {
  const key = String(flatNo || "").trim().toLowerCase();
  if (!key || key === "all") return null;

  const cachedMap = getCachedJson("PENDENCY_CACHE");
  if (cachedMap && cachedMap[key]) return cachedMap[key];

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const sheetMap = {};
  allSheets.forEach(s => { sheetMap[s.getName().trim().toLowerCase()] = s; });
  const getSh = name => sheetMap[String(name).trim().toLowerCase()] || null;

  const settings = {};
  const setSh = getSh(SHEETS.SETTINGS);
  if (setSh && setSh.getLastRow() > 1) {
    setSh.getDataRange().getValues().slice(1).forEach(r => { if (r[0]) settings[String(r[0]).trim()] = r[1]; });
  }

  const flatRead = readSheetFast(getSh(SHEETS.FLATS), 12, false);
  const flatRows = (flatRead.matrix || []).slice(1).map((row, i) => {
    const obj = flatRead.rows[i] || {};
    obj._row = i + 2;
    obj._flatType = String(row[6] || obj["Flat Type"] || obj["BHK"] || obj["Type"] || "").trim();
    obj._flatStatus = String(row[7] || obj["Status"] || obj["Occupancy"] || obj["Flat Status"] || "Open").trim();
    return obj;
  }).filter(f => String(f["Flat No."] || "").trim());

  const recRows = readSheetFast(getReceiptsSheet(allSheets), 20, false).rows
    .filter(r => String(r["Receipt ID"] || r["Date"] || r["Flat No."] || r["Amount"] || "").trim());
  const oldRows = readSheetFast(getSh(SHEETS.OLD_ACC), 14, false).rows
    .filter(r => String(r["Record Type"] || "").trim());
  const maintRates = getMaintenanceRatesData(getSh(SHEETS.MAINT_RATES));
  const { currentYM } = getTodayStrings();

  const paidMonthsByFlatCI = {};
  recRows.forEach(r => {
    const fKey = String(r["Flat No."] || "").trim().toLowerCase();
    const months = normalizeCoveredMonths(r["Covered Months"]);
    if (fKey && months.length) {
      if (!paidMonthsByFlatCI[fKey]) paidMonthsByFlatCI[fKey] = [];
      months.forEach(ym => { if (!paidMonthsByFlatCI[fKey].includes(ym)) paidMonthsByFlatCI[fKey].push(ym); });
    }
  });

  const oldPendingByFlatCI = {};
  const oldPendingMonthsByFlatCI = {};
  oldRows.forEach(r => {
    if (r["Record Type"] === "MEMBER_PENDENCY" && String(r["Status"] || "").trim() !== "Cleared") {
      const fKey = String(r["Flat No."] || "").trim().toLowerCase();
      const amt = Number(r["Opening Balance / Pending Amount"] || 0);
      if (amt > 0) oldPendingByFlatCI[fKey] = Math.round(((oldPendingByFlatCI[fKey] || 0) + amt) * 100) / 100;
      const pm = normalizeCoveredMonths(r["Pending Months"]);
      if (pm.length) {
        if (!oldPendingMonthsByFlatCI[fKey]) oldPendingMonthsByFlatCI[fKey] = [];
        pm.forEach(ym => { if (!oldPendingMonthsByFlatCI[fKey].includes(ym)) oldPendingMonthsByFlatCI[fKey].push(ym); });
      }
    }
  });

  let startYM = String(settings.maintenanceStartMonth || "").trim();
  if (!/^\d{4}-\d{2}$/.test(startYM)) {
    const allPaid = [];
    Object.values(paidMonthsByFlatCI).forEach(arr => arr.forEach(ym => { if (/^\d{4}-\d{2}$/.test(ym) && ym <= currentYM) allPaid.push(ym); }));
    allPaid.sort();
    startYM = allPaid.length ? allPaid[0] : currentYM;
  }
  const trackingMonths = expandMonthRange(startYM, currentYM);

  const map = {};
  flatRows.forEach(f => {
    const fNo = String(f["Flat No."] || "").trim();
    const fKey = fNo.toLowerCase();
    const ri = calculateFlatMonthlyRate(f._flatType, f._flatStatus, maintRates.byKey);
    const paidSet = new Set(paidMonthsByFlatCI[fKey] || []);
    const oldMonths = (oldPendingMonthsByFlatCI[fKey] || []).slice().sort();
    const oldMonthSet = new Set(oldMonths);
    const unpaidMonths = trackingMonths.filter(m => !paidSet.has(m) && !oldMonthSet.has(m));
    const oldPending = oldPendingByFlatCI[fKey] || 0;
    const monthsPendingAmount = Math.round(unpaidMonths.length * ri.applicableRate * 100) / 100;
    const flatPendingTotal = Math.round((oldPending + monthsPendingAmount) * 100) / 100;

    map[fKey] = {
      flatNo: fNo,
      flatType: ri.flatType,
      flatStatus: ri.flatStatus,
      isClosed: ri.isClosed,
      monthlyRate: ri.applicableRate,
      unpaidMonths,
      unpaidMonthsCount: unpaidMonths.length,
      monthsPendingAmount,
      oldPending,
      oldPendingMonths: oldMonths,
      allPendingMonths: [...oldMonths, ...unpaidMonths].sort(),
      flatPendingTotal,
      hasPendency: flatPendingTotal > 0
    };
  });

  setCachedJson("PENDENCY_CACHE", map, 300);
  return map[key] || null;
}

function savePreviousPendency(p, user) {
  const flatNo = String(p.flatNo || "").trim();
  const amount = Number(p.amount || 0);
  const status = String(p.status || "Pending").trim();
  if (!flatNo) return { ok: false, error: "Please select a Flat No." };
  if (isNaN(amount) || amount < 0) return { ok: false, error: "Please enter a valid pending amount." };

  const sh = getOrCreateSheet(SHEETS.OLD_ACC, [
    "Record Type", "Flat No.", "Owner Name", "Description",
    "Opening Balance / Pending Amount", "Status", "Updated Date"
  ]);
  const headers = ensureOldAccountColumns(sh);
  const hLower = headers.map(h => h.toLowerCase());
  const colIdx = name => hLower.indexOf(name.toLowerCase()) + 1;

  const monthsArr = [...new Set(
    (Array.isArray(p.pendingMonths) ? p.pendingMonths : normalizeCoveredMonths(p.pendingMonths))
      .map(m => String(m || "").trim())
      .filter(m => /^\d{4}-\d{2}$/.test(m))
  )].sort();

  const { todayStr } = getTodayStrings();
  const ratePerMonth = Number(p.ratePerMonth || 0);
  const desc = String(p.description || "").trim() ||
    (monthsArr.length ? `Previous Committee Pendency (${monthsArr.length} month${monthsArr.length > 1 ? "s" : ""})` : "Previous Committee Pendency");

  let ownerName = String(p.ownerName || "").trim();
  if (!ownerName) {
    const fRow = sheetToObjects(findSheetCI(SHEETS.FLATS), 10)
      .find(f => String(f["Flat No."] || "").trim().toLowerCase() === flatNo.toLowerCase());
    ownerName = fRow ? String(fRow["Owner Name"] || "").trim() : "";
  }

  const targetRow = Number(p.rowIndex || 0);
  const targetId = String(p.pendencyId || "").trim();
  let matchRow = -1;

  if (targetRow >= 2 && targetRow <= sh.getLastRow()) {
    const rowType = String(sh.getRange(targetRow, 1).getValue() || "").trim();
    if (rowType === "MEMBER_PENDENCY") matchRow = targetRow;
  }
  if (matchRow === -1 && targetId && colIdx("Pendency ID") > 0) {
    const idVals = sh.getRange(2, colIdx("Pendency ID"), Math.max(sh.getLastRow() - 1, 1), 1).getValues().flat();
    const found = idVals.findIndex(v => String(v || "").trim() === targetId);
    if (found > -1) matchRow = found + 2;
  }

  const finalId = targetId || ("OLD-" + Date.now());
  const recordObj = {
    "Record Type": "MEMBER_PENDENCY",
    "Flat No.": flatNo,
    "Owner Name": ownerName,
    "Description": desc,
    "Opening Balance / Pending Amount": status === "Cleared" ? 0 : amount,
    "Status": status,
    "Updated Date": "'" + todayStr,
    "Pendency ID": finalId,
    "Pending Months": monthsArr.length ? "'" + monthsArr.join(", ") : "",
    "Rate Per Month": ratePerMonth,
    "Updated By": `${user.name} (${user.subRole || user.role})`
  };

  if (matchRow > 1) {
    Object.keys(recordObj).forEach(k => {
      const c = colIdx(k);
      if (c > 0) sh.getRange(matchRow, c).setValue(recordObj[k]);
    });
    clearPortalCache();
    logAudit(user.name, user.subRole, "UPDATE_OLD_PENDENCY", `Flat ${flatNo}: ₹${amount} [${monthsArr.join(", ")}] (${status})`);
    return { ok: true, message: `Previous committee pendency updated for Flat ${flatNo}.` };
  }

  const rowValues = headers.map(h => recordObj[h] !== undefined ? recordObj[h] : "");
  sh.appendRow(rowValues);
  clearPortalCache();
  logAudit(user.name, user.subRole, "ADD_OLD_PENDENCY", `Flat ${flatNo}: ₹${amount} [${monthsArr.join(", ")}]`);
  return { ok: true, message: `Previous committee pendency saved for Flat ${flatNo} (₹${amount.toLocaleString("en-IN")}).` };
}

function deletePreviousPendency(p, user) {
  const sh = findSheetCI(SHEETS.OLD_ACC);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Old Account sheet is empty." };

  const rows = sh.getDataRange().getValues();
  const hLower = rows[0].map(h => String(h || "").trim().toLowerCase());
  const idxId = hLower.indexOf("pendency id");
  const targetRow = Number(p.rowIndex || 0);
  const targetId = String(p.pendencyId || "").trim();

  let matchRow = -1;
  if (targetId && idxId > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxId] || "").trim() === targetId && String(rows[i][0]).trim() === "MEMBER_PENDENCY") {
        matchRow = i + 1;
        break;
      }
    }
  }
  if (matchRow === -1 && targetRow >= 2 && targetRow <= rows.length && String(rows[targetRow - 1][0]).trim() === "MEMBER_PENDENCY") {
    matchRow = targetRow;
  }
  if (matchRow === -1) return { ok: false, error: "Pendency record not found." };

  sh.deleteRow(matchRow);
  clearPortalCache();
  logAudit(user.name, user.subRole, "DELETE_OLD_PENDENCY", `Row ${matchRow} / ${targetId}`);
  return { ok: true, message: "Previous committee pendency record deleted." };
}

/* ==================== UPCOMING & REGULAR UNPAID EXPENSES ==================== */

function getUpcomingExpensesSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  let sh = sheets.find(s => s.getName().trim().toLowerCase() === "upcoming_expenses");
  if (!sh) {
    sh = ss.insertSheet(SHEETS.UPCOMING_EXP);
    sh.appendRow([
      "Upcoming ID", "Expense Type", "Title", "Month", "Amount",
      "Due Date", "Remarks", "Status", "Paid Expense ID", "Entered By", "Updated At"
    ]);
  }
  return sh;
}

function saveUpcomingExpenses({ items }, user) {
  if (!Array.isArray(items) || !items.length) {
    return { ok: false, error: "Please enter at least one upcoming expense with an amount greater than 0." };
  }
  const sh = getUpcomingExpensesSheet();
  const nowIso = new Date().toISOString();
  const { currentYM } = getTodayStrings();
  let added = 0;

  items.forEach((it, idx) => {
    const title = String(it.title || "").trim();
    const amt = Number(it.amount || 0);
    if (!title || amt <= 0) return;
    const type = String(it.expenseType || "Regular").trim();
    const month = String(it.month || currentYM).trim();
    const dueDate = String(it.dueDate || "").trim();
    const remarks = String(it.remarks || "").trim();

    sh.appendRow([
      `UP-${Date.now()}-${idx}`,
      type,
      title,
      "'" + month,
      amt,
      dueDate ? "'" + dueDate : "",
      remarks,
      "Unpaid",
      "",
      user.name,
      nowIso
    ]);
    added++;
  });

  if (!added) return { ok: false, error: "No valid upcoming expense entries found (Amount must be > 0)." };
  clearPortalCache();
  logAudit(user.name, user.subRole, "ADD_UPCOMING_EXPENSES", `Added ${added} unpaid upcoming expense(s)`);
  return { ok: true, message: `${added} upcoming unpaid expense(s) published to dashboard.` };
}

function markUpcomingExpensePaid({ upcomingId, paidExpenseId }, user) {
  const sh = getUpcomingExpensesSheet();
  const rows = sh.getDataRange().getValues();
  const idx = rows.findIndex((r, i) => i > 0 && String(r[0]).trim() === String(upcomingId).trim());
  if (idx < 1) return { ok: false, error: "Upcoming expense not found." };

  sh.getRange(idx + 1, 8).setValue("Paid");
  if (paidExpenseId) sh.getRange(idx + 1, 9).setValue(String(paidExpenseId));
  sh.getRange(idx + 1, 11).setValue(new Date().toISOString());
  clearPortalCache();
  logAudit(user.name, user.subRole, "MARK_UPCOMING_PAID", `${upcomingId} (${rows[idx][2]})`);
  return { ok: true, message: `"${rows[idx][2]}" marked as Paid and removed from dashboard.` };
}

function deleteUpcomingExpense({ upcomingId }, user) {
  const sh = getUpcomingExpensesSheet();
  const rows = sh.getDataRange().getValues();
  const idx = rows.findIndex((r, i) => i > 0 && String(r[0]).trim() === String(upcomingId).trim());
  if (idx < 1) return { ok: false, error: "Upcoming expense not found." };
  const title = rows[idx][2];
  sh.deleteRow(idx + 1);
  clearPortalCache();
  logAudit(user.name, user.subRole, "DELETE_UPCOMING_EXPENSE", `${upcomingId} (${title})`);
  return { ok: true, message: `Upcoming expense "${title}" deleted.` };
}

/* ==================== KYSM FORM (AUTO-REPAIRED HEADERS, DRIVE OFFLOAD & OVERFLOW CHUNKING) ==================== */

function getKysmSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  let sh = sheets.find(s => s.getName().trim().toLowerCase() === "kysm");
  if (!sh) {
    sh = ss.insertSheet(SHEETS.KYSM);
    sh.appendRow(KYSM_HEADERS);
    return sh;
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(KYSM_HEADERS);
  } else {
    const firstCell = String(sh.getRange(1, 1).getValue() || "").trim().toLowerCase();
    if (firstCell !== "kysm id") {
      sh.insertRowBefore(1);
      sh.getRange(1, 1, 1, KYSM_HEADERS.length).setValues([KYSM_HEADERS]);
    } else if (sh.getLastColumn() < KYSM_HEADERS.length) {
      ensureSheetColumns(sh, KYSM_HEADERS.length);
      sh.getRange(1, 1, 1, KYSM_HEADERS.length).setValues([KYSM_HEADERS]);
    }
  }
  return sh;
}

function offloadKysmFilesToDrive(filesObj, flatNo, applicantName) {
  if (!filesObj || typeof filesObj !== "object") return;
  let folder = null;
  const getFolder = () => {
    if (folder) return folder;
    const it = DriveApp.getFoldersByName("GVH_KYSM_Attachments");
    folder = it.hasNext() ? it.next() : DriveApp.createFolder("GVH_KYSM_Attachments");
    return folder;
  };

  Object.keys(filesObj).forEach(fk => {
    const f = filesObj[fk];
    if (!f) return;
    const dataUrl = String(f.thumbUrl || f.imgUrl || "");
    if (!dataUrl.startsWith("data:")) return;
    try {
      const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
      if (!match) return;
      const bytes = Utilities.base64Decode(match[2]);
      const safeName = `${flatNo}_${String(applicantName || "Resident").replace(/[^a-zA-Z0-9_-]/g, "_")}_${fk}.jpg`;
      const file = getFolder().createFile(Utilities.newBlob(bytes, match[1], safeName));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      f.thumbUrl = `https://drive.google.com/thumbnail?id=${file.getId()}&sz=w600`;
      delete f.imgUrl;
    } catch (e) {}
  });
}

function getOrCreateKysmSubfolder(subFolderName) {
  const rootIt = DriveApp.getFoldersByName("KYSM");
  const rootFolder = rootIt.hasNext() ? rootIt.next() : DriveApp.createFolder("KYSM");
  const cleanSub = String(subFolderName || "General").replace(/[^a-zA-Z0-9_\- ]/g, "_").slice(0, 80);
  const subIt = rootFolder.getFoldersByName(cleanSub);
  const subFolder = subIt.hasNext() ? subIt.next() : rootFolder.createFolder(cleanSub);
  return { rootFolder, subFolder, folderUrl: subFolder.getUrl(), relFolder: "KYSM/" + cleanSub };
}

function uploadKysmAttachment(p, user) {
  const flatNo = String(p.flatNo || user.flatNo || "").trim();
  const applicantName = String(p.applicantName || user.name || "Resident").trim();
  const existenceType = String(p.existenceType || (user.role === "Tenant" ? "Tenant" : "Owner")).trim();
  const fileKey = String(p.fileKey || "doc").replace(/[^a-zA-Z0-9_-]/g, "");
  const docLabel = String(p.docLabel || fileKey).replace(/[^a-zA-Z0-9_-]+/g, "_");
  const origName = String(p.fileName || "attachment").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(p.mimeType || "application/octet-stream");
  const rawBase64 = String(p.base64 || "");

  if (!rawBase64) return { ok: false, error: "Empty file payload." };
  const cleanB64 = rawBase64.includes(",") ? rawBase64.split(",")[1] : rawBase64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 8 * 1024 * 1024) {
    return { ok: false, error: "File exceeds 8 MB limit." };
  }

  const cleanFlat = flatNo.replace(/[^a-zA-Z0-9_-]/g, "");
  const cleanName = applicantName.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const cleanType = /tenant|lessee/i.test(existenceType) ? "Tenant" : "Owner";
  const subFolderName = `${cleanFlat}_${cleanName}_${cleanType}`;
  const savedFileName = `${docLabel}_${origName}`;

  const { subFolder, folderUrl, relFolder } = getOrCreateKysmSubfolder(subFolderName);

  // Trash previous upload with the same document label prefix so Drive stays neat
  try {
    const existing = subFolder.getFiles();
    while (existing.hasNext()) {
      const ef = existing.next();
      if (ef.getName().startsWith(docLabel + "_")) ef.setTrashed(true);
    }
  } catch (e) {}

  const blob = Utilities.newBlob(bytes, mimeType, savedFileName);
  const file = subFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const fileId = file.getId();
  const isImage = /^image\//i.test(mimeType);
  const viewUrl = file.getUrl();
  const thumbUrl = isImage ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w800` : viewUrl;

  try {
    const kSh = getKysmSheet();
    const kRows = kSh.getDataRange().getValues();
    const roleStr = user.role === "Tenant" ? "Tenant" : "Member";
    for (let i = 1; i < kRows.length; i++) {
      const rFlat = String(kRows[i][2] || "").trim().toLowerCase();
      const rRole = String(kRows[i][3] || "").trim().toLowerCase();
      const rName = String(kRows[i][4] || "").trim().toLowerCase();
      if (rFlat === flatNo.toLowerCase() && rRole === roleStr.toLowerCase()) {
        if (roleStr === "Member" || rName === String(user.name || "").trim().toLowerCase() || rName === applicantName.toLowerCase()) {
          let parsed = {};
          try { parsed = JSON.parse(String(kRows[i][11] || "") + String(kRows[i][15] || "") + String(kRows[i][16] || "") + String(kRows[i][17] || "") || "{}"); } catch (e) {}
          parsed.files = parsed.files || {};
          parsed.files[fileKey] = {
            fileId, name: origName, savedName: savedFileName, relPath: `${relFolder}/${savedFileName}`,
            isImage, url: viewUrl, thumbUrl
          };
          const attCols = buildKysmAttachmentColumns(parsed.files);
          const jsonStr = JSON.stringify(parsed);
          const CHUNK = 45000;
          kSh.getRange(i + 1, 12, 1, 14).setValues([[
            jsonStr.slice(0, CHUNK),
            kRows[i][12] || "",
            new Date().toISOString(),
            `${user.name} (${roleStr})`,
            jsonStr.slice(CHUNK, CHUNK * 2),
            jsonStr.slice(CHUNK * 2, CHUNK * 3),
            jsonStr.slice(CHUNK * 3, CHUNK * 4),
            attCols.headPhotoUrl,
            attCols.headAadharUrl,
            attCols.residencyDocsUrls,
            attCols.familyPhotosUrls,
            attCols.supportDocsUrls,
            attCols.signaturesUrls,
            attCols.allAttachmentsUrls
          ]]);
          clearPortalCache();
          break;
        }
      }
    }
  } catch (syncErr) {
    Logger.log("KYSM sheet attachment sync warning: " + syncErr.message);
  }

  logAudit(user.name, user.role, "KYSM_FILE_UPLOADED", `${relFolder}/${savedFileName}`);
  return {
    ok: true,
    fileId,
    name: origName,
    savedName: savedFileName,
    relPath: `${relFolder}/${savedFileName}`,
    isImage,
    url: viewUrl,
    imgUrl: thumbUrl,
    thumbUrl,
    folderPath: relFolder,
    folderUrl
  };
}

function buildKysmAttachmentColumns(filesObj) {
  const f = filesObj && typeof filesObj === "object" ? filesObj : {};
  const urlOf = key => (f[key] && String(f[key].url || "").startsWith("http")) ? String(f[key].url).trim() : "";
  const labeled = (key, lbl) => {
    const u = urlOf(key);
    return u ? `${lbl}: ${u}` : "";
  };

  const headPhotoUrl = urlOf("headPhoto");
  const headAadharUrl = urlOf("headAadhar");
  const residencyDocsUrls = [
    labeled("rentAgreement", "Rent Agreement"),
    labeled("tenantAadhar", "Tenant Aadhar"),
    labeled("tenantPV", "Police Verification")
  ].filter(Boolean).join(" | ");

  const familyPhotos = [];
  for (let i = 0; i < 10; i++) {
    const u = urlOf(`famPhoto_${i}`);
    if (u) familyPhotos.push(`Member #${i + 1}: ${u}`);
  }
  const familyPhotosUrls = familyPhotos.join(" | ");

  const supportDocs = [];
  Object.keys(f).forEach(k => {
    if (k.startsWith("supAadhar_") || k.startsWith("supPV_")) {
      const u = urlOf(k);
      if (u) supportDocs.push(`${f[k].savedName || k}: ${u}`);
    }
  });
  const supportDocsUrls = supportDocs.join(" | ");

  const signaturesUrls = [
    labeled("applicantSign", "Applicant Sign"),
    labeled("ownerSign", "Owner Sign")
  ].filter(Boolean).join(" | ");

  const allList = [];
  Object.keys(f).forEach(k => {
    const u = urlOf(k);
    if (u) allList.push(`${f[k].savedName || k}: ${u}`);
  });

  return {
    headPhotoUrl,
    headAadharUrl,
    residencyDocsUrls,
    familyPhotosUrls,
    supportDocsUrls,
    signaturesUrls,
    allAttachmentsUrls: allList.join(" | ")
  };
}

function saveKysmForm(p, user) {
  const sh = getKysmSheet();
  const rows = sh.getDataRange().getValues();
  const flatNo = String(p.flatNo || user.flatNo || "").trim();
  const role = user.role === "Tenant" ? "Tenant" : "Member";
  const formData = p.formData || {};
  const applicantName = String(formData.headName || user.name || "").trim();
  const existenceType = String(formData.existenceType || (role === "Tenant" ? "Tenant" : "Owner")).trim();
  const contactNo = String(formData.contactNo || "").replace(/\D/g, "");
  const isFinal = Boolean(p.isFinal);

  if (isFinal) {
    if (contactNo.length !== 10) {
      return { ok: false, error: "Head of Family Contact No. must be exactly 10 digits." };
    }
    const optionalPhones = [
      ["Emergency Contact 1", formData.emg1Phone],
      ["Emergency Contact 2", formData.emg2Phone],
      ["Registered Owner Contact", formData.regOwnerContact],
      ...(formData.support || []).map((s, idx) => [`Support #${idx + 1} (${s.service || "Service"})`, s.contactNo])
    ];
    for (const [label, raw] of optionalPhones) {
      const digits = String(raw || "").replace(/\D/g, "");
      if (digits.length > 0 && digits.length !== 10) {
        return { ok: false, error: `${label} must be exactly 10 digits (currently ${digits.length}).` };
      }
    }
  }

  const status = isFinal ? (role === "Tenant" ? "Pending Owner Approval" : "Submitted") : "Draft";
  const currentPage = Number(p.currentPage || 1);

  const cleanFlat = flatNo.replace(/[^a-zA-Z0-9_-]/g, "");
  const cleanName = applicantName.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const cleanType = /tenant|lessee/i.test(existenceType) ? "Tenant" : "Owner";
  const subFolderName = `${cleanFlat}_${cleanName}_${cleanType}`;
  let localFolderPath = String(formData.folderUrl || p.folderUrl || "").trim();
  if (!localFolderPath.startsWith("http")) {
    try {
      localFolderPath = getOrCreateKysmSubfolder(subFolderName).folderUrl;
    } catch (e) {
      localFolderPath = `KYSM/${subFolderName}`;
    }
  }

  let matchRow = -1;
  for (let i = 1; i < rows.length; i++) {
    const rFlat = String(rows[i][2] || "").trim().toLowerCase();
    const rRole = String(rows[i][3] || "").trim().toLowerCase();
    const rName = String(rows[i][4] || "").trim().toLowerCase();
    if (rFlat === flatNo.toLowerCase() && rRole === role.toLowerCase()) {
      if (role === "Member" || rName === String(user.name || "").trim().toLowerCase() || rName === applicantName.toLowerCase()) {
        matchRow = i + 1;
        break;
      }
    }
  }

  const nowIso = new Date().toISOString();
  const kysmId = matchRow > 1 && rows[matchRow - 1][0] ? String(rows[matchRow - 1][0]) : ("KYSM-" + Date.now());
  const existingRecNo = matchRow > 1 && rows[matchRow - 1][1] ? String(rows[matchRow - 1][1]) : "";
  const brandK = getSocietyBrandGAS();
  const recordNo = existingRecNo || `${brandK.shortCode}/KYSM/24-25/09/R1/${flatNo}`;
  formData.recordNo = recordNo;
  formData.folderPath = localFolderPath;

  if (formData.files && typeof formData.files === "object") {
    Object.keys(formData.files).forEach(fk => {
      const f = formData.files[fk];
      if (f && f.imgUrl && f.thumbUrl && f.imgUrl === f.thumbUrl) {
        delete f.imgUrl;
      }
    });
  }

  let jsonStr = JSON.stringify(formData);
  if (jsonStr.length > 42000 && formData.files) {
    offloadKysmFilesToDrive(formData.files, cleanFlat, cleanName);
    jsonStr = JSON.stringify(formData);
  }

  const CHUNK = 45000;
  const c1 = jsonStr.slice(0, CHUNK);
  const c2 = jsonStr.slice(CHUNK, CHUNK * 2);
  const c3 = jsonStr.slice(CHUNK * 2, CHUNK * 3);
  const c4 = jsonStr.slice(CHUNK * 3, CHUNK * 4);

  const submittedAt = isFinal ? nowIso : (matchRow > 1 ? String(rows[matchRow - 1][12] || "") : "");
  const refillRemark = isFinal ? "" : (matchRow > 1 ? String(rows[matchRow - 1][10] || "") : "");

  const attCols = buildKysmAttachmentColumns(formData.files || {});
  const rowValues = [
    kysmId, recordNo, flatNo, role, applicantName, existenceType,
    contactNo, status, currentPage, localFolderPath, refillRemark,
    c1, submittedAt, nowIso, `${user.name} (${role})`, c2, c3, c4,
    attCols.headPhotoUrl,
    attCols.headAadharUrl,
    attCols.residencyDocsUrls,
    attCols.familyPhotosUrls,
    attCols.supportDocsUrls,
    attCols.signaturesUrls,
    attCols.allAttachmentsUrls
  ];

  if (matchRow > 1) {
    sh.getRange(matchRow, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sh.appendRow(rowValues);
  }

  clearPortalCache();
  logAudit(user.name, role, isFinal ? (role === "Tenant" ? "TENANT_KYSM_PENDING_OWNER" : "KYSM_SUBMITTED") : "KYSM_DRAFT_SAVED", `Flat ${flatNo} (${localFolderPath})`);
  if (isFinal && role === "Tenant") {
    try {
      dispatchPortalNotification({
        type: "KYSM_OWNER_APPROVAL",
        title: `📋 Tenant KYSM Approval Needed — Flat ${flatNo}`,
        body: `Tenant ${applicantName} submitted KYSM (Pages 1–7). Please open your Member Portal and complete Page 8 approval or send back to re-fill.`,
        targetScope: "Member",
        flatNo,
        targetRole: "Member",
        sentBy: `${applicantName} (Tenant)`
      });
      ensureKysmOwnerApprovalTrigger(true);
    } catch (e) {}
  }
  return {
    ok: true,
    status,
    kysmId,
    recordNo,
    folderPath: localFolderPath,
    message: isFinal
      ? (role === "Tenant"
        ? `✅ KYSM Form (Pages 1–7) submitted! Waiting for Flat ${flatNo} Owner's Page 8 approval.`
        : `✅ KYSM Form submitted successfully! Record No: ${recordNo}`)
      : `Draft saved successfully (Page ${currentPage} of ${role === "Tenant" ? 7 : 8}).`
  };
}

function requestKysmRefill({ kysmId, flatNo, role, applicantName, remark }, user) {
  const sh = getKysmSheet();
  const rows = sh.getDataRange().getValues();
  let matchRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (kysmId && String(rows[i][0]).trim() === String(kysmId).trim()) { matchRow = i + 1; break; }
    if (String(rows[i][2]).trim().toLowerCase() === String(flatNo || "").trim().toLowerCase() &&
        String(rows[i][3]).trim().toLowerCase() === String(role || "").trim().toLowerCase()) {
      matchRow = i + 1;
      break;
    }
  }
  if (matchRow < 2) return { ok: false, error: "KYSM record not found for this resident." };

  const note = String(remark || "Please review and re-submit your KYSM form with complete details/documents.").trim();
  sh.getRange(matchRow, 8).setValue("Refill Requested");
  sh.getRange(matchRow, 11).setValue(note);
  sh.getRange(matchRow, 14).setValue(new Date().toISOString());
  sh.getRange(matchRow, 15).setValue(`${user.name} (${user.subRole || user.role})`);
  clearPortalCache();
  logAudit(user.name, user.subRole, "KYSM_REFILL_REQUESTED", `Flat ${flatNo} (${applicantName}): ${note}`);
  return { ok: true, message: `Re-fill request sent to ${applicantName || "Flat " + flatNo}. They will be prompted on their Home Page.` };
}

/* ==================== CASH HOLDING, DRIVE & CATEGORY HELPERS ==================== */

function getReceiptCommitteeHolder(r) {
  const recIn = String(r["Received In"] || r["Paid To"] || "").trim();
  if (!recIn) return "";
  const low = recIn.toLowerCase();
  if (low.includes("society bank") || low === "bank" || low === "bank account") return "";
  if (low.startsWith("committee member:") || low.startsWith("committee:") || low.startsWith("holder:")) {
    let cleaned = recIn.replace(/^(committee member|committee|holder)\s*:\s*/i, "").trim();
    const parenIdx = cleaned.lastIndexOf("(");
    if (parenIdx > 0 && cleaned.endsWith(")")) {
      cleaned = cleaned.slice(0, parenIdx).trim();
    }
    return cleaned;
  }
  return "";
}

function isReceiptToBank(r) {
  const recIn = String(r["Received In"] || r["Paid To"] || "").trim();
  if (recIn) {
    const low = recIn.toLowerCase();
    if (low.includes("society bank") || low === "bank" || low === "bank account") return true;
    if (getReceiptCommitteeHolder(r)) return false;
  }
  const modeLow = String(r["Payment Mode"] || "").trim().toLowerCase();
  if (!modeLow) return false;
  if (modeLow === "cash" || modeLow.startsWith("cash ") || modeLow.startsWith("cash-")) return false;
  return true;
}

function isExpenseFromBank(e) {
  const mode = String(e["Payment Mode"] || "").trim();
  if (!mode) return false;
  const low = mode.toLowerCase();
  if (low.startsWith("cash -")) return false;
  if (low === "cash" || low.startsWith("cash (")) return false;
  return true;
}

function isBankDepositLog(l) {
  const tLow = String(l["Transaction Type"] || "").trim().toLowerCase();
  return tLow.includes("deposit to bank") || tLow.includes("deposit fund") || tLow === "cash deposit to bank";
}

function isBankWithdrawalLog(l) {
  if (isBankDepositLog(l)) return false;
  const tLow = String(l["Transaction Type"] || "").trim().toLowerCase();
  const fromP = String(l["From Person"] || "").trim();
  const toP = String(l["To Person / Holder"] || "").trim();
  if (tLow.includes("withdraw") || tLow.includes("bank transfer")) return true;
  // Any handover with no source member (From Person blank / "Society Bank") is a withdrawal from Society Bank
  if (tLow.includes("handover") && (!fromP || fromP.toLowerCase().includes("society bank")) && toP) return true;
  return false;
}

function isAfterBankBaseline(r, baselineMs, baselineYmd) {
  if (!baselineMs && !baselineYmd) return true;
  const tsVal = r["Timestamp"];
  if (tsVal) {
    const tsMs = tsVal instanceof Date ? tsVal.getTime() : (Date.parse(String(tsVal).trim()) || 0);
    if (tsMs > 0 && baselineMs > 0) return tsMs > baselineMs;
  }
  const dStr = formatDateYMD(r["Date"]);
  if (dStr && baselineYmd) return dStr >= baselineYmd;
  return false;
}

function getCashHoldingBalanceMap(cashBankLogs, expenses, receives) {
  const map = {};
  const add = (name, delta) => {
    const k = String(name || "").trim();
    if (!k) return;
    map[k] = Math.round(((map[k] || 0) + Number(delta || 0)) * 100) / 100;
  };

  (cashBankLogs || []).forEach(l => {
    const type = String(l["Transaction Type"] || "").trim();
    const amt = Number(l["Amount"] || 0);
    const fromP = String(l["From Person"] || "").trim();
    const toP = String(l["To Person / Holder"] || "").trim();

    if (isBankWithdrawalLog(l)) {
      add(toP, amt);
    } else if (isBankDepositLog(l)) {
      add(fromP, -amt);
    } else if (type.toLowerCase().includes("handover")) {
      add(fromP, -amt);
      add(toP, amt);
    }
  });

  (receives || []).forEach(r => {
    const holder = getReceiptCommitteeHolder(r);
    if (holder) {
      add(holder, Number(r["Amount"] || 0));
    }
  });

  (expenses || []).forEach(e => {
    const mode = String(e["Payment Mode"] || "").trim();
    if (mode.startsWith("Cash - ")) {
      const holder = mode.replace("Cash - ", "").trim();
      add(holder, -Number(e["Amount"] || 0));
    }
  });

  return map;
}

function uploadPvDocToDrive(pvFile, flatNo, tenantName) {
  if (!pvFile || !pvFile.base64) return "";
  try {
    const folderName = "GVH_Police_Verification_Docs";
    const folders = DriveApp.getFoldersByName(folderName);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);

    const rawBase64 = String(pvFile.base64).includes(",")
      ? String(pvFile.base64).split(",")[1]
      : String(pvFile.base64);
    const bytes = Utilities.base64Decode(rawBase64);
    const safeName = `PV_Flat_${flatNo}_${String(tenantName || "Tenant").replace(/[^a-zA-Z0-9_-]/g, "_")}_${pvFile.fileName || "doc"}`;
    const blob = Utilities.newBlob(bytes, pvFile.mimeType || "application/octet-stream", safeName);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (e) {
    return "";
  }
}

function readColZCategories(sh, defaultList) {
  if (!sh) return defaultList || [];
  let list = [];
  if (sh.getMaxColumns() >= 26 && sh.getLastRow() >= 1) {
    const colZ = sh.getRange(1, 26, sh.getLastRow(), 1).getValues().flat();
    list = [...new Set(
      colZ
        .map(v => String(v || "").trim())
        .filter((v, idx) => v && !(idx === 0 && v.toLowerCase().includes("category")))
    )];
  }
  if (!list.length && defaultList && defaultList.length) {
    if (sh.getMaxColumns() < 26) sh.insertColumnsAfter(sh.getMaxColumns(), 26 - sh.getMaxColumns());
    sh.getRange(1, 26).setValue("Category List");
    sh.getRange(2, 26, defaultList.length, 1).setValues(defaultList.map(x => [x]));
    return defaultList.slice();
  }
  return list;
}

function appendByHeaders(sh, defaultHeaders, recordObj) {
  const maxHeaderCol = Math.min(Math.max(sh.getLastColumn(), defaultHeaders.length), 25);
  let headers = sh.getLastRow() >= 1
    ? sh.getRange(1, 1, 1, maxHeaderCol).getValues()[0].map(h => String(h || "").trim())
    : [];

  while (headers.length && !headers[headers.length - 1]) headers.pop();
  if (!headers.length) {
    headers = defaultHeaders.slice();
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const lowerHeaders = headers.map(h => h.toLowerCase());
    Object.keys(recordObj).forEach(k => {
      if (!lowerHeaders.includes(k.toLowerCase())) {
        headers.push(k);
        lowerHeaders.push(k.toLowerCase());
        ensureSheetColumns(sh, headers.length);
        sh.getRange(1, headers.length).setValue(k);
      }
    });
  }

  const scanCols = Math.min(Math.max(sh.getLastColumn(), 1), 6);
  const existingBlock = sh.getLastRow() >= 1 ? sh.getRange(1, 1, sh.getLastRow(), scanCols).getValues() : [];
  let nextRow = 2;
  for (let i = existingBlock.length - 1; i >= 0; i--) {
    if (existingBlock[i].some(cell => String(cell || "").trim() !== "")) {
      nextRow = i + 2;
      break;
    }
  }

  const recordLower = {};
  Object.keys(recordObj).forEach(k => { recordLower[k.toLowerCase()] = recordObj[k]; });
  const rowValues = headers.map(h => {
    const key = h.toLowerCase();
    return recordLower[key] !== undefined ? recordLower[key] : "";
  });

  sh.getRange(nextRow, 1, 1, rowValues.length).setValues([rowValues]);
}


/* ==================== CYBERSECURITY HELPERS (SANITIZATION, RATE-LIMIT & LOCKOUT) ==================== */

function safeCell(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "number" || typeof val === "boolean") return val;
  const s = String(val);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function getPushDevicesSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  let sh = sheets.find(s => s.getName().trim().toLowerCase() === "push_devices");
  if (!sh) {
    sh = ss.insertSheet(SHEETS.PUSH_DEVICES);
    sh.appendRow(["Device ID", "Role", "Login ID", "Flat No.", "User Name", "Platform", "FCM Token", "Status", "Updated At"]);
  }
  return sh;
}

function getNotifLogSheet(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  let sh = sheets.find(s => s.getName().trim().toLowerCase() === "notifications_log");
  const fullHeaders = [
    "Notif ID", "Type", "Title", "Body", "Target Scope", "Flat No.",
    "Sent By", "Devices Notified", "Delivery Summary", "Created At",
    "Target Role", "Target Resident", "Target Recipients JSON"
  ];
  if (!sh) {
    sh = ss.insertSheet(SHEETS.NOTIF_LOG);
    sh.appendRow(fullHeaders);
    return sh;
  }
  const existingCols = sh.getLastColumn();
  const headers = existingCols > 0 ? sh.getRange(1, 1, 1, existingCols).getValues()[0].map(h => String(h || "").trim()) : [];
  ["Target Role", "Target Resident", "Target Recipients JSON"].forEach(colName => {
    if (!headers.includes(colName)) {
      const nextCol = sh.getLastColumn() + 1;
      ensureSheetColumns(sh, nextCol);
      sh.getRange(1, nextCol).setValue(colName);
      headers.push(colName);
    }
  });
  return sh;
}

function checkLoginLockout(roleType, loginId) {
  const key = "FAIL_" + String(roleType || "").toLowerCase() + "_" + String(loginId || "").trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const count = Number(cache.get(key) || 0);
  if (count >= MAX_FAILED_LOGINS) {
    return { locked: true, error: "Account temporarily locked due to 5 failed login attempts. Please try again after 15 minutes." };
  }
  return { locked: false, key, count };
}

function recordFailedLogin(roleType, loginId) {
  const key = "FAIL_" + String(roleType || "").toLowerCase() + "_" + String(loginId || "").trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const next = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(next), LOCKOUT_TTL_SECONDS);
  logAudit(String(loginId || "Unknown"), String(roleType || "Guest"), next >= MAX_FAILED_LOGINS ? "LOGIN_LOCKED" : "LOGIN_FAILED", `Attempt ${next}/${MAX_FAILED_LOGINS}`);
}

function clearFailedLogin(roleType, loginId) {
  const key = "FAIL_" + String(roleType || "").toLowerCase() + "_" + String(loginId || "").trim().toLowerCase();
  CacheService.getScriptCache().remove(key);
}

function checkRateLimit(bucketKey, maxCalls, windowSeconds) {
  const cache = CacheService.getScriptCache();
  const k = "RL_" + bucketKey;
  const cur = Number(cache.get(k) || 0);
  if (cur >= maxCalls) return false;
  cache.put(k, String(cur + 1), windowSeconds);
  return true;
}

function formatYMShortGAS(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || "").trim());
  if (!m) return String(ym || "");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

function formatMonthRangesGAS(monthsArr) {
  const valid = [...new Set((monthsArr || []).map(m => String(m || "").trim()).filter(m => /^\d{4}-\d{2}$/.test(m)))].sort();
  if (!valid.length) return [];
  const toIdx = ym => { const [y, m] = ym.split("-").map(Number); return y * 12 + (m - 1); };
  const ranges = [];
  let start = valid[0], prev = valid[0];
  for (let i = 1; i < valid.length; i++) {
    if (toIdx(valid[i]) === toIdx(prev) + 1) prev = valid[i];
    else {
      ranges.push(start === prev ? formatYMShortGAS(start) : `${formatYMShortGAS(start)} to ${formatYMShortGAS(prev)}`);
      start = valid[i]; prev = valid[i];
    }
  }
  ranges.push(start === prev ? formatYMShortGAS(start) : `${formatYMShortGAS(start)} to ${formatYMShortGAS(prev)}`);
  return ranges;
}

function upgradePlaintextPasswordIfNeeded(sh, rowNum, colNum, plainPw, storedVal) {
  const s = String(storedVal || "").trim();
  if (s && !s.includes("$")) {
    try {
      sh.getRange(rowNum, colNum).setValue("'" + hashPassword(plainPw));
    } catch (e) {}
  }
}

/**
 * One-click security migration: run from Apps Script editor to hash all plaintext
 * passwords in FLAT Details, Society Positions, and Tenant sheets.
 */
function migrateAllPasswordsToHashes() {
  const targets = [findSheetCI(SHEETS.FLATS), findSheetCI(SHEETS.POSITIONS), getTenantSheet()].filter(Boolean);
  let migrated = 0;
  targets.forEach(sh => {
    if (sh.getLastRow() < 2) return;
    const rows = sh.getDataRange().getValues();
    const h = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxPass = h.indexOf("password");
    if (idxPass === -1) return;
    for (let i = 1; i < rows.length; i++) {
      const val = String(rows[i][idxPass] || "").trim();
      if (val && !val.includes("$")) {
        sh.getRange(i + 1, idxPass + 1).setValue("'" + hashPassword(val));
        migrated++;
      }
    }
  });
  clearPortalCache();
  logAudit("System", "Security", "PASSWORD_HASH_MIGRATION", `Migrated ${migrated} plaintext password(s) to salted SHA-256`);
  return { ok: true, migrated };
}

/**
 * Configure Firebase Cloud Messaging (FCM HTTP v1) credentials securely in Script Properties.
 * Run once from Apps Script editor with values from Firebase Console -> Service Accounts JSON.
 */
function configureFirebasePush(projectId, clientEmail, privateKeyPem) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty("FCM_PROJECT_ID", String(projectId || "").trim());
  props.setProperty("FCM_CLIENT_EMAIL", String(clientEmail || "").trim());
  props.setProperty("FCM_PRIVATE_KEY", String(privateKeyPem || "").replace(/\\n/g, "\n").trim());
  CacheService.getScriptCache().remove("FCM_OAUTH_TOKEN");
  return { ok: true, message: "Firebase Push credentials saved securely in Script Properties." };
}

function base64UrlEncodeBytes(bytes) {
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, "");
}

function getFcmAccessToken() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get("FCM_OAUTH_TOKEN");
  if (cached) return cached;

  const props = PropertiesService.getScriptProperties();
  const projectId = props.getProperty("FCM_PROJECT_ID");
  const clientEmail = props.getProperty("FCM_CLIENT_EMAIL");
  const privateKey = props.getProperty("FCM_PRIVATE_KEY");
  if (!projectId || !clientEmail || !privateKey) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncodeBytes(Utilities.newBlob(JSON.stringify({ alg: "RS256", typ: "JWT" })).getBytes());
  const claim = base64UrlEncodeBytes(Utilities.newBlob(JSON.stringify({
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: nowSec,
    exp: nowSec + 3500
  })).getBytes());

  const sigBytes = Utilities.computeRsaSha256Signature(`${header}.${claim}`, privateKey);
  const jwt = `${header}.${claim}.${base64UrlEncodeBytes(sigBytes)}`;

  const resp = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", {
    method: "post",
    payload: {
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    },
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) return null;
  const parsed = JSON.parse(resp.getContentText() || "{}");
  if (parsed.access_token) {
    cache.put("FCM_OAUTH_TOKEN", parsed.access_token, 3000);
    return parsed.access_token;
  }
  return null;
}

function sendFcmPushBatch(tokensOrDevices, title, body, dataMap) {
  const devMap = new Map();
  (tokensOrDevices || []).forEach(item => {
    const tok = typeof item === "string" ? item.trim() : String(item?.token || "").trim();
    const plat = typeof item === "string" ? "" : String(item?.platform || "").trim().toLowerCase();
    if (!tok) return;
    if (!devMap.has(tok) || (plat && !devMap.get(tok).platform)) {
      devMap.set(tok, { token: tok, platform: plat });
    }
  });
  const uniqueDevices = [...devMap.values()];
  if (!uniqueDevices.length) {
    return {
      attempted: 0, sent: 0, failed: 0,
      fcmConfigured: Boolean(PropertiesService.getScriptProperties().getProperty("FCM_PROJECT_ID"))
    };
  }

  const projectId = PropertiesService.getScriptProperties().getProperty("FCM_PROJECT_ID");
  const accessToken = getFcmAccessToken();
  if (!projectId || !accessToken) {
    return { attempted: uniqueDevices.length, sent: 0, failed: 0, fcmConfigured: false };
  }

  const endpoint = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
  const cleanData = {};
  Object.keys(dataMap || {}).forEach(k => { cleanData[String(k)] = String(dataMap[k] ?? ""); });
  const pushType = String(cleanData.type || "").toUpperCase();
  const isVisitorCall = pushType === "VISITOR_ENTRY";

  let sent = 0, failed = 0;
  const deadTokens = [];

  uniqueDevices.forEach(dev => {
    try {
      const msgTitle = String(title || getSocietyBrandGAS().siteTitle);
      const msgBody = String(body || "");
      const payloadData = Object.assign({ title: msgTitle, body: msgBody }, cleanData);
      const isNativeAndroid = dev.platform.includes("android-native") || dev.platform === "android";

      let message;
      if (isNativeAndroid) {
        // Data-only HIGH-priority FCM with direct_boot_ok so Android ALWAYS wakes
        // GvhFirebaseMessagingService.onMessageReceived() even in Doze / locked screen!
        message = {
          token: dev.token,
          data: payloadData,
          android: {
            priority: "HIGH",
            ttl: isVisitorCall ? "90s" : "300s",
            direct_boot_ok: true
          }
        };
      } else {
        // Web PWA, Desktop Chrome & iOS (Safari PWA / APNs)
        message = {
          token: dev.token,
          data: payloadData,
          android: {
            priority: "HIGH",
            ttl: "120s",
            notification: {
              title: msgTitle,
              body: msgBody,
              sound: "default",
              channel_id: "gvh_alerts_v1"
            }
          },
          apns: {
            headers: { "apns-priority": "10" },
            payload: {
              aps: {
                alert: { title: msgTitle, body: msgBody },
                sound: "default",
                badge: 1,
                "content-available": 1,
                "interruption-level": isVisitorCall ? "time-sensitive" : "active"
              }
            }
          },
          webpush: {
            headers: {
              Urgency: "high",
              TTL: "120"
            }
          }
        };
      }

      const r = UrlFetchApp.fetch(endpoint, {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + accessToken },
        payload: JSON.stringify({ message }),
        muteHttpExceptions: true
      });
      if (r.getResponseCode() === 200) {
        sent++;
      } else {
        failed++;
        if (r.getContentText().includes("UNREGISTERED") || r.getResponseCode() === 404) {
          deadTokens.push(dev.token);
        }
      }
    } catch (e) {
      failed++;
    }
  });

  if (deadTokens.length) {
    try {
      const sh = getPushDevicesSheet();
      const rows = sh.getDataRange().getValues();
      const deadSet = new Set(deadTokens);
      for (let i = 1; i < rows.length; i++) {
        if (deadSet.has(String(rows[i][6] || "").trim())) {
          sh.getRange(i + 1, 8).setValue("Inactive");
        }
      }
    } catch (e) {}
  }

  return { attempted: uniqueDevices.length, sent, failed, fcmConfigured: true };
}

function getActivePushDevices() {
  const sh = getPushDevicesSheet();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues()
    .filter(r => String(r[6] || "").trim() && String(r[7] || "Active").trim().toLowerCase() === "active")
    .map(r => ({
      deviceId: String(r[0] || "").trim(),
      role: String(r[1] || "").trim(),
      loginId: String(r[2] || "").trim(),
      flatNo: String(r[3] || "").trim(),
      userName: String(r[4] || "").trim(),
      platform: String(r[5] || "").trim(),
      token: String(r[6] || "").trim()
    }));
}

function registerPushDevice({ fcmToken, platform }, user) {
  const tok = String(fcmToken || "").trim();
  if (!tok || tok.length < 20) return { ok: false, error: "Invalid push device token." };
  const sh = getPushDevicesSheet();
  const rows = sh.getDataRange().getValues();
  const nowIso = new Date().toISOString();
  const plat = safeCell(String(platform || "Web").slice(0, 40));

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][6] || "").trim() === tok) {
      sh.getRange(i + 1, 2, 1, 8).setValues([[
        user.role, safeCell(user.loginId), safeCell(user.flatNo || ""), safeCell(user.name),
        plat, tok, "Active", nowIso
      ]]);
      return { ok: true, message: "Mobile push notification device synced." };
    }
  }
  sh.appendRow([
    "DEV-" + Date.now(), user.role, safeCell(user.loginId), safeCell(user.flatNo || ""),
    safeCell(user.name), plat, tok, "Active", nowIso
  ]);
  return { ok: true, message: "Mobile push notifications enabled for this device!" };
}

function dispatchPortalNotification({ type, title, body, targetScope, flatNo, targetRole, targetName, targetLoginId, targetRecipients, sentBy, extraData }) {
  const devices = getActivePushDevices();
  const scopeLower = String(targetScope || "All").trim().toLowerCase();
  const flatKey = String(flatNo || "").trim().toLowerCase();
  const reqRoleLower = String(targetRole || "").trim().toLowerCase();
  const reqNameLower = String(targetName || "").trim().toLowerCase();
  const reqLoginLower = String(targetLoginId || "").trim().toLowerCase();

  const normFlat = s => String(s || "").replace(/^flat\s*/i, "").trim().toLowerCase();
  const normTargetFlat = normFlat(flatKey);
  const recipientList = Array.isArray(targetRecipients) ? targetRecipients : [];

  const matchedTokens = devices.filter(d => {
    const dRoleLower = String(d.role || "").trim().toLowerCase();
    // 1. Securities-only notifications (e.g., VISITOR_DECISION, GUEST_PREAPPROVED)
    if (scopeLower.includes("securit")) return dRoleLower === "securities";

    // 2. Flat-specific resident alerts (VISITOR_ENTRY, GUEST_ARRIVED, PENDENCY):
    //    ONLY Member or Tenant devices — NEVER Admin, Committee, Head, Account, or Securities!
    if (normTargetFlat && normTargetFlat !== "all") {
      if (dRoleLower !== "member" && dRoleLower !== "tenant") return false;
      if (normFlat(d.flatNo) !== normTargetFlat) return false;
      if (reqRoleLower) {
        if (dRoleLower !== reqRoleLower) return false;
        if (reqRoleLower === "tenant" && (reqNameLower || reqLoginLower)) {
          const dName = String(d.userName || "").trim().toLowerCase();
          const dLogin = String(d.loginId || "").trim().toLowerCase();
          return (reqLoginLower && dLogin === reqLoginLower) || (reqNameLower && dName === reqNameLower);
        }
      }
      return true;
    }

    // 3. Individual targeted notices
    if (scopeLower === "individual" && recipientList.length) {
      return recipientList.some(r => {
        const rRole = String(r.role || "").trim().toLowerCase();
        const rLogin = String(r.loginId || "").trim().toLowerCase();
        const rName = String(r.name || "").trim().toLowerCase();
        const rFlat = normFlat(r.flatNo || "");
        if (rRole && dRoleLower !== rRole) return false;
        if (rLogin && String(d.loginId || "").trim().toLowerCase() === rLogin) return true;
        if (rFlat && rName && normFlat(d.flatNo) === rFlat && String(d.userName || "").trim().toLowerCase() === rName) return true;
        return false;
      });
    }

    // 4. Committee members (excluding Head)
    if (scopeLower === "committee") {
      return dRoleLower === "society" && String(d.loginId || "").trim().toLowerCase() !== "head";
    }

    if (scopeLower === "election_members") return dRoleLower === "member";
    if (scopeLower === "election_members_tenants") return dRoleLower === "member" || dRoleLower === "tenant";
    if (scopeLower.includes("all")) return dRoleLower !== "securities";
    if (scopeLower.includes("member")) return dRoleLower === "member" || dRoleLower === "admin" || dRoleLower === "society";
    if (scopeLower.includes("tenant")) return dRoleLower === "tenant" || dRoleLower === "admin" || dRoleLower === "society";
    return dRoleLower !== "securities";
  }).map(d => ({ token: d.token, platform: d.platform }));

  const pushStats = sendFcmPushBatch(matchedTokens, title, body, Object.assign({
    type: type || "NOTICE",
    flatNo: flatNo || "ALL",
    targetScope: targetScope || "All"
  }, extraData || {}));

  const summary = pushStats.fcmConfigured
    ? `Push sent: ${pushStats.sent}/${pushStats.attempted} device(s)`
    : `In-app alert published (${pushStats.attempted} device(s) registered; configure FCM keys for lock-screen push)`;

  getNotifLogSheet().appendRow([
    "NTF-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100),
    safeCell(type || "NOTICE"),
    safeCell(title),
    safeCell(body),
    safeCell(targetScope || "All"),
    safeCell(flatNo || "ALL"),
    safeCell(sentBy || "System"),
    pushStats.sent,
    summary,
    new Date().toISOString(),
    safeCell(targetRole || ""),
    safeCell(targetName || ""),
    recipientList.length ? JSON.stringify(recipientList) : ""
  ]);

  return Object.assign({ summary }, pushStats);
}

function publishPendencyAlert({ flatNo, customMessage }, user) {
  if (!checkRateLimit("PEND_PUSH_" + user.loginId, 6, 60)) {
    return { ok: false, error: "Too many alerts triggered in 1 minute. Please wait a moment." };
  }

  const dash = getDashboardData(user);
  const pendingList = dash?.accounts?.pendingList || [];
  const targetFlat = String(flatNo || "ALL").trim();
  const targets = targetFlat && targetFlat.toUpperCase() !== "ALL"
    ? pendingList.filter(p => p.flatNo.toLowerCase() === targetFlat.toLowerCase())
    : pendingList;

  if (!targets.length) {
    return { ok: false, error: targetFlat.toUpperCase() === "ALL" ? "No flats currently have pending maintenance!" : `Flat ${targetFlat} has no pending maintenance.` };
  }

  const extraNote = String(customMessage || "").trim();
  const sentBy = `${user.name} (${user.position || user.subRole || user.role})`;
  let totalAttempted = 0, totalSent = 0, fcmConfigured = false;

  targets.forEach(p => {
    const unpaidRanges = formatMonthRangesGAS(p.unpaidMonths || []);
    const oldRanges = formatMonthRangesGAS(p.oldPendingMonths || []);
    const flatMeta = `${p.flatType || ""}${p.isClosed ? " • Closed/Half Rate" : ""}`.trim();
    const title = `⚠️ Maintenance Pendency Alert — Flat ${p.flatNo}${flatMeta ? " (" + flatMeta + ")" : ""}`;

    const bodyParts = [
      `Total Pending Maintenance: ₹${Number(p.flatPendingTotal || 0).toLocaleString("en-IN")}`
    ];
    if (Number(p.unpaidMonthsCount || 0) > 0) {
      bodyParts.push(`Pending Period (${p.unpaidMonthsCount} Month${p.unpaidMonthsCount > 1 ? "s" : ""}): ${unpaidRanges.join(", ")}`);
      bodyParts.push(`Maintenance Due: ${p.unpaidMonthsCount} × ₹${Number(p.monthlyRate || 0).toLocaleString("en-IN")} = ₹${Number(p.monthsPendingAmount || 0).toLocaleString("en-IN")}`);
    }
    if (Number(p.oldPending || 0) > 0) {
      bodyParts.push(`Previous Committee Dues: ₹${Number(p.oldPending).toLocaleString("en-IN")}${oldRanges.length ? " (" + oldRanges.join(", ") + ")" : ""}`);
    }
    bodyParts.push(extraNote || "Please clear your pending maintenance at the earliest and download your receipt from the portal.");
    const body = bodyParts.join(" | ");

    const compactPendency = {
      flatNo: String(p.flatNo || ""),
      flatType: String(p.flatType || ""),
      isClosed: Boolean(p.isClosed),
      monthlyRate: Number(p.monthlyRate || 0),
      unpaidMonths: (p.unpaidMonths || []).slice(0, 36),
      unpaidMonthsCount: Number(p.unpaidMonthsCount || 0),
      monthsPendingAmount: Number(p.monthsPendingAmount || 0),
      oldPending: Number(p.oldPending || 0),
      oldPendingMonths: (p.oldPendingMonths || []).slice(0, 36),
      flatPendingTotal: Number(p.flatPendingTotal || 0),
      hasPendency: Boolean(p.hasPendency)
    };
    const st = dispatchPortalNotification({
      type: "PENDENCY",
      title,
      body,
      targetScope: "Flat",
      flatNo: p.flatNo,
      sentBy,
      extraData: {
        type: "PENDENCY",
        flatNo: String(p.flatNo || ""),
        amount: String(p.flatPendingTotal || 0),
        unpaidCount: String(p.unpaidMonthsCount || 0),
        oldPending: String(p.oldPending || 0),
        pendencyJson: JSON.stringify(compactPendency)
      }
    });
    totalAttempted += st.attempted;
    totalSent += st.sent;
    if (st.fcmConfigured) fcmConfigured = true;
  });

  clearPortalCache();
  logAudit(user.name, user.subRole || user.role, "PUBLISH_PENDENCY_ALERT", `Alerted ${targets.length} flat(s) [Target: ${targetFlat}] | Push: ${totalSent}/${totalAttempted}`);

  return {
    ok: true,
    flatsAlerted: targets.length,
    devicesAttempted: totalAttempted,
    devicesSent: totalSent,
    fcmConfigured,
    message: fcmConfigured
      ? `Maintenance Pendency Alert flashed to ${targets.length} pending flat(s)! Mobile push delivered to ${totalSent}/${totalAttempted} registered device(s).`
      : `Maintenance Pendency Alert published to ${targets.length} pending flat(s) (In-App Notification Center updated; add FCM Service Account in Script Properties for lock-screen push).`
  };
}

/* ==================== INITIAL SETUP & SECURITY ==================== */

function setupSystem() {
  getReceiptsSheet();
  getExpensesSheet();
  getUpcomingExpensesSheet();
  getCashBankSheet();
  getTenantSheet();
  getSignupsSheet();
  getOrCreateNoticeSheet();
  getMaintenanceRatesSheet();
  getKysmSheet();
  getPushDevicesSheet();
  getNotifLogSheet();
  getSecuritiesSheet();
  getVisitorRequestsSheet();
  getPreapprovedGuestsSheet();
  getUserSessionsSheet();
  getOrCreateSheet(SHEETS.POLLING, ["Poll ID", "Title", "Target Portal", "Questions JSON", "Status", "Created By", "Created At"]);
  getOrCreateSheet(SHEETS.POLL_VOTES, ["Poll ID", "Voter ID", "Role", "Answers JSON", "Timestamp", "Voter Name", "Flat No."]);
  getOrCreateSheet(SHEETS.AUDIT, ["Timestamp", "Actor", "Role", "Action", "Details"]);

  const settingsSh = getOrCreateSheet(SHEETS.SETTINGS, ["Key", "Value"]);
  if (settingsSh.getLastRow() <= 1) {
    const defaults = [
      ["siteTitle", "GOLDEN VALLEY HEIGHTS"],
      ["headerSubtitle", "Residential Welfare Society"],
      ["footerAddress", "Plot No 101-103, Rodu Ram Nagar, Patrakar Colony, Mansarovar, Jaipur, Rajasthan. 302020"],
      ["footerEmail", "Email at: gvhrw.society.jpr@gmail.com"],
      ["footerReg", "Sanstha Aadhaar Number (SAN): [Enter SAN in Site_Settings]   |   Society Registration Number: COOP/2024/JAIPUR/500098"],
      ["fontFamily", "'Plus Jakarta Sans', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"],
      ["primaryColor", "#b45309"],
      ["textColor", "#1f2937"],
      ["headerBgColor", "#ffffff"],
      ["headerTextColor", "#000000"],
      ["footerBgColor", "#ffffff"],
      ["footerTextColor", "#111827"],
      ["securitiesEnabled", "true"],
      ["logoDataUrl", ""],
      ["headerImageDataUrl", "Header.jpg"],
      ["footerImageDataUrl", "Footer.jpg"],
      ["useImageHeaderFooter", "true"],
      ["welcomeHeading", "Current Managing Committee"],
      ["welcomeSubtext", "Golden Valley Heights Residential Welfare Society — Log in to access accounts, notices, polls, and tenant records."]
    ];
    defaults.forEach(r => settingsSh.appendRow(r));
  }

  const oldSh = getOrCreateSheet(SHEETS.OLD_ACC, [
    "Record Type", "Flat No.", "Owner Name", "Description", "Opening Balance / Pending Amount", "Status", "Updated Date"
  ]);
  ensureOldAccountColumns(oldSh);
  if (oldSh.getLastRow() <= 1) {
    oldSh.appendRow([
      "COMMITTEE_OPENING_BALANCE", "ALL", "Previous Committee",
      "Balance received from last committee", 0, "Verified",
      getTodayStrings().todayStr, "", "", "", "System"
    ]);
  }

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_PASS_HASH")) {
    props.setProperty("ADMIN_PASS_HASH", hashPassword(DEFAULT_ADMIN_PASSWORD));
  }
  if (!props.getProperty("ELEVATED_ID_HASH")) {
    props.setProperty("ELEVATED_ID_HASH", DEFAULT_ELEVATED_ID_HASH);
  }
  if (!props.getProperty("ELEVATED_PASS_HASH")) {
    props.setProperty("ELEVATED_PASS_HASH", DEFAULT_ELEVATED_PASS_HASH);
  }
}

function hashPassword(plain, existingSalt) {
  const salt = existingSalt || Utilities.getUuid().replace(/-/g, "").slice(0, 16);
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ":" + String(plain));
  const hex = raw.map(b => ("0" + ((b < 0 ? b + 256 : b)).toString(16)).slice(-2)).join("");
  return salt + "$" + hex;
}

function verifyPassword(plain, stored) {
  if (stored === undefined || stored === null || String(stored).trim() === "") return false;
  const s = String(stored).trim();
  if (s.includes("$")) {
    const [salt] = s.split("$");
    return hashPassword(plain, salt) === s;
  }
  return String(plain).trim() === s;
}

function sha256Hex(str) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str || ""));
  return raw.map(b => ("0" + ((b < 0 ? b + 256 : b)).toString(16)).slice(-2)).join("");
}

function getUserSessionsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.USER_SESSIONS, [
    "Token Hash", "Role", "SubRole", "IsElevated", "Login ID", "Name",
    "Flat No", "Position", "Created At", "Expires At", "Status"
  ], allSheets);
}

function findSecuritiesSheet(allSheets) {
  const sheets = Array.isArray(allSheets) ? allSheets : SpreadsheetApp.getActiveSpreadsheet().getSheets();
  return sheets.find(s => s.getName().trim().toLowerCase() === "securities") ||
    sheets.find(s => s.getName().trim().toLowerCase() === "security") ||
    sheets.find(s => s.getName().trim().toLowerCase().startsWith("securit")) ||
    null;
}

function getSecuritiesSheet(allSheets) {
  const existing = findSecuritiesSheet(allSheets);
  if (existing) {
    if (existing.getLastRow() === 0) {
      existing.getRange(1, 1, 1, 6).setValues([[
        "Username", "PASSWORD", "Guard Name", "Shift", "Gate / Post", "Status"
      ]]);
    }
    return existing;
  }
  return getOrCreateSheet(SHEETS.SECURITIES, [
    "Username", "PASSWORD", "Guard Name", "Shift", "Gate / Post", "Status"
  ], allSheets);
}

/**
 * Reads the "Securities" sheet strictly using:
 *   Column A (index 0) = Security Username
 *   Column B (index 1) = PASSWORD
 * Optional columns (Column C onward): Guard Name, Shift, Gate / Post, Status.
 * Uses getDisplayValues() so numeric passwords (e.g. 456987 or leading zeros) stay exact.
 */
function parseSecuritiesSheetRows(sh) {
  if (!sh || sh.getLastRow() < 1) return { hasHeader: false, startIdx: 0, headers: [], rows: [], records: [] };
  const rows = sh.getDataRange().getDisplayValues();
  const c0 = String((rows[0] && rows[0][0]) || "").trim().toLowerCase();
  const c1 = String((rows[0] && rows[0][1]) || "").trim().toLowerCase();
  const hasHeader =
    /^(user\s*name|username|user\s*id|security(\s*name|\s*user\s*name|\s*id)?|login(\s*id)?|name|id)$/.test(c0) ||
    c0.includes("username") || c0.includes("user name") || c1.includes("pass");

  const startIdx = hasHeader ? 1 : 0;
  const h = hasHeader ? rows[0].map(x => String(x || "").trim().toLowerCase()) : [];

  const findOptCol = fn => {
    if (!hasHeader) return -1;
    for (let c = 2; c < h.length; c++) {
      if (fn(h[c])) return c;
    }
    return -1;
  };
  const iName = findOptCol(x => x.includes("guard name") || x === "name" || x.includes("full name"));
  const iShift = findOptCol(x => x.includes("shift"));
  const iGate = findOptCol(x => x.includes("gate") || x.includes("post"));
  const iStat = findOptCol(x => x.includes("status"));

  const records = [];
  for (let i = startIdx; i < rows.length; i++) {
    const r = rows[i] || [];
    const uname = String(r[0] || "").trim();
    if (!uname) continue;
    const passVal = r.length > 1 ? String(r[1] || "").trim() : "";
    const gname = (iName > -1 && String(r[iName] || "").trim()) ? String(r[iName]).trim() : uname;
    const st = (iStat > -1 && String(r[iStat] || "").trim()) ? String(r[iStat]).trim() : "Active";
    records.push({
      row: i + 1,
      username: uname,
      password: passVal,
      name: gname,
      shift: iShift > -1 ? String(r[iShift] || "").trim() : "",
      gate: iGate > -1 ? String(r[iGate] || "").trim() : "",
      status: st,
      isActive: !/disabled|inactive|removed|deleted/.test(st.toLowerCase())
    });
  }
  return { hasHeader, startIdx, headers: h, rows, records };
}

function getLivePublicSecurities(settingsMap) {
  const secEnabled = isSecuritiesEnabled(settingsMap);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const secSh = findSecuritiesSheet(allSheets);
  if (!secEnabled) {
    return {
      ok: true,
      backendVersion: BACKEND_VERSION,
      securitiesEnabled: false,
      sheetFound: secSh ? secSh.getName() : "",
      publicSecurities: []
    };
  }
  if (!secSh) {
    return {
      ok: true,
      backendVersion: BACKEND_VERSION,
      securitiesEnabled: true,
      sheetFound: "",
      availableSheets: allSheets.map(s => s.getName()),
      publicSecurities: []
    };
  }
  const parsed = parseSecuritiesSheetRows(secSh);
  const list = parsed.records
    .filter(r => r.isActive)
    .map(r => ({
      username: r.username,
      name: r.name,
      shift: r.shift,
      gate: r.gate
    }));
  return {
    ok: true,
    backendVersion: BACKEND_VERSION,
    securitiesEnabled: true,
    sheetFound: secSh.getName(),
    rowCount: secSh.getLastRow(),
    publicSecurities: list
  };
}

/**
 * Run this in Apps Script editor to verify Securities sheet reading in Execution log.
 */
function testSecuritiesSetup() {
  const res = getLivePublicSecurities();
  Logger.log("BACKEND_VERSION: " + BACKEND_VERSION);
  Logger.log("SPREADSHEET: " + SpreadsheetApp.getActiveSpreadsheet().getName());
  Logger.log("RESULT: " + JSON.stringify(res, null, 2));
  return res;
}

function getVisitorRequestsSheet(allSheets) {
  const sh = getOrCreateSheet(SHEETS.VISITOR_REQ, [
    "Request ID", "Flat No.", "Visitor Name", "Category", "ID Type", "ID Number",
    "Vehicle No.", "Purpose", "Photo URL", "Logged By Guard", "Status",
    "Action By", "Action Role", "Entry Time", "Action Time", "Exit Time",
    "Target Role", "Target Resident"
  ], allSheets);
  const existingCols = sh.getLastColumn();
  const headers = existingCols > 0 ? sh.getRange(1, 1, 1, existingCols).getValues()[0].map(h => String(h || "").trim()) : [];
  ["Target Role", "Target Resident"].forEach(colName => {
    if (!headers.includes(colName)) {
      const nextCol = sh.getLastColumn() + 1;
      ensureSheetColumns(sh, nextCol);
      sh.getRange(1, nextCol).setValue(colName);
      headers.push(colName);
    }
  });
  return sh;
}

function getPreapprovedGuestsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.PREAPPROVED, [
    "Pass ID", "Pass Code", "Flat No.", "Requested By", "Role", "Guest Name",
    "Category", "Guest Count", "Vehicle No.", "Expected Date", "Expected Time",
    "Notes", "Status", "Checked In By", "Checked In At", "Created At"
  ], allSheets);
}

function isSecuritiesEnabled(settingsMap) {
  const s = settingsMap || getSettingsMap();
  return String(s.securitiesEnabled ?? "true").trim().toLowerCase() === "true";
}

function createSession(userObj) {
  const token = Utilities.getUuid() + "-" + Utilities.getUuid();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);
  const storedUser = Object.assign({}, userObj, {
    sessionCreatedAt: now.toISOString(),
    sessionExpiresAt: expiresAt.toISOString()
  });
  userObj.sessionCreatedAt = storedUser.sessionCreatedAt;
  userObj.sessionExpiresAt = storedUser.sessionExpiresAt;

  try {
    CacheService.getScriptCache().put("SESS_" + token, JSON.stringify(storedUser), SESSION_TTL_SECONDS);
  } catch (e) {}

  try {
    const sh = getUserSessionsSheet();
    sh.appendRow([
      sha256Hex(token),
      safeCell(storedUser.role || ""),
      safeCell(storedUser.subRole || ""),
      storedUser.isElevated ? "TRUE" : "FALSE",
      safeCell(storedUser.loginId || ""),
      safeCell(storedUser.name || ""),
      safeCell(storedUser.flatNo || ""),
      safeCell(storedUser.position || ""),
      storedUser.sessionCreatedAt,
      storedUser.sessionExpiresAt,
      "Active"
    ]);
    if (sh.getLastRow() > 500) {
      const vals = sh.getRange(2, 1, 100, 11).getValues();
      const nowMs = Date.now();
      for (let i = vals.length - 1; i >= 0; i--) {
        const expMs = new Date(vals[i][9]).getTime();
        if (String(vals[i][10]) !== "Active" || (!isNaN(expMs) && expMs < nowMs)) {
          sh.deleteRow(i + 2);
        }
      }
    }
  } catch (e) {}

  return token;
}

function revokeSession(token) {
  if (!token) return;
  try { CacheService.getScriptCache().remove("SESS_" + token); } catch (e) {}
  try {
    const sh = getUserSessionsSheet();
    if (sh.getLastRow() < 2) return;
    const targetHash = sha256Hex(token);
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][0] || "").trim() === targetHash) {
        sh.getRange(i + 2, 11).setValue("Logged Out");
        break;
      }
    }
  } catch (e) {}
}

function getForceLogoutState() {
  try {
    const cRaw = CacheService.getScriptCache().get("FORCE_LOGOUT_STATE_V12");
    if (cRaw) return JSON.parse(cRaw);
  } catch (e) {}
  let st = { globalEpochMs: 0, exemptTokenHash: "", byRole: {}, byUser: {} };
  try {
    const pRaw = PropertiesService.getScriptProperties().getProperty("FORCE_LOGOUT_STATE_V12");
    if (pRaw) st = Object.assign(st, JSON.parse(pRaw));
  } catch (e) {}
  try {
    CacheService.getScriptCache().put("FORCE_LOGOUT_STATE_V12", JSON.stringify(st), 30);
  } catch (e) {}
  return st;
}

function isSessionForceRevoked(token, userObj) {
  if (!userObj) return true;
  const st = getForceLogoutState();
  const createdMs = userObj.sessionCreatedAt ? (Date.parse(userObj.sessionCreatedAt) || 0) : 0;
  const tokHash = sha256Hex(token);
  if (st.globalEpochMs && (!createdMs || createdMs < st.globalEpochMs)) {
    if (!st.exemptTokenHash || st.exemptTokenHash !== tokHash) return true;
  }
  const roleKey = String(userObj.role || "").trim();
  const roleEpoch = Number((st.byRole && st.byRole[roleKey]) || 0);
  if (roleEpoch && (!createdMs || createdMs < roleEpoch)) {
    if (!st.exemptTokenHash || st.exemptTokenHash !== tokHash) return true;
  }
  const userKey = `${roleKey.toLowerCase()}::${String(userObj.loginId || userObj.name || "").trim().toLowerCase()}`;
  const userEpoch = Number((st.byUser && st.byUser[userKey]) || 0);
  if (userEpoch && (!createdMs || createdMs < userEpoch)) {
    return true;
  }
  return false;
}

function getSession(token) {
  if (!token) return null;
  const nowMs = Date.now();
  const raw = CacheService.getScriptCache().get("SESS_" + token);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      const expMs = parsed.sessionExpiresAt ? new Date(parsed.sessionExpiresAt).getTime() : 0;
      if (expMs && nowMs >= expMs) {
        revokeSession(token);
        return null;
      }
      if (isSessionForceRevoked(token, parsed)) {
        try { CacheService.getScriptCache().remove("SESS_" + token); } catch (e) {}
        return null;
      }
      if (parsed.role === "Securities" && !isSecuritiesEnabled()) {
        return null;
      }
      CacheService.getScriptCache().put("SESS_" + token, raw, SESSION_TTL_SECONDS);
      return parsed;
    } catch (e) {}
  }

  // Fallback to persistent 90-day User_Sessions sheet
  try {
    const sh = getUserSessionsSheet();
    if (sh.getLastRow() < 2) return null;
    const targetHash = sha256Hex(token);
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (String(r[0] || "").trim() === targetHash) {
        if (String(r[10] || "").trim() !== "Active") return null;
        const expMs = new Date(r[9]).getTime();
        if (!isNaN(expMs) && nowMs >= expMs) {
          sh.getRange(i + 2, 11).setValue("Expired");
          return null;
        }
        const userObj = {
          role: String(r[1] || "").trim(),
          subRole: String(r[2] || "").trim(),
          isElevated: String(r[3] || "").toUpperCase() === "TRUE",
          loginId: String(r[4] || "").trim(),
          name: String(r[5] || "").trim(),
          flatNo: String(r[6] || "").trim(),
          position: String(r[7] || "").trim() || undefined,
          sessionCreatedAt: String(r[8] || ""),
          sessionExpiresAt: String(r[9] || "")
        };
        if (isSessionForceRevoked(token, userObj)) { sh.getRange(i + 2, 11).setValue("Force Logged Out"); return null; }
        if (userObj.role === "Securities" && !isSecuritiesEnabled()) return null;
        CacheService.getScriptCache().put("SESS_" + token, JSON.stringify(userObj), SESSION_TTL_SECONDS);
        return userObj;
      }
    }
  } catch (e) {}
  return null;
}

/* ==================== 90-DAY PASSWORD EXPIRY & CAPTCHA ==================== */

function ensurePasswordChangedColumn(sh) {
  const lastCol = Math.max(1, sh.getLastColumn());
  const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const lower = headers.map(x => String(x || "").trim().toLowerCase());
  let idx = lower.findIndex(x => x.includes("password changed"));
  if (idx === -1) {
    idx = lastCol;
    sh.getRange(1, idx + 1).setValue("Password Changed At");
  }
  return idx;
}

function checkPasswordExpiryForRow(sh, rowIndex1Based) {
  const colIdx = ensurePasswordChangedColumn(sh);
  const raw = sh.getRange(rowIndex1Based, colIdx + 1).getValue();
  const s = String(raw ?? "").trim();
  if (!s) {
    sh.getRange(rowIndex1Based, colIdx + 1).setValue(new Date().toISOString());
    return { expired: false, daysOld: 0 };
  }
  if (s.toUpperCase() === "EXPIRED" || s.toUpperCase() === "FORCE") {
    return { expired: true, daysOld: PASSWORD_EXPIRY_DAYS };
  }
  const dt = raw instanceof Date ? raw : new Date(s);
  if (isNaN(dt.getTime())) {
    sh.getRange(rowIndex1Based, colIdx + 1).setValue(new Date().toISOString());
    return { expired: false, daysOld: 0 };
  }
  const ageMs = Date.now() - dt.getTime();
  const daysOld = Math.floor(ageMs / (24 * 60 * 60 * 1000));
  return { expired: ageMs >= PASSWORD_EXPIRY_MS, daysOld };
}

function createCaptchaChallenge() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const captchaId = "CAP-" + Utilities.getUuid().slice(0, 12);
  CacheService.getScriptCache().put(captchaId, code, 600);
  return { captchaId, captchaText: code };
}

function verifyCaptchaChallenge(captchaId, userInput) {
  const cid = String(captchaId || "").trim();
  const ans = String(userInput || "").trim().toUpperCase();
  if (!cid || !ans) return false;
  const cache = CacheService.getScriptCache();
  const expected = cache.get(cid);
  cache.remove(cid);
  return Boolean(expected && ans === String(expected).trim().toUpperCase());
}

function logAudit(actor, role, action, details) {
  const sh = getOrCreateSheet(SHEETS.AUDIT, ["Timestamp", "Actor", "Role", "Action", "Details"]);
  sh.appendRow([new Date().toISOString(), actor, role, action, String(details || "")]);
}

/* ==================== HTTP ENTRYPOINTS ==================== */

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");
    const action = payload.action;
    let result;

    switch (action) {
      case "getPublicData":
        result = getPublicData(Boolean(payload.forceRefresh));
        break;
      case "getSecuritiesList":
        result = getLivePublicSecurities();
        break;
      case "login":
        result = handleLogin(payload);
        break;
      case "signup":
        result = handleSignup(payload);
        break;
      case "getCaptcha":
        result = Object.assign({ ok: true }, createCaptchaChallenge());
        break;
      case "changeExpiredPassword":
        result = handleExpiredPasswordChange(payload);
        break;
      case "logout":
        if (payload.token) revokeSession(payload.token);
        result = { ok: true };
        break;
      default:
        const session = getSession(payload.token);
        if (!session) {
          return jsonOut({ ok: false, error: "Session expired or unauthorized. Please log in again." });
        }
        result = routeAuthenticated(action, payload, session);
    }
    return jsonOut(result);
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

function doGet() {
  const sec = getLivePublicSecurities();
  return jsonOut({
    ok: true,
    backendVersion: BACKEND_VERSION,
    message: "Golden Valley Heights Society Portal API is running. Use POST requests.",
    spreadsheetName: SpreadsheetApp.getActiveSpreadsheet().getName(),
    securitiesEnabled: sec.securitiesEnabled,
    securitiesSheetFound: sec.sheetFound || "",
    publicSecuritiesCount: (sec.publicSecurities || []).length,
    publicSecurities: sec.publicSecurities || []
  });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ==================== PUBLIC DATA & AUTH HANDLERS ==================== */

function getPublicData(forceRefresh) {
  if (forceRefresh) clearPortalCache();
  const cached = getCachedJson("PUBLIC_DATA");
  if (cached) {
    const liveSec = getLivePublicSecurities();
    cached.backendVersion = BACKEND_VERSION;
    cached.securitiesEnabled = liveSec.securitiesEnabled;
    cached.publicSecurities = liveSec.publicSecurities;
    return cached;
  }

  const settings = getSettingsMap();

  const posSh = findSheetCI(SHEETS.POSITIONS);
  const committee = [];
  const publicPositions = [];
  if (posSh && posSh.getLastRow() > 1) {
    const rows = posSh.getDataRange().getValues();
    const h = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxPos = h.indexOf("position");
    const idxSvc = h.indexOf("service");
    const idxFlat = h.findIndex(x => x.includes("flat"));
    const idxName = h.indexOf("name");
    const idxPhotoUrl = h.findIndex(x => x === "photo url" || x === "photourl");
    const idxPhotoId = h.findIndex(x => x === "photo file id" || x === "photofileid");
    rows.slice(1).forEach(r => {
      const pos = idxPos > -1 ? String(r[idxPos] || "").trim() : "";
      const name = idxName > -1 ? String(r[idxName] || "").trim() : "";
      if (pos || name) {
        committee.push({
          position: pos,
          service: idxSvc > -1 ? String(r[idxSvc] || "").trim() : "",
          flatNo: idxFlat > -1 ? String(r[idxFlat] || "").trim() : "",
          name,
          photoUrl: idxPhotoUrl > -1 ? String(r[idxPhotoUrl] || "").trim() : "",
          photoFileId: idxPhotoId > -1 ? String(r[idxPhotoId] || "").trim() : ""
        });
        if (pos) publicPositions.push({ position: pos, name });
      }
    });
  }

  const flatsSh = findSheetCI(SHEETS.FLATS);
  const publicFlats = [];
  if (flatsSh && flatsSh.getLastRow() > 1) {
    const fRows = flatsSh.getDataRange().getValues();
    const fh = fRows[0].map(x => String(x || "").trim().toLowerCase());
    const iFlat = fh.findIndex(x => x.includes("flat"));
    const iOwner = fh.findIndex(x => x.includes("owner"));
    fRows.slice(1).forEach(r => {
      const flatNo = iFlat > -1 ? String(r[iFlat] || "").trim() : "";
      if (flatNo) {
        publicFlats.push({
          flatNo,
          ownerName: iOwner > -1 ? String(r[iOwner] || "").trim() : ""
        });
      }
    });
  }

  const tenantSh = getTenantSheet();
  const publicTenants = [];
  if (tenantSh && tenantSh.getLastRow() > 1) {
    sheetToObjects(tenantSh, 15).forEach(t => {
      const tName = String(t["Tenant Name"] || "").trim();
      const fNo = String(t["Flat No."] || "").trim();
      const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
      if (tName && !/vacated|removed|deleted|inactive/.test(st)) {
        publicTenants.push({ tenantName: tName, flatNo: fNo });
      }
    });
  }

  const liveSec = getLivePublicSecurities(settings);
  const securitiesEnabled = liveSec.securitiesEnabled;
  const publicSecurities = liveSec.publicSecurities;

  const result = {
    ok: true,
    backendVersion: BACKEND_VERSION,
    settings,
    securitiesEnabled,
    committee,
    flatCount: publicFlats.length,
    publicFlats,
    publicPositions,
    publicTenants,
    publicSecurities
  };
  setCachedJson("PUBLIC_DATA", result, 300);
  return result;
}

function handleLogin({ roleType, loginId, password }) {
  const id = String(loginId || "").trim();
  const pw = String(password || "");
  if (!id || !pw) return { ok: false, error: "Login ID and Password are required." };

  const lockCheck = checkLoginLockout(roleType, id);
  if (lockCheck.locked) return { ok: false, error: lockCheck.error };

  if (roleType === "Admin") {
    const props = PropertiesService.getScriptProperties();
    let hash = props.getProperty("ADMIN_PASS_HASH");
    if (!hash) {
      hash = hashPassword(DEFAULT_ADMIN_PASSWORD);
      props.setProperty("ADMIN_PASS_HASH", hash);
    }
    if (id.toLowerCase() === ADMIN_USERNAME && verifyPassword(pw.trim(), hash)) {
      clearFailedLogin(roleType, id);
      const user = { role: "Admin", subRole: "Admin", isElevated: false, loginId: "Admin", name: "System Administrator", flatNo: "ALL" };
      const tok = createSession(user);
      logAudit("Admin", "Admin", "LOGIN", "Admin logged in");
      return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user };
    }

    let elIdHash = props.getProperty("ELEVATED_ID_HASH");
    if (!elIdHash) {
      elIdHash = DEFAULT_ELEVATED_ID_HASH;
      props.setProperty("ELEVATED_ID_HASH", elIdHash);
    }
    let elPwHash = props.getProperty("ELEVATED_PASS_HASH");
    if (!elPwHash) {
      elPwHash = DEFAULT_ELEVATED_PASS_HASH;
      props.setProperty("ELEVATED_PASS_HASH", elPwHash);
    }
    if (verifyPassword(id.toLowerCase(), elIdHash) && verifyPassword(pw.trim(), elPwHash)) {
      clearFailedLogin(roleType, id);
      const user = { role: "Admin", subRole: "Admin", isElevated: true, loginId: id, name: "Master Administrator", flatNo: "ALL" };
      const tok = createSession(user);
      logAudit("ElevatedAdmin", "Admin", "LOGIN", "Elevated admin logged in");
      return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user };
    }
    recordFailedLogin(roleType, id);
    return { ok: false, error: "Invalid Admin credentials." };
  }

  if (roleType === "Society") {
    const sh = findSheetCI(SHEETS.POSITIONS);
    if (!sh) return { ok: false, error: "Society Positions sheet not found." };
    const rows = sh.getDataRange().getValues();
    const h = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxPos = h.indexOf("position");
    const idxSvc = h.indexOf("service");
    const idxFlat = h.findIndex(x => x.includes("flat"));
    const idxName = h.indexOf("name");
    const idxPass = h.indexOf("password");

    const matchIdx = rows.findIndex((r, ri) => ri > 0 && String(r[idxPos] || "").trim().toLowerCase() === id.toLowerCase());
    if (matchIdx < 1) { recordFailedLogin(roleType, id); return { ok: false, notFound: true, error: "Position not found." }; }
    const match = rows[matchIdx];
    if (!verifyPassword(pw, match[idxPass])) { recordFailedLogin(roleType, id); return { ok: false, error: "Incorrect password." }; }

    clearFailedLogin(roleType, id);
    upgradePlaintextPasswordIfNeeded(sh, matchIdx + 1, idxPass + 1, pw, match[idxPass]);

    const expChk = checkPasswordExpiryForRow(sh, matchIdx + 1);
    if (expChk.expired) {
      const cap = createCaptchaChallenge();
      return {
        ok: false,
        passwordExpired: true,
        roleType: "Society",
        loginId: String(match[idxPos]).trim(),
        displayName: String(match[idxName]).trim(),
        flatNo: String(match[idxFlat]).trim(),
        daysOld: expChk.daysOld,
        captchaId: cap.captchaId,
        captchaText: cap.captchaText,
        error: `Password expired (${expChk.daysOld} days old). Please change your password to log in.`
      };
    }

    const serviceStr = String(match[idxSvc] || "").trim();
    const svcLow = serviceStr.toLowerCase();
    const subRole = svcLow.includes("head") ? "Head" :
                    svcLow.includes("account") ? "Account" :
                    (svcLow === "ment" || svcLow.includes("ment") || svcLow.includes("maint")) ? "Ment" : "Committee";
    const user = {
      role: "Society",
      subRole,
      position: String(match[idxPos]).trim(),
      loginId: String(match[idxPos]).trim(),
      name: String(match[idxName]).trim(),
      flatNo: String(match[idxFlat]).trim()
    };
    const tok = createSession(user);
    logAudit(user.name, "Society-" + subRole, "LOGIN", user.position);
    return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user };
  }

  if (roleType === "Member") {
    const sh = findSheetCI(SHEETS.FLATS);
    if (!sh) return { ok: false, error: "FLAT Details sheet not found." };
    const rows = sh.getDataRange().getValues();
    const h = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxFlat = h.findIndex(x => x.includes("flat"));
    const idxOwner = h.findIndex(x => x.includes("owner"));
    const idxPass = h.indexOf("password");

    const matchIdx = rows.findIndex((r, ri) => ri > 0 && (
      String(r[idxFlat] || "").trim().toLowerCase() === id.toLowerCase() ||
      String(r[idxOwner] || "").trim().toLowerCase() === id.toLowerCase()
    ));
    if (matchIdx < 1) { recordFailedLogin(roleType, id); return { ok: false, notFound: true, error: "Member not found. You can request Sign-Up for Admin approval." }; }
    const match = rows[matchIdx];
    if (!verifyPassword(pw, match[idxPass])) { recordFailedLogin(roleType, id); return { ok: false, error: "Incorrect password." }; }

    clearFailedLogin(roleType, id);
    upgradePlaintextPasswordIfNeeded(sh, matchIdx + 1, idxPass + 1, pw, match[idxPass]);

    const expChk = checkPasswordExpiryForRow(sh, matchIdx + 1);
    if (expChk.expired) {
      const cap = createCaptchaChallenge();
      return {
        ok: false,
        passwordExpired: true,
        roleType: "Member",
        loginId: String(match[idxFlat]).trim(),
        displayName: String(match[idxOwner]).trim(),
        flatNo: String(match[idxFlat]).trim(),
        daysOld: expChk.daysOld,
        captchaId: cap.captchaId,
        captchaText: cap.captchaText,
        error: `Password expired (${expChk.daysOld} days old). Please change your password to log in.`
      };
    }

    const user = {
      role: "Member",
      subRole: "Member",
      loginId: String(match[idxFlat]).trim(),
      name: String(match[idxOwner]).trim(),
      flatNo: String(match[idxFlat]).trim()
    };
    const tok = createSession(user);
    logAudit(user.name, "Member", "LOGIN", "Flat " + user.flatNo);
    return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user, myPendency: getQuickFlatPendency(user.flatNo) };
  }

  if (roleType === "Tenant") {
    const sh = getTenantSheet();
    const rows = sh.getDataRange().getValues();
    const h = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxFlat = h.findIndex(x => x.includes("flat no"));
    const idxName = h.findIndex(x => x.includes("tenant name") || x.includes("tanent name"));
    const idxPass = h.indexOf("password");
    const idxStatus = h.findIndex(x => x.includes("tenant status") || x.includes("tanent status"));

    const matchIdx = rows.findIndex((r, ri) => {
      if (ri < 1) return false;
      const st = idxStatus > -1 ? String(r[idxStatus] || "Active").trim().toLowerCase() : "active";
      if (/vacated|removed|deleted|inactive/.test(st)) return false;
      return String(r[idxName] || "").trim().toLowerCase() === id.toLowerCase() ||
             String(r[idxFlat] || "").trim().toLowerCase() === id.toLowerCase();
    });
    if (matchIdx < 1) { recordFailedLogin(roleType, id); return { ok: false, notFound: true, error: "Active Tenant not found. Please sign up for Owner & Admin approval." }; }
    const match = rows[matchIdx];
    if (!verifyPassword(pw, match[idxPass])) { recordFailedLogin(roleType, id); return { ok: false, error: "Incorrect password." }; }

    clearFailedLogin(roleType, id);
    upgradePlaintextPasswordIfNeeded(sh, matchIdx + 1, idxPass + 1, pw, match[idxPass]);

    const expChk = checkPasswordExpiryForRow(sh, matchIdx + 1);
    if (expChk.expired) {
      const cap = createCaptchaChallenge();
      return {
        ok: false,
        passwordExpired: true,
        roleType: "Tenant",
        loginId: `${String(match[idxName]).trim()}::${String(match[idxFlat]).trim()}`,
        displayName: String(match[idxName]).trim(),
        flatNo: String(match[idxFlat]).trim(),
        daysOld: expChk.daysOld,
        captchaId: cap.captchaId,
        captchaText: cap.captchaText,
        error: `Password expired (${expChk.daysOld} days old). Please change your password to log in.`
      };
    }

    const user = {
      role: "Tenant",
      subRole: "Tenant",
      loginId: String(match[idxName]).trim(),
      name: String(match[idxName]).trim(),
      flatNo: String(match[idxFlat]).trim()
    };
    const tok = createSession(user);
    logAudit(user.name, "Tenant", "LOGIN", "Flat " + user.flatNo);
    return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user, myPendency: getQuickFlatPendency(user.flatNo) };
  }

  if (roleType === "Securities") {
    if (!isSecuritiesEnabled()) {
      return { ok: false, error: "Securities portal is currently disabled by Admin." };
    }
    const sh = findSecuritiesSheet();
    if (!sh || sh.getLastRow() < 1) {
      return { ok: false, error: "No active users configured in the Securities sheet." };
    }
    const parsed = parseSecuritiesSheetRows(sh);
    const rec = parsed.records.find(r => r.isActive && r.username.toLowerCase() === id.toLowerCase());
    if (!rec) {
      recordFailedLogin(roleType, id);
      return { ok: false, error: "Active Security username not found in Column A of Securities sheet." };
    }
    if (!verifyPassword(pw, rec.password)) {
      recordFailedLogin(roleType, id);
      return { ok: false, error: "Incorrect password." };
    }

    clearFailedLogin(roleType, id);
    upgradePlaintextPasswordIfNeeded(sh, rec.row, 2, pw, rec.password);

    const user = {
      role: "Securities",
      subRole: "Securities",
      loginId: rec.username,
      name: rec.name || rec.username,
      flatNo: "GATE",
      shift: rec.shift || "",
      gate: rec.gate || ""
    };
    const tok = createSession(user);
    logAudit(user.name, "Securities", "LOGIN", `Gate: ${user.gate || "Main"} (${user.loginId})`);
    return { ok: true, token: tok, expiresAt: user.sessionExpiresAt, user };
  }

  return { ok: false, error: "Unsupported login type." };
}

function handleExpiredPasswordChange({ roleType, loginId, oldPassword, newPassword, confirmPassword, captchaId, captchaInput }) {
  const role = String(roleType || "").trim();
  const id = String(loginId || "").trim();
  const oldPw = String(oldPassword || "").trim();
  const newPw = String(newPassword || "").trim();
  const confPw = String(confirmPassword || "").trim();

  if (role === "Admin") {
    return { ok: false, error: "Admin accounts are exempt from mandatory 90-day password rotation." };
  }
  if (role === "Securities") {
    return { ok: false, error: "Securities (Gate Entry) accounts are not permitted to change their password. Please contact Admin." };
  }
  if (!["Member", "Society", "Tenant"].includes(role)) {
    return { ok: false, error: "Invalid portal role." };
  }
  if (!id || !oldPw || !newPw || !confPw) {
    return { ok: false, error: "All password fields are required." };
  }
  if (newPw.length < 6) {
    return { ok: false, error: "New password must be at least 6 characters long." };
  }
  if (newPw !== confPw) {
    return { ok: false, error: "New password and Re-type password do not match." };
  }
  if (newPw === oldPw) {
    return { ok: false, error: "New password must be different from your old password." };
  }
  if (!verifyCaptchaChallenge(captchaId, captchaInput)) {
    const fresh = createCaptchaChallenge();
    return {
      ok: false,
      captchaError: true,
      captchaId: fresh.captchaId,
      captchaText: fresh.captchaText,
      error: "Incorrect or expired CAPTCHA. Please enter the new code shown."
    };
  }

  const res = updateSheetPassword(role, id, newPw, oldPw);
  if (!res.ok) {
    const fresh = createCaptchaChallenge();
    return Object.assign(res, { captchaId: fresh.captchaId, captchaText: fresh.captchaText });
  }

  logAudit(id, role, "EXPIRED_PASSWORD_CHANGED", "Mandatory 90-day password rotation completed");
  return {
    ok: true,
    message: "Password changed successfully and updated in Google Sheets! Please log in now using your new password."
  };
}

function handleSignup({ requestedRole, loginId, fullName, mobile, password }) {
  const role = String(requestedRole || "").trim();
  if (role !== "Member" && role !== "Tenant") {
    return { ok: false, error: "Sign-up is only allowed for Members and Tenants." };
  }
  const flatNo = String(loginId || "").trim();
  const name = String(fullName || "").trim();
  const pw = String(password || "").trim();
  if (!flatNo || !name || !pw) {
    return { ok: false, error: "Flat No., Full Name, and Password are required." };
  }

  if (!checkRateLimit("SIGNUP_" + flatNo.toLowerCase(), 5, 300)) {
    return { ok: false, error: "Too many sign-up attempts for this flat. Please wait 5 minutes." };
  }
  const sh = getSignupsSheet();
  const reqId = "REQ-" + Date.now();
  const initialStatus = role === "Tenant" ? "Pending Owner" : "Pending Admin";

  sh.appendRow([
    reqId,
    safeCell(role),
    safeCell(flatNo),
    safeCell(name),
    safeCell(String(mobile || "").replace(/\D/g, "").slice(0, 10)),
    "'" + hashPassword(pw),
    initialStatus,
    new Date().toISOString()
  ]);

  clearPortalCache();
  logAudit(name, "Guest", "SIGNUP_REQUEST", `${role} / Flat ${flatNo} (${initialStatus})`);
  return {
    ok: true,
    message: role === "Tenant"
      ? `Sign-up request submitted for Flat ${flatNo}. It will first go to your Flat Owner for approval, then to Admin.`
      : `Sign-up request submitted for Flat ${flatNo}. Access will be enabled after Admin approval.`
  };
}

/* ==================== AUTHENTICATED ROUTER ==================== */


/* ==================== SOCIETY RULES & REGULATIONS HANDBOOK KIT ==================== */

function getRulesHandbookSheet(allSheets) {
  return getOrCreateSheet(SHEETS.RULES_HANDBOOK, [
    "Handbook ID", "Title", "Version / Ref", "PDF URL", "Download URL", "File Name",
    "File ID", "Summary Text", "Full Text 1", "Full Text 2", "Full Text 3",
    "Uploaded By", "Uploaded At", "Status"
  ]);
}

function readActiveRulesHandbook(allSheets) {
  try {
    const sh = getRulesHandbookSheet(allSheets);
    if (!sh || sh.getLastRow() < 2) return null;
    const cols = Math.min(Math.max(sh.getLastColumn(), 14), 14);
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (String(r[13] || "Active").trim().toLowerCase() !== "active") continue;
      if (!String(r[3] || "").trim() && !String(r[7] || "").trim()) continue;
      const fullText = String(r[8] || "") + String(r[9] || "") + String(r[10] || "");
      return {
        handbookId: String(r[0] || "").trim(),
        title: String(r[1] || "Society Rules & Regulations Handbook").trim(),
        versionRef: String(r[2] || "").trim(),
        pdfUrl: String(r[3] || "").trim(),
        downloadUrl: String(r[4] || r[3] || "").trim(),
        fileName: String(r[5] || "Society_Rules_Handbook.pdf").trim(),
        fileId: String(r[6] || "").trim(),
        summaryText: String(r[7] || "").trim(),
        fullText: fullText.trim(),
        uploadedBy: String(r[11] || "").trim(),
        uploadedAt: String(r[12] || "").trim()
      };
    }
  } catch (e) {
    Logger.log("readActiveRulesHandbook warning: " + e.message);
  }
  return null;
}

function getRulesHandbook(p, user) {
  return {
    ok: true,
    handbook: readActiveRulesHandbook(null)
  };
}

function uploadRulesHandbook(p, user) {
  requireSubRole(user, ["Admin", "Head"]);
  const title = String(p.title || "Society Rules & Regulations Handbook").trim();
  const versionRef = String(p.versionRef || "").trim();
  const summaryText = String(p.summaryText || "").trim().slice(0, 45000);
  const fullText = String(p.fullText || "").trim();
  const notifyAll = Boolean(p.notifyAll);

  let pdfUrl = String(p.existingPdfUrl || "").trim();
  let downloadUrl = String(p.existingDownloadUrl || pdfUrl).trim();
  let fileName = String(p.existingFileName || "Society_Rules_Handbook.pdf").trim();
  let fileId = String(p.existingFileId || "").trim();

  if (p.pdfFile && p.pdfFile.base64) {
    const rawB64 = String(p.pdfFile.base64 || "");
    const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
    const bytes = Utilities.base64Decode(cleanB64);
    if (bytes.length > 15 * 1024 * 1024) {
      return { ok: false, error: "Rules Handbook PDF exceeds 15 MB limit." };
    }
    const origName = String(p.pdfFile.fileName || "Society_Rules_Handbook.pdf").replace(/[^a-zA-Z0-9._-]+/g, "_");
    const mimeType = String(p.pdfFile.mimeType || "application/pdf");
    const brand = getSocietyBrandGAS();
    const folderName = `${brand.shortCode}_Rules_Handbook`;
    const it = DriveApp.getFoldersByName(folderName);
    const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
    const savedName = `${Date.now()}_${origName}`;
    const file = folder.createFile(Utilities.newBlob(bytes, mimeType, savedName));
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}
    fileId = file.getId();
    pdfUrl = file.getUrl();
    downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    fileName = origName;
  }

  if (!pdfUrl) {
    return { ok: false, error: "Please attach the Society Rules & Regulations Handbook PDF file." };
  }

  const sh = getRulesHandbookSheet();
  if (sh.getLastRow() > 1) {
    const lastR = sh.getLastRow();
    const statuses = sh.getRange(2, 14, lastR - 1, 1).getValues();
    for (let i = 0; i < statuses.length; i++) {
      if (String(statuses[i][0] || "").trim().toLowerCase() === "active") {
        sh.getRange(i + 2, 14).setValue("Archived");
      }
    }
  }

  const CHUNK = 45000;
  const hbId = "HB-" + Date.now();
  const nowIso = new Date().toISOString();
  const sender = `${user.name} (${user.position || user.subRole || user.role})`;

  sh.appendRow([
    hbId,
    safeCell(title),
    safeCell(versionRef),
    safeCell(pdfUrl),
    safeCell(downloadUrl),
    safeCell(fileName),
    safeCell(fileId),
    safeCell(summaryText),
    safeCell(fullText.slice(0, CHUNK)),
    safeCell(fullText.slice(CHUNK, CHUNK * 2)),
    safeCell(fullText.slice(CHUNK * 2, CHUNK * 3)),
    safeCell(sender),
    nowIso,
    "Active"
  ]);

  if (notifyAll) {
    try {
      dispatchPortalNotification({
        type: "NOTICE",
        title: `📘 Updated Rules Handbook: ${title}`,
        body: `Download, read summary, or listen to the updated Society Rules & Regulations Handbook in the Rules & Handbook tab.`,
        targetScope: "All",
        flatNo: "ALL",
        sentBy: sender
      });
    } catch (e) {}
  }

  clearPortalCache();
  logAudit(user.name, user.subRole || user.role, "RULES_HANDBOOK_UPLOADED", `${title} (${fileName})`);
  return {
    ok: true,
    handbookId: hbId,
    handbook: readActiveRulesHandbook(null),
    message: `Rules & Regulations Handbook "${title}" published for all portals!`
  };
}

/* ==================== SECURE CALL & CHAT PERMISSIONS, E2EE KEYS, CHAT & WEBRTC ==================== */

const DEFAULT_COMM_PERMISSIONS = {
  enabled: true,
  roles: {
    Admin: "VIDEO_CALL_CHAT",
    Head: "NONE",
    Account: "NONE",
    Committee: "NONE",
    Member: "NONE",
    Tenant: "NONE",
    Securities: "NONE"
  },
  userOverrides: {},
  turnUrl: "",
  turnUsername: "",
  turnCredential: ""
};

const VALID_COMM_MODES = ["VIDEO_CALL_CHAT", "BOTH", "CHAT_ONLY", "CALL_ONLY", "NONE"];

function getCommPermissionsMap(settingsMap) {
  const s = settingsMap || getSettingsMap();
  let parsed = null;
  try {
    if (s.commPermissionsJson) parsed = JSON.parse(String(s.commPermissionsJson));
  } catch (e) {}
  const roles = Object.assign({}, DEFAULT_COMM_PERMISSIONS.roles, (parsed && parsed.roles) || {});
  Object.keys(roles).forEach(k => {
    const m = String(roles[k] || "NONE").trim().toUpperCase();
    roles[k] = VALID_COMM_MODES.includes(m) ? m : "NONE";
  });
  const rawOverrides = (parsed && parsed.userOverrides && typeof parsed.userOverrides === "object") ? parsed.userOverrides : {};
  const userOverrides = {};
  Object.keys(rawOverrides).forEach(uk => {
    const cleanKey = String(uk || "").trim().toLowerCase();
    const m = String(rawOverrides[uk] || "").trim().toUpperCase();
    if (cleanKey && VALID_COMM_MODES.includes(m)) {
      userOverrides[cleanKey] = m;
    }
  });
  return {
    enabled: parsed && parsed.enabled !== undefined ? Boolean(parsed.enabled) : true,
    roles,
    userOverrides,
    turnUrl: String((parsed && parsed.turnUrl) || "").trim(),
    turnUsername: String((parsed && parsed.turnUsername) || "").trim(),
    turnCredential: String((parsed && parsed.turnCredential) || "").trim()
  };
}

function getCommRoleKey(user) {
  if (!user) return "Member";
  const r = String(user.role || "").trim();
  const sr = String(user.subRole || "").trim();
  if (r === "Admin") return "Admin";
  if (r === "Society") {
    if (sr === "Head") return "Head";
    if (sr === "Account") return "Account";
    return "Committee";
  }
  if (r === "Tenant") return "Tenant";
  if (r === "Securities") return "Securities";
  return "Member";
}

function getCommAccessForRoleKey(roleKey, permMap) {
  const pm = permMap || getCommPermissionsMap();
  if (!pm.enabled) return { mode: "NONE", canChat: false, canCall: false, canVideo: false };
  const mode = String((pm.roles && pm.roles[roleKey]) || "NONE").trim().toUpperCase();
  return {
    mode,
    canChat: mode === "VIDEO_CALL_CHAT" || mode === "BOTH" || mode === "CHAT_ONLY",
    canCall: mode === "VIDEO_CALL_CHAT" || mode === "BOTH" || mode === "CALL_ONLY",
    canVideo: mode === "VIDEO_CALL_CHAT"
  };
}

function getCommAccessForUser(userKey, roleKey, permMap) {
  const pm = permMap || getCommPermissionsMap();
  if (!pm.enabled) return { mode: "NONE", canChat: false, canCall: false, canVideo: false, isOverride: false };
  const kLow = String(userKey || "").trim().toLowerCase();
  const ov = kLow && pm.userOverrides ? pm.userOverrides[kLow] : "";
  if (ov) {
    return {
      mode: ov,
      canChat: ov === "VIDEO_CALL_CHAT" || ov === "BOTH" || ov === "CHAT_ONLY",
      canCall: ov === "VIDEO_CALL_CHAT" || ov === "BOTH" || ov === "CALL_ONLY",
      canVideo: ov === "VIDEO_CALL_CHAT",
      isOverride: true
    };
  }
  const base = getCommAccessForRoleKey(roleKey, pm);
  return { mode: base.mode, canChat: base.canChat, canCall: base.canCall, canVideo: base.canVideo, isOverride: false };
}

function getUserCommKey(user) {
  const role = String(user.role || "").trim();
  const loginId = String(user.loginId || "").trim();
  if (role === "Admin") return "Admin::Admin";
  if (role === "Society") return `Society::${loginId || user.position || user.name}`;
  if (role === "Tenant") {
    if (loginId.includes("::")) return `Tenant::${loginId}`;
    return `Tenant::${String(user.name || "").trim()}::${String(user.flatNo || "").trim()}`;
  }
  if (role === "Securities") return `Securities::${loginId || user.name}`;
  return `Member::${String(user.flatNo || loginId || "").trim()}`;
}

function getCommAdminUsers(p, user) {
  requireRole(user, ["Admin"]);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const settings = getSettingsMap(true);
  const commPerms = getCommPermissionsMap(settings);
  const myKey = getUserCommKey(user);
  return {
    ok: true,
    commPermissions: commPerms,
    allCommUsers: buildCommDirectory(allSheets, commPerms, myKey, true)
  };
}

function saveCommPermissions(p, user) {
  requireRole(user, ["Admin"]);
  const validModes = VALID_COMM_MODES;
  const inRoles = (p && p.roles) || {};
  const cleanRoles = {};
  ["Admin", "Head", "Account", "Committee", "Member", "Tenant", "Securities"].forEach(rk => {
    const val = String(inRoles[rk] || DEFAULT_COMM_PERMISSIONS.roles[rk] || "NONE").trim().toUpperCase();
    cleanRoles[rk] = validModes.includes(val) ? val : "NONE";
  });

  const existing = getCommPermissionsMap();
  const inOverrides = (p && p.userOverrides && typeof p.userOverrides === "object")
    ? p.userOverrides
    : existing.userOverrides;
  const cleanOverrides = {};
  Object.keys(inOverrides || {}).forEach(uk => {
    const kLow = String(uk || "").trim().toLowerCase();
    const val = String(inOverrides[uk] || "").trim().toUpperCase();
    if (kLow && validModes.includes(val)) {
      cleanOverrides[kLow] = val;
    }
  });

  const payload = {
    enabled: Boolean(p.enabled),
    roles: cleanRoles,
    userOverrides: cleanOverrides,
    turnUrl: String(p.turnUrl !== undefined ? p.turnUrl : existing.turnUrl || "").trim(),
    turnUsername: String(p.turnUsername !== undefined ? p.turnUsername : existing.turnUsername || "").trim(),
    turnCredential: String(p.turnCredential !== undefined ? p.turnCredential : existing.turnCredential || "").trim()
  };
  saveSettingsKeys({ commPermissionsJson: JSON.stringify(payload) });
  clearPortalCache();
  logAudit(user.name, "Admin", "COMM_PERMISSIONS_UPDATED", `Roles: ${JSON.stringify(cleanRoles)} | Individual Overrides: ${Object.keys(cleanOverrides).length}`);
  return {
    ok: true,
    commPermissions: payload,
    message: `Call & Chat access permissions saved! (${Object.keys(cleanOverrides).length} individual override(s) active). Respective portals will now see their assigned interface.`
  };
}

function getOrCreateCommVaultPepper() {
  const props = PropertiesService.getScriptProperties();
  let pepper = props.getProperty("COMM_VAULT_PEPPER");
  if (!pepper || pepper.length < 32) {
    pepper = Utilities.getUuid() + "-" + Utilities.getUuid() + "-" + Date.now();
    props.setProperty("COMM_VAULT_PEPPER", pepper);
  }
  return pepper;
}

function getUserCommVaultSeed(userKey) {
  const pepper = getOrCreateCommVaultPepper();
  const sig = Utilities.computeHmacSha256Signature(
    String(userKey || "").trim().toLowerCase() + "::DIXIT_E2EE_VAULT_V1",
    pepper
  );
  return Utilities.base64Encode(sig);
}

function getCommKeysSheet(allSheets) {
  const sh = getOrCreateSheet(SHEETS.COMM_KEYS, [
    "User Key", "Role", "Role Key", "Display Name", "Flat No.", "Public Key JWK", "Fingerprint", "Updated At", "Encrypted PrivKey", "Last Calls Viewed"
  ]);
  try {
    ensureSheetColumns(sh, 10);
    if (!String(sh.getRange(1, 9).getValue() || "").trim()) {
      sh.getRange(1, 9).setValue("Encrypted PrivKey");
    }
    if (!String(sh.getRange(1, 10).getValue() || "").trim()) {
      sh.getRange(1, 10).setValue("Last Calls Viewed");
    }
  } catch (e) {}
  return sh;
}

function getSecureChatSheet(allSheets) {
  const sh = getOrCreateSheet(SHEETS.SECURE_CHAT, [
    "Msg ID", "Thread Key", "Sender Key", "Sender Name", "Sender Role",
    "Recipient Key", "Recipient Name", "Recipient Role",
    "Cipher Payload", "Sender PubKey JWK", "Recipient Fingerprint", "Created At", "Read At", "Delivered At", "Recipient PubKey JWK"
  ]);
  try {
    ensureSheetColumns(sh, 15);
    if (!String(sh.getRange(1, 14).getValue() || "").trim()) {
      sh.getRange(1, 14).setValue("Delivered At");
    }
    if (!String(sh.getRange(1, 15).getValue() || "").trim()) {
      sh.getRange(1, 15).setValue("Recipient PubKey JWK");
    }
  } catch (e) {}
  return sh;
}

function markIncomingChatDeliveredForUser(myKey, allSheets) {
  try {
    const myKeyLow = String(myKey || "").trim().toLowerCase();
    if (!myKeyLow) return 0;
    const sh = getSecureChatSheet(allSheets);
    if (!sh || sh.getLastRow() < 2) return 0;
    const startRow = Math.max(2, sh.getLastRow() - 180);
    const count = sh.getLastRow() - startRow + 1;
    const rows = sh.getRange(startRow, 1, count, 14).getValues();
    const nowIso = new Date().toISOString();
    let marked = 0;
    rows.forEach((r, idx) => {
      const rKey = String(r[5] || "").trim().toLowerCase();
      if (rKey !== myKeyLow) return;
      const deliveredAt = String(r[13] || "").trim();
      if (!deliveredAt) {
        sh.getRange(startRow + idx, 14).setValue(nowIso);
        marked++;
      }
    });
    return marked;
  } catch (e) {
    return 0;
  }
}

function getCommCallsSheet(allSheets) {
  const sh = getOrCreateSheet(SHEETS.COMM_CALLS, [
    "Call ID", "Caller Key", "Caller Name", "Caller Role", "Caller Flat",
    "Callee Key", "Callee Name", "Callee Role", "Status",
    "Offer SDP", "Answer SDP", "Caller ICE JSON", "Callee ICE JSON",
    "Created At", "Updated At", "Call Type", "Decline Message"
  ]);
  try {
    ensureSheetColumns(sh, 17);
    if (!String(sh.getRange(1, 16).getValue() || "").trim()) {
      sh.getRange(1, 16).setValue("Call Type");
    }
    if (!String(sh.getRange(1, 17).getValue() || "").trim()) {
      sh.getRange(1, 17).setValue("Decline Message");
    }
  } catch (e) {}
  return sh;
}

function readCommKeysMap(allSheets) {
  const cached = getCachedJson("COMM_KEYS_MAP_V12");
  if (cached && typeof cached === "object") return cached;
  const map = {};
  try {
    const sh = getCommKeysSheet(allSheets);
    if (!sh || sh.getLastRow() < 2) return map;
    const cols = Math.min(Math.max(sh.getLastColumn(), 10), 10);
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
    rows.forEach(r => {
      const uk = String(r[0] || "").trim().toLowerCase();
      if (!uk) return;
      map[uk] = {
        userKey: String(r[0] || "").trim(),
        publicKeyJwk: String(r[5] || "").trim(),
        fingerprint: String(r[6] || "").trim(),
        updatedAt: String(r[7] || "").trim(),
        encryptedPrivKey: String(r[8] || "").trim(),
        lastCallsViewedAt: String(r[9] || "").trim()
      };
    });
  } catch (e) {}
  setCachedJson("COMM_KEYS_MAP_V12", map, 60);
  return map;
}

function registerCommPublicKey(p, user) {
  const pubJwk = String(p.publicKeyJwk || "").trim();
  const fp = String(p.fingerprint || "").trim().slice(0, 64);
  const encPriv = String(p.encryptedPrivKey || "").trim();
  const forceRotate = Boolean(p.forceRotate);

  if (!pubJwk || pubJwk.length < 30 || pubJwk.length > 4000) {
    return { ok: false, error: "Invalid public key payload." };
  }
  if (encPriv && (!encPriv.startsWith("VAULT:v1:") || encPriv.length > 6000)) {
    return { ok: false, error: "Invalid encrypted key vault payload." };
  }

  const userKey = getUserCommKey(user);
  const roleKey = getCommRoleKey(user);
  const sh = getCommKeysSheet();
  const lastRow = sh.getLastRow();
  const rows = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, 9).getValues() : [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim().toLowerCase() === userKey.toLowerCase()) {
      const existingPub = String(rows[i][5] || "").trim();
      const existingFp = String(rows[i][6] || "").trim();
      const existingEncPriv = String(rows[i][8] || "").trim();
      // Multi-device guard: if an encrypted vault already exists on the server, keep it so other devices don't lose history!
      if (existingEncPriv && existingEncPriv.startsWith("VAULT:v1:") && existingPub && !forceRotate) {
        return {
          ok: true,
          alreadyExists: true,
          userKey,
          publicKeyJwk: existingPub,
          fingerprint: existingFp,
          encryptedPrivKey: existingEncPriv
        };
      }
      sh.getRange(i + 2, 2, 1, 8).setValues([[
        user.role, roleKey, safeCell(user.name), safeCell(user.flatNo || ""),
        pubJwk, fp, nowIso, encPriv || existingEncPriv
      ]]);
      clearPortalCache();
      return { ok: true, userKey, publicKeyJwk: pubJwk, fingerprint: fp, encryptedPrivKey: encPriv || existingEncPriv };
    }
  }
  sh.appendRow([
    userKey, user.role, roleKey, safeCell(user.name), safeCell(user.flatNo || ""),
    pubJwk, fp, nowIso, encPriv
  ]);
  clearPortalCache();
  return { ok: true, userKey, publicKeyJwk: pubJwk, fingerprint: fp, encryptedPrivKey: encPriv };
}

function buildCommDirectory(allSheets, permMap, currentUserKey, includeAllForAdmin) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const sheetMap = {};
  sheets.forEach(s => { sheetMap[s.getName().trim().toLowerCase()] = s; });
  const pm = permMap || getCommPermissionsMap();
  const keysMap = readCommKeysMap(sheets);

  const dir = [];
  const seen = new Set();
  const pushUser = (uKey, displayName, roleLabel, roleKey, flatNo, subtitle) => {
    const kLow = String(uKey || "").trim().toLowerCase();
    if (!kLow || seen.has(kLow)) return;
    seen.add(kLow);
    const acc = getCommAccessForUser(uKey, roleKey, pm);
    if (!includeAllForAdmin && !acc.canChat && !acc.canCall) return;
    const keyInfo = keysMap[kLow] || null;
    dir.push({
      userKey: uKey,
      displayName: String(displayName || "").trim(),
      roleLabel: String(roleLabel || roleKey).trim(),
      roleKey,
      flatNo: String(flatNo || "").trim(),
      subtitle: String(subtitle || "").trim(),
      canChat: acc.canChat,
      canCall: acc.canCall,
      canVideo: Boolean(acc.canVideo),
      mode: acc.mode,
      overrideMode: pm.userOverrides && pm.userOverrides[kLow] ? pm.userOverrides[kLow] : "INHERIT",
      publicKeyJwk: keyInfo ? keyInfo.publicKeyJwk : "",
      fingerprint: keyInfo ? keyInfo.fingerprint : "",
      e2eeReady: Boolean(keyInfo && keyInfo.publicKeyJwk),
      isSelf: kLow === String(currentUserKey || "").trim().toLowerCase()
    });
  };

  pushUser("Admin::Admin", "System Administrator", "Admin", "Admin", "ALL", "Society Administration");

  try {
    const posSh = sheetMap[SHEETS.POSITIONS.toLowerCase()];
    if (posSh && posSh.getLastRow() > 1) {
      readSheetFast(posSh, 10, false).rows.forEach(p => {
        const pos = String(p["Position"] || p["Designation"] || "").trim();
        const nm = String(p["Name"] || p["Member Name"] || "").trim();
        const svc = String(p["Service"] || "Committee").trim();
        const fNo = String(p["Flat No."] || p["Flat No"] || p["Flat"] || "").trim();
        if (!pos) return;
        const rk = /head/i.test(svc) ? "Head" : (/account/i.test(svc) || /treasurer/i.test(pos) ? "Account" : "Committee");
        pushUser(`Society::${pos}`, nm ? `${nm} (${pos})` : pos, pos, rk, fNo, fNo ? `Flat ${fNo} • ${svc}` : svc);
      });
    }
  } catch (e) {}

  try {
    const flatsSh = sheetMap[SHEETS.FLATS.toLowerCase()];
    if (flatsSh && flatsSh.getLastRow() > 1) {
      readSheetFast(flatsSh, 10, false).rows.forEach(f => {
        const fNo = String(f["Flat No."] || f["Flat No"] || f["Flat"] || "").trim();
        const owner = String(f["Owner Name"] || f["Member Name"] || f["Name"] || "").trim();
        if (!fNo) return;
        pushUser(`Member::${fNo}`, owner || `Flat ${fNo} Owner`, "Member (Owner)", "Member", fNo, `Flat ${fNo}`);
      });
    }
  } catch (e) {}

  try {
    const tSh = getTenantSheet(sheets);
    if (tSh && tSh.getLastRow() > 1) {
      readSheetFast(tSh, 15, false).rows.forEach(t => {
        const fNo = String(t["Flat No."] || t["Flat No"] || t["Flat"] || "").trim();
        const tName = String(t["Tenant Name"] || t["Tanent Name"] || t["Name"] || "").trim();
        const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
        if (!fNo || !tName || /vacated|removed|deleted|inactive/.test(st)) return;
        pushUser(`Tenant::${tName}::${fNo}`, tName, "Tenant", "Tenant", fNo, `Flat ${fNo} • Tenant`);
      });
    }
  } catch (e) {}

  try {
    readAllSecuritiesList(sheets).forEach(s => {
      if (String(s.status || "Active").trim().toLowerCase() !== "active") return;
      const uname = String(s.username || "").trim();
      const nm = String(s.name || uname).trim();
      if (!uname) return;
      pushUser(`Securities::${uname}`, nm, "Security Desk", "Securities", "", s.gate ? `${s.gate} (${s.shift || "Gate"})` : "Main Gate");
    });
  } catch (e) {}

  return dir;
}

function resolveCommRoleKeyFromUserKey(userKey, allSheets) {
  const parts = String(userKey || "").split("::");
  const prefix = String(parts[0] || "").trim().toLowerCase();
  if (prefix === "admin") return "Admin";
  if (prefix === "tenant") return "Tenant";
  if (prefix === "securities") return "Securities";
  if (prefix === "member") return "Member";
  if (prefix === "society") {
    const posTarget = String(parts[1] || "").trim().toLowerCase();
    try {
      const sh = findSheetCI(SHEETS.POSITIONS);
      if (sh && sh.getLastRow() > 1) {
        const match = readSheetFast(sh, 10, false).rows.find(p => String(p["Position"] || "").trim().toLowerCase() === posTarget);
        if (match) {
          const svc = String(match["Service"] || "").toLowerCase();
          if (svc.includes("head")) return "Head";
          if (svc.includes("account") || posTarget.includes("treasurer")) return "Account";
        }
      }
    } catch (e) {}
    return "Committee";
  }
  return "Member";
}

function dispatchDirectUserPush(targetUserKey, { type, title, body, sentBy, extraData }) {
  const devices = getActivePushDevices();
  const parts = String(targetUserKey || "").split("::");
  const prefix = String(parts[0] || "").trim().toLowerCase();
  const normFlat = s => String(s || "").replace(/^flat\s*/i, "").trim().toLowerCase();

  const matched = devices.filter(d => {
    const dRole = String(d.role || "").trim().toLowerCase();
    const dLogin = String(d.loginId || "").trim().toLowerCase();
    const dFlat = normFlat(d.flatNo);
    const dName = String(d.userName || "").trim().toLowerCase();

    if (prefix === "admin") return dRole === "admin";
    if (prefix === "society") {
      const pos = String(parts[1] || "").trim().toLowerCase();
      return dRole === "society" && dLogin === pos;
    }
    if (prefix === "member") {
      const fNo = normFlat(parts[1] || "");
      return dRole === "member" && (dFlat === fNo || normFlat(dLogin) === fNo);
    }
    if (prefix === "tenant") {
      const tName = String(parts[1] || "").trim().toLowerCase();
      const fNo = normFlat(parts[2] || "");
      const combined = `${tName}::${fNo}`;
      return dRole === "tenant" && (dLogin === combined || (dFlat === fNo && dName === tName));
    }
    if (prefix === "securities") {
      const u = String(parts[1] || "").trim().toLowerCase();
      return dRole === "securities" && dLogin === u;
    }
    return false;
  }).map(d => ({ token: d.token, platform: d.platform }));

  return sendFcmPushBatch(matched, title, body, Object.assign({
    type: type || "SECURE_CHAT",
    targetUserKey
  }, extraData || {}));
}

function makeThreadKey(keyA, keyB) {
  return [String(keyA || "").trim().toLowerCase(), String(keyB || "").trim().toLowerCase()].sort().join("<->");
}

function sendSecureChatMessage(p, user) {
  const pm = getCommPermissionsMap();
  const senderKeyCheck = getUserCommKey(user);
  const senderRoleKey = getCommRoleKey(user);
  const senderAccess = getCommAccessForUser(senderKeyCheck, senderRoleKey, pm);
  if (!senderAccess.canChat) {
    return { ok: false, error: "Secure Chat is currently disabled for your portal by Admin." };
  }

  const recipientKey = String(p.recipientKey || "").trim();
  const recipientName = String(p.recipientName || "").trim();
  const recipientRole = String(p.recipientRole || "").trim();
  const cipherPayload = String(p.cipherPayload || "").trim();
  const senderPubKeyJwk = String(p.senderPubKeyJwk || "").trim();
  const recipientFingerprint = String(p.recipientFingerprint || "").trim();

  if (!recipientKey || !cipherPayload) {
    return { ok: false, error: "Recipient and encrypted message payload are required." };
  }
  if (!cipherPayload.startsWith("E2EE:v1:")) {
    return { ok: false, error: "Only end-to-end encrypted (E2EE:v1) messages are accepted." };
  }
  if (cipherPayload.length > 48000) {
    return { ok: false, error: "Message is too long." };
  }

  const recipRoleKey = resolveCommRoleKeyFromUserKey(recipientKey);
  const recipAccess = getCommAccessForUser(recipientKey, recipRoleKey, pm);
  if (!recipAccess.canChat) {
    return { ok: false, error: "Recipient's portal does not have Secure Chat enabled by Admin." };
  }

  const senderKey = getUserCommKey(user);
  const threadKey = makeThreadKey(senderKey, recipientKey);
  const msgId = "MSG-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
  const nowIso = new Date().toISOString();

  const recipientPubKeyJwk = String(p.recipientPubKeyJwk || "").trim();
  getSecureChatSheet().appendRow([
    msgId, threadKey, senderKey, safeCell(user.name), safeCell(user.position || user.role),
    recipientKey, safeCell(recipientName), safeCell(recipientRole),
    cipherPayload, senderPubKeyJwk, recipientFingerprint, nowIso, "", "", recipientPubKeyJwk
  ]);

  const senderDisplay = user.role === "Member" || user.role === "Tenant"
    ? `${user.name} (Flat ${user.flatNo} • ${user.role})`
    : `${user.name} (${user.position || user.role})`;

  const pushStats = dispatchDirectUserPush(recipientKey, {
    type: "SECURE_CHAT",
    title: `🔒 Encrypted Message — ${senderDisplay}`,
    body: "You received an end-to-end encrypted message. Open Secure Call & Chat to decrypt.",
    sentBy: senderDisplay,
    extraData: {
      type: "SECURE_CHAT",
      msgId,
      threadKey,
      senderKey,
      senderName: senderDisplay
    }
  });

  return { ok: true, msgId, threadKey, createdAt: nowIso, pushSent: pushStats.sent };
}


function uploadSecureChatAttachment(p, user) {
  const pm = getCommPermissionsMap();
  const senderKey = getUserCommKey(user);
  const senderAccess = getCommAccessForUser(senderKey, getCommRoleKey(user), pm);
  if (!senderAccess.canChat) {
    return { ok: false, error: "Secure Chat is currently disabled for your portal by Admin." };
  }

  const recipientKey = String(p.recipientKey || "").trim();
  const recipAccess = getCommAccessForUser(recipientKey, resolveCommRoleKeyFromUserKey(recipientKey), pm);
  if (!recipientKey || !recipAccess.canChat) {
    return { ok: false, error: "Recipient does not have Secure Chat enabled by Admin." };
  }

  const encryptedBlob = String(p.encryptedBlob || "").trim();
  if (!encryptedBlob.startsWith("E2EE_BLOB:v1:")) {
    return { ok: false, error: "Only end-to-end encrypted (E2EE_BLOB:v1) chat attachments are accepted." };
  }
  if (encryptedBlob.length > 9 * 1024 * 1024) {
    return { ok: false, error: "Encrypted attachment exceeds maximum 6 MB file size limit." };
  }

  const kind = String(p.kind || "document").replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase();
  const brand = getSocietyBrandGAS();
  const folderName = `${brand.shortCode}_Secure_Chat_Media`;
  const it = DriveApp.getFoldersByName(folderName);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  const savedName = `ENC_${kind}_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}.enc`;
  const file = folder.createFile(Utilities.newBlob(encryptedBlob, "text/plain", savedName));

  return {
    ok: true,
    fileId: file.getId(),
    size: encryptedBlob.length
  };
}

function getSecureChatAttachment(p, user) {
  const pm = getCommPermissionsMap();
  const myKey = getUserCommKey(user);
  const myKeyLow = myKey.toLowerCase();
  const myAccess = getCommAccessForUser(myKey, getCommRoleKey(user), pm);
  if (!myAccess.canChat) {
    return { ok: false, error: "Secure Chat is disabled for your portal." };
  }

  const fileId = String(p.fileId || "").trim();
  const msgId = String(p.msgId || "").trim();
  if (!fileId || !msgId) {
    return { ok: false, error: "File ID and Message ID are required." };
  }

  const sh = getSecureChatSheet();
  let authorized = false;
  if (sh && sh.getLastRow() > 1) {
    const startRow = Math.max(2, sh.getLastRow() - 500);
    const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 6).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][0] || "").trim() === msgId) {
        const sKey = String(rows[i][2] || "").trim().toLowerCase();
        const rKey = String(rows[i][5] || "").trim().toLowerCase();
        if (sKey === myKeyLow || rKey === myKeyLow) authorized = true;
        break;
      }
    }
  }
  if (!authorized) {
    return { ok: false, error: "Access denied for this encrypted attachment." };
  }

  try {
    const file = DriveApp.getFileById(fileId);
    const content = file.getBlob().getDataAsString("UTF-8");
    if (!content || !content.startsWith("E2EE_BLOB:v1:")) {
      return { ok: false, error: "Encrypted media payload is corrupted." };
    }
    return { ok: true, encryptedBlob: content };
  } catch (e) {
    return { ok: false, error: "Attachment file could not be retrieved: " + e.message };
  }
}

function readRecentCallsForUser(myKey) {
  const out = [];
  try {
    const sh = getCommCallsSheet();
    if (!sh || sh.getLastRow() < 2) return out;
    const startRow = Math.max(2, sh.getLastRow() - 60);
    const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 16).getValues().reverse();
    const myKeyLow = String(myKey || "").trim().toLowerCase();
    for (let i = 0; i < rows.length && out.length < 35; i++) {
      const r = rows[i];
      const callerKey = String(r[1] || "").trim();
      const calleeKey = String(r[5] || "").trim();
      const isOutgoing = callerKey.toLowerCase() === myKeyLow;
      const isIncoming = calleeKey.toLowerCase() === myKeyLow;
      if (!isOutgoing && !isIncoming) continue;
      out.push({
        callId: String(r[0] || ""),
        direction: isOutgoing ? "outgoing" : "incoming",
        peerKey: isOutgoing ? calleeKey : callerKey,
        peerName: isOutgoing ? String(r[6] || "") : String(r[2] || ""),
        peerRole: isOutgoing ? String(r[7] || "") : String(r[3] || ""),
        status: (String(r[8] || "").trim() === "Ringing" && (Date.now() - (Date.parse(String(r[13] || "")) || 0)) > 90000) ? "Missed" : (String(r[8] || "").trim() === "Ended" && !String(r[10] || "").trim() ? "Missed" : String(r[8] || "Ended")),
        callType: String(r[15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice",
        createdAt: String(r[13] || ""),
        updatedAt: String(r[14] || "")
      });
    }
  } catch (e) {}
  return out;
}

function getSecureChatUpdates(p, user) {
  const pm = getCommPermissionsMap();
  const myKey = getUserCommKey(user);
  const myRoleKey = getCommRoleKey(user);
  const myAccess = getCommAccessForUser(myKey, myRoleKey, pm);
  const myKeyLow = myKey.toLowerCase();

  const peerKey = String((p && p.peerKey) || "").trim();
  const targetThread = peerKey ? makeThreadKey(myKey, peerKey) : "";
  const includeCalls = p && p.includeCalls !== undefined ? Boolean(p.includeCalls) : true;
  const includePeerKeys = p && p.includePeerKeys !== undefined ? Boolean(p.includePeerKeys) : false;

  const keysMapNow = readCommKeysMap(null);
  let peerPubKeys = null;
  if (includePeerKeys) {
    peerPubKeys = {};
    Object.keys(keysMapNow).forEach(k => {
      if (keysMapNow[k] && keysMapNow[k].publicKeyJwk) {
        peerPubKeys[k] = {
          publicKeyJwk: keysMapNow[k].publicKeyJwk,
          fingerprint: keysMapNow[k].fingerprint || ""
        };
      }
    });
  }

  const out = {
    ok: true,
    myCommKey: myKey,
    myCommAccess: myAccess,
    peerPubKeys,
    messages: [],
    unreadByPeer: {},
    lastMsgByPeer: {},
    callHistory: [],
    incomingCall: null,
    incomingGroupCall: null
  };

  let totalUnreadChats = 0;

  if (myAccess.canChat) {
    const sh = getSecureChatSheet();
    const lastRow = sh.getLastRow();
    if (lastRow > 1) {
      const startRow = Math.max(2, lastRow - 240);
      const count = lastRow - startRow + 1;
      const rows = sh.getRange(startRow, 1, count, 15).getValues();
      const rowsToMarkDelivered = [];
      const rowsToMarkRead = [];
      const nowIso = new Date().toISOString();

      rows.forEach((r, idx) => {
        const tKey = String(r[1] || "").trim().toLowerCase();
        const sKey = String(r[2] || "").trim();
        const rKey = String(r[5] || "").trim();
        const isIncoming = rKey.toLowerCase() === myKeyLow;
        const isMine = sKey.toLowerCase() === myKeyLow || isIncoming;
        if (!isMine) return;

        let readAt = String(r[12] || "").trim();
        let deliveredAt = String(r[13] || "").trim();

        if (isIncoming && !deliveredAt) {
          rowsToMarkDelivered.push(startRow + idx);
          deliveredAt = nowIso;
        }

        const isIncomingUnread = isIncoming && !readAt;
        const msgObj = {
          msgId: String(r[0] || ""),
          threadKey: String(r[1] || ""),
          senderKey: sKey,
          senderName: String(r[3] || ""),
          senderRole: String(r[4] || ""),
          recipientKey: rKey,
          cipherPayload: String(r[8] || ""),
          senderPubKeyJwk: String(r[9] || ""),
          recipientFingerprint: String(r[10] || ""),
          recipientPubKeyJwk: String(r[14] || ""),
          createdAt: String(r[11] || ""),
          deliveredAt: deliveredAt || readAt,
          readAt
        };

        const otherPeerLow = (isIncoming ? sKey : rKey).toLowerCase();
        out.lastMsgByPeer[otherPeerLow] = msgObj;

        if (targetThread && tKey === targetThread) {
          if (isIncomingUnread) {
            rowsToMarkRead.push(startRow + idx);
            msgObj.readAt = nowIso;
            msgObj.deliveredAt = msgObj.deliveredAt || nowIso;
          }
          out.messages.push(msgObj);
        } else if (isIncomingUnread) {
          out.unreadByPeer[otherPeerLow] = (out.unreadByPeer[otherPeerLow] || 0) + 1;
          totalUnreadChats++;
        }
      });

      if (rowsToMarkDelivered.length) {
        rowsToMarkDelivered.slice(-15).forEach(rn => sh.getRange(rn, 14).setValue(nowIso));
      }
      if (rowsToMarkRead.length) {
        rowsToMarkRead.slice(-15).forEach(rn => sh.getRange(rn, 13).setValue(nowIso));
      }
      if (out.messages.length > 80) out.messages = out.messages.slice(-80);
    }
  }

  let missedVoiceCalls = 0;
  let missedVideoCalls = 0;
  if (myAccess.canCall || myAccess.canVideo) {
    const myRec = keysMapNow[myKeyLow];
    const lastViewedMs = (myRec && myRec.lastCallsViewedAt) ? (Date.parse(myRec.lastCallsViewedAt) || 0) : 0;
    const nowMs = Date.now();
    try {
      const cSh = getCommCallsSheet();
      const cLast = cSh.getLastRow();
      if (cLast >= 2) {
        const cStart = Math.max(2, cLast - 45);
        const cRows = cSh.getRange(cStart, 1, cLast - cStart + 1, 16).getValues();
        for (let i = cRows.length - 1; i >= 0; i--) {
          const r = cRows[i];
          const callerKey = String(r[1] || "").trim();
          const calleeKey = String(r[5] || "").trim();
          const isOutgoing = callerKey.toLowerCase() === myKeyLow;
          const isIncoming = calleeKey.toLowerCase() === myKeyLow;
          if (!isOutgoing && !isIncoming) continue;

          const st = String(r[8] || "").trim();
          const hasAns = Boolean(String(r[10] || "").trim());
          const createdMs = Date.parse(String(r[13] || "")) || 0;
          const updatedMs = Date.parse(String(r[14] || r[13] || "")) || createdMs;
          const cType = String(r[15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";

          if (isIncoming && st === "Ringing" && (!createdMs || (nowMs - createdMs) <= 50000) && !out.incomingCall) {
            out.incomingCall = {
              callId: String(r[0] || ""),
              callerKey,
              callerName: String(r[2] || ""),
              callerRole: String(r[3] || ""),
              callerFlat: String(r[4] || ""),
              status: st,
              callType: cType,
              offerSdp: String(r[9] || ""),
              callerIce: safeParseJsonArray(r[11]),
              createdAt: String(r[13] || "")
            };
          } else if (isIncoming) {
            const isMissed = st === "Missed" || (st === "Ringing" && createdMs > 0 && (nowMs - createdMs) > 50000) || (st === "Ended" && !hasAns);
            if (isMissed && (!lastViewedMs || updatedMs > lastViewedMs)) {
              if (cType === "video") missedVideoCalls++;
              else missedVoiceCalls++;
            }
          }

          if (includeCalls && out.callHistory.length < 30) {
            const dispSt = (st === "Ringing" && createdMs > 0 && (nowMs - createdMs) > 50000) ? "Missed" : (st === "Ended" && !hasAns ? "Missed" : st);
            out.callHistory.push({
              callId: String(r[0] || ""),
              direction: isOutgoing ? "outgoing" : "incoming",
              peerKey: isOutgoing ? calleeKey : callerKey,
              peerName: isOutgoing ? String(r[6] || "") : String(r[2] || ""),
              peerRole: isOutgoing ? String(r[7] || "") : String(r[3] || ""),
              status: dispSt,
              callType: cType,
              createdAt: String(r[13] || ""),
              updatedAt: String(r[14] || "")
            });
          }
        }
      }
    } catch (e) {}

    out.incomingGroupCall = findActiveIncomingGroupCallForUser(myKey);
  }

  const totalMissed = missedVoiceCalls + missedVideoCalls;
  out.commBadges = {
    unreadChats: totalUnreadChats,
    missedVoiceCalls,
    missedVideoCalls,
    totalMissedCalls: totalMissed,
    total: totalUnreadChats + totalMissed
  };
  return out;
}

function findActiveIncomingCallForUser(myKey) {
  try {
    const sh = getCommCallsSheet();
    if (sh.getLastRow() < 2) return null;
    const startRow = Math.max(2, sh.getLastRow() - 25);
    const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 16).getValues();
    const myKeyLow = String(myKey || "").trim().toLowerCase();
    const nowMs = Date.now();

    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (String(r[5] || "").trim().toLowerCase() !== myKeyLow) continue;
      if (String(r[8] || "").trim() !== "Ringing") continue;
      const createdMs = Date.parse(String(r[13] || "")) || 0;
      if (createdMs && (nowMs - createdMs) > 50000) continue;
      return {
        callId: String(r[0] || ""),
        callerKey: String(r[1] || ""),
        callerName: String(r[2] || ""),
        callerRole: String(r[3] || ""),
        callerFlat: String(r[4] || ""),
        status: String(r[8] || ""),
        callType: String(r[15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice",
        offerSdp: String(r[9] || ""),
        callerIce: safeParseJsonArray(r[11]),
        createdAt: String(r[13] || "")
      };
    }
  } catch (e) {}
  return null;
}

function safeParseJsonArray(raw) {
  try {
    const v = JSON.parse(String(raw || "[]"));
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

function initiateVoiceCall(p, user) {
  const pm = getCommPermissionsMap();
  const callType = String(p.callType || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
  const isVideo = callType === "video";
  const callerAccess = getCommAccessForUser(getUserCommKey(user), getCommRoleKey(user), pm);

  if (isVideo && !callerAccess.canVideo) {
    return { ok: false, error: "Video Call is not enabled for your portal by Admin." };
  }
  if (!isVideo && !callerAccess.canCall) {
    return { ok: false, error: "Secure Voice Call is currently disabled for your portal by Admin." };
  }

  const calleeKey = String(p.calleeKey || "").trim();
  const calleeName = String(p.calleeName || "").trim();
  const calleeRole = String(p.calleeRole || "").trim();
  const offerSdp = String(p.offerSdp || "").trim();
  const callerIce = Array.isArray(p.callerIce) ? p.callerIce.slice(0, 30) : [];

  if (!calleeKey || !offerSdp) {
    return { ok: false, error: "Callee and WebRTC Offer SDP are required." };
  }

  const calleeRoleKey = resolveCommRoleKeyFromUserKey(calleeKey);
  const calleeAccess = getCommAccessForUser(calleeKey, calleeRoleKey, pm);
  if (isVideo && !calleeAccess.canVideo) {
    return { ok: false, error: "Recipient's portal does not have Video Call enabled by Admin." };
  }
  if (!isVideo && !calleeAccess.canCall) {
    return { ok: false, error: "Recipient's portal does not have Secure Voice Call enabled by Admin." };
  }

  const callerKey = getUserCommKey(user);
  const callerKeyLow = callerKey.toLowerCase();
  const calleeKeyLow = calleeKey.toLowerCase();
  const callSh = getCommCallsSheet();
  try {
    const cLast = callSh.getLastRow();
    if (cLast >= 2) {
      const cStart = Math.max(2, cLast - 15);
      const cRows = callSh.getRange(cStart, 1, cLast - cStart + 1, 15).getValues();
      const nowCleanupIso = new Date().toISOString();
      cRows.forEach((cr, idx) => {
        if (String(cr[8] || "").trim() !== "Ringing") return;
        const rkCaller = String(cr[1] || "").trim().toLowerCase();
        const rkCallee = String(cr[5] || "").trim().toLowerCase();
        const cMs = Date.parse(String(cr[13] || "")) || 0;
        if (rkCaller === callerKeyLow || (rkCallee === calleeKeyLow && cMs && (Date.now() - cMs) > 45000)) {
          callSh.getRange(cStart + idx, 9).setValue("Missed");
          callSh.getRange(cStart + idx, 15).setValue(nowCleanupIso);
        }
      });
    }
  } catch (e) {}

  const callId = (isVideo ? "VID-" : "CALL-") + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
  const nowIso = new Date().toISOString();

  callSh.appendRow([
    callId, callerKey, safeCell(user.name), safeCell(user.position || user.role), safeCell(user.flatNo || ""),
    calleeKey, safeCell(calleeName), safeCell(calleeRole), "Ringing",
    offerSdp, "", JSON.stringify(callerIce), "[]", nowIso, nowIso, callType
  ]);

  const callerLabel = (user.role === "Member" || user.role === "Tenant")
    ? `${user.name} (Flat ${user.flatNo} • ${user.role})`
    : `${user.name} (${user.position || user.role})`;

  const pushType = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";
  const pushStats = dispatchDirectUserPush(calleeKey, {
    type: pushType,
    title: isVideo ? `📹 Incoming Video Call — ${callerLabel}` : `📞 Incoming Secure Call — ${callerLabel}`,
    body: isVideo ? "Encrypted HD in-app video call (No SIM). Tap to Answer or Decline." : "Encrypted in-app voice call (No SIM). Tap to Answer or Decline.",
    sentBy: callerLabel,
    extraData: {
      type: pushType,
      callType,
      callId,
      callerKey,
      callerName: user.name,
      callerRole: user.position || user.role,
      callerFlat: user.flatNo || ""
    }
  });

  return {
    ok: true,
    callId,
    callType,
    status: "Ringing",
    devicesNotified: pushStats.sent,
    message: isVideo ? `Video calling ${calleeName || "recipient"}...` : `Ringing ${calleeName || "recipient"}...`
  };
}

function answerVoiceCall(p, user) {
  const pm = getCommPermissionsMap();
  const myAccess = getCommAccessForUser(getUserCommKey(user), getCommRoleKey(user), pm);
  if (!myAccess.canCall) return { ok: false, error: "Secure Voice Call is disabled for your portal." };

  const callId = String(p.callId || "").trim();
  const answerSdp = String(p.answerSdp || "").trim();
  const calleeIce = Array.isArray(p.calleeIce) ? p.calleeIce.slice(0, 30) : [];
  if (!callId || !answerSdp) return { ok: false, error: "Call ID and Answer SDP required." };

  const myKeyLow = getUserCommKey(user).toLowerCase();
  const sh = getCommCallsSheet();
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === callId) {
      if (String(rows[i][5] || "").trim().toLowerCase() !== myKeyLow) {
        return { ok: false, error: "You are not the recipient of this call." };
      }
      if (String(rows[i][8] || "").trim() !== "Ringing") {
        return { ok: false, error: "Call is already " + rows[i][8] + "." };
      }
      const rowCallType = String(rows[i][15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
      if (rowCallType === "video" && !myAccess.canVideo) {
        return { ok: false, error: "Video Call is not enabled for your portal by Admin." };
      }
      const nowIso = new Date().toISOString();
      sh.getRange(i + 1, 9).setValue("Answered");
      sh.getRange(i + 1, 11).setValue(answerSdp);
      sh.getRange(i + 1, 13).setValue(JSON.stringify(calleeIce));
      sh.getRange(i + 1, 15).setValue(nowIso);
      return {
        ok: true,
        callId,
        status: "Answered",
        callerIce: safeParseJsonArray(rows[i][11])
      };
    }
  }
  return { ok: false, error: "Call not found." };
}

function pushVoiceCallIce(p, user) {
  const callId = String(p.callId || "").trim();
  const candidates = Array.isArray(p.candidates) ? p.candidates.slice(0, 20) : [];
  if (!callId || !candidates.length) return { ok: true };

  const myKeyLow = getUserCommKey(user).toLowerCase();
  const sh = getCommCallsSheet();
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === callId) {
      const isCaller = String(rows[i][1] || "").trim().toLowerCase() === myKeyLow;
      const isCallee = String(rows[i][5] || "").trim().toLowerCase() === myKeyLow;
      if (!isCaller && !isCallee) return { ok: false, error: "Unauthorized call participant." };
      const col = isCaller ? 12 : 13;
      const existing = safeParseJsonArray(rows[i][col - 1]);
      const merged = existing.concat(candidates).slice(-40);
      sh.getRange(i + 1, col).setValue(JSON.stringify(merged));
      sh.getRange(i + 1, 15).setValue(new Date().toISOString());
      return { ok: true };
    }
  }
  return { ok: false, error: "Call not found." };
}

function endVoiceCall(p, user) {
  const callId = String(p.callId || "").trim();
  const nextStatus = String(p.status || "Ended").trim();
  const cleanStatus = ["Ended", "Rejected", "Missed"].includes(nextStatus) ? nextStatus : "Ended";
  if (!callId) return { ok: true };

  const myKeyLow = getUserCommKey(user).toLowerCase();
  const sh = getCommCallsSheet();
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === callId) {
      const isCaller = String(rows[i][1] || "").trim().toLowerCase() === myKeyLow;
      const isCallee = String(rows[i][5] || "").trim().toLowerCase() === myKeyLow;
      if (!isCaller && !isCallee) return { ok: false, error: "Unauthorized." };
      const curSt = String(rows[i][8] || "").trim();
      const hasAnswer = Boolean(String(rows[i][10] || "").trim());
      const finalStatus = (isCaller && cleanStatus === "Ended" && curSt === "Ringing" && !hasAnswer)
        ? "Missed"
        : cleanStatus;
      const declineMsg = String(p.declineMessage || "").trim().slice(0, 240);
      sh.getRange(i + 1, 9).setValue(finalStatus);
      sh.getRange(i + 1, 15).setValue(new Date().toISOString());
      if (declineMsg) {
        sh.getRange(i + 1, 17).setValue(safeCell(declineMsg));
      }
      return { ok: true, status: finalStatus, declineMessage: declineMsg };
    }
  }
  return { ok: true };
}

function pollVoiceCallSignal(p, user) {
  const callId = String((p && p.callId) || "").trim();
  const myKey = getUserCommKey(user);
  const myKeyLow = myKey.toLowerCase();

  if (!callId) {
    const pm = getCommPermissionsMap();
    const myAcc = getCommAccessForUser(myKey, getCommRoleKey(user), pm);
    if (myAcc.canChat) markIncomingChatDeliveredForUser(myKey);
    return {
      ok: true,
      myCommKey: myKey,
      myCommAccess: myAcc,
      commBadges: getCommBadgeCountsForUser(myKey, myAcc, null),
      incomingCall: myAcc.canCall ? findActiveIncomingCallForUser(myKey) : null,
      incomingGroupCall: myAcc.canCall ? findActiveIncomingGroupCallForUser(myKey) : null
    };
  }

  const sh = getCommCallsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Call not found." };
  const startRow = Math.max(2, sh.getLastRow() - 35);
  const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 17).getValues();
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (String(r[0] || "").trim() === callId) {
      const isCaller = String(r[1] || "").trim().toLowerCase() === myKeyLow;
      const isCallee = String(r[5] || "").trim().toLowerCase() === myKeyLow;
      if (!isCaller && !isCallee) return { ok: false, error: "Unauthorized." };
      return {
        ok: true,
        call: {
          callId: String(r[0] || ""),
          callerKey: String(r[1] || ""),
          callerName: String(r[2] || ""),
          callerRole: String(r[3] || ""),
          callerFlat: String(r[4] || ""),
          calleeKey: String(r[5] || ""),
          calleeName: String(r[6] || ""),
          calleeRole: String(r[7] || ""),
          status: String(r[8] || ""),
          callType: String(r[15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice",
          declineMessage: String(r[16] || "").trim(),
          offerSdp: String(r[9] || ""),
          answerSdp: String(r[10] || ""),
          callerIce: safeParseJsonArray(r[11]),
          calleeIce: safeParseJsonArray(r[12]),
          createdAt: String(r[13] || ""),
          updatedAt: String(r[14] || "")
        }
      };
    }
  }
  return { ok: false, error: "Call not found." };
}


/* ==================== GROUP VIDEO CALL & AUDIO CONFERENCE SIGNALING (WEBRTC MESH) ==================== */

function getGroupRoomsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.GROUP_ROOMS, [
    "Room ID", "Call Type", "Host Key", "Host Name", "Participants JSON",
    "Status", "Created At", "Updated At"
  ]);
}

function getGroupSignalsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.GROUP_SIGNALS, [
    "Signal ID", "Room ID", "From Key", "To Key", "Kind", "Payload", "Created At"
  ]);
}

function safeParseJsonObj(raw, fallback) {
  try {
    const v = JSON.parse(String(raw || ""));
    return v !== null && v !== undefined ? v : fallback;
  } catch (e) {
    return fallback;
  }
}


function getCommBadgeCountsForUser(myKey, myAccess, allSheets) {
  const out = { unreadChats: 0, missedVoiceCalls: 0, missedVideoCalls: 0, totalMissedCalls: 0, total: 0 };
  if (!myKey || !myAccess || (!myAccess.canChat && !myAccess.canCall && !myAccess.canVideo)) return out;
  const myKeyLow = String(myKey || "").trim().toLowerCase();
  const nowMs = Date.now();

  // 1. Unread incoming chat messages
  if (myAccess.canChat) {
    try {
      const sh = getSecureChatSheet(allSheets);
      if (sh && sh.getLastRow() > 1) {
        const startRow = Math.max(2, sh.getLastRow() - 320);
        const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 13).getValues();
        rows.forEach(r => {
          if (String(r[5] || "").trim().toLowerCase() === myKeyLow && !String(r[12] || "").trim()) {
            out.unreadChats++;
          }
        });
      }
    } catch (e) {}
  }

  // 2. Unseen missed 1-to-1 & group voice/video calls
  if (myAccess.canCall || myAccess.canVideo) {
    let lastViewedMs = 0;
    try {
      const kMap = readCommKeysMap(allSheets);
      const rec = kMap[myKeyLow];
      if (rec && rec.lastCallsViewedAt) {
        lastViewedMs = Date.parse(rec.lastCallsViewedAt) || 0;
      }
    } catch (e) {}

    // 2a. 1-to-1 missed calls
    try {
      const cSh = getCommCallsSheet(allSheets);
      if (cSh && cSh.getLastRow() > 1) {
        const startRow = Math.max(2, cSh.getLastRow() - 80);
        const rows = cSh.getRange(startRow, 1, cSh.getLastRow() - startRow + 1, 16).getValues();
        rows.forEach(r => {
          if (String(r[5] || "").trim().toLowerCase() !== myKeyLow) return;
          const st = String(r[8] || "").trim();
          const hasAnswer = Boolean(String(r[10] || "").trim());
          const createdMs = Date.parse(String(r[13] || "")) || 0;
          const updatedMs = Date.parse(String(r[14] || r[13] || "")) || createdMs;
          const isStaleRing = st === "Ringing" && createdMs > 0 && (nowMs - createdMs) > 90000;
          const isMissed = st === "Missed" || isStaleRing || (st === "Ended" && !hasAnswer);
          if (!isMissed) return;
          if (lastViewedMs > 0 && updatedMs > 0 && updatedMs <= lastViewedMs) return;
          const cType = String(r[15] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
          if (cType === "video") out.missedVideoCalls++;
          else out.missedVoiceCalls++;
        });
      }
    } catch (e) {}

    // 2b. Group / conference missed calls
    try {
      const gSh = getGroupRoomsSheet(allSheets);
      if (gSh && gSh.getLastRow() > 1) {
        const startRow = Math.max(2, gSh.getLastRow() - 35);
        const rows = gSh.getRange(startRow, 1, gSh.getLastRow() - startRow + 1, 8).getValues();
        rows.forEach(r => {
          const roomStatus = String(r[5] || "").trim();
          const cType = String(r[1] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
          const parts = safeParseJsonObj(r[4], []);
          if (!Array.isArray(parts)) return;
          const me = parts.find(pt => String(pt.userKey || "").trim().toLowerCase() === myKeyLow);
          if (!me || me.status !== "Ringing") return;
          const invMs = Date.parse(String(me.invitedAt || r[6] || "")) || 0;
          const isMissedGroup = roomStatus === "Ended" || (invMs > 0 && (nowMs - invMs) > 95000);
          if (!isMissedGroup) return;
          if (lastViewedMs > 0 && invMs > 0 && invMs <= lastViewedMs) return;
          if (cType === "video") out.missedVideoCalls++;
          else out.missedVoiceCalls++;
        });
      }
    } catch (e) {}
  }

  out.totalMissedCalls = out.missedVoiceCalls + out.missedVideoCalls;
  out.total = out.unreadChats + out.totalMissedCalls;
  return out;
}

function markCommCallsSeen(p, user) {
  const myKey = getUserCommKey(user);
  const myKeyLow = myKey.toLowerCase();
  const roleKey = getCommRoleKey(user);
  const nowIso = new Date().toISOString();
  const sh = getCommKeysSheet();
  const lastRow = sh.getLastRow();
  const rows = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, 10).getValues() : [];

  let found = false;
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim().toLowerCase() === myKeyLow) {
      sh.getRange(i + 2, 10).setValue(nowIso);
      found = true;
      break;
    }
  }
  if (!found) {
    sh.appendRow([myKey, user.role, roleKey, safeCell(user.name), safeCell(user.flatNo || ""), "", "", nowIso, "", nowIso]);
  }
  clearPortalCache();
  const myAcc = getCommAccessForUser(myKey, roleKey, getCommPermissionsMap());
  return { ok: true, lastCallsViewedAt: nowIso, commBadges: getCommBadgeCountsForUser(myKey, myAcc, null) };
}

function findActiveIncomingGroupCallForUser(myKey) {
  try {
    const sh = getGroupRoomsSheet();
    if (!sh || sh.getLastRow() < 2) return null;
    const startRow = Math.max(2, sh.getLastRow() - 20);
    const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 8).getValues();
    const myKeyLow = String(myKey || "").trim().toLowerCase();
    const nowMs = Date.now();

    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (String(r[5] || "").trim() !== "Active") continue;
      const updatedMs = Date.parse(String(r[7] || r[6] || "")) || 0;
      if (updatedMs && (nowMs - updatedMs) > 120000) continue;
      const parts = safeParseJsonObj(r[4], []);
      if (!Array.isArray(parts)) continue;
      const me = parts.find(pt => String(pt.userKey || "").trim().toLowerCase() === myKeyLow);
      if (!me || me.status !== "Ringing") continue;
      const invMs = Date.parse(String(me.invitedAt || r[6] || "")) || 0;
      if (invMs && (nowMs - invMs) > 95000) continue;
      return {
        isGroup: true,
        roomId: String(r[0] || ""),
        callType: String(r[1] || "voice").trim().toLowerCase() === "video" ? "video" : "voice",
        hostKey: String(r[2] || ""),
        hostName: String(r[3] || "Society Host"),
        participants: parts,
        createdAt: String(r[6] || "")
      };
    }
  } catch (e) {}
  return null;
}

function createGroupCallRoom(p, user) {
  const pm = getCommPermissionsMap();
  const callType = String(p.callType || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
  const isVideo = callType === "video";
  const hostKey = getUserCommKey(user);
  const hostAcc = getCommAccessForUser(hostKey, getCommRoleKey(user), pm);

  if (isVideo && !hostAcc.canVideo) {
    return { ok: false, error: "Group Video Call is not enabled for your portal by Admin." };
  }
  if (!isVideo && !hostAcc.canCall) {
    return { ok: false, error: "Audio Conference Call is not enabled for your portal by Admin." };
  }

  const rawInvitees = Array.isArray(p.invitees) ? p.invitees : [];
  const nowIso = new Date().toISOString();
  const participants = [{
    userKey: hostKey,
    name: String(user.name || "Host"),
    role: String(user.position || user.role || ""),
    flatNo: String(user.flatNo || ""),
    status: "Joined",
    invitedAt: nowIso,
    updatedAt: nowIso
  }];

  const seen = new Set([hostKey.toLowerCase()]);
  const validInvitees = [];

  rawInvitees.forEach(inv => {
    if (participants.length >= 6) return;
    const uk = String(inv.userKey || "").trim();
    const kLow = uk.toLowerCase();
    if (!uk || seen.has(kLow)) return;
    const rKey = resolveCommRoleKeyFromUserKey(uk);
    const acc = getCommAccessForUser(uk, rKey, pm);
    if (isVideo && !acc.canVideo) return;
    if (!isVideo && !acc.canCall) return;
    seen.add(kLow);
    const entry = {
      userKey: uk,
      name: String(inv.name || inv.displayName || "Member").trim(),
      role: String(inv.role || inv.roleLabel || rKey).trim(),
      flatNo: String(inv.flatNo || "").trim(),
      status: "Ringing",
      invitedAt: nowIso,
      updatedAt: nowIso
    };
    participants.push(entry);
    validInvitees.push(entry);
  });

  if (!validInvitees.length) {
    return { ok: false, error: isVideo ? "Select at least one authorized participant with Video Call permission." : "Select at least one authorized participant with Call permission." };
  }

  const roomId = (isVideo ? "GVID-" : "GCONF-") + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
  getGroupRoomsSheet().appendRow([
    roomId, callType, hostKey, safeCell(user.name), JSON.stringify(participants),
    "Active", nowIso, nowIso
  ]);

  const hostLabel = (user.role === "Member" || user.role === "Tenant")
    ? `${user.name} (Flat ${user.flatNo})`
    : `${user.name} (${user.position || user.role})`;
  const pushType = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";

  validInvitees.forEach(inv => {
    try {
      dispatchDirectUserPush(inv.userKey, {
        type: pushType,
        title: isVideo ? `📹 Group Video Call — ${hostLabel}` : `📞 Audio Conference — ${hostLabel}`,
        body: `${participants.length} participants invited (Encrypted, No SIM). Tap to Join.`,
        sentBy: hostLabel,
        extraData: {
          type: pushType,
          callType,
          isGroup: "true",
          roomId,
          callId: roomId,
          callerKey: hostKey,
          callerName: user.name
        }
      });
    } catch (e) {}
  });

  return {
    ok: true,
    room: {
      roomId,
      callType,
      hostKey,
      hostName: user.name,
      participants,
      status: "Active",
      createdAt: nowIso
    }
  };
}

function inviteToGroupCall(p, user) {
  const roomId = String(p.roomId || "").trim();
  const rawInvitees = Array.isArray(p.invitees) ? p.invitees : [];
  if (!roomId || !rawInvitees.length) return { ok: false, error: "Room ID and participants required." };

  const myKeyLow = getUserCommKey(user).toLowerCase();
  const pm = getCommPermissionsMap();
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(8000);
    const sh = getGroupRoomsSheet();
    const lastRow = sh.getLastRow();
    if (lastRow < 2) return { ok: false, error: "Conference room not found." };
    const startRow = Math.max(2, lastRow - 30);
    const rows = sh.getRange(startRow, 1, lastRow - startRow + 1, 8).getValues();

    for (let i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][0] || "").trim() !== roomId) continue;
      if (String(rows[i][5] || "").trim() !== "Active") return { ok: false, error: "Conference has already ended." };
      const callType = String(rows[i][1] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
      const isVideo = callType === "video";
      const parts = safeParseJsonObj(rows[i][4], []);
      if (!parts.some(pt => String(pt.userKey || "").toLowerCase() === myKeyLow)) {
        return { ok: false, error: "Only active participants can add members." };
      }

      const nowIso = new Date().toISOString();
      const added = [];
      rawInvitees.forEach(inv => {
        const uk = String(inv.userKey || "").trim();
        const kLow = uk.toLowerCase();
        if (!uk) return;
        const activeCount = parts.filter(x => x.status === "Joined" || x.status === "Ringing").length;
        if (activeCount >= 6) return;
        const rKey = resolveCommRoleKeyFromUserKey(uk);
        const acc = getCommAccessForUser(uk, rKey, pm);
        if (isVideo && !acc.canVideo) return;
        if (!isVideo && !acc.canCall) return;

        const existing = parts.find(x => String(x.userKey || "").toLowerCase() === kLow);
        if (existing) {
          if (existing.status === "Left" || existing.status === "Declined") {
            existing.status = "Ringing";
            existing.invitedAt = nowIso;
            existing.updatedAt = nowIso;
            added.push(existing);
          }
          return;
        }
        const entry = {
          userKey: uk,
          name: String(inv.name || inv.displayName || "Member").trim(),
          role: String(inv.role || inv.roleLabel || rKey).trim(),
          flatNo: String(inv.flatNo || "").trim(),
          status: "Ringing",
          invitedAt: nowIso,
          updatedAt: nowIso
        };
        parts.push(entry);
        added.push(entry);
      });

      if (!added.length) return { ok: false, error: "No new eligible participants added (max 6 per conference)." };
      sh.getRange(startRow + i, 5).setValue(JSON.stringify(parts));
      sh.getRange(startRow + i, 8).setValue(nowIso);

      const pushType = isVideo ? "INCOMING_VIDEO_CALL" : "INCOMING_VOICE_CALL";
      added.forEach(inv => {
        try {
          dispatchDirectUserPush(inv.userKey, {
            type: pushType,
            title: isVideo ? `📹 Added to Group Video Call — ${user.name}` : `📞 Added to Audio Conference — ${user.name}`,
            body: `Tap to join the encrypted society ${isVideo ? "video" : "audio"} conference.`,
            sentBy: user.name,
            extraData: { type: pushType, callType, isGroup: "true", roomId, callId: roomId, callerName: user.name }
          });
        } catch (e) {}
      });

      return { ok: true, addedCount: added.length, participants: parts };
    }
    return { ok: false, error: "Conference room not found." };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function respondGroupCall(p, user) {
  const roomId = String(p.roomId || "").trim();
  const nextStatusRaw = String(p.status || "Joined").trim();
  const nextStatus = ["Joined", "Declined", "Left"].includes(nextStatusRaw) ? nextStatusRaw : "Joined";
  if (!roomId) return { ok: false, error: "Room ID required." };

  const myKey = getUserCommKey(user);
  const myKeyLow = myKey.toLowerCase();
  const pm = getCommPermissionsMap();
  const myAcc = getCommAccessForUser(myKey, getCommRoleKey(user), pm);

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(8000);
    const sh = getGroupRoomsSheet();
    const lastRow = sh.getLastRow();
    if (lastRow < 2) return { ok: false, error: "Room not found." };
    const startRow = Math.max(2, lastRow - 30);
    const rows = sh.getRange(startRow, 1, lastRow - startRow + 1, 8).getValues();

    for (let i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][0] || "").trim() !== roomId) continue;
      const callType = String(rows[i][1] || "voice").trim().toLowerCase() === "video" ? "video" : "voice";
      if (nextStatus === "Joined") {
        if (callType === "video" && !myAcc.canVideo) return { ok: false, error: "Video Call not enabled for your portal." };
        if (callType !== "video" && !myAcc.canCall) return { ok: false, error: "Voice Call not enabled for your portal." };
      }

      const parts = safeParseJsonObj(rows[i][4], []);
      const nowIso = new Date().toISOString();
      const me = parts.find(pt => String(pt.userKey || "").toLowerCase() === myKeyLow);
      if (!me) return { ok: false, error: "You are not invited to this room." };
      me.status = nextStatus;
      me.updatedAt = nowIso;

      const joinedCnt = parts.filter(x => x.status === "Joined").length;
      const ringingCnt = parts.filter(x => x.status === "Ringing").length;
      const roomStatus = (joinedCnt === 0 && ringingCnt === 0) || (nextStatus === "Left" && joinedCnt <= 0)
        ? "Ended"
        : String(rows[i][5] || "Active");

      sh.getRange(startRow + i, 5).setValue(JSON.stringify(parts));
      sh.getRange(startRow + i, 6).setValue(roomStatus);
      sh.getRange(startRow + i, 8).setValue(nowIso);

      return {
        ok: true,
        room: {
          roomId,
          callType,
          hostKey: String(rows[i][2] || ""),
          hostName: String(rows[i][3] || ""),
          participants: parts,
          status: roomStatus,
          createdAt: String(rows[i][6] || "")
        }
      };
    }
    return { ok: false, error: "Room not found." };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function pushGroupCallSignal(p, user) {
  const roomId = String(p.roomId || "").trim();
  const toKey = String(p.toKey || "").trim();
  const kind = String(p.kind || "").trim().toLowerCase();
  const payload = String(p.payload || "").trim();
  if (!roomId || !toKey || !["offer", "answer", "ice"].includes(kind) || !payload) {
    return { ok: false, error: "Invalid group signal parameters." };
  }
  const fromKey = getUserCommKey(user);
  const sigId = Date.now() + "-" + Math.floor(Math.random() * 9000 + 1000);
  const nowIso = new Date().toISOString();
  getGroupSignalsSheet().appendRow([sigId, roomId, fromKey, toKey, kind, payload, nowIso]);
  return { ok: true, signalId: sigId };
}

function pollGroupCallRoom(p, user) {
  const roomId = String((p && p.roomId) || "").trim();
  const seenIds = Array.isArray(p && p.seenIds) ? new Set(p.seenIds.map(String)) : new Set();
  if (!roomId) return { ok: false, error: "Room ID required." };

  const myKeyLow = getUserCommKey(user).toLowerCase();
  const sh = getGroupRoomsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Room not found." };
  const startRow = Math.max(2, sh.getLastRow() - 30);
  const rows = sh.getRange(startRow, 1, sh.getLastRow() - startRow + 1, 8).getValues();

  let roomObj = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || "").trim() === roomId) {
      roomObj = {
        roomId,
        callType: String(rows[i][1] || "voice").trim().toLowerCase() === "video" ? "video" : "voice",
        hostKey: String(rows[i][2] || ""),
        hostName: String(rows[i][3] || ""),
        participants: safeParseJsonObj(rows[i][4], []),
        status: String(rows[i][5] || "Active"),
        createdAt: String(rows[i][6] || ""),
        updatedAt: String(rows[i][7] || "")
      };
      break;
    }
  }
  if (!roomObj) return { ok: false, error: "Room not found." };

  const signals = [];
  const sigSh = getGroupSignalsSheet();
  if (sigSh && sigSh.getLastRow() > 1) {
    const sStart = Math.max(2, sigSh.getLastRow() - 160);
    const sRows = sigSh.getRange(sStart, 1, sigSh.getLastRow() - sStart + 1, 7).getValues();
    sRows.forEach(sr => {
      if (String(sr[1] || "").trim() !== roomId) return;
      if (String(sr[3] || "").trim().toLowerCase() !== myKeyLow) return;
      const sid = String(sr[0] || "").trim();
      if (seenIds.has(sid)) return;
      signals.push({
        signalId: sid,
        fromKey: String(sr[2] || "").trim(),
        toKey: String(sr[3] || "").trim(),
        kind: String(sr[4] || "").trim(),
        payload: String(sr[5] || ""),
        createdAt: String(sr[6] || "")
      });
    });
  }

  return { ok: true, room: roomObj, signals };
}


/* ==================== SOCIETY ELECTION PORTAL MODULE (ONLINE & ONLINE+OFFLINE, 3-STAGE AUTO NOTIFS, CANDITATES FOLDER) ==================== */

const DEFAULT_ELECTION_CONFIG = {
  enabled: false,
  cycleId: "EL-2026-1",
  title: "Managing Committee Election",
  description: "Cast your confidential ballot for the Managing Committee positions.",
  mode: "ONLINE", // "ONLINE" | "ONLINE_OFFLINE"
  allowTenantsVote: false,
  showLiveResults: true,
  startIso: "",
  endIso: "",
  finalReminderMinutes: 15,
  offlineExcludedFlats: [],
  notifStartSent: false,
  notifMidSent: false,
  notifFinalSent: false,
  updatedBy: "",
  updatedAt: ""
};

function getElectionCandidatesSheet(allSheets) {
  return getOrCreateSheet(SHEETS.ELECTION_CANDIDATES, [
    "Candidate ID", "Post", "Name", "Flat No.", "Photo File", "Photo URL",
    "Slogan", "Offline Votes", "Order", "Status", "Added By", "Created At"
  ]);
}

function getElectionVotesSheet(allSheets) {
  return getOrCreateSheet(SHEETS.ELECTION_VOTES, [
    "Vote ID", "Election Cycle", "Voter Key", "Voter Role", "Flat No.",
    "Voter Name", "Choices JSON", "Cast At"
  ]);
}

function getElectionConfigMap(settingsMap) {
  const s = settingsMap || getSettingsMap();
  let parsed = null;
  try {
    if (s.electionConfigJson) parsed = JSON.parse(String(s.electionConfigJson));
  } catch (e) {}
  const cfg = Object.assign({}, DEFAULT_ELECTION_CONFIG, parsed || {});
  cfg.enabled = Boolean(cfg.enabled);
  cfg.mode = String(cfg.mode || "ONLINE").toUpperCase() === "ONLINE_OFFLINE" ? "ONLINE_OFFLINE" : "ONLINE";
  cfg.allowTenantsVote = Boolean(cfg.allowTenantsVote);
  cfg.showLiveResults = cfg.showLiveResults !== undefined ? Boolean(cfg.showLiveResults) : true;
  cfg.finalReminderMinutes = Math.max(2, Math.min(180, Number(cfg.finalReminderMinutes || 15)));
  cfg.offlineExcludedFlats = Array.isArray(cfg.offlineExcludedFlats)
    ? [...new Set(cfg.offlineExcludedFlats.map(f => String(f || "").trim()).filter(Boolean))]
    : [];
  cfg.notifStartSent = Boolean(cfg.notifStartSent);
  cfg.notifMidSent = Boolean(cfg.notifMidSent);
  cfg.notifFinalSent = Boolean(cfg.notifFinalSent);
  if (!cfg.cycleId) cfg.cycleId = "EL-2026-1";
  return cfg;
}

function saveElectionConfigObj(cfg) {
  saveSettingsKeys({ electionConfigJson: JSON.stringify(cfg) });
  clearPortalCache();
}

function computeElectionPhase(cfg, nowMs) {
  const now = nowMs || Date.now();
  if (!cfg || !cfg.enabled) return "DISABLED";
  const startMs = cfg.startIso ? (Date.parse(cfg.startIso) || 0) : 0;
  const endMs = cfg.endIso ? (Date.parse(cfg.endIso) || 0) : 0;
  if (startMs > 0 && now < startMs) return "SCHEDULED";
  if (endMs > 0 && now >= endMs) return "ENDED";
  return "LIVE";
}

function getOrFindCandidatesDriveFolder() {
  const names = ["Candidate", "Canditates", "Candidates"];
  for (let i = 0; i < names.length; i++) {
    const it = DriveApp.getFoldersByName(names[i]);
    if (it.hasNext()) return it.next();
  }
  return DriveApp.createFolder("Canditates");
}

function listCandidateFolderPhotos(p, user) {
  requireRole(user, ["Admin"]);
  try {
    const folder = getOrFindCandidatesDriveFolder();
    const files = folder.getFiles();
    const photos = [];
    while (files.hasNext() && photos.length < 100) {
      const f = files.next();
      const mime = String(f.getMimeType() || "").toLowerCase();
      const nm = String(f.getName() || "").trim();
      if (!mime.startsWith("image/") && !/\.(jpg|jpeg|png|webp|gif)$/i.test(nm)) continue;
      try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      const fid = f.getId();
      photos.push({
        fileId: fid,
        name: nm,
        thumbUrl: `https://drive.google.com/thumbnail?id=${fid}&sz=w600`,
        viewUrl: f.getUrl()
      });
    }
    photos.sort((a, b) => a.name.localeCompare(b.name));
    return { ok: true, folderName: folder.getName(), photos };
  } catch (e) {
    return { ok: false, error: "Could not read Canditates folder: " + e.message, photos: [] };
  }
}

function uploadCandidatePhotoToCanditatesFolder(photoObj, candName) {
  if (!photoObj || !photoObj.base64) return { fileName: "", url: "" };
  const rawB64 = String(photoObj.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 5 * 1024 * 1024) {
    throw new Error("Candidate photo must be under 5 MB.");
  }
  const origName = String(photoObj.fileName || `${candName || "Candidate"}.jpg`).replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(photoObj.mimeType || "image/jpeg");
  const folder = getOrFindCandidatesDriveFolder();
  const savedName = `${Date.now()}_${origName}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, savedName));
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  const fid = file.getId();
  return {
    fileName: origName,
    url: `https://drive.google.com/thumbnail?id=${fid}&sz=w600`
  };
}

function readElectionCandidatesList(allSheets) {
  const sh = getElectionCandidatesSheet(allSheets);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
  const list = [];
  rows.forEach((r, idx) => {
    const id = String(r[0] || "").trim();
    const post = String(r[1] || "").trim();
    const name = String(r[2] || "").trim();
    if (!id || !post || !name) return;
    if (String(r[9] || "Active").trim().toLowerCase() === "deleted") return;
    list.push({
      candidateId: id,
      post,
      name,
      flatNo: String(r[3] || "").trim(),
      photoFile: String(r[4] || "").trim(),
      photoUrl: String(r[5] || "").trim(),
      slogan: String(r[6] || "").trim(),
      offlineVotes: Math.max(0, Number(r[7] || 0)),
      order: Number(r[8] || (idx + 1)),
      status: String(r[9] || "Active").trim(),
      addedBy: String(r[10] || "").trim(),
      createdAt: String(r[11] || "").trim()
    });
  });
  list.sort((a, b) => (a.order - b.order) || a.post.localeCompare(b.post) || a.name.localeCompare(b.name));
  return list;
}

function getElectionVoterKey(user) {
  const r = String(user.role || "").trim();
  const f = String(user.flatNo || "").trim().toUpperCase();
  if (r === "Member") return `MEMBER::${f}`;
  if (r === "Tenant") return `TENANT::${f}::${String(user.name || user.loginId || "").trim().toUpperCase()}`;
  return `${r.toUpperCase()}::${String(user.loginId || user.name || "").trim().toUpperCase()}`;
}

function buildElectionStatePayload(user, allSheets, settingsMap) {
  const cfg = getElectionConfigMap(settingsMap);
  const nowMs = Date.now();
  const phase = computeElectionPhase(cfg, nowMs);

  // Trigger automated 3-stage notifications opportunistically if due!
  if (cfg.enabled && phase === "LIVE") {
    try { checkAndSendElectionNotifications(null, null, cfg); } catch (e) {}
  }

  const isAdmin = user.role === "Admin";
  const isMember = user.role === "Member";
  const isTenant = user.role === "Tenant";
  const canAccessPage = isAdmin || (cfg.enabled && (isMember || (isTenant && cfg.allowTenantsVote)));
  const isEligibleVoter = cfg.enabled && (isMember || (isTenant && cfg.allowTenantsVote));

  if (!canAccessPage) {
    return {
      enabled: cfg.enabled,
      canAccessPage: false,
      isEligibleVoter: false,
      phase,
      title: cfg.title
    };
  }

  const candidates = readElectionCandidatesList(allSheets);
  const voteSh = getElectionVotesSheet(allSheets);
  const rawVotes = (voteSh && voteSh.getLastRow() > 1)
    ? voteSh.getRange(2, 1, voteSh.getLastRow() - 1, 8).getValues()
    : [];

  const cycleVotes = rawVotes.filter(r => String(r[1] || "").trim() === cfg.cycleId);
  const myVoterKey = getElectionVoterKey(user);
  const myFlatNorm = String(user.flatNo || "").trim().toUpperCase();
  const excludedSet = new Set((cfg.offlineExcludedFlats || []).map(f => String(f || "").trim().toUpperCase()));

  let hasVotedOnline = false;
  let myVoteTime = "";
  const onlineCountByCand = {};
  const votedAudit = [];

  cycleVotes.forEach(r => {
    const vKey = String(r[2] || "").trim().toUpperCase();
    const vRole = String(r[3] || "").trim();
    const vFlat = String(r[4] || "").trim().toUpperCase();
    const vName = String(r[5] || "").trim();
    const castAt = String(r[7] || "").trim();

    if (vKey === myVoterKey.toUpperCase() || (isMember && vRole === "Member" && vFlat === myFlatNorm)) {
      hasVotedOnline = true;
      myVoteTime = castAt;
    }
    votedAudit.push({
      voterRole: vRole,
      flatNo: vFlat,
      voterName: vName,
      mode: "Online",
      castAt
    });

    const choices = safeParseJsonObj(r[6], {});
    Object.values(choices || {}).forEach(cid => {
      const k = String(cid || "").trim();
      if (k) onlineCountByCand[k] = (onlineCountByCand[k] || 0) + 1;
    });
  });

  const isOfflineExcluded = cfg.mode === "ONLINE_OFFLINE" && isMember && myFlatNorm && excludedSet.has(myFlatNorm);
  const canCastVoteNow = isEligibleVoter && phase === "LIVE" && !hasVotedOnline && !isOfflineExcluded;

  // Build full confidential Voter Participation Lists (Voted Online / Voted Offline / Not Yet Voted)
  const eligibleRoster = [];
  const flatNameByNorm = {};
  try {
    const flatsSh = findSheetCI(SHEETS.FLATS);
    if (flatsSh && flatsSh.getLastRow() > 1) {
      readSheetFast(flatsSh, 10, false).rows.forEach(f => {
        const fNo = String(f["Flat No."] || "").trim();
        const oName = String(f["Owner Name"] || "").trim() || ("Flat " + fNo);
        if (!fNo) return;
        const fUp = fNo.toUpperCase();
        flatNameByNorm[fUp] = oName;
        eligibleRoster.push({ flatNo: fNo, flatUp: fUp, name: oName, role: "Member", key: `MEMBER::${fUp}` });
      });
    }
    if (cfg.allowTenantsVote) {
      const tSh = getTenantSheet(allSheets);
      if (tSh && tSh.getLastRow() > 1) {
        readSheetFast(tSh, 15, false).rows.forEach(t => {
          const fNo = String(t["Flat No."] || "").trim();
          const tName = String(t["Tenant Name"] || "").trim();
          const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
          if (!fNo || !tName || /vacated|removed|deleted|inactive/.test(st)) return;
          const fUp = fNo.toUpperCase();
          eligibleRoster.push({
            flatNo: fNo,
            flatUp: fUp,
            name: `${tName} (Tenant)`,
            rawName: tName,
            role: "Tenant",
            key: `TENANT::${fUp}::${tName.toUpperCase()}`
          });
        });
      }
    }
  } catch (e) {}

  const onlineVoterKeySet = new Set();
  const onlineMemberFlatSet = new Set();
  const onlineTimeByKey = {};
  cycleVotes.forEach(r => {
    const vKey = String(r[2] || "").trim().toUpperCase();
    const vRole = String(r[3] || "").trim();
    const vFlat = String(r[4] || "").trim().toUpperCase();
    const castAt = String(r[7] || "").trim();
    if (vKey) {
      onlineVoterKeySet.add(vKey);
      onlineTimeByKey[vKey] = castAt;
    }
    if (vRole === "Member" && vFlat) {
      onlineMemberFlatSet.add(vFlat);
      onlineTimeByKey[`MEMBER::${vFlat}`] = castAt;
    }
  });

  const votedOnlineList = [];
  const votedOfflineList = [];
  const notYetVotedList = [];
  const rosterFlatSeen = new Set();

  eligibleRoster.forEach(item => {
    rosterFlatSeen.add(item.key);
    const isOnline = onlineVoterKeySet.has(item.key) || (item.role === "Member" && onlineMemberFlatSet.has(item.flatUp));
    const isOffline = !isOnline && cfg.mode === "ONLINE_OFFLINE" && item.role === "Member" && excludedSet.has(item.flatUp);
    if (isOnline) {
      votedOnlineList.push({ flatNo: item.flatNo, name: item.name, role: item.role, castAt: onlineTimeByKey[item.key] || "" });
    } else if (isOffline) {
      votedOfflineList.push({ flatNo: item.flatNo, name: item.name, role: item.role });
    } else {
      notYetVotedList.push({ flatNo: item.flatNo, name: item.name, role: item.role });
    }
  });

  // Include any offline-excluded flat that wasn't matched in FLAT Details (edge safety)
  if (cfg.mode === "ONLINE_OFFLINE") {
    excludedSet.forEach(fUp => {
      if (!onlineMemberFlatSet.has(fUp) && !rosterFlatSeen.has(`MEMBER::${fUp}`)) {
        votedOfflineList.push({ flatNo: fUp, name: flatNameByNorm[fUp] || `Flat ${fUp}`, role: "Member" });
      }
    });
  }

  const cmpFlatNatural = (a, b) => String(a.flatNo || "").localeCompare(String(b.flatNo || ""), undefined, { numeric: true, sensitivity: "base" });
  votedOnlineList.sort(cmpFlatNatural);
  votedOfflineList.sort(cmpFlatNatural);
  notYetVotedList.sort(cmpFlatNatural);

  const totalEligibleVoters = eligibleRoster.length;

  // Group candidates by Post & compute tallies + winners
  const postOrder = [];
  const byPost = {};
  candidates.forEach(c => {
    if (!byPost[c.post]) {
      byPost[c.post] = [];
      postOrder.push(c.post);
    }
    const onlineVotes = Number(onlineCountByCand[c.candidateId] || 0);
    const offlineVotes = cfg.mode === "ONLINE_OFFLINE" ? Number(c.offlineVotes || 0) : 0;
    const totalVotes = onlineVotes + offlineVotes;
    byPost[c.post].push(Object.assign({}, c, { onlineVotes, offlineVotes, totalVotes }));
  });

  const showTally = isAdmin || phase === "ENDED" || cfg.showLiveResults;
  const posts = postOrder.map(postName => {
    const list = byPost[postName] || [];
    const postTotalVotes = list.reduce((s, c) => s + c.totalVotes, 0);
    const sortedForWin = list.slice().sort((a, b) => b.totalVotes - a.totalVotes);
    const topVotes = sortedForWin.length ? sortedForWin[0].totalVotes : 0;
    const runnerUpVotes = sortedForWin.length > 1 ? sortedForWin[1].totalVotes : 0;
    const winners = topVotes > 0 ? sortedForWin.filter(c => c.totalVotes === topVotes) : [];

    return {
      post: postName,
      totalVotes: showTally ? postTotalVotes : 0,
      isTie: winners.length > 1,
      margin: topVotes - runnerUpVotes,
      winners: (phase === "ENDED" || isAdmin) ? winners : [],
      candidates: list.map(c => ({
        candidateId: c.candidateId,
        post: c.post,
        name: c.name,
        flatNo: c.flatNo,
        photoFile: c.photoFile,
        photoUrl: c.photoUrl,
        slogan: c.slogan,
        order: c.order,
        onlineVotes: showTally ? c.onlineVotes : 0,
        offlineVotes: showTally ? c.offlineVotes : 0,
        totalVotes: showTally ? c.totalVotes : 0,
        pct: (showTally && postTotalVotes > 0) ? Math.round((c.totalVotes / postTotalVotes) * 1000) / 10 : 0
      }))
    };
  });

  const offlineBallotCount = votedOfflineList.length;
  const totalOnlineBallots = votedOnlineList.length || cycleVotes.length;
  const totalVotedCount = totalOnlineBallots + offlineBallotCount;
  const pendingCount = notYetVotedList.length;

  return {
    enabled: cfg.enabled,
    canAccessPage: true,
    isEligibleVoter,
    canCastVoteNow,
    hasVotedOnline,
    myVoteTime,
    isOfflineExcluded,
    phase,
    serverNowIso: new Date(nowMs).toISOString(),
    config: cfg,
    posts,
    candidates: isAdmin ? candidates : [],
    turnout: {
      totalEligibleVoters,
      onlineBallots: totalOnlineBallots,
      offlineBallots: offlineBallotCount,
      pendingVoters: pendingCount,
      totalBallots: totalVotedCount,
      turnoutPct: totalEligibleVoters > 0 ? Math.min(100, Math.round((totalVotedCount / totalEligibleVoters) * 100)) : 0
    },
    voterStatus: {
      totalFlats: totalEligibleVoters,
      votedTotal: totalVotedCount,
      votedOnlineCount: totalOnlineBallots,
      votedOfflineCount: offlineBallotCount,
      notYetVotedCount: pendingCount,
      votedOnline: votedOnlineList,
      votedOffline: votedOfflineList,
      notYetVoted: notYetVotedList
    },
    voterAudit: isAdmin ? votedAudit : []
  };
}

function getElectionState(p, user) {
  return {
    ok: true,
    election: buildElectionStatePayload(user, null, null)
  };
}

function ensureElectionScheduleTrigger(shouldEnable) {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    const existing = triggers.filter(t => t.getHandlerFunction() === "checkElectionNotificationsTrigger");
    if (!shouldEnable) {
      existing.forEach(t => ScriptApp.deleteTrigger(t));
      return "Trigger removed";
    }
    if (!existing.length) {
      ScriptApp.newTrigger("checkElectionNotificationsTrigger")
        .timeBased()
        .everyMinutes(5)
        .create();
      return "5-min auto-trigger active";
    }
    return "5-min auto-trigger already active";
  } catch (e) {
    return "Manual/live check mode (" + e.message + ")";
  }
}

function checkElectionNotificationsTrigger() {
  checkAndSendElectionNotifications(null, null, null);
}

function checkAndSendElectionNotifications(forceStage, user, preloadedCfg) {
  const cfg = preloadedCfg ? Object.assign({}, preloadedCfg) : getElectionConfigMap();
  if (!cfg.enabled) return { ok: true, sent: [] };

  const nowMs = Date.now();
  const startMs = cfg.startIso ? (Date.parse(cfg.startIso) || 0) : 0;
  const endMs = cfg.endIso ? (Date.parse(cfg.endIso) || 0) : 0;
  const scope = cfg.allowTenantsVote ? "election_members_tenants" : "election_members";
  const sender = user ? `${user.name} (Election Admin)` : "Society Election Commission";
  const sentStages = [];
  let changed = false;

  const fireStage = (stageKey, title, body) => {
    const pushRes = dispatchPortalNotification({
      type: "ELECTION",
      title,
      body,
      targetScope: scope,
      flatNo: "ALL",
      sentBy: sender,
      extraData: { type: "ELECTION", stage: stageKey, cycleId: cfg.cycleId }
    });
    sentStages.push({ stage: stageKey, summary: pushRes.summary });
  };

  // Stage 1: Election Started
  const startDue = forceStage === "START" || (!cfg.notifStartSent && (!startMs || nowMs >= startMs) && (!endMs || nowMs < endMs));
  if (startDue) {
    cfg.notifStartSent = true;
    changed = true;
    fireStage(
      "START",
      `🗳️ Election Started: ${cfg.title}`,
      `Voting is now LIVE! Open the Society Election tab to cast your confidential vote.${cfg.endIso ? " Closes: " + String(cfg.endIso).replace("T", " ").slice(0, 16) : ""}`
    );
  }

  // Stage 2: Mid-Time Reminder
  const hasWindow = startMs > 0 && endMs > startMs;
  const midMs = hasWindow ? Math.round(startMs + (endMs - startMs) / 2) : 0;
  const midDue = forceStage === "MID" || (!cfg.notifMidSent && hasWindow && nowMs >= midMs && nowMs < endMs);
  if (midDue) {
    cfg.notifMidSent = true;
    changed = true;
    fireStage(
      "MID",
      `⏰ Mid-Time Election Reminder: ${cfg.title}`,
      `Halfway through voting time! If you haven't voted yet, open the Society Election page and cast your vote now.`
    );
  }

  // Stage 3: Final Minutes Reminder
  const remMin = Number(cfg.finalReminderMinutes || 15);
  const finalMs = endMs > 0 ? (endMs - remMin * 60 * 1000) : 0;
  const finalDue = forceStage === "FINAL" || (!cfg.notifFinalSent && finalMs > 0 && nowMs >= finalMs && nowMs < endMs);
  if (finalDue) {
    cfg.notifFinalSent = true;
    changed = true;
    const minsLeft = endMs > nowMs ? Math.max(1, Math.round((endMs - nowMs) / 60000)) : remMin;
    fireStage(
      "FINAL",
      `🚨 Final ${minsLeft} Min to Vote: ${cfg.title}`,
      `Election voting closes in ~${minsLeft} minute(s)! Cast your vote now before the ballot locks automatically.`
    );
  }

  if (changed) {
    saveElectionConfigObj(cfg);
  }
  return { ok: true, sent: sentStages, config: cfg };
}

function saveElectionConfig(p, user) {
  requireRole(user, ["Admin"]);
  const existing = getElectionConfigMap();
  const nextCycle = Boolean(p.startNewCycle) ? ("EL-" + Date.now()) : (String(p.cycleId || existing.cycleId || "EL-2026-1").trim());
  const resetNotifs = Boolean(p.resetNotifs) || Boolean(p.startNewCycle) || (String(p.startIso || "") !== String(existing.startIso || "")) || (String(p.endIso || "") !== String(existing.endIso || ""));

  const excludedRaw = Array.isArray(p.offlineExcludedFlats)
    ? p.offlineExcludedFlats
    : String(p.offlineExcludedFlats || "").split(/[,\n;]+/);

  const cfg = {
    enabled: Boolean(p.enabled),
    cycleId: nextCycle,
    title: String(p.title || "Managing Committee Election").trim(),
    description: String(p.description || "").trim(),
    mode: String(p.mode || "ONLINE").toUpperCase() === "ONLINE_OFFLINE" ? "ONLINE_OFFLINE" : "ONLINE",
    allowTenantsVote: Boolean(p.allowTenantsVote),
    showLiveResults: p.showLiveResults !== undefined ? Boolean(p.showLiveResults) : true,
    startIso: String(p.startIso || "").trim(),
    endIso: String(p.endIso || "").trim(),
    finalReminderMinutes: Math.max(2, Math.min(180, Number(p.finalReminderMinutes || 15))),
    offlineExcludedFlats: [...new Set(excludedRaw.map(f => String(f || "").trim()).filter(Boolean))],
    notifStartSent: resetNotifs ? false : Boolean(existing.notifStartSent),
    notifMidSent: resetNotifs ? false : Boolean(existing.notifMidSent),
    notifFinalSent: resetNotifs ? false : Boolean(existing.notifFinalSent),
    updatedBy: user.name,
    updatedAt: new Date().toISOString()
  };

  if (cfg.startIso && cfg.endIso && Date.parse(cfg.endIso) <= Date.parse(cfg.startIso)) {
    return { ok: false, error: "Election End Date & Time must be strictly after Start Date & Time." };
  }

  saveElectionConfigObj(cfg);
  const trigNote = ensureElectionScheduleTrigger(cfg.enabled);

  // Immediately check Stage 1 notification if election is enabled & already LIVE
  let notifRes = { sent: [] };
  if (cfg.enabled) {
    notifRes = checkAndSendElectionNotifications(null, user, cfg);
  }

  logAudit(user.name, "Admin", "ELECTION_CONFIG_SAVED", `Enabled=${cfg.enabled} | Mode=${cfg.mode} | Tenants=${cfg.allowTenantsVote} | ${cfg.startIso} -> ${cfg.endIso}`);
  return {
    ok: true,
    election: buildElectionStatePayload(user, null, null),
    message: `Election settings saved! (${trigNote}${notifRes.sent.length ? " • Start Notification sent to eligible voters" : ""})`
  };
}

function saveElectionCandidate(p, user) {
  requireRole(user, ["Admin"]);
  const post = String(p.post || "").trim();
  const name = String(p.name || "").trim();
  const flatNo = String(p.flatNo || "").trim();
  const slogan = String(p.slogan || "").trim();
  let photoFile = String(p.photoFile || "").trim();
  let photoUrl = String(p.photoUrl || "").trim();
  const offlineVotes = Math.max(0, Math.floor(Number(p.offlineVotes || 0)));

  if (!post || !name) return { ok: false, error: "Post and Candidate Name are required." };

  if (p.photoUpload && p.photoUpload.base64) {
    const up = uploadCandidatePhotoToCanditatesFolder(p.photoUpload, name);
    photoFile = up.fileName;
    photoUrl = up.url;
  }

  const sh = getElectionCandidatesSheet();
  const candId = String(p.candidateId || "").trim() || ("CAND-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100));
  const nowIso = new Date().toISOString();

  if (p.candidateId && sh.getLastRow() > 1) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || "").trim() === candId) {
        sh.getRange(i + 2, 2, 1, 8).setValues([[
          safeCell(post), safeCell(name), safeCell(flatNo),
          safeCell(photoFile || rows[i][4]), safeCell(photoUrl || rows[i][5]),
          safeCell(slogan), offlineVotes, Number(rows[i][8] || (i + 1))
        ]]);
        clearPortalCache();
        return { ok: true, candidateId: candId, election: buildElectionStatePayload(user, null, null), message: `Candidate "${name}" updated!` };
      }
    }
  }

  const order = sh.getLastRow();
  sh.appendRow([
    candId, safeCell(post), safeCell(name), safeCell(flatNo),
    safeCell(photoFile), safeCell(photoUrl), safeCell(slogan),
    offlineVotes, order, "Active", safeCell(user.name), nowIso
  ]);
  clearPortalCache();
  logAudit(user.name, "Admin", "ELECTION_CANDIDATE_ADDED", `${post}: ${name} (Flat ${flatNo})`);
  return {
    ok: true,
    candidateId: candId,
    election: buildElectionStatePayload(user, null, null),
    message: `Nomination added: ${name} for ${post}!`
  };
}

function deleteElectionCandidate(p, user) {
  requireRole(user, ["Admin"]);
  const candId = String(p.candidateId || "").trim();
  if (!candId) return { ok: false, error: "Candidate ID required." };
  const sh = getElectionCandidatesSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Candidate not found." };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === candId) {
      sh.deleteRow(i + 2);
      clearPortalCache();
      return { ok: true, election: buildElectionStatePayload(user, null, null), message: "Candidate nomination removed." };
    }
  }
  return { ok: false, error: "Candidate not found." };
}

function saveElectionOfflineData(p, user) {
  requireRole(user, ["Admin"]);
  const cfg = getElectionConfigMap();
  const excludedRaw = Array.isArray(p.offlineExcludedFlats)
    ? p.offlineExcludedFlats
    : String(p.offlineExcludedFlats || "").split(/[,\n;]+/);
  cfg.offlineExcludedFlats = [...new Set(excludedRaw.map(f => String(f || "").trim()).filter(Boolean))];
  cfg.updatedBy = user.name;
  cfg.updatedAt = new Date().toISOString();
  saveElectionConfigObj(cfg);

  const offlineMap = (p && p.offlineVotesByCandidate && typeof p.offlineVotesByCandidate === "object")
    ? p.offlineVotesByCandidate
    : {};
  const sh = getElectionCandidatesSheet();
  if (sh.getLastRow() > 1) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) {
      const cid = String(rows[i][0] || "").trim();
      if (cid && offlineMap[cid] !== undefined) {
        sh.getRange(i + 2, 8).setValue(Math.max(0, Math.floor(Number(offlineMap[cid] || 0))));
      }
    }
  }
  clearPortalCache();
  logAudit(user.name, "Admin", "ELECTION_OFFLINE_UPDATED", `Excluded Flats: ${cfg.offlineExcludedFlats.length}`);
  return {
    ok: true,
    election: buildElectionStatePayload(user, null, null),
    message: "Offline votes & paper-ballot flat exclusions saved!"
  };
}

function castElectionVote(p, user) {
  const cfg = getElectionConfigMap();
  if (!cfg.enabled) return { ok: false, error: "Society Election is currently not active." };
  const phase = computeElectionPhase(cfg, Date.now());
  if (phase === "SCHEDULED") return { ok: false, error: "Voting has not started yet." };
  if (phase === "ENDED") return { ok: false, error: "Time is up! Voting has closed." };

  const isMember = user.role === "Member";
  const isTenant = user.role === "Tenant";
  if (!isMember && !(isTenant && cfg.allowTenantsVote)) {
    return { ok: false, error: "Your portal is not authorized to cast a vote in this election." };
  }

  const choices = (p && p.choices && typeof p.choices === "object") ? p.choices : {};
  const candidates = readElectionCandidatesList(null);
  const validByPost = {};
  candidates.forEach(c => {
    if (!validByPost[c.post]) validByPost[c.post] = new Set();
    validByPost[c.post].add(c.candidateId);
  });

  const posts = Object.keys(validByPost);
  if (!posts.length) return { ok: false, error: "No candidates nominated for this election yet." };

  const cleanChoices = {};
  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const picked = String(choices[post] || "").trim();
    if (!picked || !validByPost[post].has(picked)) {
      return { ok: false, error: `Please select a candidate for "${post}".` };
    }
    cleanChoices[post] = picked;
  }

  const myFlatNorm = String(user.flatNo || "").trim().toUpperCase();
  if (cfg.mode === "ONLINE_OFFLINE" && isMember && myFlatNorm) {
    const excludedSet = new Set((cfg.offlineExcludedFlats || []).map(f => String(f || "").trim().toUpperCase()));
    if (excludedSet.has(myFlatNorm)) {
      return { ok: false, error: `Flat ${myFlatNorm} is already marked as Voted Offline (Paper Ballot).` };
    }
  }

  const myVoterKey = getElectionVoterKey(user);
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = getElectionVotesSheet();
    if (sh.getLastRow() > 1) {
      const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
      const already = rows.some(r => {
        if (String(r[1] || "").trim() !== cfg.cycleId) return false;
        const rk = String(r[2] || "").trim().toUpperCase();
        const rr = String(r[3] || "").trim();
        const rf = String(r[4] || "").trim().toUpperCase();
        return rk === myVoterKey.toUpperCase() || (isMember && rr === "Member" && rf === myFlatNorm);
      });
      if (already) return { ok: false, error: "Your vote has already been cast for this election." };
    }

    const voteId = "VOTE-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
    const nowIso = new Date().toISOString();
    sh.appendRow([
      voteId, cfg.cycleId, myVoterKey, user.role, safeCell(myFlatNorm),
      safeCell(user.name), JSON.stringify(cleanChoices), nowIso
    ]);
    clearPortalCache();
    return {
      ok: true,
      voteId,
      election: buildElectionStatePayload(user, null, null),
      message: "✅ Your confidential vote has been cast successfully!"
    };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function sendElectionReminderManual(p, user) {
  requireRole(user, ["Admin"]);
  const stage = String(p.stage || "").trim().toUpperCase();
  if (!["START", "MID", "FINAL"].includes(stage)) {
    return { ok: false, error: "Invalid notification stage." };
  }
  const res = checkAndSendElectionNotifications(stage, user, null);
  const sum = res.sent && res.sent.length ? res.sent[0].summary : "Notification dispatched";
  return {
    ok: true,
    election: buildElectionStatePayload(user, null, null),
    message: `Election ${stage} notification sent! (${sum})`
  };
}


/* ==================== ADMIN PHOTO MANAGER (LOGO, COMMITTEE MEMBERS & CANDIDATES) ==================== */

function stripLeadingApostrophe(val) {
  const s = String(val || "").trim();
  return s.startsWith("'") ? s.slice(1) : s;
}

function getOrFindCommitteePhotosFolder() {
  const brand = getSocietyBrandGAS();
  const names = [`${brand.shortCode}_Committee_Photos`, "Committee_Photos"];
  for (let i = 0; i < names.length; i++) {
    const it = DriveApp.getFoldersByName(names[i]);
    if (it.hasNext()) return it.next();
  }
  return DriveApp.createFolder(names[0]);
}

function deleteCmsMedia(p, user) {
  requireRole(user, ["Admin"]);
  const kind = String(p.kind || "").trim().toLowerCase();
  if (!["logo", "header", "footer"].includes(kind)) {
    return { ok: false, error: "Invalid media type. Choose logo, header, or footer." };
  }
  const updates = {};
  if (kind === "logo") {
    updates.logoDataUrl = "";
  } else if (kind === "header") {
    updates.headerImageDataUrl = "";
    updates.headerImageDeleted = "true";
  } else if (kind === "footer") {
    updates.footerImageDataUrl = "";
    updates.footerImageDeleted = "true";
  }
  saveSettingsKeys(updates);
  clearPortalCache();
  logAudit(user.name, "Admin", "DELETE_CMS_MEDIA", `Deleted ${kind} image`);
  return { ok: true, kind, message: `${kind.toUpperCase()} image deleted successfully!` };
}

function uploadCommitteeMemberPhoto(p, user) {
  requireRole(user, ["Admin"]);
  const rowIndex = Number(p.rowIndex || 0);
  const position = String(p.position || "").trim();
  const memberName = String(p.memberName || "CommitteeMember").trim();
  const photo = p.photo;
  if (!photo || !photo.base64) return { ok: false, error: "Photo file is required." };

  const rawB64 = String(photo.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 5 * 1024 * 1024) return { ok: false, error: "Photo exceeds 5 MB limit." };

  const sh = findSheetCI(SHEETS.POSITIONS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Society Positions sheet is empty." };

  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());
  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxPos = hLow.indexOf("position");
  const idxPhotoUrl = ensureCol(x => x === "photo url" || x === "photourl", "Photo URL");
  const idxPhotoId = ensureCol(x => x === "photo file id" || x === "photofileid", "Photo File ID");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) targetRow = rowIndex;
  if (targetRow === -1 && position && idxPos > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxPos] || "").trim().toLowerCase() === position.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Committee member row not found." };

  const oldFileId = idxPhotoId < rows[targetRow - 1].length ? String(rows[targetRow - 1][idxPhotoId] || "").trim() : "";
  if (oldFileId) {
    try { DriveApp.getFileById(oldFileId).setTrashed(true); } catch (e) {}
  }

  const origName = String(photo.fileName || `${memberName}.jpg`).replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(photo.mimeType || "image/jpeg");
  const folder = getOrFindCommitteePhotosFolder();
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, `${Date.now()}_${origName}`));
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  const fid = file.getId();
  const thumbUrl = `https://drive.google.com/thumbnail?id=${fid}&sz=w600`;

  sh.getRange(targetRow, idxPhotoUrl + 1).setValue(thumbUrl);
  sh.getRange(targetRow, idxPhotoId + 1).setValue(fid);
  clearPortalCache();
  logAudit(user.name, "Admin", "COMMITTEE_PHOTO_UPLOADED", `${position} (${memberName})`);
  return { ok: true, photoUrl: thumbUrl, photoFileId: fid, message: `Photo updated for ${memberName}!` };
}

function deleteCommitteeMemberPhoto(p, user) {
  requireRole(user, ["Admin"]);
  const rowIndex = Number(p.rowIndex || 0);
  const position = String(p.position || "").trim();
  const sh = findSheetCI(SHEETS.POSITIONS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Society Positions sheet is empty." };

  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());
  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxPos = hLow.indexOf("position");
  const idxPhotoUrl = ensureCol(x => x === "photo url" || x === "photourl", "Photo URL");
  const idxPhotoId = ensureCol(x => x === "photo file id" || x === "photofileid", "Photo File ID");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) targetRow = rowIndex;
  if (targetRow === -1 && position && idxPos > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxPos] || "").trim().toLowerCase() === position.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Committee member row not found." };

  const oldFileId = idxPhotoId < rows[targetRow - 1].length ? String(rows[targetRow - 1][idxPhotoId] || "").trim() : "";
  if (oldFileId) {
    try { DriveApp.getFileById(oldFileId).setTrashed(true); } catch (e) {}
  }

  sh.getRange(targetRow, idxPhotoUrl + 1).setValue("NONE");
  sh.getRange(targetRow, idxPhotoId + 1).setValue("");
  clearPortalCache();
  logAudit(user.name, "Admin", "COMMITTEE_PHOTO_DELETED", `${position || "Row " + targetRow}`);
  return { ok: true, message: "Committee member photo deleted successfully!" };
}

function uploadCandidateLibraryPhoto(p, user) {
  requireRole(user, ["Admin"]);
  const photo = p.photo;
  if (!photo || !photo.base64) return { ok: false, error: "Photo file is required." };
  const label = String(p.labelName || photo.fileName || "Candidate").trim();
  const up = uploadCandidatePhotoToCanditatesFolder(photo, label);
  logAudit(user.name, "Admin", "CANDIDATE_LIBRARY_PHOTO_UPLOADED", up.fileName);
  const lib = listCandidateFolderPhotos({}, user);
  return {
    ok: true,
    uploaded: up,
    photos: lib.photos || [],
    folderName: lib.folderName || "Canditates",
    message: `Uploaded "${up.fileName}" to Canditates photo library!`
  };
}

function deleteCandidateLibraryPhoto(p, user) {
  requireRole(user, ["Admin"]);
  const fileId = String(p.fileId || "").trim();
  if (!fileId) return { ok: false, error: "File ID is required." };
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
  } catch (e) {
    return { ok: false, error: "Could not delete photo: " + e.message };
  }
  try {
    const sh = getElectionCandidatesSheet();
    if (sh && sh.getLastRow() > 1) {
      const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
      rows.forEach((r, idx) => {
        if (String(r[5] || "").includes(fileId)) {
          sh.getRange(idx + 2, 5, 1, 2).setValues([["", ""]]);
        }
      });
    }
  } catch (e) {}
  clearPortalCache();
  logAudit(user.name, "Admin", "CANDIDATE_LIBRARY_PHOTO_DELETED", fileId);
  const lib = listCandidateFolderPhotos({}, user);
  return {
    ok: true,
    photos: lib.photos || [],
    election: buildElectionStatePayload(user, null, null),
    message: "Candidate photo deleted from Canditates library!"
  };
}

function updateCandidatePhoto(p, user) {
  requireRole(user, ["Admin"]);
  const candId = String(p.candidateId || "").trim();
  if (!candId) return { ok: false, error: "Candidate ID required." };
  const sh = getElectionCandidatesSheet();
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Candidate not found." };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();

  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() !== candId) continue;
    if (Boolean(p.deleteOnly)) {
      const oldUrl = String(rows[i][5] || "");
      const m = oldUrl.match(/id=([a-zA-Z0-9_-]+)/);
      if (m && m[1]) { try { DriveApp.getFileById(m[1]).setTrashed(true); } catch (e) {} }
      sh.getRange(i + 2, 5, 1, 2).setValues([["", ""]]);
      clearPortalCache();
      return { ok: true, election: buildElectionStatePayload(user, null, null), message: "Candidate photo deleted!" };
    }
    let photoFile = String(p.photoFile || "").trim();
    let photoUrl = String(p.photoUrl || "").trim();
    if (p.photoUpload && p.photoUpload.base64) {
      const up = uploadCandidatePhotoToCanditatesFolder(p.photoUpload, String(rows[i][2] || "Candidate"));
      photoFile = up.fileName;
      photoUrl = up.url;
    }
    sh.getRange(i + 2, 5, 1, 2).setValues([[safeCell(photoFile), safeCell(photoUrl)]]);
    clearPortalCache();
    return { ok: true, election: buildElectionStatePayload(user, null, null), message: "Candidate photo updated!" };
  }
  return { ok: false, error: "Candidate not found." };
}

/* ==================== ADMIN MEMBERS & TENANTS MANAGER + PREVIOUS RECORDS ARCHIVE ==================== */

function getResidentHistorySheet(allSheets) {
  return getOrCreateSheet(SHEETS.RESIDENT_HISTORY, [
    "History ID", "Archived At", "Action", "Record Type", "Flat No.", "Tower/ Wing",
    "Name", "Owner Name", "Mobile Number", "Flat Type", "Flat Status",
    "Rent Start Date", "Rent End Date", "PV Status", "PV Doc",
    "Old Snapshot JSON", "New Summary", "Reason / Remarks", "Action By"
  ]);
}

function archiveResidentRecord(rec) {
  const sh = getResidentHistorySheet();
  const hid = "HIST-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
  const cleanMob = stripLeadingApostrophe(rec.mobile || "");
  sh.appendRow([
    hid,
    new Date().toISOString(),
    safeCell(rec.action || "EDITED"),
    safeCell(rec.recordType || "Member"),
    safeCell(rec.flatNo || ""),
    safeCell(rec.tower || ""),
    safeCell(rec.name || ""),
    safeCell(rec.ownerName || ""),
    cleanMob ? "'" + cleanMob : "",
    safeCell(rec.flatType || ""),
    safeCell(rec.flatStatus || ""),
    rec.rentStart ? "'" + String(rec.rentStart).slice(0, 10) : "",
    rec.rentEnd ? "'" + String(rec.rentEnd).slice(0, 10) : "",
    safeCell(rec.pvStatus || ""),
    safeCell(rec.pvDoc || ""),
    JSON.stringify(rec.oldSnapshot || {}),
    safeCell(rec.newSummary || ""),
    safeCell(rec.reason || ""),
    safeCell(rec.actionBy || "Admin")
  ]);
  return hid;
}

function readResidentHistoryArchive(allSheets) {
  const out = [];
  const seenKeys = new Set();
  try {
    const sh = getResidentHistorySheet(allSheets);
    if (sh && sh.getLastRow() > 1) {
      const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 19).getValues().reverse();
      rows.forEach(r => {
        const hid = String(r[0] || "").trim();
        if (!hid) return;
        const flatNo = String(r[4] || "").trim();
        const name = String(r[6] || "").trim();
        const recType = String(r[3] || "").trim();
        seenKeys.add(`${recType.toLowerCase()}::${flatNo.toLowerCase()}::${name.toLowerCase()}`);
        out.push({
          historyId: hid,
          archivedAt: String(r[1] || "").trim(),
          action: String(r[2] || "").trim(),
          recordType: recType,
          flatNo,
          tower: String(r[5] || "").trim(),
          name,
          ownerName: String(r[7] || "").trim(),
          mobile: String(r[8] || "").trim(),
          flatType: String(r[9] || "").trim(),
          flatStatus: String(r[10] || "").trim(),
          rentStart: formatDateYMD(r[11]),
          rentEnd: formatDateYMD(r[12]),
          pvStatus: String(r[13] || "").trim(),
          pvDoc: String(r[14] || "").trim(),
          oldSnapshotJson: String(r[15] || "{}"),
          newSummary: String(r[16] || "").trim(),
          reason: String(r[17] || "").trim(),
          actionBy: String(r[18] || "").trim(),
          source: "Archive Sheet"
        });
      });
    }
  } catch (e) {}

  try {
    const tSh = getTenantSheet(allSheets);
    if (tSh && tSh.getLastRow() > 1) {
      readSheetFast(tSh, 15, false).rows.forEach((t, idx) => {
        const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim();
        if (!/vacated|removed|deleted|inactive/i.test(st)) return;
        const fNo = String(t["Flat No."] || "").trim();
        const nm = String(t["Tenant Name"] || "").trim();
        if (!fNo && !nm) return;
        const sig = `tenant::${fNo.toLowerCase()}::${nm.toLowerCase()}`;
        if (seenKeys.has(sig)) return;
        out.push({
          historyId: `LEGACY-TEN-${idx + 2}`,
          archivedAt: formatDateYMD(t["Rent Deed End Date"]) || "",
          action: "VACATED",
          recordType: "Tenant",
          flatNo: fNo,
          tower: String(t["Tower/ Wing"] || "").trim(),
          name: nm,
          ownerName: String(t["Flat Owner"] || "").trim(),
          mobile: String(t["Mobile Number"] || "").trim(),
          flatType: "",
          flatStatus: "",
          rentStart: formatDateYMD(t["Rent Deed Start Date"]),
          rentEnd: formatDateYMD(t["Rent Deed End Date"]),
          pvStatus: String(t["Police Verification Status"] || "").trim(),
          pvDoc: String(t["PV Doc"] || t["Police Verification File"] || "").trim(),
          oldSnapshotJson: JSON.stringify({
            tower: String(t["Tower/ Wing"] || "").trim(),
            flatNo: fNo,
            tenantName: nm,
            flatOwner: String(t["Flat Owner"] || "").trim(),
            mobile: String(t["Mobile Number"] || "").trim(),
            startDate: formatDateYMD(t["Rent Deed Start Date"]),
            endDate: formatDateYMD(t["Rent Deed End Date"]),
            policeStatus: String(t["Police Verification Status"] || "").trim(),
            pvDoc: String(t["PV Doc"] || "").trim()
          }),
          newSummary: st,
          reason: "Legacy vacated record in Tenant sheet",
          actionBy: "System",
          source: "Tenant Sheet"
        });
      });
    }
  } catch (e) {}

  return out;
}

function adminSaveMember(p, user) {
  requireRole(user, ["Admin"]);
  const mode = String(p.mode || "add").trim().toLowerCase();
  const rowIndex = Number(p.rowIndex || 0);
  const originalFlatNo = String(p.originalFlatNo || "").trim();
  const tower = String(p.tower || "").trim();
  const flatNo = String(p.flatNo || "").trim();
  const ownerName = String(p.ownerName || "").trim();
  const mobile = String(p.mobile || "").replace(/\D/g, "").slice(-10);
  const flatType = String(p.flatType || "").trim();
  const flatStatus = String(p.flatStatus || "Open").trim();
  const password = String(p.password || "").trim();
  const reason = String(p.reason || "").trim();

  if (!flatNo || !ownerName) {
    return { ok: false, error: "Flat No. and Member (Owner) Name are required." };
  }

  let sh = findSheetCI(SHEETS.FLATS);
  if (!sh) {
    sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEETS.FLATS);
    sh.appendRow(["Sr. No.", "Tower/ Wing", "Flat No.", "Owner Name", "Mobile Number", "Password", "Flat Type", "Status"]);
  }

  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());
  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxSr = hLow.findIndex(x => x.includes("sr"));
  const idxTower = ensureCol(x => x.includes("tower") || x.includes("wing"), "Tower/ Wing");
  const idxFlat = ensureCol(x => x.includes("flat no") || x === "flat", "Flat No.");
  const idxOwner = ensureCol(x => x.includes("owner"), "Owner Name");
  const idxMob = ensureCol(x => x.includes("mobile") || x.includes("phone") || x.includes("contact"), "Mobile Number");
  const idxPass = ensureCol(x => x === "password", "Password");
  const idxType = ensureCol(x => x.includes("flat type") || x === "bhk" || x === "type", "Flat Type");
  const idxStatus = ensureCol(x => x === "status" || x === "flat status" || x === "occupancy", "Status");

  if (mode === "edit") {
    let targetRow = -1;
    if (rowIndex >= 2 && rowIndex <= rows.length) targetRow = rowIndex;
    if (targetRow === -1 && originalFlatNo) {
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][idxFlat] || "").trim().toLowerCase() === originalFlatNo.toLowerCase()) {
          targetRow = i + 1;
          break;
        }
      }
    }
    if (targetRow < 2) return { ok: false, error: "Member row not found in FLAT Details sheet." };

    const oldR = rows[targetRow - 1];
    const oldSnap = {
      tower: String(oldR[idxTower] || "").trim(),
      flatNo: String(oldR[idxFlat] || "").trim(),
      ownerName: String(oldR[idxOwner] || "").trim(),
      mobile: String(oldR[idxMob] || "").trim(),
      flatType: String(oldR[idxType] || "").trim(),
      flatStatus: String(oldR[idxStatus] || "Open").trim(),
      passwordHash: String(oldR[idxPass] || "").trim()
    };

    archiveResidentRecord({
      action: "EDITED",
      recordType: "Member",
      flatNo: oldSnap.flatNo,
      tower: oldSnap.tower,
      name: oldSnap.ownerName,
      ownerName: oldSnap.ownerName,
      mobile: oldSnap.mobile,
      flatType: oldSnap.flatType,
      flatStatus: oldSnap.flatStatus,
      oldSnapshot: oldSnap,
      newSummary: `Updated to: Flat ${flatNo} — ${ownerName}${mobile ? " (" + mobile + ")" : ""} [${flatType || "—"}, ${flatStatus}]`,
      reason: reason || "Edited by Admin",
      actionBy: `${user.name} (Admin)`
    });

    sh.getRange(targetRow, idxTower + 1).setValue(safeCell(tower));
    sh.getRange(targetRow, idxFlat + 1).setValue(safeCell(flatNo));
    sh.getRange(targetRow, idxOwner + 1).setValue(safeCell(ownerName));
    sh.getRange(targetRow, idxMob + 1).setValue(mobile ? "'" + mobile : "");
    sh.getRange(targetRow, idxType + 1).setValue(safeCell(flatType));
    sh.getRange(targetRow, idxStatus + 1).setValue(safeCell(flatStatus));
    if (password) {
      if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
      sh.getRange(targetRow, idxPass + 1).setValue("'" + hashPassword(password));
    }

    clearPortalCache();
    logAudit(user.name, "Admin", "EDIT_MEMBER_ARCHIVED", `Flat ${oldSnap.flatNo} (${oldSnap.ownerName}) -> Flat ${flatNo} (${ownerName})`);
    return { ok: true, message: `Member Flat ${flatNo} (${ownerName}) updated in Google Sheet & previous record archived!` };
  }

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][idxFlat] || "").trim().toLowerCase() === flatNo.toLowerCase()) {
      return { ok: false, error: `Flat ${flatNo} already exists in FLAT Details. Use Edit instead.` };
    }
  }
  const newRow = new Array(headers.length).fill("");
  if (idxSr > -1) newRow[idxSr] = rows.length;
  newRow[idxTower] = safeCell(tower);
  newRow[idxFlat] = safeCell(flatNo);
  newRow[idxOwner] = safeCell(ownerName);
  newRow[idxMob] = mobile ? "'" + mobile : "";
  newRow[idxPass] = "'" + hashPassword(password && password.length >= 4 ? password : `Flat@${flatNo}`);
  newRow[idxType] = safeCell(flatType);
  newRow[idxStatus] = safeCell(flatStatus);
  sh.appendRow(newRow);

  clearPortalCache();
  logAudit(user.name, "Admin", "ADD_MEMBER", `Added Flat ${flatNo} — ${ownerName}`);
  return { ok: true, message: `New Member Flat ${flatNo} (${ownerName}) added directly to FLAT Details sheet!` };
}

function adminDeleteMember(p, user) {
  requireRole(user, ["Admin"]);
  const rowIndex = Number(p.rowIndex || 0);
  const flatNo = String(p.flatNo || "").trim();
  const reason = String(p.reason || "Deleted by Admin").trim();

  const sh = findSheetCI(SHEETS.FLATS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "FLAT Details sheet is empty." };
  const rows = sh.getDataRange().getValues();
  const hLow = rows[0].map(x => String(x || "").trim().toLowerCase());
  const idxTower = hLow.findIndex(x => x.includes("tower") || x.includes("wing"));
  const idxFlat = hLow.findIndex(x => x.includes("flat no") || x === "flat");
  const idxOwner = hLow.findIndex(x => x.includes("owner"));
  const idxMob = hLow.findIndex(x => x.includes("mobile") || x.includes("phone") || x.includes("contact"));
  const idxPass = hLow.indexOf("password");
  const idxType = hLow.findIndex(x => x.includes("flat type") || x === "bhk" || x === "type");
  const idxStatus = hLow.findIndex(x => x === "status" || x === "flat status" || x === "occupancy");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) {
    if (!flatNo || idxFlat === -1 || String(rows[rowIndex - 1][idxFlat] || "").trim().toLowerCase() === flatNo.toLowerCase()) {
      targetRow = rowIndex;
    }
  }
  if (targetRow === -1 && flatNo && idxFlat > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxFlat] || "").trim().toLowerCase() === flatNo.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Member row not found." };

  const oldR = rows[targetRow - 1];
  const oldSnap = {
    tower: idxTower > -1 ? String(oldR[idxTower] || "").trim() : "",
    flatNo: idxFlat > -1 ? String(oldR[idxFlat] || "").trim() : flatNo,
    ownerName: idxOwner > -1 ? String(oldR[idxOwner] || "").trim() : "",
    mobile: idxMob > -1 ? String(oldR[idxMob] || "").trim() : "",
    flatType: idxType > -1 ? String(oldR[idxType] || "").trim() : "",
    flatStatus: idxStatus > -1 ? String(oldR[idxStatus] || "Open").trim() : "Open",
    passwordHash: idxPass > -1 ? String(oldR[idxPass] || "").trim() : ""
  };

  archiveResidentRecord({
    action: "DELETED",
    recordType: "Member",
    flatNo: oldSnap.flatNo,
    tower: oldSnap.tower,
    name: oldSnap.ownerName,
    ownerName: oldSnap.ownerName,
    mobile: oldSnap.mobile,
    flatType: oldSnap.flatType,
    flatStatus: oldSnap.flatStatus,
    oldSnapshot: oldSnap,
    newSummary: "Deleted from live FLAT Details sheet",
    reason,
    actionBy: `${user.name} (Admin)`
  });

  sh.deleteRow(targetRow);
  clearPortalCache();
  logAudit(user.name, "Admin", "DELETE_MEMBER_ARCHIVED", `Deleted Flat ${oldSnap.flatNo} (${oldSnap.ownerName})`);
  return { ok: true, message: `Member Flat ${oldSnap.flatNo} (${oldSnap.ownerName}) deleted from FLAT Details & saved in Previous Records Archive!` };
}

function adminEditTenant(p, user) {
  requireRole(user, ["Admin"]);
  const rowIndex = Number(p.rowIndex || 0);
  const tenantId = String(p.tenantId || "").trim();
  const tower = String(p.tower || "").trim();
  const flatNo = String(p.flatNo || "").trim();
  const flatOwner = String(p.flatOwner || "").trim();
  const tenantName = String(p.tenantName || "").trim();
  const mobile = String(p.tenantMobile || "").replace(/\D/g, "").slice(-10);
  const startDate = String(p.startDate || "").trim();
  const endDate = String(p.endDate || "").trim();
  const policeStatus = String(p.policeStatus || "Pending").trim();
  const tenantStatus = String(p.tenantStatus || "Active").trim();
  const password = String(p.tenantPassword || "").trim();
  const reason = String(p.reason || "Edited by Admin").trim();

  if (!flatNo || !tenantName) return { ok: false, error: "Flat No. and Tenant Name are required." };

  const sh = getTenantSheet();
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Tenant sheet is empty." };
  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());
  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxId = hLow.findIndex(x => x.includes("tenant id"));
  const idxTower = ensureCol(x => x.includes("tower") || x.includes("wing"), "Tower/ Wing");
  const idxFlat = ensureCol(x => x.includes("flat no") || x === "flat", "Flat No.");
  const idxName = ensureCol(x => x.includes("tenant name") || x.includes("tanent name"), "Tenant Name");
  const idxOwner = ensureCol(x => x.includes("owner"), "Flat Owner");
  const idxPass = ensureCol(x => x === "password", "Password");
  const idxStart = ensureCol(x => x.includes("start date"), "Rent Deed Start Date");
  const idxEnd = ensureCol(x => x.includes("end date"), "Rent Deed End Date");
  const idxPvStat = ensureCol(x => x.includes("police verification"), "Police Verification Status");
  const idxPvDoc = ensureCol(x => x === "pv doc" || x.includes("police verification file"), "PV Doc");
  const idxStatus = ensureCol(x => x.includes("tenant status") || x.includes("tanent status"), "Tenant Status");
  const idxMob = ensureCol(x => x.includes("mobile") || x.includes("phone") || x.includes("contact"), "Mobile Number");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) targetRow = rowIndex;
  if (targetRow === -1 && tenantId && idxId > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxId] || "").trim() === tenantId) { targetRow = i + 1; break; }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Tenant row not found." };

  const oldR = rows[targetRow - 1];
  const oldSnap = {
    tenantId: idxId > -1 ? String(oldR[idxId] || "").trim() : "",
    tower: String(oldR[idxTower] || "").trim(),
    flatNo: String(oldR[idxFlat] || "").trim(),
    tenantName: String(oldR[idxName] || "").trim(),
    flatOwner: String(oldR[idxOwner] || "").trim(),
    mobile: String(oldR[idxMob] || "").trim(),
    startDate: formatDateYMD(oldR[idxStart]),
    endDate: formatDateYMD(oldR[idxEnd]),
    policeStatus: String(oldR[idxPvStat] || "").trim(),
    pvDoc: String(oldR[idxPvDoc] || "").trim(),
    tenantStatus: String(oldR[idxStatus] || "Active").trim(),
    passwordHash: String(oldR[idxPass] || "").trim()
  };

  archiveResidentRecord({
    action: "EDITED",
    recordType: "Tenant",
    flatNo: oldSnap.flatNo,
    tower: oldSnap.tower,
    name: oldSnap.tenantName,
    ownerName: oldSnap.flatOwner,
    mobile: oldSnap.mobile,
    rentStart: oldSnap.startDate,
    rentEnd: oldSnap.endDate,
    pvStatus: oldSnap.policeStatus,
    pvDoc: oldSnap.pvDoc,
    oldSnapshot: oldSnap,
    newSummary: `Updated to: Flat ${flatNo} — ${tenantName}${mobile ? " (" + mobile + ")" : ""} [${policeStatus}, ${tenantStatus}]`,
    reason,
    actionBy: `${user.name} (Admin)`
  });

  const pvDocUrl = (p.pvFile && p.pvFile.base64) ? uploadPvDocToDrive(p.pvFile, flatNo, tenantName) : oldSnap.pvDoc;
  sh.getRange(targetRow, idxTower + 1).setValue(safeCell(tower));
  sh.getRange(targetRow, idxFlat + 1).setValue(safeCell(flatNo));
  sh.getRange(targetRow, idxName + 1).setValue(safeCell(tenantName));
  sh.getRange(targetRow, idxOwner + 1).setValue(safeCell(flatOwner));
  sh.getRange(targetRow, idxMob + 1).setValue(mobile ? "'" + mobile : "");
  sh.getRange(targetRow, idxStart + 1).setValue(startDate ? "'" + startDate : "");
  sh.getRange(targetRow, idxEnd + 1).setValue(endDate ? "'" + endDate : "");
  sh.getRange(targetRow, idxPvStat + 1).setValue(safeCell(policeStatus));
  sh.getRange(targetRow, idxPvDoc + 1).setValue(safeCell(pvDocUrl));
  sh.getRange(targetRow, idxStatus + 1).setValue(safeCell(tenantStatus));
  if (password) {
    if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
    sh.getRange(targetRow, idxPass + 1).setValue("'" + hashPassword(password));
  }

  clearPortalCache();
  logAudit(user.name, "Admin", "EDIT_TENANT_ARCHIVED", `Flat ${oldSnap.flatNo} (${oldSnap.tenantName}) -> Flat ${flatNo} (${tenantName})`);
  return { ok: true, message: `Tenant "${tenantName}" (Flat ${flatNo}) updated in Google Sheet & previous record archived!` };
}

function restoreArchivedResident(p, user) {
  requireRole(user, ["Admin"]);
  const historyId = String(p.historyId || "").trim();
  const recordType = String(p.recordType || "").trim();
  const snap = safeParseJsonObj(p.oldSnapshotJson, null);
  if (!snap || !recordType) return { ok: false, error: "Valid archived record snapshot required." };

  if (recordType === "Member") {
    const fNo = String(snap.flatNo || "").trim();
    const oName = String(snap.ownerName || "").trim();
    if (!fNo || !oName) return { ok: false, error: "Archived member snapshot missing Flat No. or Owner Name." };
    const sh = findSheetCI(SHEETS.FLATS);
    const rows = sh.getDataRange().getValues();
    const hLow = rows[0].map(x => String(x || "").trim().toLowerCase());
    const idxFlat = hLow.findIndex(x => x.includes("flat no") || x === "flat");
    if (rows.some((r, idx) => idx > 0 && String(r[idxFlat] || "").trim().toLowerCase() === fNo.toLowerCase())) {
      return { ok: false, error: `Flat ${fNo} already exists in FLAT Details. Edit the active record instead.` };
    }
    const res = adminSaveMember({
      mode: "add",
      tower: snap.tower || "",
      flatNo: fNo,
      ownerName: oName,
      mobile: snap.mobile || "",
      flatType: snap.flatType || "",
      flatStatus: snap.flatStatus || "Open",
      password: ""
    }, user);
    if (!res.ok) return res;
    if (snap.passwordHash) {
      const nRows = sh.getDataRange().getValues();
      const idxPass = hLow.indexOf("password");
      if (idxPass > -1) sh.getRange(nRows.length, idxPass + 1).setValue("'" + stripLeadingApostrophe(snap.passwordHash));
    }
    archiveResidentRecord({
      action: "RESTORED",
      recordType: "Member",
      flatNo: fNo,
      tower: snap.tower || "",
      name: oName,
      ownerName: oName,
      mobile: snap.mobile || "",
      flatType: snap.flatType || "",
      flatStatus: snap.flatStatus || "Open",
      oldSnapshot: snap,
      newSummary: `Restored from ${historyId} back to FLAT Details`,
      reason: "Restored by Admin",
      actionBy: `${user.name} (Admin)`
    });
    clearPortalCache();
    return { ok: true, message: `Restored Member Flat ${fNo} (${oName}) back to FLAT Details sheet!` };
  }

  const fNo = String(snap.flatNo || "").trim();
  const tName = String(snap.tenantName || "").trim();
  if (!fNo || !tName) return { ok: false, error: "Archived tenant snapshot missing Flat No. or Tenant Name." };
  const tSh = getTenantSheet();
  const existingTenants = sheetToObjects(tSh, 15).filter(t => String(t["Flat No."] || t["Tenant Name"] || "").trim());
  const cleanMob = String(snap.mobile || "").replace(/\D/g, "").slice(-10);
  appendByHeaders(tSh, [
    "Tenant ID", "Sr. No.", "Tower/ Wing", "Flat No.", "Tenant Name", "Flat Owner",
    "Password", "Rent Deed Start Date", "Rent Deed End Date", "Police Verification Status", "PV Doc", "Tenant Status", "Mobile Number"
  ], {
    "Tenant ID": "TEN-" + Date.now(),
    "Sr. No.": existingTenants.length + 1,
    "Tower/ Wing": snap.tower || "",
    "Flat No.": fNo,
    "Tenant Name": tName,
    "Flat Owner": snap.flatOwner || "",
    "Password": snap.passwordHash ? "'" + stripLeadingApostrophe(snap.passwordHash) : "'" + hashPassword("Tenant@123"),
    "Rent Deed Start Date": snap.startDate ? "'" + snap.startDate : "",
    "Rent Deed End Date": "",
    "Police Verification Status": snap.policeStatus || "Pending",
    "PV Doc": snap.pvDoc || "",
    "Tenant Status": "Active",
    "Mobile Number": cleanMob ? "'" + cleanMob : ""
  });
  archiveResidentRecord({
    action: "RESTORED",
    recordType: "Tenant",
    flatNo: fNo,
    tower: snap.tower || "",
    name: tName,
    ownerName: snap.flatOwner || "",
    mobile: cleanMob,
    rentStart: snap.startDate || "",
    pvStatus: snap.policeStatus || "Pending",
    pvDoc: snap.pvDoc || "",
    oldSnapshot: snap,
    newSummary: `Restored from ${historyId} back to active Tenant sheet`,
    reason: "Restored by Admin",
    actionBy: `${user.name} (Admin)`
  });
  clearPortalCache();
  return { ok: true, message: `Restored Tenant "${tName}" (Flat ${fNo}) back to active Tenant sheet!` };
}


/* ==================== V12.0: ADMIN FORCE LOGOUT ALL DEVICES, MEMBER TENANT/FLAT, KYSM OWNER APPROVAL & MENT ==================== */

function countActiveDeviceSessions(allSheets) {
  try {
    const sh = getUserSessionsSheet();
    if (!sh || sh.getLastRow() < 2) return 0;
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
    const nowMs = Date.now();
    const st = getForceLogoutState();
    let cnt = 0;
    rows.forEach(r => {
      if (String(r[10] || "").trim() !== "Active") return;
      const expMs = Date.parse(String(r[9] || "")) || 0;
      if (expMs && nowMs >= expMs) return;
      const crMs = Date.parse(String(r[8] || "")) || 0;
      const th = String(r[0] || "").trim();
      if (st.globalEpochMs && (!crMs || crMs < st.globalEpochMs) && (!st.exemptTokenHash || st.exemptTokenHash !== th)) return;
      cnt++;
    });
    return cnt;
  } catch (e) {
    return 0;
  }
}

function adminForceLogoutDevices(p, user) {
  requireRole(user, ["Admin"]);
  const scope = String((p && p.scope) || "ALL").trim().toUpperCase(); // "ALL" | "ROLE" | "USER"
  const keepSelf = p && p.keepSelf !== undefined ? Boolean(p.keepSelf) : true;
  const targetRole = String((p && p.targetRole) || "").trim();
  const targetLoginId = String((p && p.targetLoginId) || "").trim();
  const callerToken = String((p && p.token) || "").trim();
  const callerHash = callerToken ? sha256Hex(callerToken) : "";
  const nowMs = Date.now();

  const st = getForceLogoutState();
  st.byRole = st.byRole || {};
  st.byUser = st.byUser || {};

  if (scope === "ALL") {
    st.globalEpochMs = nowMs;
    st.exemptTokenHash = keepSelf ? callerHash : "";
  } else if (scope === "ROLE") {
    if (!targetRole) return { ok: false, error: "Target portal role is required." };
    st.byRole[targetRole] = nowMs;
    if (targetRole === "Admin" && keepSelf) st.exemptTokenHash = callerHash;
  } else if (scope === "USER") {
    if (!targetRole || !targetLoginId) return { ok: false, error: "Target Role and User ID are required." };
    st.byUser[`${targetRole.toLowerCase()}::${targetLoginId.toLowerCase()}`] = nowMs;
  } else {
    return { ok: false, error: "Invalid logout scope." };
  }

  const stJson = JSON.stringify(st);
  PropertiesService.getScriptProperties().setProperty("FORCE_LOGOUT_STATE_V12", stJson);
  try { CacheService.getScriptCache().put("FORCE_LOGOUT_STATE_V12", stJson, 30); } catch (e) {}

  let revokedRows = 0;
  try {
    const sh = getUserSessionsSheet();
    if (sh && sh.getLastRow() >= 2) {
      const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][10] || "").trim() !== "Active") continue;
        const rowHash = String(rows[i][0] || "").trim();
        const rRole = String(rows[i][1] || "").trim();
        const rLogin = String(rows[i][4] || "").trim();
        const rName = String(rows[i][5] || "").trim();
        const isSelf = Boolean(callerHash && rowHash === callerHash);
        if (keepSelf && isSelf && scope !== "USER") continue;

        let match = false;
        if (scope === "ALL") match = true;
        else if (scope === "ROLE") match = rRole.toLowerCase() === targetRole.toLowerCase();
        else if (scope === "USER") {
          const tLow = targetLoginId.toLowerCase();
          match = rRole.toLowerCase() === targetRole.toLowerCase() && (rLogin.toLowerCase() === tLow || rName.toLowerCase() === tLow || `${rName.toLowerCase()}::${String(rows[i][6] || "").trim().toLowerCase()}` === tLow);
        }
        if (match) {
          sh.getRange(i + 2, 11).setValue("Force Logged Out by Admin");
          revokedRows++;
        }
      }
    }
  } catch (e) {}

  clearPortalCache();
  const scopeDesc = scope === "ALL"
    ? (keepSelf ? "ALL users on all devices (kept current Admin session)" : "EVERYONE including current Admin")
    : (scope === "ROLE" ? `All ${targetRole} devices` : `${targetRole} (${targetLoginId}) on all devices`);
  logAudit(user.name, "Admin", "FORCE_LOGOUT_DEVICES", `${scopeDesc} — ${revokedRows} active session(s) revoked`);

  return {
    ok: true,
    revokedCount: revokedRows,
    loggedOutSelf: scope === "ALL" && !keepSelf,
    activeSessionsCount: countActiveDeviceSessions(null),
    message: `✅ Force Logout executed for ${scopeDesc}! (${revokedRows} active device session(s) revoked immediately.)`
  };
}

function getResidentHistory(p, user) {
  requireRole(user, ["Admin"]);
  return {
    ok: true,
    residentHistory: readResidentHistoryArchive(null)
  };
}

function memberSetFlatStatus(p, user) {
  if (user.role !== "Member" && user.role !== "Admin") {
    return { ok: false, error: "Only Flat Owners or Admin can change flat occupancy status." };
  }
  const flatNo = user.role === "Admin" ? String(p.flatNo || "").trim() : String(user.flatNo || "").trim();
  const nextStatus = String(p.flatStatus || "Open").trim().toLowerCase().includes("closed") ? "Closed" : "Open";
  if (!flatNo) return { ok: false, error: "Flat No. required." };

  const fLow = flatNo.toLowerCase();
  if (nextStatus === "Closed") {
    const tSh = getTenantSheet();
    const activeTen = sheetToObjects(tSh, 15).find(t => {
      const tf = String(t["Flat No."] || "").trim().toLowerCase();
      const tn = String(t["Tenant Name"] || "").trim();
      const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
      return tf === fLow && tn && !/vacated|removed|deleted|inactive/.test(st);
    });
    if (activeTen) {
      return {
        ok: false,
        error: `Cannot declare Flat ${flatNo} as Closed while tenant "${activeTen["Tenant Name"]}" is active. Please remove/vacate the tenant first.`
      };
    }
  }

  const sh = findSheetCI(SHEETS.FLATS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "FLAT Details sheet not found." };
  const rows = sh.getDataRange().getValues();
  const hLow = rows[0].map(x => String(x || "").trim().toLowerCase());
  const idxFlat = hLow.findIndex(x => x.includes("flat no") || x === "flat");
  let idxStatus = hLow.findIndex(x => x === "status" || x === "flat status" || x === "occupancy");
  if (idxStatus === -1) {
    idxStatus = Math.max(7, rows[0].length);
    ensureSheetColumns(sh, idxStatus + 1);
    sh.getRange(1, idxStatus + 1).setValue("Status");
  }

  let targetRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][idxFlat] || "").trim().toLowerCase() === fLow) {
      targetRow = i + 1;
      break;
    }
  }
  if (targetRow < 2) return { ok: false, error: `Flat ${flatNo} not found.` };

  sh.getRange(targetRow, idxStatus + 1).setValue(nextStatus);
  clearPortalCache();
  logAudit(user.name, user.role, "FLAT_STATUS_CHANGED", `Flat ${flatNo} -> ${nextStatus}`);
  return {
    ok: true,
    flatStatus: nextStatus,
    message: nextStatus === "Closed"
      ? `Flat ${flatNo} declared CLOSED. Tenant assignment is disabled until reopened.`
      : `Flat ${flatNo} marked OPEN. You can now assign a tenant if needed.`
  };
}

function memberEditTenant(p, user) {
  if (user.role !== "Member" && user.role !== "Admin") {
    return { ok: false, error: "Only Flat Owners or Admin can edit tenant details." };
  }
  const flatNo = user.role === "Admin" ? String(p.flatNo || "").trim() : String(user.flatNo || "").trim();
  const rowIndex = Number(p.rowIndex || 0);
  const tenantId = String(p.tenantId || "").trim();
  const tenantName = String(p.tenantName || "").trim();
  const mobile = String(p.tenantMobile || "").replace(/\D/g, "").slice(-10);
  const startDate = String(p.startDate || "").trim();
  const endDate = String(p.endDate || "").trim();
  const policeStatus = String(p.policeStatus || "Pending").trim();
  const password = String(p.tenantPassword || "").trim();
  const reason = String(p.reason || (user.role === "Member" ? "Updated / Tenure extended by Flat Owner" : "Updated by Admin")).trim();

  if (!flatNo || !tenantName) return { ok: false, error: "Flat No. and Tenant Name are required." };
  if (startDate && endDate && endDate < startDate) {
    return { ok: false, error: "Rent Deed End Date cannot be earlier than Start Date." };
  }

  const sh = getTenantSheet();
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Tenant sheet is empty." };
  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());
  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxId = hLow.findIndex(x => x.includes("tenant id"));
  const idxTower = ensureCol(x => x.includes("tower") || x.includes("wing"), "Tower/ Wing");
  const idxFlat = ensureCol(x => x.includes("flat no") || x === "flat", "Flat No.");
  const idxName = ensureCol(x => x.includes("tenant name") || x.includes("tanent name"), "Tenant Name");
  const idxOwner = ensureCol(x => x.includes("owner"), "Flat Owner");
  const idxPass = ensureCol(x => x === "password", "Password");
  const idxStart = ensureCol(x => x.includes("start date"), "Rent Deed Start Date");
  const idxEnd = ensureCol(x => x.includes("end date"), "Rent Deed End Date");
  const idxPvStat = ensureCol(x => x.includes("police verification"), "Police Verification Status");
  const idxPvDoc = ensureCol(x => x === "pv doc" || x.includes("police verification file"), "PV Doc");
  const idxStatus = ensureCol(x => x.includes("tenant status") || x.includes("tanent status"), "Tenant Status");
  const idxMob = ensureCol(x => x.includes("mobile") || x.includes("phone") || x.includes("contact"), "Mobile Number");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) targetRow = rowIndex;
  if (targetRow === -1 && tenantId && idxId > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxId] || "").trim() === tenantId) { targetRow = i + 1; break; }
    }
  }
  if (targetRow === -1) {
    for (let i = 1; i < rows.length; i++) {
      const st = String(rows[i][idxStatus] || "Active").trim().toLowerCase();
      if (!/vacated|removed|deleted|inactive/.test(st) && String(rows[i][idxFlat] || "").trim().toLowerCase() === flatNo.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Active tenant record not found." };

  const oldR = rows[targetRow - 1];
  const rowFlat = String(oldR[idxFlat] || "").trim();
  if (user.role === "Member" && rowFlat.toLowerCase() !== String(user.flatNo || "").trim().toLowerCase()) {
    return { ok: false, error: "Access denied. You can only edit tenants of your own flat." };
  }

  const oldSnap = {
    tenantId: idxId > -1 ? String(oldR[idxId] || "").trim() : "",
    tower: String(oldR[idxTower] || "").trim(),
    flatNo: rowFlat,
    tenantName: String(oldR[idxName] || "").trim(),
    flatOwner: String(oldR[idxOwner] || "").trim(),
    mobile: String(oldR[idxMob] || "").trim(),
    startDate: formatDateYMD(oldR[idxStart]),
    endDate: formatDateYMD(oldR[idxEnd]),
    policeStatus: String(oldR[idxPvStat] || "").trim(),
    pvDoc: String(oldR[idxPvDoc] || "").trim(),
    tenantStatus: String(oldR[idxStatus] || "Active").trim(),
    passwordHash: String(oldR[idxPass] || "").trim()
  };

  archiveResidentRecord({
    action: "EDITED",
    recordType: "Tenant",
    flatNo: oldSnap.flatNo,
    tower: oldSnap.tower,
    name: oldSnap.tenantName,
    ownerName: oldSnap.flatOwner,
    mobile: oldSnap.mobile,
    rentStart: oldSnap.startDate,
    rentEnd: oldSnap.endDate,
    pvStatus: oldSnap.policeStatus,
    pvDoc: oldSnap.pvDoc,
    oldSnapshot: oldSnap,
    newSummary: `Updated to: ${tenantName} (${startDate || "—"} → ${endDate || "Ongoing"})`,
    reason,
    actionBy: `${user.name} (${user.role})`
  });

  const pvDocUrl = (p.pvFile && p.pvFile.base64) ? uploadPvDocToDrive(p.pvFile, flatNo, tenantName) : oldSnap.pvDoc;
  sh.getRange(targetRow, idxName + 1).setValue(safeCell(tenantName));
  if (mobile) sh.getRange(targetRow, idxMob + 1).setValue("'" + mobile);
  sh.getRange(targetRow, idxStart + 1).setValue(startDate ? "'" + startDate : "");
  sh.getRange(targetRow, idxEnd + 1).setValue(endDate ? "'" + endDate : "");
  sh.getRange(targetRow, idxPvStat + 1).setValue(safeCell(policeStatus));
  sh.getRange(targetRow, idxPvDoc + 1).setValue(safeCell(pvDocUrl));
  if (password) {
    if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
    sh.getRange(targetRow, idxPass + 1).setValue("'" + hashPassword(password));
  }

  clearPortalCache();
  logAudit(user.name, user.role, "MEMBER_EDIT_TENANT", `Flat ${flatNo} -> ${tenantName} (${startDate}..${endDate})`);
  return { ok: true, message: `Tenant details & rent tenure updated successfully! (Previous record archived.)` };
}

function decideTenantKysmByOwner(p, user) {
  if (user.role !== "Member" && user.role !== "Admin") {
    return { ok: false, error: "Only the Flat Owner (Member) or Admin can approve/return Tenant KYSM." };
  }
  const kysmId = String(p.kysmId || "").trim();
  const decision = String(p.decision || "").trim();
  const remark = String(p.remark || "").trim();
  if (!kysmId || !["Approved", "Refill"].includes(decision)) {
    return { ok: false, error: "KYSM ID and valid decision (Approved / Refill) are required." };
  }

  const sh = getKysmSheet();
  const rows = sh.getDataRange().getValues();
  let matchRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === kysmId) { matchRow = i + 1; break; }
  }
  if (matchRow < 2) return { ok: false, error: "Tenant KYSM record not found." };

  const r = rows[matchRow - 1];
  const flatNo = String(r[2] || "").trim();
  const tenantName = String(r[4] || "Tenant").trim();
  if (user.role === "Member" && flatNo.toLowerCase() !== String(user.flatNo || "").trim().toLowerCase()) {
    return { ok: false, error: "Access denied. You can only review Tenant KYSM for your own flat." };
  }

  const nowIso = new Date().toISOString();
  if (decision === "Refill") {
    const note = remark || "Flat Owner requested corrections. Please review and re-submit your KYSM form.";
    sh.getRange(matchRow, 8).setValue("Refill Requested");
    sh.getRange(matchRow, 11).setValue(safeCell(note));
    sh.getRange(matchRow, 14).setValue(nowIso);
    sh.getRange(matchRow, 15).setValue(`${user.name} (Flat ${flatNo} Owner)`);
    clearPortalCache();

    dispatchPortalNotification({
      type: "KYSM_REFILL",
      title: `↩️ KYSM Sent Back by Flat Owner — Flat ${flatNo}`,
      body: `Owner ${user.name} requested a KYSM re-fill: ${note}`,
      targetScope: "Tenant",
      flatNo,
      targetRole: "Tenant",
      targetName: tenantName,
      sentBy: `${user.name} (Flat ${flatNo} Owner)`
    });
    return { ok: true, message: `Tenant KYSM sent back to ${tenantName} for re-fill!` };
  }

  let fd = {};
  try {
    fd = JSON.parse(String(r[11] || "") + String(r[15] || "") + String(r[16] || "") + String(r[17] || "") || "{}");
  } catch (e) {}
  fd.ownerDeclAccepted = true;
  fd.ownerDeclName = String(p.ownerDeclName || user.name || "").trim();
  fd.ownerDeclDate = String(p.ownerDeclDate || getTodayStrings().todayStr).trim();
  fd.ownerDeclPlace = String(p.ownerDeclPlace || "Jaipur").trim();
  fd.ownerApprovedAt = nowIso;
  fd.ownerApprovedBy = `${user.name} (${user.role})`;

  if (p.ownerSignFile && p.ownerSignFile.base64) {
    try {
      const up = uploadKysmFileToDrive(p.ownerSignFile, flatNo, tenantName, "ownerSign");
      fd.files = fd.files || {};
      fd.files.ownerSign = { name: up.name, driveUrl: up.url, thumbUrl: up.thumbUrl || up.url };
    } catch (e) {}
  }

  const jsonStr = JSON.stringify(fd);
  const c1 = jsonStr.slice(0, 42000), c2 = jsonStr.slice(42000, 84000), c3 = jsonStr.slice(84000, 126000), c4 = jsonStr.slice(126000, 168000);
  sh.getRange(matchRow, 8).setValue("Submitted");
  sh.getRange(matchRow, 9).setValue(8);
  sh.getRange(matchRow, 11).setValue("");
  sh.getRange(matchRow, 12).setValue(c1);
  sh.getRange(matchRow, 13).setValue(nowIso);
  sh.getRange(matchRow, 14).setValue(nowIso);
  sh.getRange(matchRow, 15).setValue(`${user.name} (Owner Approved)`);
  ensureSheetColumns(sh, 18);
  sh.getRange(matchRow, 16, 1, 3).setValues([[c2, c3, c4]]);

  clearPortalCache();
  dispatchPortalNotification({
    type: "KYSM_APPROVED",
    title: `✅ Tenant KYSM Approved by Owner — Flat ${flatNo}`,
    body: `Flat Owner ${user.name} completed Page 8 & approved ${tenantName}'s KYSM form!`,
    targetScope: "Tenant",
    flatNo,
    targetRole: "Tenant",
    targetName: tenantName,
    sentBy: `${user.name} (Flat ${flatNo} Owner)`
  });
  logAudit(user.name, user.role, "TENANT_KYSM_OWNER_APPROVED", `Flat ${flatNo} (${tenantName})`);
  return { ok: true, message: `✅ Page 8 Approved! Tenant ${tenantName}'s KYSM is now officially Submitted.` };
}

function ensureKysmOwnerApprovalTrigger(shouldEnable) {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    const existing = triggers.filter(t => t.getHandlerFunction() === "checkPendingTenantKysmRemindersTrigger");
    if (!shouldEnable) {
      existing.forEach(t => ScriptApp.deleteTrigger(t));
      return "KYSM reminder triggers removed";
    }
    if (existing.length < 2) {
      existing.forEach(t => ScriptApp.deleteTrigger(t));
      ScriptApp.newTrigger("checkPendingTenantKysmRemindersTrigger").timeBased().everyDays(1).atHour(9).create();
      ScriptApp.newTrigger("checkPendingTenantKysmRemindersTrigger").timeBased().everyDays(1).atHour(18).create();
    }
    return "Twice-daily KYSM approval reminders active (9 AM & 6 PM)";
  } catch (e) {
    return "Reminder trigger info: " + e.message;
  }
}

function checkPendingTenantKysmRemindersTrigger() {
  try {
    const sh = getKysmSheet();
    if (!sh || sh.getLastRow() < 2) return;
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 15).getValues();
    const pending = rows.filter(r =>
      String(r[3] || "").trim().toLowerCase() === "tenant" &&
      String(r[7] || "").trim() === "Pending Owner Approval"
    );
    if (!pending.length) {
      ensureKysmOwnerApprovalTrigger(false);
      return;
    }

    pending.forEach(r => {
      const flatNo = String(r[2] || "").trim();
      const tenantName = String(r[4] || "Tenant").trim();
      const title = `⏰ Pending Tenant KYSM Owner Approval — Flat ${flatNo}`;
      const body = `Reminder: Tenant ${tenantName} (Flat ${flatNo}) submitted KYSM Pages 1–7, waiting for Flat Owner Page 8 approval.`;

      dispatchPortalNotification({ type: "KYSM_REMINDER", title, body, targetScope: "Member", flatNo, targetRole: "Member", sentBy: "Society KYSM Auto-Reminder" });
      dispatchPortalNotification({ type: "KYSM_REMINDER", title, body: `Reminder: Your KYSM for Flat ${flatNo} is still awaiting Flat Owner's Page 8 approval.`, targetScope: "Tenant", flatNo, targetRole: "Tenant", targetName: tenantName, sentBy: "Society KYSM Auto-Reminder" });
      try {
        dispatchDirectUserPush("Admin::Admin", { type: "KYSM_REMINDER", title, body, sentBy: "KYSM Auto-Reminder" });
        const posSh = findSheetCI(SHEETS.POSITIONS);
        if (posSh && posSh.getLastRow() > 1) {
          posSh.getDataRange().getValues().slice(1).forEach(pr => {
            if (String(pr[1] || "").toLowerCase().includes("head") && pr[0]) {
              dispatchDirectUserPush(`Society::${String(pr[0]).trim()}`, { type: "KYSM_REMINDER", title, body, sentBy: "KYSM Auto-Reminder" });
            }
          });
        }
      } catch (e) {}
      try {
        getNotifLogSheet().appendRow([
          "NTF-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100),
          "KYSM_REMINDER", safeCell(title), safeCell(body), "Committee", "ALL", "KYSM Auto-Reminder", new Date().toISOString()
        ]);
      } catch (e) {}
    });
  } catch (e) {
    Logger.log("checkPendingTenantKysmRemindersTrigger error: " + e.message);
  }
}

/* ==================== MENT SERVICE: SOCIETY MAINTENANCE JOBS & GUIDELINES ==================== */

function getMaintenanceJobsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.MAINT_JOBS, [
    "Job ID", "Stage", "Category", "Title", "Description", "Vendor",
    "Start Date", "Start Precision", "End Date / Tenure", "End Precision",
    "Cost Amount", "Cost Precision", "Progress Pct", "Updated By", "Updated At"
  ]);
}

function getMaintenanceGuidelinesSheet(allSheets) {
  return getOrCreateSheet(SHEETS.MAINT_GUIDELINES, [
    "Guide ID", "Title", "Category", "Message", "Target Portal",
    "Attachment URL", "Attachment Name", "Posted By", "Date", "Status"
  ]);
}

function readMaintenanceJobsList(allSheets) {
  const out = [];
  try {
    const sh = getMaintenanceJobsSheet(allSheets);
    if (!sh || sh.getLastRow() < 2) return out;
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 15).getValues().reverse();
    rows.forEach(r => {
      const id = String(r[0] || "").trim();
      if (!id) return;
      out.push({
        jobId: id,
        stage: String(r[1] || "Ongoing").trim(),
        category: String(r[2] || "General Maintenance").trim(),
        title: String(r[3] || "").trim(),
        description: String(r[4] || "").trim(),
        vendor: String(r[5] || "").trim(),
        startDate: formatDateYMD(r[6]) || String(r[6] || "").trim(),
        startPrecision: String(r[7] || "Exact").trim(),
        endDate: formatDateYMD(r[8]) || String(r[8] || "").trim(),
        endPrecision: String(r[9] || "Approx").trim(),
        costAmount: Number(r[10] || 0),
        costPrecision: String(r[11] || "Approx").trim(),
        progressPct: Math.max(0, Math.min(100, Number(r[12] || 0))),
        updatedBy: String(r[13] || "").trim(),
        updatedAt: String(r[14] || "").trim()
      });
    });
  } catch (e) {}
  return out;
}

function readMaintenanceGuidelinesList(allSheets, user) {
  const out = [];
  try {
    const sh = getMaintenanceGuidelinesSheet(allSheets);
    if (!sh || sh.getLastRow() < 2) return out;
    const isMaintMgr = user && (user.role === "Admin" || user.subRole === "Ment");
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getValues().reverse();
    rows.forEach(r => {
      const id = String(r[0] || "").trim();
      if (!id) return;
      const status = String(r[9] || "Active").trim();
      const target = String(r[4] || "All").trim();
      if (!isMaintMgr && status.toLowerCase() === "hidden") return;
      if (!isMaintMgr && user) {
        const tLow = target.toLowerCase();
        if (user.role === "Member" && !tLow.includes("all") && !tLow.includes("member")) return;
        if (user.role === "Tenant" && !tLow.includes("all") && !tLow.includes("tenant")) return;
      }
      out.push({
        guideId: id,
        title: String(r[1] || "").trim(),
        category: String(r[2] || "Maintenance Guideline").trim(),
        message: String(r[3] || "").trim(),
        targetPortal: target,
        attachmentUrl: String(r[5] || "").trim(),
        attachmentName: String(r[6] || "").trim(),
        postedBy: String(r[7] || "").trim(),
        date: formatDateYMD(r[8]) || String(r[8] || "").trim(),
        status
      });
    });
  } catch (e) {}
  return out;
}

function saveMaintenanceJob(p, user) {
  requireSubRole(user, ["Admin", "Ment"]);
  const stageRaw = String(p.stage || "Ongoing").trim();
  const stage = ["Ongoing", "Upcoming", "Completed"].includes(stageRaw) ? stageRaw : "Ongoing";
  const category = String(p.category || "General Maintenance").trim();
  const title = String(p.title || "").trim();
  const description = String(p.description || "").trim();
  const vendor = String(p.vendor || "").trim();
  const startDate = String(p.startDate || "").trim();
  const startPrecision = String(p.startPrecision || "Exact").trim() === "Approx" ? "Approx" : "Exact";
  const endDate = String(p.endDate || "").trim();
  const endPrecision = String(p.endPrecision || "Approx").trim() === "Exact" ? "Exact" : "Approx";
  const costAmount = Math.max(0, Number(p.costAmount || 0));
  const costPrecision = String(p.costPrecision || "Approx").trim() === "Exact" ? "Exact" : "Approx";
  const progressPct = stage === "Completed" ? 100 : Math.max(0, Math.min(100, Number(p.progressPct || (stage === "Upcoming" ? 0 : 25))));

  if (!title) return { ok: false, error: "Maintenance Job Title is required." };

  const sh = getMaintenanceJobsSheet();
  const jobId = String(p.jobId || "").trim() || ("MJOB-" + Date.now());
  const nowIso = new Date().toISOString();
  const byLabel = `${user.name} (${user.position || user.subRole || user.role})`;
  const rowArr = [
    jobId, stage, safeCell(category), safeCell(title), safeCell(description), safeCell(vendor),
    startDate ? "'" + startDate : "", startPrecision,
    endDate ? "'" + endDate : "", endPrecision,
    costAmount, costPrecision, progressPct, safeCell(byLabel), nowIso
  ];

  let updated = false;
  if (p.jobId && sh.getLastRow() > 1) {
    const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || "").trim() === jobId) {
        sh.getRange(i + 2, 1, 1, 15).setValues([rowArr]);
        updated = true;
        break;
      }
    }
  }
  if (!updated) sh.appendRow(rowArr);

  clearPortalCache();
  if (Boolean(p.notifyResidents)) {
    const costTxt = costAmount > 0 ? ` • Cost: ₹${costAmount.toLocaleString("en-IN")} (${costPrecision})` : "";
    dispatchPortalNotification({
      type: "MAINTENANCE",
      title: `🛠️ ${stage} Maintenance: ${title}`,
      body: `${category}${endDate ? ` • Ends: ${endDate} (${endPrecision})` : ""}${costTxt}`,
      targetScope: "All",
      flatNo: "ALL",
      sentBy: byLabel
    });
  }
  logAudit(user.name, user.subRole || user.role, updated ? "MAINT_JOB_UPDATED" : "MAINT_JOB_ADDED", `${stage}: ${title}`);
  return { ok: true, jobId, message: `Maintenance job "${title}" (${stage}) saved successfully!` };
}

function deleteMaintenanceJob(p, user) {
  requireSubRole(user, ["Admin", "Ment"]);
  const jobId = String(p.jobId || "").trim();
  if (!jobId) return { ok: false, error: "Job ID required." };
  const sh = getMaintenanceJobsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Job not found." };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === jobId) {
      sh.deleteRow(i + 2);
      clearPortalCache();
      return { ok: true, message: "Maintenance job deleted." };
    }
  }
  return { ok: false, error: "Job not found." };
}

function uploadMaintenanceAttachmentToDrive(attObj) {
  if (!attObj || !attObj.base64) return { url: "", name: "" };
  const rawB64 = String(attObj.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 8 * 1024 * 1024) throw new Error("Attachment exceeds 8 MB limit.");
  const origName = String(attObj.fileName || "Maintenance_Guideline").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(attObj.mimeType || "application/pdf");
  const brand = getSocietyBrandGAS();
  const folderName = `${brand.shortCode}_Maintenance_Docs`;
  const it = DriveApp.getFoldersByName(folderName);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, `${Date.now()}_${origName}`));
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return { url: file.getUrl(), name: origName };
}

function publishMaintenanceGuideline(p, user) {
  requireSubRole(user, ["Admin", "Ment"]);
  const title = String(p.title || "").trim();
  const category = String(p.category || "Maintenance Guideline").trim();
  const message = String(p.message || "").trim();
  const targetPortal = String(p.targetPortal || "All").trim();
  if (!title || !message) return { ok: false, error: "Title and Advice/Guideline Message are required." };

  let attUrl = "", attName = "";
  if (p.attachment && p.attachment.base64) {
    const up = uploadMaintenanceAttachmentToDrive(p.attachment);
    attUrl = up.url;
    attName = up.name;
  }

  const guideId = "MGUIDE-" + Date.now();
  const sender = `${user.name} (${user.position || user.subRole || user.role})`;
  getMaintenanceGuidelinesSheet().appendRow([
    guideId, safeCell(title), safeCell(category), safeCell(message), safeCell(targetPortal),
    safeCell(attUrl), safeCell(attName), safeCell(sender), getTodayStrings().todayStr, "Active"
  ]);

  const pushRes = dispatchPortalNotification({
    type: "MAINTENANCE",
    title: `🛠️ Maintenance Guideline: ${title}`,
    body: message.slice(0, 175) + (attName ? ` [📎 ${attName}]` : ""),
    targetScope: targetPortal,
    flatNo: "ALL",
    sentBy: sender
  });
  clearPortalCache();
  return { ok: true, guideId, message: `Maintenance guideline published! (${pushRes.summary})` };
}

function toggleMaintenanceGuideline(p, user) {
  requireSubRole(user, ["Admin", "Ment"]);
  const guideId = String(p.guideId || "").trim();
  const sh = getMaintenanceGuidelinesSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Guideline not found." };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === guideId) {
      const next = String(rows[i][9] || "Active").trim() === "Hidden" ? "Active" : "Hidden";
      sh.getRange(i + 2, 10).setValue(next);
      clearPortalCache();
      return { ok: true, message: `Guideline is now ${next}.` };
    }
  }
  return { ok: false, error: "Guideline not found." };
}

function deleteMaintenanceGuideline(p, user) {
  requireSubRole(user, ["Admin", "Ment"]);
  const guideId = String(p.guideId || "").trim();
  const sh = getMaintenanceGuidelinesSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Guideline not found." };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === guideId) {
      sh.deleteRow(i + 2);
      clearPortalCache();
      return { ok: true, message: "Maintenance guideline deleted." };
    }
  }
  return { ok: false, error: "Guideline not found." };
}

function routeAuthenticated(action, p, user) {
  switch (action) {
    case "getDashboardData":
      if (p.forceRefresh) clearPortalCache();
      return getDashboardData(user);
    case "getAllSheetsRaw":
      if (!user.isElevated) throw new Error("Access denied.");
      return getAllSheetsRaw();
    case "registerPushDevice":
      return registerPushDevice(p, user);
    case "publishPendencyAlert":
      requireSubRole(user, ["Admin", "Head", "Account"]);
      return publishPendencyAlert(p, user);
    case "setSecuritiesEnabled":
      requireRole(user, ["Admin"]);
      return setSecuritiesEnabled(p, user);
    case "addSecurityGuard":
      requireRole(user, ["Admin"]);
      return addSecurityGuard(p, user);
    case "toggleSecurityGuardStatus":
      requireRole(user, ["Admin"]);
      return toggleSecurityGuardStatus(p, user);
    case "createVisitorRequest":
      requireRole(user, ["Securities"]);
      return createVisitorRequest(p, user);
    case "respondVisitorRequest":
      requireRole(user, ["Member", "Tenant"]);
      return respondVisitorRequest(p, user);
    case "markVisitorExited":
      requireRole(user, ["Securities"]);
      return markVisitorExited(p, user);
    case "createPreapprovedGuest":
      requireRole(user, ["Member", "Tenant"]);
      return createPreapprovedGuest(p, user);
    case "cancelPreapprovedGuest":
      requireRole(user, ["Member", "Tenant"]);
      return cancelPreapprovedGuest(p, user);
    case "checkInPreapprovedGuest":
      requireRole(user, ["Securities"]);
      return checkInPreapprovedGuest(p, user);
    case "getSecurityLiveUpdates":
      return getSecurityLiveUpdates(p, user);
    case "getGateEntriesReport":
      requireSubRole(user, ["Admin", "Head"]);
      return getGateEntriesReport(p, user);
    case "clearProjectVisitorList":
      return clearProjectVisitorList(p, user);
    case "markNoticesSeen":
      return markNoticesSeen(p, user);
    case "getVehicleDirectory":
      return getVehicleDirectory(p, user);
    case "lookupVehicleByRegNo":
      return lookupVehicleByRegNo(p, user);
    case "lookupVehicleByQrToken":
      return lookupVehicleByQrToken(p, user);
    case "getContactDirectory":
      return getContactDirectory(p, user);
    case "saveCommitteePosition":
      return saveCommitteePosition(p, user);
    case "deleteCommitteePosition":
      return deleteCommitteePosition(p, user);
    case "saveSiteSettings":
      requireRole(user, ["Admin"]);
      return saveSiteSettings(p.settings, user);
    case "saveBankBalance":
      requireSubRole(user, ["Admin", "Account"]);
      return saveBankBalance(p, user);
    case "saveMaintenanceRates":
      requireSubRole(user, ["Admin", "Account"]);
      return saveMaintenanceRates(p, user);
    case "savePreviousPendency":
      requireSubRole(user, ["Admin", "Head", "Account"]);
      return savePreviousPendency(p, user);
    case "deletePreviousPendency":
      requireSubRole(user, ["Admin", "Head", "Account"]);
      return deletePreviousPendency(p, user);
    case "saveUpcomingExpenses":
      requireSubRole(user, ["Admin", "Account"]);
      return saveUpcomingExpenses(p, user);
    case "markUpcomingExpensePaid":
      requireSubRole(user, ["Admin", "Account"]);
      return markUpcomingExpensePaid(p, user);
    case "deleteUpcomingExpense":
      requireSubRole(user, ["Admin", "Account"]);
      return deleteUpcomingExpense(p, user);
    case "uploadKysmAttachment":
      requireRole(user, ["Member", "Tenant"]);
      return uploadKysmAttachment(p, user);
    case "saveKysmForm":
      requireRole(user, ["Member", "Tenant"]);
      return saveKysmForm(p, user);
    case "requestKysmRefill":
      requireSubRole(user, ["Admin", "Head"]);
      return requestKysmRefill(p, user);
    case "processSignup":
      requireRole(user, ["Admin"]);
      return processSignup(p.requestId, p.decision, user);
    case "processOwnerTenantSignup":
      requireRole(user, ["Member"]);
      return processOwnerTenantSignup(p.requestId, p.decision, user);
    case "changeOwnPassword":
      return changeOwnPassword(p, user);
    case "adminResetPassword":
      requireRole(user, ["Admin"]);
      return adminResetPassword(p, user);
    case "publishNotice":
      requireSubRole(user, ["Admin", "Head"]);
      return publishNotice(p, user);
    case "toggleNoticeStatus":
      requireSubRole(user, ["Admin", "Head"]);
      return toggleNoticeStatus(p.noticeId);
    case "deleteNotice":
      requireSubRole(user, ["Admin", "Head"]);
      return deleteNotice(p.noticeId);
    case "publishEvent":
      requireSubRole(user, ["Admin", "Head"]);
      return publishEvent(p, user);
    case "markEventsSeen":
      return markEventsSeen(p, user);
    case "toggleEventStatus":
      requireSubRole(user, ["Admin", "Head"]);
      return toggleEventStatus(p.eventId);
    case "deleteEvent":
      requireSubRole(user, ["Admin", "Head"]);
      return deleteEvent(p.eventId);
    case "createPoll":
      requireSubRole(user, ["Admin", "Head"]);
      return createPoll(p, user);
    case "togglePollStatus":
      requireSubRole(user, ["Admin", "Head"]);
      return togglePollStatus(p.pollId);
    case "deletePoll":
      requireSubRole(user, ["Admin", "Head"]);
      return deletePoll(p.pollId);
    case "addReceipt":
      requireSubRole(user, ["Admin", "Account"]);
      return addReceipt(p, user);
    case "addExpense":
      requireSubRole(user, ["Admin", "Account"]);
      return addExpense(p, user);
    case "settleAdvanceExpense":
      requireSubRole(user, ["Admin", "Account"]);
      return settleAdvanceExpense(p, user);
    case "attachAccountRecordFile":
      requireSubRole(user, ["Admin", "Account"]);
      return attachAccountRecordFile(p, user);
    case "getRulesHandbook":
      return getRulesHandbook(p, user);
    case "uploadRulesHandbook":
      return uploadRulesHandbook(p, user);
    case "getCommAdminUsers":
      return getCommAdminUsers(p, user);
    case "saveCommPermissions":
      return saveCommPermissions(p, user);
    case "registerCommPublicKey":
      return registerCommPublicKey(p, user);
    case "sendSecureChatMessage":
      return sendSecureChatMessage(p, user);
    case "uploadSecureChatAttachment":
      return uploadSecureChatAttachment(p, user);
    case "getSecureChatAttachment":
      return getSecureChatAttachment(p, user);
    case "getSecureChatUpdates":
      return getSecureChatUpdates(p, user);
    case "initiateVoiceCall":
      return initiateVoiceCall(p, user);
    case "answerVoiceCall":
      return answerVoiceCall(p, user);
    case "pushVoiceCallIce":
      return pushVoiceCallIce(p, user);
    case "endVoiceCall":
      return endVoiceCall(p, user);
    case "pollVoiceCallSignal":
      return pollVoiceCallSignal(p, user);
    case "createGroupCallRoom":
      return createGroupCallRoom(p, user);
    case "inviteToGroupCall":
      return inviteToGroupCall(p, user);
    case "respondGroupCall":
      return respondGroupCall(p, user);
    case "pushGroupCallSignal":
      return pushGroupCallSignal(p, user);
    case "pollGroupCallRoom":
      return pollGroupCallRoom(p, user);
    case "markCommCallsSeen":
      return markCommCallsSeen(p, user);
    case "getElectionState":
      return getElectionState(p, user);
    case "saveElectionConfig":
      return saveElectionConfig(p, user);
    case "saveElectionCandidate":
      return saveElectionCandidate(p, user);
    case "deleteElectionCandidate":
      return deleteElectionCandidate(p, user);
    case "saveElectionOfflineData":
      return saveElectionOfflineData(p, user);
    case "listCandidateFolderPhotos":
      return listCandidateFolderPhotos(p, user);
    case "castElectionVote":
      return castElectionVote(p, user);
    case "sendElectionReminderManual":
      return sendElectionReminderManual(p, user);
    case "deleteCmsMedia":
      return deleteCmsMedia(p, user);
    case "uploadCommitteeMemberPhoto":
      return uploadCommitteeMemberPhoto(p, user);
    case "deleteCommitteeMemberPhoto":
      return deleteCommitteeMemberPhoto(p, user);
    case "uploadCandidateLibraryPhoto":
      return uploadCandidateLibraryPhoto(p, user);
    case "deleteCandidateLibraryPhoto":
      return deleteCandidateLibraryPhoto(p, user);
    case "updateCandidatePhoto":
      return updateCandidatePhoto(p, user);
    case "adminSaveMember":
      return adminSaveMember(p, user);
    case "adminDeleteMember":
      return adminDeleteMember(p, user);
    case "adminEditTenant":
      return adminEditTenant(p, user);
    case "restoreArchivedResident":
      return restoreArchivedResident(p, user);
    case "adminForceLogoutDevices":
      return adminForceLogoutDevices(p, user);
    case "getResidentHistory":
      return getResidentHistory(p, user);
    case "memberSetFlatStatus":
      return memberSetFlatStatus(p, user);
    case "memberEditTenant":
      return memberEditTenant(p, user);
    case "decideTenantKysmByOwner":
      return decideTenantKysmByOwner(p, user);
    case "saveMaintenanceJob":
      return saveMaintenanceJob(p, user);
    case "deleteMaintenanceJob":
      return deleteMaintenanceJob(p, user);
    case "publishMaintenanceGuideline":
      return publishMaintenanceGuideline(p, user);
    case "toggleMaintenanceGuideline":
      return toggleMaintenanceGuideline(p, user);
    case "deleteMaintenanceGuideline":
      return deleteMaintenanceGuideline(p, user);
    case "addCashBankEntry":
      requireSubRole(user, ["Admin", "Account"]);
      return addCashBankEntry(p, user);
    case "addOldAccount":
      requireSubRole(user, ["Admin", "Account"]);
      return addOldAccount(p);
    case "manageCategory":
      requireSubRole(user, ["Admin", "Account"]);
      return manageCategory(p, user);
    case "submitVote":
      requireRole(user, ["Member", "Tenant"]);
      return submitVote(p, user);
    case "saveTenantDetails":
      requireRole(user, ["Member", "Admin"]);
      return saveTenantDetails(p, user);
    case "deleteTenant":
      requireRole(user, ["Member", "Admin"]);
      return deleteTenant(p, user);
    default:
      return { ok: false, error: "Unknown action: " + action };
  }
}

function requireRole(user, allowed) {
  if (!allowed.includes(user.role)) throw new Error("Access denied for role: " + user.role);
}

function requireSubRole(user, allowed) {
  if (!allowed.includes(user.role) && !allowed.includes(user.subRole)) {
    throw new Error("Insufficient privileges for this operation.");
  }
}

/* ==================== BANK BALANCE & SETTINGS ==================== */

function saveSettingsKeys(obj) {
  const sh = getOrCreateSheet(SHEETS.SETTINGS, ["Key", "Value"]);
  const rows = sh.getDataRange().getValues();
  const map = {};
  rows.slice(1).forEach((r, idx) => { map[String(r[0] || "").trim()] = idx + 2; });
  Object.keys(obj).forEach(k => {
    if (map[k]) sh.getRange(map[k], 2).setValue(obj[k]);
    else sh.appendRow([k, obj[k]]);
  });
  _EXEC_SETTINGS_CACHE = null;
}

function saveSiteSettings(newSettings, user) {
  const clean = Object.assign({}, newSettings || {});
  if (clean.headerImageDataUrl) clean.headerImageDeleted = "false";
  if (clean.footerImageDataUrl) clean.footerImageDeleted = "false";
  saveSettingsKeys(clean);
  clearPortalCache();
  logAudit(user.name, user.role, "UPDATE_CMS", "Updated site settings");
  return { ok: true, message: "Site settings saved successfully." };
}

function saveBankBalance({ bankBalance, bankNote, bankBalanceMode }, user) {
  const modeRaw = String(bankBalanceMode || "ALL_TX").trim().toUpperCase();
  const mode = (modeRaw === "SNAPSHOT" || modeRaw === "AUTO") ? modeRaw : "ALL_TX";
  const { todayStr } = getTodayStrings();

  if (mode === "AUTO") {
    saveSettingsKeys({
      sharedBankBalance: "",
      bankBalanceMode: "AUTO",
      bankNote: String(bankNote || "Auto-calculated from Opening Balance + all sheet transactions").trim(),
      bankUpdatedBy: user.name,
      bankUpdatedAt: "'" + todayStr,
      bankUpdatedIso: new Date().toISOString()
    });
    clearPortalCache();
    logAudit(user.name, user.subRole, "UPDATE_BANK_BALANCE", "Mode: AUTO (Full Ledger)");
    return { ok: true, message: "Switched to Auto-Calculate from Full Ledger! Society Bank Account now reflects Opening Balance + all bank receipts − all withdrawals/handovers − all bank expenses." };
  }

  const bal = Number(bankBalance);
  if (isNaN(bal)) return { ok: false, error: "Please enter a valid Bank Account Balance." };
  saveSettingsKeys({
    sharedBankBalance: bal,
    bankBalanceMode: mode,
    bankNote: String(bankNote || "").trim(),
    bankUpdatedBy: user.name,
    bankUpdatedAt: "'" + todayStr,
    bankUpdatedIso: new Date().toISOString()
  });
  clearPortalCache();
  logAudit(user.name, user.subRole, "UPDATE_BANK_BALANCE", `Bank Balance: ₹${bal} (${mode})`);
  return {
    ok: true,
    message: mode === "SNAPSHOT"
      ? `Passbook Snapshot (₹${bal.toLocaleString("en-IN")}) locked! Only NEW transactions entered after this moment will adjust it.`
      : `Starting Bank Balance (₹${bal.toLocaleString("en-IN")}) saved! ALL bank receipts, withdrawals/handovers & bank expenses in your sheet are now applied live.`
  };
}

/* ==================== PASSWORD MANAGEMENT ==================== */

function updateSheetPassword(role, targetId, newPassword, verifyCurrentPw) {
  const cleanNew = String(newPassword || "").trim();
  if (cleanNew.length < 4) return { ok: false, error: "New password must be at least 4 characters." };

  if (role === "Admin") {
    const props = PropertiesService.getScriptProperties();
    const stored = props.getProperty("ADMIN_PASS_HASH") || hashPassword(DEFAULT_ADMIN_PASSWORD);
    if (verifyCurrentPw !== null && !verifyPassword(verifyCurrentPw, stored)) {
      return { ok: false, error: "Current Admin password is incorrect." };
    }
    props.setProperty("ADMIN_PASS_HASH", hashPassword(cleanNew));
    return { ok: true, message: "Admin password updated successfully." };
  }

  if (role === "Securities") {
    if (verifyCurrentPw !== null) {
      return { ok: false, error: "Securities (Gate Entry) accounts are not permitted to change their own password." };
    }
    const secSh = findSecuritiesSheet();
    if (!secSh || secSh.getLastRow() < 1) return { ok: false, error: "Securities sheet not found or empty." };
    const parsed = parseSecuritiesSheetRows(secSh);
    const t = String(targetId || "").trim().toLowerCase();
    const rec = parsed.records.find(r => r.username.toLowerCase() === t);
    if (!rec) return { ok: false, error: "Security username not found in Column A of Securities sheet." };
    secSh.getRange(rec.row, 2).setValue("'" + hashPassword(cleanNew));
    clearPortalCache();
    return { ok: true, message: `Password updated in Column B of "${secSh.getName()}" sheet for "${rec.username}".` };
  }

  let sh = null;
  let matchFn = null;

  if (role === "Member") {
    sh = findSheetCI(SHEETS.FLATS);
    matchFn = (r, h) => {
      const iFlat = h.findIndex(x => x.includes("flat"));
      return iFlat > -1 && String(r[iFlat] || "").trim().toLowerCase() === String(targetId).trim().toLowerCase();
    };
  } else if (role === "Society") {
    sh = findSheetCI(SHEETS.POSITIONS);
    matchFn = (r, h) => {
      const iPos = h.indexOf("position");
      return iPos > -1 && String(r[iPos] || "").trim().toLowerCase() === String(targetId).trim().toLowerCase();
    };
  } else if (role === "Tenant") {
    sh = getTenantSheet();
    const parts = String(targetId || "").split("::");
    const tNameTarget = String(parts[0] || "").trim().toLowerCase();
    const tFlatTarget = String(parts[1] || "").trim().toLowerCase();
    matchFn = (r, h) => {
      const iName = h.findIndex(x => x.includes("tenant name") || x.includes("tanent name"));
      const iFlat = h.findIndex(x => x.includes("flat no"));
      const iStatus = h.findIndex(x => x.includes("tenant status") || x.includes("tanent status"));
      const st = iStatus > -1 ? String(r[iStatus] || "Active").trim().toLowerCase() : "active";
      if (/vacated|removed|deleted|inactive/.test(st)) return false;
      const nameMatch = iName > -1 && String(r[iName] || "").trim().toLowerCase() === tNameTarget;
      const flatMatch = !tFlatTarget || (iFlat > -1 && String(r[iFlat] || "").trim().toLowerCase() === tFlatTarget);
      return nameMatch && flatMatch;
    };
  } else {
    return { ok: false, error: "Invalid portal role." };
  }

  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Target sheet not found or empty." };
  const rows = sh.getDataRange().getValues();
  const h = rows[0].map(x => String(x || "").trim().toLowerCase());
  const idxPass = h.indexOf("password");
  if (idxPass === -1) return { ok: false, error: "Password column not found in " + sh.getName() };

  let rowIndex = -1;
  for (let i = 1; i < rows.length; i++) {
    if (matchFn(rows[i], h)) {
      rowIndex = i + 1;
      break;
    }
  }
  if (rowIndex === -1) return { ok: false, error: "Account not found in " + sh.getName() };

  if (verifyCurrentPw !== null && !verifyPassword(verifyCurrentPw, rows[rowIndex - 1][idxPass])) {
    return { ok: false, error: "Current password is incorrect." };
  }

  sh.getRange(rowIndex, idxPass + 1).setValue("'" + hashPassword(cleanNew));
  try {
    const pwDateCol = ensurePasswordChangedColumn(sh);
    sh.getRange(rowIndex, pwDateCol + 1).setValue(new Date().toISOString());
  } catch (e) {}
  clearPortalCache();
  return { ok: true, message: `Password updated and saved in "${sh.getName()}" sheet.` };
}

function changeOwnPassword({ currentPassword, newPassword }, user) {
  if (user.role === "Securities") {
    return { ok: false, error: "Securities (Gate Entry) accounts are not permitted to change their password. Please contact Admin." };
  }
  if (user.role === "Admin" && user.isElevated) {
    const cleanNew = String(newPassword || "").trim();
    if (cleanNew.length < 4) return { ok: false, error: "New password must be at least 4 characters." };
    const props = PropertiesService.getScriptProperties();
    const stored = props.getProperty("ELEVATED_PASS_HASH") || DEFAULT_ELEVATED_PASS_HASH;
    if (!verifyPassword(String(currentPassword || "").trim(), stored)) {
      return { ok: false, error: "Current password is incorrect." };
    }
    props.setProperty("ELEVATED_PASS_HASH", hashPassword(cleanNew));
    logAudit("ElevatedAdmin", "Admin", "CHANGE_OWN_PASSWORD", "Updated elevated password");
    return { ok: true, message: "Password updated successfully." };
  }
  const targetId = user.role === "Tenant" ? `${user.name}::${user.flatNo}` : user.loginId;
  const res = updateSheetPassword(user.role, targetId, newPassword, String(currentPassword || ""));
  if (res.ok) logAudit(user.name, user.role, "CHANGE_OWN_PASSWORD", `Updated own password (${user.loginId})`);
  return res;
}

function adminResetPassword({ targetRole, targetId, newPassword }, user) {
  const res = updateSheetPassword(targetRole, targetId, newPassword, null);
  if (res.ok) logAudit(user.name, "Admin", "ADMIN_RESET_PASSWORD", `${targetRole}: ${targetId}`);
  return res;
}

/* ==================== FAST DASHBOARD, PENDENCY, UPCOMING EXPENSES & KYSM ==================== */

function buildUnifiedVehicleDirectory(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const sheetMap = {};
  sheets.forEach(s => { sheetMap[s.getName().trim().toLowerCase()] = s; });

  const flatPhoneMap = {};
  try {
    const flatsSh = sheetMap[SHEETS.FLATS.toLowerCase()];
    if (flatsSh && flatsSh.getLastRow() > 1) {
      readSheetFast(flatsSh, 10, false).rows.forEach(f => {
        const fNo = String(f["Flat No."] || "").trim().toLowerCase();
        const mob = String(f["Mobile Number"] || "").replace(/\D/g, "").slice(-10);
        if (fNo && mob) flatPhoneMap[fNo] = mob;
      });
    }
  } catch (e) {
    Logger.log("VehicleDir flatPhoneMap warning: " + e.message);
  }

  const vehicles = [];

  // 1. KYSM Resident Vehicles
  try {
    const kysmSh = getKysmSheet(sheets);
    if (kysmSh && kysmSh.getLastRow() > 1) {
      const kCols = Math.max(1, Math.min(kysmSh.getLastColumn(), 25));
      const kRows = kysmSh.getRange(2, 1, kysmSh.getLastRow() - 1, kCols).getValues();
      kRows.forEach(r => {
        const flatNo = String(r[2] || "").trim();
        const role = String(r[3] || "Member").trim();
        const residentName = String(r[4] || "").trim();
        const sheetPhone = String(r[6] || "").replace(/\D/g, "").slice(-10);
        let fd = null;
        try {
          fd = JSON.parse(String(r[11] || "") + String(r[15] || "") + String(r[16] || "") + String(r[17] || "") || "null");
        } catch (e) {}
        if (!fd || !Array.isArray(fd.vehicles)) return;
        const formPhone = String(fd.contactNo || "").replace(/\D/g, "").slice(-10);
        const contactNo = formPhone || sheetPhone || (role.toLowerCase() === "member" ? (flatPhoneMap[flatNo.toLowerCase()] || "") : "");

        fd.vehicles.forEach((vh, idx) => {
          const regNo = String(vh?.regNo || "").trim().toUpperCase();
          const model = String(vh?.model || "").trim();
          if (!regNo && !model) return;
          const vType = normalizeVehicleTypeLabel(vh?.type || "");
          const qrToken = buildVehicleQrToken(flatNo, role, regNo || model, vType, idx + 1);
          const ownerCommKey = role.toLowerCase() === "tenant"
            ? `Tenant::${residentName || "Tenant"}::${flatNo}`
            : `Member::${flatNo}`;
          vehicles.push({
            source: "KYSM Resident",
            regNo: regNo || "—",
            regNoNorm: normalizeVehicleRegNo(regNo),
            model: model || "—",
            vehicleType: vType,
            fuel: String(vh?.fuel || "").trim(),
            rtoType: String(vh?.rtoType || "").trim(),
            flatNo,
            ownerName: residentName || "Resident",
            roleLabel: role,
            contactNo,
            ownerCommKey,
            qrToken,
            slotNo: idx + 1,
            loggedAt: formatDateYMD(r[12] || r[13]),
            status: String(r[7] || "Submitted").trim(),
            extraNote: `Slot #${idx + 1}`
          });
        });
      });
    }
  } catch (e) {
    Logger.log("VehicleDir KYSM warning: " + e.message);
  }

  // 2. Visitor Log Vehicles
  try {
    const visList = readVisitorRequestsList(sheets, 200, false);
    visList.forEach(v => {
      const regNo = String(v.vehicleNo || "").trim().toUpperCase();
      if (!regNo || /^(on foot|none|na|n\/a|-)$/i.test(regNo)) return;
      vehicles.push({
        source: "Gate Visitor Log",
        regNo,
        model: v.category || "Visitor Vehicle",
        vehicleType: v.category || "Visitor",
        fuel: "",
        rtoType: "",
        flatNo: v.flatNo,
        ownerName: v.visitorName || "Visitor",
        roleLabel: "Visitor",
        contactNo: "",
        loggedAt: String(v.entryTime || "").slice(0, 10),
        status: v.status || "Pending",
        extraNote: [v.purpose, v.loggedBy ? `Guard: ${v.loggedBy}` : ""].filter(Boolean).join(" • ")
      });
    });
  } catch (e) {
    Logger.log("VehicleDir Visitor warning: " + e.message);
  }

  // 3. Pre-Approved Guest Vehicles
  try {
    const guestList = readPreapprovedGuestsList(sheets, 150);
    guestList.forEach(g => {
      const regNo = String(g.vehicleNo || "").trim().toUpperCase();
      if (!regNo || /^(on foot|none|na|n\/a|-)$/i.test(regNo)) return;
      vehicles.push({
        source: "Pre-Approved Guest",
        regNo,
        model: g.category || "Guest Vehicle",
        vehicleType: g.category || "Guest",
        fuel: "",
        rtoType: "",
        flatNo: g.flatNo,
        ownerName: g.guestName || "Guest",
        roleLabel: `Guest (Flat ${g.flatNo})`,
        contactNo: "",
        loggedAt: String(g.expectedDate || "").slice(0, 10),
        status: g.status || "Expected",
        extraNote: g.requestedBy ? `Invited by ${g.requestedBy} (${g.role})` : ""
      });
    });
  } catch (e) {
    Logger.log("VehicleDir Guest warning: " + e.message);
  }

  return vehicles;
}

function buildResidentContactDirectory(allSheets) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = allSheets || ss.getSheets();
  const sheetMap = {};
  sheets.forEach(s => { sheetMap[s.getName().trim().toLowerCase()] = s; });

  const posByFlat = {};
  try {
    const posSh = sheetMap[SHEETS.POSITIONS.toLowerCase()];
    if (posSh && posSh.getLastRow() > 1) {
      readSheetFast(posSh, 10, false).rows.forEach(p => {
        const pos = String(p["Position"] || "").trim();
        const fNo = String(p["Flat No."] || p["Flat No"] || "").trim().toLowerCase();
        const nm = String(p["Name"] || "").trim();
        if (fNo && pos) {
          if (!posByFlat[fNo]) posByFlat[fNo] = [];
          posByFlat[fNo].push(nm ? `${pos} (${nm})` : pos);
        }
      });
    }
  } catch (e) {}

  const kysmMemberPhone = {};
  const kysmTenantPhoneByKey = {};
  const kysmTenantPhoneByFlat = {};
  try {
    const kysmSh = getKysmSheet(sheets);
    if (kysmSh && kysmSh.getLastRow() > 1) {
      const kCols = Math.max(1, Math.min(kysmSh.getLastColumn(), 18));
      const kRows = kysmSh.getRange(2, 1, kysmSh.getLastRow() - 1, kCols).getValues();
      kRows.forEach(r => {
        const fNo = String(r[2] || "").trim().toLowerCase();
        const role = String(r[3] || "Member").trim().toLowerCase();
        const name = String(r[4] || "").trim().toLowerCase();
        let phone = String(r[6] || "").replace(/\D/g, "").slice(-10);
        if (!phone) {
          try {
            const fd = JSON.parse(String(r[11] || "") + String(r[15] || "") + String(r[16] || "") + String(r[17] || "") || "null");
            if (fd && fd.contactNo) phone = String(fd.contactNo).replace(/\D/g, "").slice(-10);
          } catch (e) {}
        }
        if (!fNo || !phone) return;
        if (role === "tenant") {
          if (name) kysmTenantPhoneByKey[`${fNo}::${name}`] = phone;
          kysmTenantPhoneByFlat[fNo] = phone;
        } else {
          kysmMemberPhone[fNo] = phone;
        }
      });
    }
  } catch (e) {}

  const signupTenantPhone = {};
  try {
    const sgSh = sheetMap[SHEETS.SIGNUPS.toLowerCase()];
    if (sgSh && sgSh.getLastRow() > 1) {
      readSheetFast(sgSh, 10, false).rows.forEach(s => {
        if (String(s["Requested Role"] || "").trim().toLowerCase() !== "tenant") return;
        const fNo = String(s["Login ID / Flat No"] || "").trim().toLowerCase();
        const nm = String(s["Full Name"] || "").trim().toLowerCase();
        const mob = String(s["Mobile"] || "").replace(/\D/g, "").slice(-10);
        if (fNo && mob) {
          if (nm) signupTenantPhone[`${fNo}::${nm}`] = mob;
          signupTenantPhone[fNo] = mob;
        }
      });
    }
  } catch (e) {}

  const contacts = [];

  // 1. All Members (Flat Owners)
  try {
    const flatsSh = sheetMap[SHEETS.FLATS.toLowerCase()];
    if (flatsSh && flatsSh.getLastRow() > 1) {
      readSheetFast(flatsSh, 12, false).rows.forEach(f => {
        const flatNo = String(f["Flat No."] || "").trim();
        if (!flatNo) return;
        const fKey = flatNo.toLowerCase();
        const ownerName = String(f["Owner Name"] || "").trim() || `Flat ${flatNo} Owner`;
        const sheetMob = String(f["Mobile Number"] || "").replace(/\D/g, "").slice(-10);
        const mobile = sheetMob || kysmMemberPhone[fKey] || "";
        contacts.push({
          role: "Member",
          flatNo,
          tower: String(f["Tower/ Wing"] || "").trim(),
          name: ownerName,
          mobile,
          ownerName,
          positionBadge: (posByFlat[fKey] || []).join(", ")
        });
      });
    }
  } catch (e) {
    Logger.log("ContactDir Flats warning: " + e.message);
  }

  // 2. All Active Tenants
  try {
    const tSh = getTenantSheet(sheets);
    if (tSh && tSh.getLastRow() > 1) {
      readSheetFast(tSh, 16, false).rows.forEach(t => {
        const flatNo = String(t["Flat No."] || "").trim();
        const tenantName = String(t["Tenant Name"] || "").trim();
        const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
        if (!flatNo || !tenantName || /vacated|removed|deleted|inactive/.test(st)) return;
        const fKey = flatNo.toLowerCase();
        const tKey = `${fKey}::${tenantName.toLowerCase()}`;
        const rawMob = String(t["Mobile Number"] || t["Mobile"] || t["Contact No."] || t["Phone"] || "").replace(/\D/g, "").slice(-10);
        const mobile = rawMob || kysmTenantPhoneByKey[tKey] || signupTenantPhone[tKey] || kysmTenantPhoneByFlat[fKey] || signupTenantPhone[fKey] || "";
        contacts.push({
          role: "Tenant",
          flatNo,
          tower: String(t["Tower/ Wing"] || "").trim(),
          name: tenantName,
          mobile,
          ownerName: String(t["Flat Owner"] || "").trim(),
          positionBadge: ""
        });
      });
    }
  } catch (e) {
    Logger.log("ContactDir Tenants warning: " + e.message);
  }

  contacts.sort((a, b) => {
    const cmp = a.flatNo.localeCompare(b.flatNo, undefined, { numeric: true });
    if (cmp !== 0) return cmp;
    return a.role === "Member" ? -1 : 1;
  });
  return contacts;
}

function getContactDirectory(p, user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return {
    ok: true,
    fetchedAt: new Date().toISOString(),
    contactDirectory: buildResidentContactDirectory(ss.getSheets())
  };
}

function saveCommitteePosition(p, user) {
  requireRole(user, ["Admin"]);
  const position = String(p.position || "").trim();
  const service = String(p.service || "Committee").trim();
  const flatNo = String(p.flatNo || "").trim();
  const memberName = String(p.memberName || "").trim();
  const password = String(p.password || "").trim();
  const rowIndex = Number(p.rowIndex || 0);
  const originalPosition = String(p.originalPosition || "").trim();

  if (!position || !memberName) {
    return { ok: false, error: "Position Title and Committee Member Name are required." };
  }

  let sh = findSheetCI(SHEETS.POSITIONS);
  if (!sh) {
    sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEETS.POSITIONS);
    sh.appendRow(["Position", "Service", "Flat No.", "Name", "Password"]);
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(["Position", "Service", "Flat No.", "Name", "Password"]);
  }

  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const hLow = headers.map(x => x.toLowerCase());

  const ensureCol = (matchFn, defaultLabel) => {
    let idx = hLow.findIndex(matchFn);
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(defaultLabel);
      headers.push(defaultLabel);
      hLow.push(defaultLabel.toLowerCase());
    }
    return idx;
  };

  const idxPos = ensureCol(x => x === "position", "Position");
  const idxSvc = ensureCol(x => x === "service", "Service");
  const idxFlat = ensureCol(x => x.includes("flat"), "Flat No.");
  const idxName = ensureCol(x => x === "name", "Name");
  const idxPass = ensureCol(x => x === "password", "Password");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) {
    targetRow = rowIndex;
  } else if (originalPosition) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxPos] || "").trim().toLowerCase() === originalPosition.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  } else {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxPos] || "").trim().toLowerCase() === position.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }

  if (targetRow >= 2) {
    sh.getRange(targetRow, idxPos + 1).setValue(safeCell(position));
    sh.getRange(targetRow, idxSvc + 1).setValue(safeCell(service));
    sh.getRange(targetRow, idxFlat + 1).setValue(safeCell(flatNo));
    sh.getRange(targetRow, idxName + 1).setValue(safeCell(memberName));
    if (password) {
      if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
      sh.getRange(targetRow, idxPass + 1).setValue("'" + hashPassword(password));
    }
    clearPortalCache();
    logAudit(user.name, "Admin", "COMMITTEE_POSITION_UPDATED", `${position} -> ${memberName} (Flat ${flatNo || "N/A"}) [${service}]`);
    return { ok: true, message: `Updated ${position}: ${memberName}${flatNo ? " (Flat " + flatNo + ")" : ""}!` };
  }

  const newRow = new Array(headers.length).fill("");
  newRow[idxPos] = safeCell(position);
  newRow[idxSvc] = safeCell(service);
  newRow[idxFlat] = safeCell(flatNo);
  newRow[idxName] = safeCell(memberName);
  const initPw = password || "Society@123";
  if (initPw.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
  newRow[idxPass] = "'" + hashPassword(initPw);
  sh.appendRow(newRow);

  clearPortalCache();
  logAudit(user.name, "Admin", "COMMITTEE_POSITION_ADDED", `${position} -> ${memberName} (Flat ${flatNo || "N/A"}) [${service}]`);
  return {
    ok: true,
    message: `Assigned ${position} to ${memberName}${flatNo ? " (Flat " + flatNo + ")" : ""}!${!password ? " (Default password: Society@123)" : ""}`
  };
}

function deleteCommitteePosition(p, user) {
  requireRole(user, ["Admin"]);
  const rowIndex = Number(p.rowIndex || 0);
  const position = String(p.position || "").trim();
  const sh = findSheetCI(SHEETS.POSITIONS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Society Positions sheet is empty." };

  const rows = sh.getDataRange().getValues();
  const hLow = rows[0].map(x => String(x || "").trim().toLowerCase());
  const idxPos = hLow.indexOf("position");

  let targetRow = -1;
  if (rowIndex >= 2 && rowIndex <= rows.length) {
    if (!position || idxPos === -1 || String(rows[rowIndex - 1][idxPos] || "").trim().toLowerCase() === position.toLowerCase()) {
      targetRow = rowIndex;
    }
  }
  if (targetRow === -1 && position && idxPos > -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idxPos] || "").trim().toLowerCase() === position.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: "Committee position not found." };

  sh.deleteRow(targetRow);
  clearPortalCache();
  logAudit(user.name, "Admin", "COMMITTEE_POSITION_DELETED", position || `Row ${targetRow}`);
  return { ok: true, message: `Removed committee position "${position || "Entry"}".` };
}

function normalizeVehicleRegNo(raw) {
  return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizeVehicleTypeLabel(raw) {
  const s = String(raw || "").trim();
  const low = s.toLowerCase();
  if (low.includes("car") || low.includes("4w") || low.includes("suv") || low.includes("sedan")) return "Car";
  if (low.includes("bike") || low.includes("motor")) return "Bike";
  if (low.includes("scoot") || low.includes("activa") || low.includes("moped")) return "Scooter";
  return s || "Car";
}

function buildVehicleQrToken(flatNo, role, regNo, vehicleType, slotNo) {
  const pepper = getOrCreateCommVaultPepper();
  const payload = [
    String(flatNo || "").trim().toUpperCase(),
    String(role || "Member").trim().toUpperCase(),
    normalizeVehicleRegNo(regNo),
    normalizeVehicleTypeLabel(vehicleType).toUpperCase(),
    String(slotNo || 1)
  ].join("|");
  const sig = Utilities.computeHmacSha256Signature("VEHQR::" + payload, pepper);
  let hex = "";
  for (let i = 0; i < Math.min(sig.length, 9); i++) {
    hex += ("0" + (sig[i] & 0xFF).toString(16)).slice(-2);
  }
  const typeCode = normalizeVehicleTypeLabel(vehicleType).slice(0, 1).toUpperCase();
  const roleCode = String(role || "Member").trim().toLowerCase() === "tenant" ? "T" : "M";
  return `VQR1-${roleCode}${typeCode}-${hex.toUpperCase()}`;
}

function buildMyKysmVehiclesList(user, allSheets) {
  if (!user) return [];
  const uRole = String(user.role || "").trim().toLowerCase();
  if (uRole !== "member" && uRole !== "tenant") return [];
  const uFlat = String(user.flatNo || "").trim().toLowerCase();
  const uName = String(user.name || "").trim().toLowerCase();
  if (!uFlat) return [];

  const allVeh = buildUnifiedVehicleDirectory(allSheets);
  return allVeh.filter(v => {
    if (v.source !== "KYSM Resident") return false;
    if (String(v.flatNo || "").trim().toLowerCase() !== uFlat) return false;
    const vRole = String(v.roleLabel || "Member").trim().toLowerCase();
    if (vRole !== uRole) return false;
    if (uRole === "tenant" && uName) {
      const vOwner = String(v.ownerName || "").trim().toLowerCase();
      if (vOwner && vOwner !== uName) return false;
    }
    return true;
  });
}

function enrichVehicleForContactActions(v, viewerUser, permMap) {
  const copy = Object.assign({}, v);
  const pm = permMap || getCommPermissionsMap();
  const viewerKey = getUserCommKey(viewerUser);
  const viewerAcc = getCommAccessForUser(viewerKey, getCommRoleKey(viewerUser), pm);
  const ownerKey = String(v.ownerCommKey || "").trim();
  const isSelfVehicle = ownerKey && ownerKey.toLowerCase() === viewerKey.toLowerCase();

  let canChatWithOwner = false;
  let canCallWithOwner = false;
  if (ownerKey && !isSelfVehicle && v.source === "KYSM Resident") {
    const ownerRoleKey = resolveCommRoleKeyFromUserKey(ownerKey);
    const ownerAcc = getCommAccessForUser(ownerKey, ownerRoleKey, pm);
    canChatWithOwner = Boolean(viewerAcc.canChat && ownerAcc.canChat);
    canCallWithOwner = Boolean(viewerAcc.canCall && ownerAcc.canCall);
  }
  copy.isSelfVehicle = Boolean(isSelfVehicle);
  copy.canChatWithOwner = canChatWithOwner;
  copy.canCallWithOwner = canCallWithOwner;
  return copy;
}

function getVehicleDirectory(p, user) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const isMemberOrTenant = user.role === "Member" || user.role === "Tenant";
  if (isMemberOrTenant) {
    return {
      ok: true,
      privacyMode: true,
      fetchedAt: new Date().toISOString(),
      vehicleDirectory: [],
      myRegisteredVehicles: buildMyKysmVehiclesList(user, allSheets)
    };
  }
  return {
    ok: true,
    privacyMode: false,
    fetchedAt: new Date().toISOString(),
    vehicleDirectory: buildUnifiedVehicleDirectory(allSheets),
    myRegisteredVehicles: []
  };
}

function lookupVehicleByRegNo(p, user) {
  const rawQuery = String((p && p.regNo) || "").trim();
  const normQ = normalizeVehicleRegNo(rawQuery);
  if (normQ.length < 4) {
    return { ok: false, error: "Please enter the complete Vehicle Registration Number (at least 4 letters/digits, e.g., RJ14XC0377)." };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const allVeh = buildUnifiedVehicleDirectory(allSheets);
  const pm = getCommPermissionsMap();

  const matches = allVeh.filter(v => {
    const vNorm = normalizeVehicleRegNo(v.regNo);
    return vNorm && vNorm === normQ;
  }).map(v => enrichVehicleForContactActions(v, user, pm));

  return {
    ok: true,
    query: rawQuery.toUpperCase(),
    matches
  };
}

function lookupVehicleByQrToken(p, user) {
  const tokenRaw = String((p && p.vehQr) || "").trim();
  if (!tokenRaw || tokenRaw.length < 6) {
    return { ok: false, error: "Invalid or empty vehicle QR code." };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const allVeh = buildUnifiedVehicleDirectory(allSheets);
  const pm = getCommPermissionsMap();
  const tokenUp = tokenRaw.toUpperCase();
  const normFallback = normalizeVehicleRegNo(tokenRaw);

  let found = allVeh.find(v => v.source === "KYSM Resident" && String(v.qrToken || "").toUpperCase() === tokenUp);
  if (!found && !tokenUp.startsWith("VQR1-") && normFallback.length >= 6) {
    found = allVeh.find(v => v.source === "KYSM Resident" && normalizeVehicleRegNo(v.regNo) === normFallback);
  }
  if (!found) {
    return { ok: false, error: "Vehicle sticker QR code not found or registration was removed from KYSM." };
  }

  return {
    ok: true,
    vehicle: enrichVehicleForContactActions(found, user, pm)
  };
}

function getDashboardData(user) {
  const dashCacheKey = user.role !== "Securities"
    ? `DASH_${BACKEND_VERSION}_${getCacheVersion()}_${user.role}_${user.subRole || ""}_${String(user.loginId || "").toLowerCase()}`
    : "";
  if (dashCacheKey) {
    const cachedDash = getCachedJson(dashCacheKey);
    if (cachedDash && cachedDash.ok) {
      cachedDash.user = user;
      return cachedDash;
    }
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const sheetMap = {};
  allSheets.forEach(s => { sheetMap[s.getName().trim().toLowerCase()] = s; });
  const getSh = (...names) => {
    for (const n of names) {
      const found = sheetMap[String(n).trim().toLowerCase()];
      if (found) return found;
    }
    return null;
  };

  const data = { ok: true, user };
  const isManager = user.role === "Admin" || user.subRole === "Head";

  const settings = {};
  const setSh = getSh(SHEETS.SETTINGS);
  if (setSh && setSh.getLastRow() > 1) {
    setSh.getDataRange().getValues().slice(1).forEach(r => {
      if (r[0]) settings[String(r[0]).trim()] = r[1];
    });
  }
  data.publicSettings = settings;
  const secEnabled = isSecuritiesEnabled(settings);
  data.securitiesEnabled = secEnabled;

  // ISOLATED SECURITIES PORTAL: Zero society dashboards, zero finances, zero mobile numbers
  if (user.role === "Securities") {
    if (!secEnabled) {
      return { ok: false, error: "Securities portal has been disabled by Admin." };
    }
    const flatsShSec = getSh(SHEETS.FLATS);
    const fReadSec = readSheetFast(flatsShSec, 8, false);
    const tShSec = getTenantSheet(allSheets);
    const tByFlatSec = {};
    const tListByFlatSec = {};
    if (tShSec && tShSec.getLastRow() > 1) {
      readSheetFast(tShSec, 15, false).rows.forEach(t => {
        const fNo = String(t["Flat No."] || "").trim();
        const tName = String(t["Tenant Name"] || "").trim();
        const tId = String(t["Tenant ID"] || "").trim();
        const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
        if (fNo && tName && !/vacated|removed|deleted|inactive/.test(st)) {
          const k = fNo.toLowerCase();
          tByFlatSec[k] = tByFlatSec[k] ? (tByFlatSec[k] + ", " + tName) : tName;
          if (!tListByFlatSec[k]) tListByFlatSec[k] = [];
          tListByFlatSec[k].push({
            tenantId: tId,
            tenantName: tName,
            loginId: `${tName}::${fNo}`
          });
        }
      });
    }
    data.gateFlats = (fReadSec.rows || []).filter(f => String(f["Flat No."] || "").trim()).map(f => {
      const fNo = String(f["Flat No."] || "").trim();
      return {
        flatNo: fNo,
        ownerName: String(f["Owner Name"] || "").trim(),
        tenantNames: tByFlatSec[fNo.toLowerCase()] || "",
        tenants: tListByFlatSec[fNo.toLowerCase()] || []
      };
    });
    data.visitorRequests = readVisitorRequestsList(allSheets, 80);
    data.preapprovedGuests = readPreapprovedGuestsList(allSheets, 80);
    data.myNotifications = [];
    data.vehicleDirectory = buildUnifiedVehicleDirectory(allSheets);
    data.contactDirectory = buildResidentContactDirectory(allSheets);
    data.rulesHandbook = readActiveRulesHandbook(allSheets);
    const secCommPerms = getCommPermissionsMap(settings);
    data.commPermissions = secCommPerms;
    data.myCommKey = getUserCommKey(user);
    data.myCommAccess = getCommAccessForUser(data.myCommKey, getCommRoleKey(user), secCommPerms);
    data.commKeySeed = (data.myCommAccess.canChat || data.myCommAccess.canCall) ? getUserCommVaultSeed(data.myCommKey) : "";
    const secKeysMap = (data.myCommAccess.canChat || data.myCommAccess.canCall) ? readCommKeysMap(allSheets) : {};
    const mySecKeyRec = secKeysMap[data.myCommKey.toLowerCase()] || null;
    data.myEncryptedPrivKey = mySecKeyRec ? mySecKeyRec.encryptedPrivKey : "";
    data.myServerPubKeyJwk = mySecKeyRec ? mySecKeyRec.publicKeyJwk : "";
    data.commDirectory = (data.myCommAccess.canChat || data.myCommAccess.canCall)
      ? buildCommDirectory(allSheets, secCommPerms, data.myCommKey, false)
      : [];
    data.commBadges = getCommBadgeCountsForUser(data.myCommKey, data.myCommAccess, allSheets);
    data.pushMeta = {
      fcmConfigured: Boolean(PropertiesService.getScriptProperties().getProperty("FCM_PROJECT_ID")),
      activeDevices: getActivePushDevices().length
    };
    return data;
  }

  // 1. Notices & Read Receipts
  const noticeSh = getSh(SHEETS.NOTICES) || getOrCreateNoticeSheet(allSheets);
  const rawNotices = readSheetFast(noticeSh, 12, false).rows
    .filter(n => String(n["Notice ID"] || "").trim() && String(n["Title"] || "").trim())
    .reverse();

  const readsByNotice = {};
  if (isManager) {
    const nrSh = getSh(SHEETS.NOTICE_READS) || getNoticeReadsSheet(allSheets);
    if (nrSh && nrSh.getLastRow() > 1) {
      nrSh.getRange(2, 1, nrSh.getLastRow() - 1, 6).getValues().forEach(r => {
        const nId = String(r[0] || "").trim();
        if (!nId) return;
        if (!readsByNotice[nId]) readsByNotice[nId] = [];
        readsByNotice[nId].push({
          role: String(r[1] || "").trim(),
          flatNo: String(r[2] || "").trim(),
          name: String(r[3] || "").trim(),
          loginId: String(r[4] || "").trim(),
          seenAt: String(r[5] || "").trim()
        });
      });
    }
  }

  const allNotices = rawNotices.map(n => {
    const copy = Object.assign({}, n);
    copy.attachmentUrl = String(n["Attachment URL"] || "").trim();
    copy.attachmentName = String(n["Attachment Name"] || "").trim();
    let recips = [];
    try { recips = JSON.parse(String(n["Target Recipients JSON"] || "[]") || "[]"); } catch (e) {}
    copy.targetRecipients = Array.isArray(recips) ? recips : [];
    if (isManager) {
      copy.seenBy = readsByNotice[String(n["Notice ID"] || "").trim()] || [];
    }
    return copy;
  });

  data.allNotices = isManager ? allNotices : [];
  data.notices = allNotices.filter(n => {
    if (String(n["Status"] || "Active").trim().toLowerCase() === "hidden") return false;
    const t = String(n["Target Portal"] || "All").trim().toLowerCase();
    const recips = n.targetRecipients || [];
    if (user.role === "Admin") return true;
    if (recips.length > 0 || t.startsWith("individual")) {
      if (user.subRole === "Head") return true;
      return recips.some(r => {
        const rRole = String(r.role || "").trim().toLowerCase();
        const rLogin = String(r.loginId || "").trim().toLowerCase();
        const rName = String(r.name || "").trim().toLowerCase();
        const rFlat = String(r.flatNo || "").trim().toLowerCase();
        if (rRole && rRole !== String(user.role || "").trim().toLowerCase()) return false;
        if (rLogin && rLogin === String(user.loginId || "").trim().toLowerCase()) return true;
        if (rFlat && rName && rFlat === String(user.flatNo || "").trim().toLowerCase() && rName === String(user.name || "").trim().toLowerCase()) return true;
        return false;
      });
    }
    if (t.includes("committee")) {
      if (user.subRole === "Head") return true;
      return user.role === "Society" && String(user.loginId || "").trim().toLowerCase() !== "head";
    }
    if (user.role === "Society") return true;
    if (user.role === "Member") return t.includes("all") || t.includes("member");
    if (user.role === "Tenant") return t.includes("all") || t.includes("tenant");
    return t.includes("all");
  });

  // 1B. Society Events & Read Receipts (Exact Same Visibility Rules as Notices)
  const eventSh = getSh(SHEETS.EVENTS) || getOrCreateEventsSheet(allSheets);
  const rawEvents = readSheetFast(eventSh, 14, false).rows
    .filter(ev => String(ev["Event ID"] || "").trim() && String(ev["Title"] || "").trim())
    .reverse();

  const readsByEvent = {};
  if (isManager) {
    const erSh = getSh(SHEETS.EVENT_READS) || getEventReadsSheet(allSheets);
    if (erSh && erSh.getLastRow() > 1) {
      erSh.getRange(2, 1, erSh.getLastRow() - 1, 6).getValues().forEach(r => {
        const eId = String(r[0] || "").trim();
        if (!eId) return;
        if (!readsByEvent[eId]) readsByEvent[eId] = [];
        readsByEvent[eId].push({
          role: String(r[1] || "").trim(),
          flatNo: String(r[2] || "").trim(),
          name: String(r[3] || "").trim(),
          loginId: String(r[4] || "").trim(),
          seenAt: String(r[5] || "").trim()
        });
      });
    }
  }

  const allEvents = rawEvents.map(ev => {
    const copy = Object.assign({}, ev);
    copy["Event Date"] = formatDateYMD(ev["Event Date"]) || String(ev["Event Date"] || "").trim();
    copy["Date"] = formatDateYMD(ev["Date"]) || String(ev["Date"] || "").trim();
    copy.attachmentUrl = String(ev["Attachment URL"] || "").trim();
    copy.attachmentName = String(ev["Attachment Name"] || "").trim();
    let recips = [];
    try { recips = JSON.parse(String(ev["Target Recipients JSON"] || "[]") || "[]"); } catch (e) {}
    copy.targetRecipients = Array.isArray(recips) ? recips : [];
    if (isManager) {
      copy.seenBy = readsByEvent[String(ev["Event ID"] || "").trim()] || [];
    }
    return copy;
  });

  data.allEvents = isManager ? allEvents : [];
  data.events = allEvents.filter(ev => {
    if (String(ev["Status"] || "Active").trim().toLowerCase() === "hidden") return false;
    const t = String(ev["Target Portal"] || "All").trim().toLowerCase();
    const recips = ev.targetRecipients || [];
    if (user.role === "Admin") return true;
    if (recips.length > 0 || t.startsWith("individual")) {
      if (user.subRole === "Head") return true;
      return recips.some(r => {
        const rRole = String(r.role || "").trim().toLowerCase();
        const rLogin = String(r.loginId || "").trim().toLowerCase();
        const rName = String(r.name || "").trim().toLowerCase();
        const rFlat = String(r.flatNo || "").trim().toLowerCase();
        if (rRole && rRole !== String(user.role || "").trim().toLowerCase()) return false;
        if (rLogin && rLogin === String(user.loginId || "").trim().toLowerCase()) return true;
        if (rFlat && rName && rFlat === String(user.flatNo || "").trim().toLowerCase() && rName === String(user.name || "").trim().toLowerCase()) return true;
        return false;
      });
    }
    if (t.includes("committee")) {
      if (user.subRole === "Head") return true;
      return user.role === "Society" && String(user.loginId || "").trim().toLowerCase() !== "head";
    }
    if (user.role === "Society") return true;
    if (user.role === "Member") return t.includes("all") || t.includes("member");
    if (user.role === "Tenant") return t.includes("all") || t.includes("tenant");
    return t.includes("all");
  });

  // 2. FLAT Details (Col G = Flat Type / BHK, Col H = Open / Closed)
  const flatsSh = getSh(SHEETS.FLATS);
  const flatRead = readSheetFast(flatsSh, 12, false);
  const flatRows = (flatRead.matrix || []).slice(1).map((row, i) => {
    const obj = flatRead.rows[i] || {};
    obj._row = i + 2;
    obj._flatType = String(row[6] || obj["Flat Type"] || obj["BHK"] || obj["Type"] || "").trim();
    obj._flatStatus = String(row[7] || obj["Status"] || obj["Occupancy"] || obj["Flat Status"] || "Open").trim();
    return obj;
  }).filter(f => String(f["Flat No."] || "").trim());

  const flatOwnerMap = {};
  flatRows.forEach(f => {
    flatOwnerMap[String(f["Flat No."] || "").trim()] = String(f["Owner Name"] || "").trim();
  });

  // 3. Polls & Votes
  const pollSh = getSh(SHEETS.POLLING);
  const voteSh = getSh(SHEETS.POLL_VOTES);
  const rawPolls = readSheetFast(pollSh, 10, false).rows
    .filter(pl => String(pl["Poll ID"] || "").trim() && String(pl["Title"] || "").trim())
    .reverse();
  const votes = readSheetFast(voteSh, 10, false).rows;

  const formatPoll = (pl) => {
    let questions = [];
    try { questions = JSON.parse(pl["Questions JSON"] || "[]"); } catch (e) {}
    const pollVotes = votes.filter(v => String(v["Poll ID"]) === String(pl["Poll ID"]));
    const userVoted = pollVotes.some(v => String(v["Voter ID"]) === String(user.loginId) && v["Role"] === user.role);

    const results = questions.map((q, qIdx) => {
      const counts = {}, votersByChoice = {};
      (q.choices || []).forEach(c => { counts[c] = 0; votersByChoice[c] = []; });
      pollVotes.forEach(v => {
        let ans = [];
        try { ans = JSON.parse(v["Answers JSON"] || "[]"); } catch (e) {}
        const picked = ans[qIdx];
        if (picked && counts[picked] !== undefined) {
          counts[picked]++;
          const flat = String(v["Flat No."] || v["Voter ID"] || "").trim();
          const name = String(v["Voter Name"] || flatOwnerMap[flat] || v["Voter ID"] || "Member").trim();
          votersByChoice[picked].push(
            flat && name.toLowerCase() !== flat.toLowerCase() ? `${name} (Flat ${flat})` : `${name} (${v["Role"] || "Voter"})`
          );
        }
      });
      return { question: q.text, counts, votersByChoice, totalVotes: pollVotes.length };
    });

    return {
      pollId: pl["Poll ID"],
      title: pl["Title"],
      target: pl["Target Portal"] || "All",
      status: String(pl["Status"] || "Active").trim(),
      createdBy: pl["Created By"] || "",
      createdAt: formatDateYMD(pl["Created At"]),
      totalVotes: pollVotes.length,
      questions,
      results,
      userVoted
    };
  };

  data.allPolls = isManager ? rawPolls.map(formatPoll) : [];
  data.polls = rawPolls.filter(pl => {
    if (String(pl["Status"] || "Active").trim().toLowerCase() === "hidden") return false;
    const t = String(pl["Target Portal"] || "All").trim().toLowerCase();
    if (user.role === "Admin" || user.role === "Society") return true;
    if (user.role === "Member") return t.includes("all") || t.includes("member");
    if (user.role === "Tenant") return t.includes("all") || t.includes("tenant");
    return false;
  }).map(formatPoll);

  // 4. Tenants (Keep archived rows in sheet; show only Active tenants in portals)
  const tenantSh = getTenantSheet(allSheets);
  const rawTenants = readSheetFast(tenantSh, 15, false).rows;
  const activeTenantByFlat = {};
  const activeTenants = rawTenants.map((t, idx) => {
    const copy = Object.assign({}, t);
    delete copy["Password"];
    copy._row = idx + 2;
    copy["PV Doc"] = copy["PV Doc"] || copy["Police Verification File"] || "";
    copy["Police Verification Status"] = copy["Police Verification Status"] || copy["Police Verification"] || "Pending";
    copy["Rent Deed Start Date"] = formatDateYMD(copy["Rent Deed Start Date"]);
    copy["Rent Deed End Date"] = formatDateYMD(copy["Rent Deed End Date"]);
    copy._status = String(copy["Tenant Status"] || copy["Tanent Status"] || "Active").trim();
    return copy;
  }).filter(t => {
    if (!String(t["Flat No."] || t["Tenant Name"] || "").trim()) return false;
    return !/vacated|removed|deleted|inactive/i.test(t._status);
  });

  activeTenants.forEach(t => {
    const fNo = String(t["Flat No."] || "").trim();
    if (fNo && t["Tenant Name"]) activeTenantByFlat[fNo] = String(t["Tenant Name"]).trim();
  });

  if (user.role === "Tenant") {
    const todayYmd = getTodayStrings().todayStr;
    const myFlatLow = String(user.flatNo || "").trim().toLowerCase();
    const myNameLow = String(user.name || "").trim().toLowerCase();
    const myTenRec = activeTenants.find(t =>
      String(t["Flat No."] || "").trim().toLowerCase() === myFlatLow &&
      (!myNameLow || String(t["Tenant Name"] || "").trim().toLowerCase() === myNameLow)
    ) || activeTenants.find(t => String(t["Flat No."] || "").trim().toLowerCase() === myFlatLow);

    const endYmd = myTenRec ? String(myTenRec["Rent Deed End Date"] || "").trim().slice(0, 10) : "";
    if (endYmd && /^\d{4}-\d{2}-\d{2}$/.test(endYmd) && endYmd < todayYmd) {
      const flatRowMatch = flatRows.find(f => String(f["Flat No."] || "").trim().toLowerCase() === myFlatLow);
      return {
        ok: true,
        user,
        tenantTenureExpired: true,
        tenantExpiryInfo: {
          tenantName: String(myTenRec["Tenant Name"] || user.name || ""),
          flatNo: String(myTenRec["Flat No."] || user.flatNo || ""),
          ownerName: String(myTenRec["Flat Owner"] || (flatRowMatch ? flatRowMatch["Owner Name"] : "") || "Flat Owner"),
          ownerMobile: flatRowMatch ? String(flatRowMatch["Mobile Number"] || "").trim() : "",
          startDate: String(myTenRec["Rent Deed Start Date"] || "").trim().slice(0, 10),
          endDate: endYmd,
          todayStr: todayYmd
        },
        publicSettings: settings
      };
    }
  }

  // 5. Accounts
  const recSh = getReceiptsSheet(allSheets);
  const expSh = getExpensesSheet(allSheets);
  const oldSh = getSh(SHEETS.OLD_ACC);
  const cbSh = getSh(SHEETS.CASH_BANK);

  const recRead = readSheetFast(recSh, 25, true);
  const expRead = readSheetFast(expSh, 25, true);
  const oldRead = readSheetFast(oldSh, 14, false);
  const cbRead = readSheetFast(cbSh, 15, false);

  const receives = recRead.rows.filter(r =>
    String(r["Receipt ID"] || r["Date"] || r["Flat No."] || r["Amount"] || "").trim()
  );
  const expenses = expRead.rows.filter(r =>
    String(r["Expense ID"] || r["Date"] || r["Category"] || r["Amount"] || "").trim()
  );
  const oldAcc = oldRead.rows.filter(r => String(r["Record Type"] || "").trim());

  receives.forEach(r => { r["Date"] = formatDateYMD(r["Date"]); });
  expenses.forEach(e => { e["Date"] = formatDateYMD(e["Date"]); });

  const paymentCategories = recRead.colZ.length ? recRead.colZ : ["Monthly Maintenance", "Dues", "Penalties", "Other"];
  const expenseCategories = expRead.colZ.length
    ? expRead.colZ
    : [...new Set(expenses.map(e => String(e["Category"] || "").trim()).filter(Boolean))];

  const paidMonthsByFlat = {};
  const paidMonthsByFlatCI = {};
  receives.forEach(r => {
    const fNo = String(r["Flat No."] || "").trim();
    const fKey = fNo.toLowerCase();
    const months = normalizeCoveredMonths(r["Covered Months"]);
    if (months.length) r["Covered Months"] = months.join(", ");
    if (fNo && months.length) {
      if (!paidMonthsByFlat[fNo]) paidMonthsByFlat[fNo] = [];
      if (!paidMonthsByFlatCI[fKey]) paidMonthsByFlatCI[fKey] = [];
      months.forEach(ym => {
        if (!paidMonthsByFlat[fNo].includes(ym)) paidMonthsByFlat[fNo].push(ym);
        if (!paidMonthsByFlatCI[fKey].includes(ym)) paidMonthsByFlatCI[fKey].push(ym);
      });
    }
  });

  // Previous / Old Committee Pendency Records
  const oldPendingByFlatCI = {};
  const oldPendingMonthsByFlatCI = {};
  const oldPendencyRecords = [];
  let totalOldCommitteePending = 0;

  oldRead.rows.forEach((r, idx) => {
    if (String(r["Record Type"] || "").trim() !== "MEMBER_PENDENCY") return;
    const fNo = String(r["Flat No."] || "").trim();
    const fKey = fNo.toLowerCase();
    const st = String(r["Status"] || "Pending").trim();
    const amt = Number(r["Opening Balance / Pending Amount"] || 0);
    const pMonths = normalizeCoveredMonths(r["Pending Months"]).sort();

    oldPendencyRecords.push({
      _row: idx + 2,
      pendencyId: String(r["Pendency ID"] || ""),
      flatNo: fNo,
      ownerName: String(r["Owner Name"] || flatOwnerMap[fNo] || "").trim(),
      description: String(r["Description"] || "").trim(),
      pendingMonths: pMonths,
      ratePerMonth: Number(r["Rate Per Month"] || 0),
      amount: amt,
      status: st,
      updatedBy: String(r["Updated By"] || "").trim(),
      updatedAt: formatDateYMD(r["Updated Date"])
    });

    if (st !== "Cleared" && amt > 0) {
      totalOldCommitteePending = Math.round((totalOldCommitteePending + amt) * 100) / 100;
      oldPendingByFlatCI[fKey] = Math.round(((oldPendingByFlatCI[fKey] || 0) + amt) * 100) / 100;
      if (pMonths.length) {
        if (!oldPendingMonthsByFlatCI[fKey]) oldPendingMonthsByFlatCI[fKey] = [];
        pMonths.forEach(ym => { if (!oldPendingMonthsByFlatCI[fKey].includes(ym)) oldPendingMonthsByFlatCI[fKey].push(ym); });
      }
    }
  });

  const oldPendingByFlat = {};
  flatRows.forEach(f => {
    const fNo = String(f["Flat No."] || "").trim();
    const val = oldPendingByFlatCI[fNo.toLowerCase()] || 0;
    if (val > 0) oldPendingByFlat[fNo] = val;
  });

  const openingBalance = oldAcc
    .filter(r => r["Record Type"] === "COMMITTEE_OPENING_BALANCE")
    .reduce((s, r) => s + Number(r["Opening Balance / Pending Amount"] || 0), 0);
  const totalReceived = receives.reduce((s, r) => s + Number(r["Amount"] || 0), 0);
  const totalExpenses = expenses.reduce((s, r) => s + Number(r["Amount"] || 0), 0);
  const netBalance = openingBalance + totalReceived - totalExpenses;

  const cashBankLogs = cbRead.rows
    .filter(l => String(l["Transaction Type"] || "").trim())
    .map(l => { l["Date"] = formatDateYMD(l["Date"]); return l; })
    .reverse();

  const holdingMap = getCashHoldingBalanceMap(cashBankLogs, expenses, receives);
  const cashHoldings = Object.entries(holdingMap)
    .filter(([, amt]) => amt > 0.009)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
  const totalCashInHand = cashHoldings.reduce((s, h) => s + h.amount, 0);

  const { currentYM } = getTodayStrings();
  const currentMonthExpenses = expenses.filter(e => formatDateYM(e["Date"]) === currentYM);
  const currentMonthExpensesTotal = Math.round(
    currentMonthExpenses.reduce((s, e) => s + Number(e["Amount"] || 0), 0) * 100
  ) / 100;

  // Upcoming & Regular Unpaid Expenses
  const upSh = getSh(SHEETS.UPCOMING_EXP) || getUpcomingExpensesSheet(allSheets);
  const upcomingExpenses = readSheetFast(upSh, 12, false).rows
    .filter(u => String(u["Upcoming ID"] || "").trim() && String(u["Status"] || "Unpaid").trim().toLowerCase() !== "paid")
    .map(u => {
      const m = formatDateYM(u["Month"]) || String(u["Month"] || "").trim();
      return {
        upcomingId: String(u["Upcoming ID"] || "").trim(),
        expenseType: String(u["Expense Type"] || "Regular").trim(),
        title: String(u["Title"] || "").trim(),
        month: m,
        isPastDue: Boolean(m && m < currentYM),
        amount: Number(u["Amount"] || 0),
        dueDate: formatDateYMD(u["Due Date"]),
        remarks: String(u["Remarks"] || "").trim(),
        enteredBy: String(u["Entered By"] || "").trim()
      };
    })
    .sort((x, y) => String(x.month || "").localeCompare(String(y.month || "")));
  const totalUpcomingExpenses = Math.round(upcomingExpenses.reduce((s, u) => s + u.amount, 0) * 100) / 100;

  const maintRates = getMaintenanceRatesData(getSh(SHEETS.MAINT_RATES));
  const hasSharedBank = settings.sharedBankBalance !== undefined && String(settings.sharedBankBalance).trim() !== "";
  const publishedBankBalance = hasSharedBank ? Number(settings.sharedBankBalance) : openingBalance;
  const bankNote = String(settings.bankNote || "");
  const bankUpdatedBy = String(settings.bankUpdatedBy || "");
  const bankUpdatedAt = formatDateYMD(settings.bankUpdatedAt) || String(settings.bankUpdatedAt || "");
  const bankUpdatedIso = String(settings.bankUpdatedIso || "").trim();

  // Determine bank balance calculation mode:
  // - "AUTO": Opening Balance (Old Account) + ALL sheet bank transactions
  // - "ALL_TX": Published Starting Bank Balance + ALL sheet bank transactions (default for legacy sheets so NO handover/expense is ever skipped!)
  // - "SNAPSHOT": Published Passbook Snapshot + only transactions strictly AFTER bankUpdatedIso
  let bankBalanceMode = String(settings.bankBalanceMode || "").trim().toUpperCase();
  if (!hasSharedBank) {
    bankBalanceMode = "AUTO";
  } else if (!bankBalanceMode || !["AUTO", "ALL_TX", "SNAPSHOT"].includes(bankBalanceMode)) {
    bankBalanceMode = "ALL_TX";
  }

  const useSnapshotCutoff = bankBalanceMode === "SNAPSHOT";
  let bankBaselineMs = 0;
  if (useSnapshotCutoff) {
    if (bankUpdatedIso) {
      bankBaselineMs = Date.parse(bankUpdatedIso) || 0;
    } else if (settings.bankUpdatedAt) {
      bankBaselineMs = settings.bankUpdatedAt instanceof Date
        ? settings.bankUpdatedAt.getTime()
        : (Date.parse(String(settings.bankUpdatedAt).trim()) || 0);
    }
  }
  const bankBaselineYmd = useSnapshotCutoff
    ? (formatDateYMD(settings.bankUpdatedAt) || (bankUpdatedIso ? bankUpdatedIso.slice(0, 10) : ""))
    : "";

  let bankReceiptsAfter = 0;
  let bankDepositsAfter = 0;
  let bankWithdrawalsAfter = 0;
  let bankExpensesAfter = 0;
  let generalCashReceiptsAfter = 0;
  let generalCashExpensesAfter = 0;

  receives.forEach(r => {
    if (useSnapshotCutoff && !isAfterBankBaseline(r, bankBaselineMs, bankBaselineYmd)) return;
    const amt = Number(r["Amount"] || 0);
    if (isReceiptToBank(r)) {
      bankReceiptsAfter += amt;
    } else if (!getReceiptCommitteeHolder(r)) {
      generalCashReceiptsAfter += amt;
    }
  });

  cashBankLogs.forEach(l => {
    if (useSnapshotCutoff && !isAfterBankBaseline(l, bankBaselineMs, bankBaselineYmd)) return;
    const amt = Number(l["Amount"] || 0);
    if (isBankDepositLog(l)) {
      bankDepositsAfter += amt;
    } else if (isBankWithdrawalLog(l)) {
      bankWithdrawalsAfter += amt;
    }
  });

  expenses.forEach(e => {
    if (useSnapshotCutoff && !isAfterBankBaseline(e, bankBaselineMs, bankBaselineYmd)) return;
    const amt = Number(e["Amount"] || 0);
    const mode = String(e["Payment Mode"] || "").trim();
    if (isExpenseFromBank(e)) {
      bankExpensesAfter += amt;
    } else if (!mode.startsWith("Cash - ")) {
      generalCashExpensesAfter += amt;
    }
  });

  bankReceiptsAfter = Math.round(bankReceiptsAfter * 100) / 100;
  bankDepositsAfter = Math.round(bankDepositsAfter * 100) / 100;
  bankWithdrawalsAfter = Math.round(bankWithdrawalsAfter * 100) / 100;
  bankExpensesAfter = Math.round(bankExpensesAfter * 100) / 100;
  const generalCashNetAfter = Math.round((generalCashReceiptsAfter - generalCashExpensesAfter) * 100) / 100;
  const bankDeltaAfter = Math.round((bankReceiptsAfter + bankDepositsAfter - bankWithdrawalsAfter - bankExpensesAfter) * 100) / 100;

  const bankBaseForCalc = bankBalanceMode === "AUTO" ? openingBalance : publishedBankBalance;
  const bankBalance = Math.round((bankBaseForCalc + bankDeltaAfter) * 100) / 100;

  let startYM = String(settings.maintenanceStartMonth || "").trim();
  if (!/^\d{4}-\d{2}$/.test(startYM)) {
    const allPaidYMs = [];
    Object.values(paidMonthsByFlatCI).forEach(arr => {
      arr.forEach(ym => { if (/^\d{4}-\d{2}$/.test(ym) && ym <= currentYM) allPaidYMs.push(ym); });
    });
    allPaidYMs.sort();
    startYM = allPaidYMs.length ? allPaidYMs[0] : currentYM;
  }
  const trackingMonths = expandMonthRange(startYM, currentYM);

  const flatRateMap = {};
  const flatPendencyMap = {};

  const allFlatPendency = flatRows.map(f => {
    const fNo = String(f["Flat No."] || "").trim();
    const fKey = fNo.toLowerCase();
    const ri = calculateFlatMonthlyRate(f._flatType, f._flatStatus, maintRates.byKey);
    flatRateMap[fNo] = ri;

    const paidArr = (paidMonthsByFlatCI[fKey] || []).slice().sort();
    const paidSet = new Set(paidArr);
    const oldMonths = (oldPendingMonthsByFlatCI[fKey] || []).slice().sort();
    const oldMonthSet = new Set(oldMonths);
    const unpaidMonths = trackingMonths.filter(m => !paidSet.has(m) && !oldMonthSet.has(m));
    const oldPending = oldPendingByFlatCI[fKey] || 0;
    const monthsPendingAmount = Math.round(unpaidMonths.length * ri.applicableRate * 100) / 100;
    const flatPendingTotal = Math.round((oldPending + monthsPendingAmount) * 100) / 100;
    const currentMonthPaid = paidSet.has(currentYM);

    const record = {
      flatNo: fNo,
      ownerName: String(f["Owner Name"] || "").trim(),
      tenantName: activeTenantByFlat[fNo] || "",
      flatType: ri.flatType,
      flatStatus: ri.flatStatus,
      isClosed: ri.isClosed,
      monthlyRate: ri.applicableRate,
      paidCount: paidArr.length,
      lastPaidMonth: paidArr.length ? paidArr[paidArr.length - 1] : "Never Paid",
      unpaidMonths,
      unpaidMonthsCount: unpaidMonths.length,
      monthsPendingAmount,
      oldPending,
      oldPendingMonths: oldMonths,
      allPendingMonths: [...oldMonths, ...unpaidMonths].sort(),
      currentMonthDue: monthsPendingAmount,
      currentMonthPaid,
      flatPendingTotal,
      hasPendency: flatPendingTotal > 0
    };
    flatPendencyMap[fKey] = record;
    return record;
  });

  setCachedJson("PENDENCY_CACHE", flatPendencyMap, 300);

  const pendingList = allFlatPendency.filter(p => p.flatNo && p.hasPendency);
  const totalCurrentTenurePending = Math.round(
    allFlatPendency.reduce((s, p) => s + Number(p.monthsPendingAmount || 0), 0) * 100
  ) / 100;
  const pendingMaintenanceAmount = Math.round((totalCurrentTenurePending + totalOldCommitteePending) * 100) / 100;

  const myFlatKey = String(user.flatNo || "").trim().toLowerCase();
  const myPendency = (myFlatKey && myFlatKey !== "all" && flatPendencyMap[myFlatKey])
    ? flatPendencyMap[myFlatKey]
    : {
        flatNo: String(user.flatNo || ""),
        unpaidMonths: [],
        unpaidMonthsCount: 0,
        monthsPendingAmount: 0,
        oldPending: 0,
        oldPendingMonths: [],
        allPendingMonths: [],
        flatPendingTotal: 0,
        hasPendency: false
      };

  const totalFundsInflow = openingBalance + totalReceived;
  const totalFundAvailable = bankBalanceMode === "SNAPSHOT"
    ? Math.round((bankBalance + totalCashInHand + generalCashNetAfter) * 100) / 100
    : Math.round((bankBaseForCalc + totalReceived - totalExpenses) * 100) / 100;
  const expensesPlusPending = Math.round((totalExpenses + pendingMaintenanceAmount) * 100) / 100;
  const profitLoss = Math.round((totalFundAvailable - expensesPlusPending) * 100) / 100;
  const projectedFundWithPending = totalFundAvailable + pendingMaintenanceAmount;
  const profitLossPercent = totalFundAvailable > 0
    ? Math.round((profitLoss / totalFundAvailable) * 10000) / 100
    : 0;

  const posRows = readSheetFast(getSh(SHEETS.POSITIONS), 10, false).rows;
  const acctOfficer = posRows.find(p =>
    String(p["Service"] || "").toLowerCase().includes("account") ||
    String(p["Position"] || "").toLowerCase().includes("treasurer")
  );
  const accountSignatory = acctOfficer
    ? { name: String(acctOfficer["Name"] || "").trim(), position: String(acctOfficer["Position"] || "Treasurer").trim() }
    : { name: "Authorized Signatory", position: "Treasurer / Accounts" };

  const myPendingOld = oldPendingByFlatCI[myFlatKey] || 0;
  const myReceipts = receives.filter(r => String(r["Flat No."]).trim().toLowerCase() === myFlatKey);

  const chartReceipts = receives.map(r => ({ date: r["Date"], amount: Number(r["Amount"] || 0), category: String(r["Category"] || "") }));
  const chartExpenses = expenses.map(e => ({ date: e["Date"], amount: Number(e["Amount"] || 0), category: String(e["Category"] || "") }));

  data.accounts = {
    currentYM,
    maintenanceStartMonth: startYM,
    openingBalance,
    totalReceived,
    totalExpenses,
    currentMonthExpensesTotal,
    upcomingExpenses,
    totalUpcomingExpenses,
    totalFundsInflow,
    netBalance,
    bankBalance,
    publishedBankBalance: bankBaseForCalc,
    bankBalanceMode,
    bankDeltaAfter,
    bankReceiptsAfter,
    bankDepositsAfter,
    bankWithdrawalsAfter,
    bankExpensesAfter,
    generalCashNetAfter,
    hasSharedBank,
    bankNote,
    bankUpdatedBy,
    bankUpdatedAt,
    totalCashInHand,
    totalFundAvailable,
    totalCurrentTenurePending,
    totalOldCommitteePending,
    pendingMaintenanceAmount,
    expensesPlusPending,
    projectedFundWithPending,
    profitLoss,
    profitLossPercent,
    maintenanceRates: maintRates.list,
    flatRateMap,
    cashHoldings,
    cashBankLogs,
    chartReceipts,
    chartExpenses,
    currentMonthExpenses,
    pendingList,
    myPendency,
    accountSignatory,
    myPendingOld,
    myTotalPaid: myReceipts.reduce((s, r) => s + Number(r["Amount"] || 0), 0),
    receives: receives,
    expenses: expenses,
    oldAcc: oldAcc,
    paymentCategories,
    expenseCategories,
    paidMonthsByFlat,
    oldPendingByFlat,
    activeTenantByFlat
  };

  data.flats = flatRows.map((f, idx) => {
    const fNo = String(f["Flat No."] || "").trim();
    const ri = flatRateMap[fNo] || {};
    return {
      rowIndex: Number(f._row || (idx + 2)),
      tower: f["Tower/ Wing"] || "",
      flatNo: fNo,
      ownerName: f["Owner Name"] || "",
      mobile: f["Mobile Number"] || "",
      flatType: ri.flatType || f._flatType || "",
      flatStatus: ri.flatStatus || f._flatStatus || "Open",
      monthlyRate: ri.applicableRate || DEFAULT_MONTHLY_MAINTENANCE
    };
  });

  if (user.role === "Admin" || user.subRole === "Head") data.tenants = activeTenants;
  else if (user.role === "Member") {
    data.tenants = activeTenants.filter(t => String(t["Flat No."] || "").trim().toLowerCase() === myFlatKey);
  }

  if (user.role === "Admin" || user.subRole === "Head" || user.subRole === "Account") {
    data.oldPendencyRecords = oldPendencyRecords.reverse();
  }

  // 6. 2-Stage Signup Approvals (only read when Member or Admin)
  let allSignups = [];
  if (user.role === "Member" || user.role === "Admin") {
    const signupSh = getSh(SHEETS.SIGNUPS);
    allSignups = readSheetFast(signupSh, 10, false).rows.map(s => {
      const c = Object.assign({}, s);
      delete c["Password"];
      delete c["Password Hash"];
      return c;
    });
  }

  if (user.role === "Member") {
    data.ownerPendingTenants = allSignups.filter(s =>
      s["Requested Role"] === "Tenant" &&
      String(s["Login ID / Flat No"] || "").trim().toLowerCase() === myFlatKey &&
      String(s["Status"] || "").trim() === "Pending Owner"
    );
  }

  if (isManager || user.subRole === "Account") {
    data.allPositions = posRows
      .map((p, idx) => ({
        rowIndex: idx + 2,
        position: String(p["Position"] || "").trim(),
        service: String(p["Service"] || "Committee").trim(),
        flatNo: String(p["Flat No."] || p["Flat No"] || "").trim(),
        name: String(p["Name"] || "").trim(),
        photoUrl: String(p["Photo URL"] || p["PhotoUrl"] || "").trim(),
        photoFileId: String(p["Photo File ID"] || p["PhotoFileId"] || "").trim()
      }))
      .filter(p => p.position || p.name);
    data.allTenantsBrief = activeTenants.map(t => ({
      tenantName: String(t["Tenant Name"] || "").trim(),
      flatNo: String(t["Flat No."] || "").trim()
    }));
    try {
      data.allSecuritiesBrief = readAllSecuritiesList(allSheets).map(s => ({
        username: String(s.username || "").trim(),
        name: String(s.name || s.username || "").trim(),
        gate: String(s.gate || "").trim()
      })).filter(s => s.name);
    } catch (e) {
      data.allSecuritiesBrief = [];
    }
  }
  if (user.role === "Admin") {
    data.pendingSignups = allSignups.filter(s => ["Pending Admin", "Pending"].includes(String(s["Status"] || "").trim()));
    data.awaitingOwnerSignups = allSignups.filter(s => String(s["Status"] || "").trim() === "Pending Owner");
    data.allSecurities = readAllSecuritiesList(allSheets);
  }

  // 7. KYSM Form Status
  const kysmSh = getKysmSheet(allSheets);
  const kysmMatrix = kysmSh.getLastRow() > 1
    ? kysmSh.getRange(2, 1, kysmSh.getLastRow() - 1, Math.max(kysmSh.getLastColumn(), 18)).getValues()
    : [];
  const kysmRows = kysmMatrix
    .filter(r => {
      const fStr = String(r[2] || "").trim();
      if (!fStr && !String(r[0] || "").trim()) return false;
      if (!isManager && (user.role === "Member" || user.role === "Tenant")) {
        return fStr.toLowerCase() === myFlatKey;
      }
      return true;
    })
    .map(r => {
      let parsed = null;
      const fullJson = String(r[11] || "") + String(r[15] || "") + String(r[16] || "") + String(r[17] || "");
      try { parsed = JSON.parse(fullJson || "null"); } catch (e) {}
      return {
        kysmId: String(r[0] || "").trim(),
        recordNo: String(r[1] || "").trim(),
        flatNo: String(r[2] || "").trim(),
        role: String(r[3] || "Member").trim(),
        applicantName: String(r[4] || "").trim(),
        existenceType: String(r[5] || "").trim(),
        contactNo: String(r[6] || "").trim(),
        status: String(r[7] || "Pending").trim(),
        currentPage: Number(r[8] || 1),
        folderUrl: String(r[9] || "").trim(),
        refillRemark: String(r[10] || "").trim(),
        formData: parsed,
        submittedAt: formatDateYMD(r[12]),
        updatedAt: formatDateYMD(r[13]),
        updatedBy: String(r[14] || "").trim()
      };
    });

  if (user.role === "Member" || user.role === "Tenant") {
    const mine = kysmRows.find(r =>
      r.flatNo.toLowerCase() === myFlatKey &&
      r.role.toLowerCase() === user.role.toLowerCase() &&
      (user.role === "Member" || !r.applicantName || r.applicantName.toLowerCase() === String(user.name || "").trim().toLowerCase())
    ) || kysmRows.find(r => r.flatNo.toLowerCase() === myFlatKey && r.role.toLowerCase() === user.role.toLowerCase());

    data.myKysm = mine || {
      kysmId: "",
      recordNo: `${getSocietyBrandGAS().shortCode}/KYSM/24-25/09/R1/${user.flatNo}`,
      flatNo: String(user.flatNo || ""),
      role: user.role,
      applicantName: String(user.name || ""),
      status: "Pending",
      currentPage: 1,
      folderUrl: "",
      refillRemark: "",
      formData: null
    };
  }

  if (user.role === "Admin" || user.subRole === "Head") {
    const roster = [];
    const matchedIds = new Set();

    flatRows.forEach(f => {
      const fNo = String(f["Flat No."] || "").trim();
      const oName = String(f["Owner Name"] || "").trim();
      const rec = kysmRows.find(r => r.flatNo.toLowerCase() === fNo.toLowerCase() && r.role.toLowerCase() === "member");
      if (rec) matchedIds.add(rec.kysmId);
      roster.push(rec || {
        kysmId: "", recordNo: "", flatNo: fNo, role: "Member", applicantName: oName,
        existenceType: "Owner", contactNo: String(f["Mobile Number"] || ""),
        status: "Pending", currentPage: 0, folderUrl: "", refillRemark: "", formData: null, submittedAt: "", updatedAt: ""
      });
    });

    activeTenants.forEach(t => {
      const fNo = String(t["Flat No."] || "").trim();
      const tName = String(t["Tenant Name"] || "").trim();
      const rec = kysmRows.find(r =>
        r.flatNo.toLowerCase() === fNo.toLowerCase() &&
        r.role.toLowerCase() === "tenant" &&
        (!r.applicantName || r.applicantName.toLowerCase() === tName.toLowerCase())
      ) || kysmRows.find(r => r.flatNo.toLowerCase() === fNo.toLowerCase() && r.role.toLowerCase() === "tenant");
      if (rec) matchedIds.add(rec.kysmId);
      roster.push(rec || {
        kysmId: "", recordNo: "", flatNo: fNo, role: "Tenant", applicantName: tName,
        existenceType: "Tenant", contactNo: "",
        status: "Pending", currentPage: 0, folderUrl: "", refillRemark: "", formData: null, submittedAt: "", updatedAt: ""
      });
    });

    kysmRows.forEach(r => { if (!matchedIds.has(r.kysmId)) roster.push(r); });
    data.kysmRoster = roster;
  }

  // 8. In-App Notification Feed & Push Registration Count (read last 60 rows, STRICT privacy filtering)
  const notifSh = getNotifLogSheet(allSheets);
  const notifLastRow = notifSh.getLastRow();
  const notifStart = Math.max(2, notifLastRow - 59);
  const notifCols = Math.max(10, Math.min(notifSh.getLastColumn(), 13));
  const allNotifs = notifLastRow > 1
    ? notifSh.getRange(notifStart, 1, notifLastRow - notifStart + 1, notifCols).getValues().reverse()
    : [];
  const uRoleLow = String(user.role || "").trim().toLowerCase();
  const uNameLow = String(user.name || "").trim().toLowerCase();
  const uLoginLow = String(user.loginId || "").trim().toLowerCase();

  data.myNotifications = allNotifs.filter(r => {
    const nType = String(r[1] || "NOTICE").trim().toUpperCase();
    const scope = String(r[4] || "All").trim().toLowerCase();
    const fNo = String(r[5] || "ALL").trim().toLowerCase().replace(/^flat\s*/i, "");
    const tRole = String(r[10] || "").trim().toLowerCase();
    const tResident = String(r[11] || "").trim().toLowerCase();
    const tRecipJson = String(r[12] || "").trim();

    // 1. STRICT PRIVATE GATE ALERTS (VISITOR_ENTRY, VISITOR_DECISION, GUEST_ARRIVED, GUEST_PREAPPROVED):
    //    Visible ONLY to the respective flat's targeted Member or Tenant — NEVER to Admin, Master Admin,
    //    Committee Members, Head, Account, or any other flat/resident!
    if (nType === "VISITOR_ENTRY" || nType === "VISITOR_DECISION" || nType === "GUEST_ARRIVED" || nType === "GUEST_PREAPPROVED") {
      if (uRoleLow !== "member" && uRoleLow !== "tenant") return false;
      if (!myFlatKey || !fNo || fNo === "all" || fNo !== myFlatKey) return false;
      if (tRole && tRole !== uRoleLow) return false;
      if (uRoleLow === "tenant" && tResident && uNameLow && tResident !== uNameLow) return false;
      return true;
    }

    // 2. Securities-only internal alerts never belong in Member/Tenant/Admin/Committee bells
    if (scope.includes("securit")) return false;

    // 3. Per-flat alerts (e.g. PENDENCY): visible ONLY to that flat's Member or Tenant,
    //    and AUTOMATICALLY HIDDEN once the flat has paid current/advance maintenance (₹0 pending)!
    if (fNo && fNo !== "all") {
      if (uRoleLow !== "member" && uRoleLow !== "tenant") return false;
      if (fNo !== myFlatKey) return false;
      if (tRole && tRole !== uRoleLow) return false;
      if (nType === "PENDENCY") {
        if (!myPendency || !myPendency.hasPendency || Number(myPendency.flatPendingTotal || 0) <= 0) {
          return false;
        }
      }
      return true;
    }

    // 4. Individual targeted notices
    if (scope === "individual" || tRecipJson) {
      if (uRoleLow === "admin" || user.subRole === "Head") return true;
      try {
        const recips = JSON.parse(tRecipJson || "[]");
        if (Array.isArray(recips) && recips.length) {
          return recips.some(rec => {
            const rr = String(rec.role || "").trim().toLowerCase();
            const rl = String(rec.loginId || "").trim().toLowerCase();
            const rn = String(rec.name || "").trim().toLowerCase();
            const rf = String(rec.flatNo || "").trim().toLowerCase().replace(/^flat\s*/i, "");
            if (rr && rr !== uRoleLow) return false;
            if (rl && rl === uLoginLow) return true;
            if (rf && rn && rf === myFlatKey && rn === uNameLow) return true;
            return false;
          });
        }
      } catch (e) {}
      return false;
    }

    // 5. Committee-only notices (excluding Head)
    if (scope === "committee") {
      if (uRoleLow === "admin" || user.subRole === "Head") return true;
      return uRoleLow === "society" && uLoginLow !== "head";
    }

    // 6. General society-wide notices & polls
    if (uRoleLow === "admin" || uRoleLow === "society") return true;
    if (uRoleLow === "member") return scope.includes("all") || scope.includes("member");
    if (uRoleLow === "tenant") return scope.includes("all") || scope.includes("tenant");
    return scope.includes("all");
  }).slice(0, 25).map(r => ({
    notifId: String(r[0] || ""),
    type: String(r[1] || "NOTICE"),
    title: String(r[2] || ""),
    body: String(r[3] || ""),
    targetScope: String(r[4] || "All"),
    flatNo: String(r[5] || "ALL"),
    sentBy: String(r[6] || ""),
    devicesNotified: Number(r[7] || 0),
    createdAt: String(r[9] || "")
  }));

  if (secEnabled && (user.role === "Member" || user.role === "Tenant")) {
    const allVis = readVisitorRequestsList(allSheets, 120);
    const mineVis = allVis.filter(v => visitorMatchesUser(v, user));
    data.myPendingVisitors = mineVis.filter(v => v.status === "Pending");
    data.myVisitorHistory = mineVis.slice(0, 30);
    const allPre = readPreapprovedGuestsList(allSheets, 120);
    data.myPreapprovedGuests = allPre.filter(g => g.flatNo.toLowerCase() === myFlatKey).slice(0, 30);
  } else {
    data.myPendingVisitors = [];
    data.myVisitorHistory = [];
    data.myPreapprovedGuests = [];
  }

  data.visitorClearedBeforeIso = String(settings.visitorClearedBeforeIso || "").trim();
  data.vehicleDirectory = [];
  data.contactDirectory = [];
  data.myRegisteredVehicles = (user.role === "Member" || user.role === "Tenant")
    ? buildMyKysmVehiclesList(user, allSheets)
    : [];

  if (user.role === "Member") {
    data.ownerPendingTenantKysms = kysmRows.filter(r =>
      r.flatNo.toLowerCase() === myFlatKey &&
      r.role.toLowerCase() === "tenant" &&
      String(r.status || "").trim() === "Pending Owner Approval"
    );
  } else {
    data.ownerPendingTenantKysms = [];
  }

  data.maintenanceJobs = readMaintenanceJobsList(allSheets);
  data.maintenanceGuidelines = readMaintenanceGuidelinesList(allSheets, user);
  data.rulesHandbook = readActiveRulesHandbook(allSheets);

  const commPerms = getCommPermissionsMap(settings);
  data.commPermissions = commPerms;
  data.myCommKey = getUserCommKey(user);
  data.myCommAccess = getCommAccessForUser(data.myCommKey, getCommRoleKey(user), commPerms);
  data.commKeySeed = (data.myCommAccess.canChat || data.myCommAccess.canCall) ? getUserCommVaultSeed(data.myCommKey) : "";
  const allKeysMap = (data.myCommAccess.canChat || data.myCommAccess.canCall) ? readCommKeysMap(allSheets) : {};
  const myKeyRec = allKeysMap[data.myCommKey.toLowerCase()] || null;
  data.myEncryptedPrivKey = myKeyRec ? myKeyRec.encryptedPrivKey : "";
  data.myServerPubKeyJwk = myKeyRec ? myKeyRec.publicKeyJwk : "";
  data.commDirectory = (data.myCommAccess.canChat || data.myCommAccess.canCall)
    ? buildCommDirectory(allSheets, commPerms, data.myCommKey, false)
    : [];
  data.commBadges = getCommBadgeCountsForUser(data.myCommKey, data.myCommAccess, allSheets);
  data.election = buildElectionStatePayload(user, allSheets, settings);
  if (user.role === "Admin") {
    data.allCommUsers = buildCommDirectory(allSheets, commPerms, data.myCommKey, true);
    data.residentHistory = [];
    data.activeSessionsCount = countActiveDeviceSessions(allSheets);
  }

  if (isManager) {
    data.gateVisitorEntries = readVisitorRequestsList(allSheets, 0, false);
    data.gateGuestEntries = readPreapprovedGuestsList(allSheets, 0);
  } else {
    data.gateVisitorEntries = [];
    data.gateGuestEntries = [];
  }

  data.pushMeta = {
    fcmConfigured: Boolean(PropertiesService.getScriptProperties().getProperty("FCM_PROJECT_ID")),
    activeDevices: isManager ? getActivePushDevices().length : 0
  };

  if (dashCacheKey) {
    setCachedJson(dashCacheKey, data, 300);
  }
  return data;
}

/* ==================== 2-STAGE APPROVALS (LOCKED AGAINST DOUBLE-PUNCHING) ==================== */

function processOwnerTenantSignup(requestId, decision, user) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = getSignupsSheet();
    const rows = sh.getDataRange().getValues();
    const idx = rows.findIndex(r => String(r[0]) === String(requestId));
    if (idx < 1) return { ok: false, error: "Signup request not found." };

    const [, role, flatNo, fullName, , , status] = rows[idx];
    if (role !== "Tenant" || String(flatNo).trim().toLowerCase() !== String(user.flatNo).trim().toLowerCase()) {
      return { ok: false, error: "Access denied. You can only approve tenants for your own flat." };
    }
    if (String(status).trim() !== "Pending Owner") {
      return { ok: false, error: "This request was already processed." };
    }

    const nextStatus = decision === "Approved" ? "Pending Admin" : "Rejected by Owner";
    sh.getRange(idx + 1, 7).setValue(nextStatus);
    SpreadsheetApp.flush();
    clearPortalCache();
    logAudit(user.name, "Member", "OWNER_TENANT_" + decision.toUpperCase(), `Flat ${flatNo} -> ${fullName}`);
    return {
      ok: true,
      message: decision === "Approved"
        ? `Approved! Tenant "${fullName}" has been forwarded to Admin for final approval.`
        : `Tenant signup request for "${fullName}" rejected.`
    };
  } finally {
    lock.releaseLock();
  }
}

function processSignup(requestId, decision, user) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = getSignupsSheet();
    const rows = sh.getDataRange().getValues();
    const idx = rows.findIndex(r => String(r[0]) === String(requestId));
    if (idx < 1) return { ok: false, error: "Signup request not found." };

    const [, role, loginId, fullName, mobile, passVal, status] = rows[idx];
    const cleanStatus = String(status || "").trim();

    if (cleanStatus === "Approved" || cleanStatus === "Rejected") {
      return { ok: false, error: `Request was already ${cleanStatus}.` };
    }
    if (role === "Tenant" && cleanStatus === "Pending Owner") {
      return { ok: false, error: "Tenant sign-up must be approved by the Flat Owner first." };
    }

    sh.getRange(idx + 1, 7).setValue(decision);
    SpreadsheetApp.flush();

    if (decision === "Approved") {
      const cleanPw = String(passVal || "").trim();
      if (role === "Member") {
        const fSh = findSheetCI(SHEETS.FLATS);
        const fRows = fSh.getDataRange().getValues();
        const fh = fRows[0].map(x => String(x || "").trim().toLowerCase());
        const iFlat = fh.findIndex(x => x.includes("flat"));
        const iOwn = fh.findIndex(x => x.includes("owner"));
        const iPass = fh.indexOf("password");
        const iMob = fh.findIndex(x => x.includes("mobile"));
        const existingIdx = fRows.findIndex((r, ri) =>
          ri > 0 && String(r[iFlat] || "").trim().toLowerCase() === String(loginId).trim().toLowerCase()
        );
        if (existingIdx > 0) {
          if (iOwn > -1 && fullName) fSh.getRange(existingIdx + 1, iOwn + 1).setValue(fullName);
          if (iPass > -1) fSh.getRange(existingIdx + 1, iPass + 1).setValue("'" + cleanPw);
          if (iMob > -1 && mobile) fSh.getRange(existingIdx + 1, iMob + 1).setValue(mobile);
        } else {
          fSh.appendRow([fSh.getLastRow(), "", loginId, fullName, "'" + cleanPw, mobile]);
        }
      } else if (role === "Tenant") {
        const tSh = getTenantSheet();
        const existingTenants = sheetToObjects(tSh, 15).filter(t => String(t["Flat No."] || t["Tenant Name"] || "").trim());
        const alreadyActive = existingTenants.some(t =>
          String(t["Flat No."] || "").trim().toLowerCase() === String(loginId).trim().toLowerCase() &&
          String(t["Tenant Name"] || "").trim().toLowerCase() === String(fullName).trim().toLowerCase() &&
          !/vacated|removed|deleted|inactive/i.test(String(t["Tenant Status"] || t["Tanent Status"] || "Active"))
        );
        if (!alreadyActive) {
          const flatRow = sheetToObjects(findSheetCI(SHEETS.FLATS), 12).find(
            f => String(f["Flat No."] || "").trim().toLowerCase() === String(loginId).trim().toLowerCase()
          );
          appendByHeaders(tSh, [
            "Tenant ID", "Sr. No.", "Tower/ Wing", "Flat No.", "Tenant Name", "Flat Owner",
            "Password", "Rent Deed Start Date", "Rent Deed End Date",
            "Police Verification Status", "PV Doc", "Tenant Status"
          ], {
            "Tenant ID": "TEN-" + Date.now(),
            "Sr. No.": existingTenants.length + 1,
            "Tower/ Wing": flatRow ? (flatRow["Tower/ Wing"] || "") : "",
            "Flat No.": loginId,
            "Tenant Name": fullName,
            "Flat Owner": flatRow ? (flatRow["Owner Name"] || "") : "",
            "Password": "'" + cleanPw,
            "Police Verification Status": "Pending",
            "Tenant Status": "Active"
          });
        }
      }
    }

    clearPortalCache();
    logAudit(user.name, "Admin", "SIGNUP_" + decision.toUpperCase(), `${role}: ${fullName} (Flat ${loginId})`);
    return { ok: true, message: `Request ${decision}.` };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== CATEGORIES, NOTICES & POLLS ==================== */

function manageCategory({ target, operation, value }, user) {
  const cleanVal = String(value || "").trim();
  if (!cleanVal) return { ok: false, error: "Category name cannot be empty." };
  const sh = target === "payment" ? getReceiptsSheet() : getExpensesSheet();
  let list = readColZCategories(sh, target === "payment" ? ["Monthly Maintenance", "Dues", "Penalties", "Other"] : []);

  if (operation === "add") {
    if (list.some(c => c.toLowerCase() === cleanVal.toLowerCase())) {
      return { ok: false, error: `"${cleanVal}" already exists.` };
    }
    list.push(cleanVal);
  } else {
    const before = list.length;
    list = list.filter(c => c.toLowerCase() !== cleanVal.toLowerCase());
    if (list.length === before) return { ok: false, error: `"${cleanVal}" not found.` };
  }

  if (sh.getMaxColumns() < 26) sh.insertColumnsAfter(sh.getMaxColumns(), 26 - sh.getMaxColumns());
  sh.getRange(1, 26, Math.max(sh.getLastRow(), list.length + 5), 1).clearContent();
  sh.getRange(1, 26).setValue("Category List");
  if (list.length) sh.getRange(2, 26, list.length, 1).setValues(list.map(x => [x]));
  clearPortalCache();
  return { ok: true, message: `Category "${cleanVal}" ${operation === "add" ? "added" : "deleted"}.`, categories: list };
}

function uploadNoticeAttachmentToDrive(attObj) {
  if (!attObj || !attObj.base64) return { url: "", name: "" };
  const rawB64 = String(attObj.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 8 * 1024 * 1024) {
    throw new Error("Notice attachment exceeds 8 MB limit.");
  }
  const origName = String(attObj.fileName || "Notice_Attachment").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(attObj.mimeType || "application/pdf");
  const it = DriveApp.getFoldersByName("GVH_Notice_Attachments");
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder("GVH_Notice_Attachments");
  const savedName = `${Date.now()}_${origName}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, savedName));
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return { url: file.getUrl(), name: origName };
}

function publishNotice({ title, message, targetPortal, targetRecipients, attachment }, user) {
  const cleanTitle = String(title || "").trim();
  const cleanMsg = String(message || "").trim();
  if (!cleanTitle || !cleanMsg) return { ok: false, error: "Title and Message are required." };

  const scope = String(targetPortal || "All").trim();
  const recipients = Array.isArray(targetRecipients) ? targetRecipients : [];
  if (scope === "Individual" && !recipients.length) {
    return { ok: false, error: "Please select at least one recipient for Individual notice." };
  }

  let attUrl = "";
  let attName = "";
  if (attachment && attachment.base64) {
    const up = uploadNoticeAttachmentToDrive(attachment);
    attUrl = up.url;
    attName = up.name;
  }

  let displayScope = scope;
  if (scope === "Committee") displayScope = "Committee (Excl. Head)";
  else if (scope === "Individual") {
    const labels = recipients.map(r => r.label || r.name).filter(Boolean);
    displayScope = labels.length <= 2
      ? `Individual: ${labels.join(", ")}`
      : `Individual (${labels.length} Selected)`;
  }

  const sender = `${user.name} (${user.position || user.role})`;
  const noticeId = "N-" + Date.now();
  getOrCreateNoticeSheet().appendRow([
    noticeId,
    safeCell(cleanTitle),
    safeCell(cleanMsg),
    safeCell(displayScope),
    safeCell(sender),
    getTodayStrings().todayStr,
    "Active",
    safeCell(attUrl),
    safeCell(attName),
    recipients.length ? JSON.stringify(recipients) : ""
  ]);

  const pushRes = dispatchPortalNotification({
    type: "NOTICE",
    title: `📢 Society Notice: ${cleanTitle}`,
    body: cleanMsg.slice(0, 180) + (attName ? ` [📎 ${attName}]` : ""),
    targetScope: scope,
    flatNo: "ALL",
    targetRecipients: recipients,
    sentBy: sender
  });
  clearPortalCache();
  return { ok: true, noticeId, message: `Notice published! (${pushRes.summary})`, push: pushRes };
}

function markNoticesSeen({ noticeIds }, user) {
  const ids = Array.isArray(noticeIds) ? noticeIds.map(x => String(x || "").trim()).filter(Boolean) : [];
  if (!ids.length) return { ok: true, recorded: 0 };

  const sh = getNoticeReadsSheet();
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues() : [];
  const uRole = String(user.role || "").trim();
  const uFlat = String(user.flatNo || "").trim();
  const uName = String(user.name || "").trim();
  const uLogin = String(user.loginId || "").trim();

  const already = new Set();
  rows.forEach(r => {
    const nId = String(r[0] || "").trim();
    const rRole = String(r[1] || "").trim().toLowerCase();
    const rLogin = String(r[4] || "").trim().toLowerCase();
    const rName = String(r[3] || "").trim().toLowerCase();
    if (nId && rRole === uRole.toLowerCase() && (rLogin === uLogin.toLowerCase() || rName === uName.toLowerCase())) {
      already.add(nId);
    }
  });

  const nowIso = new Date().toISOString();
  const toAdd = [];
  ids.forEach(id => {
    if (!already.has(id)) {
      already.add(id);
      toAdd.push([id, uRole, safeCell(uFlat), safeCell(uName), safeCell(uLogin), nowIso]);
    }
  });

  if (toAdd.length) {
    sh.getRange(sh.getLastRow() + 1, 1, toAdd.length, 6).setValues(toAdd);
    clearPortalCache();
  }
  return { ok: true, recorded: toAdd.length };
}

function toggleNoticeStatus(noticeId) {
  const sh = getOrCreateNoticeSheet();
  const rows = sh.getDataRange().getValues();
  const statusCol = rows[0].map(h => String(h).trim()).indexOf("Status") + 1;
  const idx = rows.findIndex(r => String(r[0]) === String(noticeId));
  if (idx < 1) return { ok: false, error: "Notice not found." };
  const next = String(rows[idx][statusCol - 1] || "Active").trim() === "Hidden" ? "Active" : "Hidden";
  sh.getRange(idx + 1, statusCol).setValue(next);
  clearPortalCache();
  return { ok: true, message: `Notice is now ${next}.` };
}

function deleteNotice(noticeId) {
  const sh = getOrCreateNoticeSheet();
  const idx = sh.getDataRange().getValues().findIndex(r => String(r[0]) === String(noticeId));
  if (idx < 1) return { ok: false, error: "Notice not found." };
  sh.deleteRow(idx + 1);
  clearPortalCache();
  return { ok: true, message: "Notice deleted permanently." };
}


/* ==================== SOCIETY EVENTS (ADMIN, MASTER ADMIN & HEAD — SAME CONDITIONS AS NOTICES + ATTACHMENTS) ==================== */

function getOrCreateEventsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.EVENTS, [
    "Event ID", "Title", "Event Date", "Event Time", "Venue", "Message",
    "Target Portal", "Posted By", "Date", "Status", "Attachment URL", "Attachment Name", "Target Recipients JSON"
  ]);
}

function getEventReadsSheet(allSheets) {
  return getOrCreateSheet(SHEETS.EVENT_READS, [
    "Event ID", "Role", "Flat No.", "Name", "Login ID", "Seen At"
  ]);
}

function uploadEventAttachmentToDrive(attObj) {
  if (!attObj || !attObj.base64) return { url: "", name: "" };
  const rawB64 = String(attObj.base64 || "");
  const cleanB64 = rawB64.includes(",") ? rawB64.split(",")[1] : rawB64;
  const bytes = Utilities.base64Decode(cleanB64);
  if (bytes.length > 8 * 1024 * 1024) {
    throw new Error("Event attachment exceeds 8 MB limit.");
  }
  const origName = String(attObj.fileName || "Event_Attachment").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const mimeType = String(attObj.mimeType || "application/pdf");
  const brand = getSocietyBrandGAS();
  const folderName = `${brand.shortCode}_Event_Attachments`;
  const it = DriveApp.getFoldersByName(folderName);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  const savedName = `${Date.now()}_${origName}`;
  const file = folder.createFile(Utilities.newBlob(bytes, mimeType, savedName));
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return { url: file.getUrl(), name: origName };
}

function publishEvent({ title, eventDate, eventTime, venue, message, targetPortal, targetRecipients, attachment }, user) {
  const cleanTitle = String(title || "").trim();
  const cleanMsg = String(message || "").trim();
  const cleanDate = String(eventDate || "").trim().slice(0, 10);
  const cleanTime = String(eventTime || "").trim();
  const cleanVenue = String(venue || "").trim();
  if (!cleanTitle || !cleanMsg || !cleanDate) {
    return { ok: false, error: "Event Title, Event Date, and Details are required." };
  }

  const scope = String(targetPortal || "All").trim();
  const recipients = Array.isArray(targetRecipients) ? targetRecipients : [];
  if (scope === "Individual" && !recipients.length) {
    return { ok: false, error: "Please select at least one recipient for Individual event." };
  }

  let attUrl = "";
  let attName = "";
  if (attachment && attachment.base64) {
    const up = uploadEventAttachmentToDrive(attachment);
    attUrl = up.url;
    attName = up.name;
  }

  let displayScope = scope;
  if (scope === "Committee") displayScope = "Committee (Excl. Head)";
  else if (scope === "Individual") {
    const labels = recipients.map(r => r.label || r.name).filter(Boolean);
    displayScope = labels.length <= 2
      ? `Individual: ${labels.join(", ")}`
      : `Individual (${labels.length} Selected)`;
  }

  const sender = `${user.name} (${user.position || user.role})`;
  const eventId = "EV-" + Date.now();
  getOrCreateEventsSheet().appendRow([
    eventId,
    safeCell(cleanTitle),
    "'" + cleanDate,
    safeCell(cleanTime),
    safeCell(cleanVenue),
    safeCell(cleanMsg),
    safeCell(displayScope),
    safeCell(sender),
    getTodayStrings().todayStr,
    "Active",
    safeCell(attUrl),
    safeCell(attName),
    recipients.length ? JSON.stringify(recipients) : ""
  ]);

  const scheduleStr = [cleanDate, cleanTime, cleanVenue].filter(Boolean).join(" • ");
  const pushRes = dispatchPortalNotification({
    type: "EVENT",
    title: `📅 Society Event: ${cleanTitle}`,
    body: `${scheduleStr ? scheduleStr + " — " : ""}${cleanMsg.slice(0, 150)}${attName ? ` [📎 ${attName}]` : ""}`,
    targetScope: scope,
    flatNo: "ALL",
    targetRecipients: recipients,
    sentBy: sender
  });

  clearPortalCache();
  logAudit(user.name, user.subRole || user.role, "EVENT_PUBLISHED", `${cleanTitle} (${cleanDate}) -> ${displayScope}`);
  return { ok: true, eventId, message: `Event published! (${pushRes.summary})`, push: pushRes };
}

function markEventsSeen({ eventIds }, user) {
  const ids = Array.isArray(eventIds) ? eventIds.map(x => String(x || "").trim()).filter(Boolean) : [];
  if (!ids.length) return { ok: true, recorded: 0 };

  const sh = getEventReadsSheet();
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues() : [];
  const uRole = String(user.role || "").trim();
  const uFlat = String(user.flatNo || "").trim();
  const uName = String(user.name || "").trim();
  const uLogin = String(user.loginId || "").trim();

  const already = new Set();
  rows.forEach(r => {
    const eId = String(r[0] || "").trim();
    const rRole = String(r[1] || "").trim().toLowerCase();
    const rLogin = String(r[4] || "").trim().toLowerCase();
    const rName = String(r[3] || "").trim().toLowerCase();
    if (eId && rRole === uRole.toLowerCase() && (rLogin === uLogin.toLowerCase() || rName === uName.toLowerCase())) {
      already.add(eId);
    }
  });

  const nowIso = new Date().toISOString();
  const toAdd = [];
  ids.forEach(id => {
    if (!already.has(id)) {
      already.add(id);
      toAdd.push([id, uRole, safeCell(uFlat), safeCell(uName), safeCell(uLogin), nowIso]);
    }
  });

  if (toAdd.length) {
    sh.getRange(sh.getLastRow() + 1, 1, toAdd.length, 6).setValues(toAdd);
    clearPortalCache();
  }
  return { ok: true, recorded: toAdd.length };
}

function toggleEventStatus(eventId) {
  const sh = getOrCreateEventsSheet();
  const rows = sh.getDataRange().getValues();
  const statusCol = rows[0].map(h => String(h).trim()).indexOf("Status") + 1;
  const idx = rows.findIndex(r => String(r[0]) === String(eventId));
  if (idx < 1) return { ok: false, error: "Event not found." };
  const next = String(rows[idx][statusCol - 1] || "Active").trim() === "Hidden" ? "Active" : "Hidden";
  sh.getRange(idx + 1, statusCol).setValue(next);
  clearPortalCache();
  return { ok: true, message: `Event is now ${next}.` };
}

function deleteEvent(eventId) {
  const sh = getOrCreateEventsSheet();
  const idx = sh.getDataRange().getValues().findIndex(r => String(r[0]) === String(eventId));
  if (idx < 1) return { ok: false, error: "Event not found." };
  sh.deleteRow(idx + 1);
  clearPortalCache();
  return { ok: true, message: "Event deleted permanently." };
}

function createPoll({ title, targetPortal, questions }, user) {
  const cleanTitle = String(title || "").trim();
  const sender = `${user.name} (${user.position || user.role})`;
  getOrCreateSheet(SHEETS.POLLING, [
    "Poll ID", "Title", "Target Portal", "Questions JSON", "Status", "Created By", "Created At"
  ]).appendRow([
    "POLL-" + Date.now(), safeCell(cleanTitle), safeCell(targetPortal || "All"), JSON.stringify(questions),
    "Active", safeCell(sender), new Date().toISOString()
  ]);
  const pushRes = dispatchPortalNotification({
    type: "POLL",
    title: `🗳️ New Society Poll: ${cleanTitle}`,
    body: `Cast your vote now in the ${getSocietyBrandGAS().siteTitle} Portal (${(questions || []).length} question${(questions || []).length === 1 ? "" : "s"}).`,
    targetScope: targetPortal || "All",
    flatNo: "ALL",
    sentBy: sender
  });
  clearPortalCache();
  return { ok: true, message: `Poll created & alert sent! (${pushRes.summary})`, push: pushRes };
}

function togglePollStatus(pollId) {
  const sh = getOrCreateSheet(SHEETS.POLLING, [
    "Poll ID", "Title", "Target Portal", "Questions JSON", "Status", "Created By", "Created At"
  ]);
  const rows = sh.getDataRange().getValues();
  const statusCol = rows[0].map(h => String(h).trim()).indexOf("Status") + 1;
  const idx = rows.findIndex(r => String(r[0]) === String(pollId));
  if (idx < 1) return { ok: false, error: "Poll not found." };
  const next = String(rows[idx][statusCol - 1] || "Active").trim() === "Hidden" ? "Active" : "Hidden";
  sh.getRange(idx + 1, statusCol).setValue(next);
  clearPortalCache();
  return { ok: true, message: `Poll is now ${next}.` };
}

function deletePoll(pollId) {
  const sh = getOrCreateSheet(SHEETS.POLLING, [
    "Poll ID", "Title", "Target Portal", "Questions JSON", "Status", "Created By", "Created At"
  ]);
  const idx = sh.getDataRange().getValues().findIndex(r => String(r[0]) === String(pollId));
  if (idx < 1) return { ok: false, error: "Poll not found." };
  sh.deleteRow(idx + 1);
  clearPortalCache();
  return { ok: true, message: "Poll deleted permanently." };
}

function submitVote({ pollId, answers }, user) {
  const sh = getOrCreateSheet(SHEETS.POLL_VOTES, [
    "Poll ID", "Voter ID", "Role", "Answers JSON", "Timestamp", "Voter Name", "Flat No."
  ]);
  const rows = sh.getLastRow() > 1 ? sh.getDataRange().getValues() : [];
  const h = rows.length ? rows[0].map(x => String(x).trim()) : [];
  const iP = h.indexOf("Poll ID"), iV = h.indexOf("Voter ID"), iR = h.indexOf("Role");
  const iA = h.indexOf("Answers JSON"), iN = h.indexOf("Voter Name"), iF = h.indexOf("Flat No.");

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][iP]) === String(pollId) && String(rows[i][iV]) === String(user.loginId) && String(rows[i][iR]) === String(user.role)) {
      return { ok: false, error: "You have already voted in this poll." };
    }
  }
  const voterName = user.name || user.loginId;
  const flatNo = user.flatNo || "";
  sh.appendRow([pollId, user.loginId, user.role, JSON.stringify(answers), new Date().toISOString(), voterName, flatNo]);
  clearPortalCache();

  const pollVotes = [];
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][iP]) === String(pollId)) {
      pollVotes.push({
        answers: JSON.parse(rows[i][iA] || "[]"),
        name: iN > -1 ? String(rows[i][iN] || rows[i][iV] || "Member").trim() : String(rows[i][iV] || "Member").trim(),
        flat: iF > -1 ? String(rows[i][iF] || "").trim() : "",
        role: String(rows[i][iR] || "Voter")
      });
    }
  }
  pollVotes.push({ answers, name: voterName, flat: flatNo, role: user.role });
  return { ok: true, pollId, totalVotes: pollVotes.length, pollVotes };
}

/* ==================== RECEIPTS, EXPENSES, CASH/BANK & TENANTS ==================== */

function addReceipt(p, user) {
  const defaultHeaders = [
    "Receipt ID", "Date", "Flat No.", "Owner Name", "Paid By", "Category", "Maintenance Type", "Covered Months",
    "Old Dues Paid", "Maintenance Paid", "Payment Description", "Payment Mode", "Transaction ID / Ref",
    "Amount", "Remarks", "Entered By", "Timestamp", "Received In", "Attachment URL", "Attachment Name"
  ];
  const { todayStr, currentYM } = getTodayStrings();
  const entryDate = String(p.date || "").slice(0, 10);
  if (!entryDate || entryDate > todayStr) {
    return { ok: false, error: `Future date (${entryDate}) is not allowed.` };
  }

  const sh = getReceiptsSheet();
  const isExternal = String(p.sourceType || "").trim().toUpperCase() === "EXTERNAL"
    || String(p.flatNo || "").trim().toUpperCase() === "OUTSIDE"
    || String(p.flatNo || "").trim().toUpperCase() === "EXTERNAL";
  const flatNo = isExternal ? "OUTSIDE" : String(p.flatNo || "").trim();
  const flatKey = flatNo.toLowerCase();
  const maintType = isExternal ? "Outside / External Fund" : String(p.maintenanceType || "").trim();
  const oldDuesAmt = isExternal ? 0 : Number(p.oldDuesAmount || 0);
  const maintAmt = isExternal ? 0 : Number(p.maintAmount || 0);

  if (isExternal && !String(p.ownerName || "").trim()) {
    return { ok: false, error: "External Payer / Organization Name is required." };
  }
  if (!isExternal && !flatNo) {
    return { ok: false, error: "Flat No. is required." };
  }

  let requestedMonths = [];
  if (!isExternal) {
    if (maintType === "Current Maintenance Only" || maintType === "Old Dues + Current Maintenance") {
      if (!p.currentMonth) return { ok: false, error: "Please select the Maintenance Month." };
      if (p.currentMonth > currentYM) return { ok: false, error: `Future month (${p.currentMonth}) is not allowed for "${maintType}".` };
      requestedMonths = [p.currentMonth];
    } else if (
      maintType === "Current + Advance Maintenance" ||
      maintType === "Advance Maintenance" ||
      maintType === "Old Dues + Current + Advance Maintenance"
    ) {
      if (!p.fromMonth || !p.toMonth || p.toMonth < p.fromMonth) return { ok: false, error: "Invalid From/To Month range." };
      requestedMonths = expandMonthRange(p.fromMonth, p.toMonth);
    }
  }

  if (!isExternal && requestedMonths.length > 0) {
    const alreadyPaid = new Set();
    sheetToObjects(sh, 20).filter(r => String(r["Flat No."] || "").trim().toLowerCase() === flatKey).forEach(r => {
      const m = normalizeCoveredMonths(r["Covered Months"]);
      (m.length ? m : (String(r["Category"] || "").toLowerCase().includes("maintenance") ? normalizeCoveredMonths(r["Date"]) : [])).forEach(x => alreadyPaid.add(x));
    });
    const dupes = requestedMonths.filter(m => alreadyPaid.has(m));
    if (dupes.length) {
      return { ok: false, error: `Duplicate Maintenance Blocked! Flat ${flatNo} already paid for: ${dupes.join(", ")}.` };
    }
  }

  if ((maintType.includes("Old Dues") || String(p.category || "").toLowerCase() === "dues") && oldDuesAmt > 0) {
    const oldSh = getOrCreateSheet(SHEETS.OLD_ACC, [
      "Record Type", "Flat No.", "Owner Name", "Description", "Opening Balance / Pending Amount", "Status", "Updated Date"
    ]);
    const oldRows = oldSh.getDataRange().getValues();
    let totalPending = 0, indices = [];
    for (let i = 1; i < oldRows.length; i++) {
      if (String(oldRows[i][0]).trim() === "MEMBER_PENDENCY" &&
          String(oldRows[i][1]).trim().toLowerCase() === flatKey &&
          String(oldRows[i][5]).trim() !== "Cleared") {
        totalPending += Number(oldRows[i][4] || 0);
        indices.push(i + 1);
      }
    }
    if (totalPending <= 0) return { ok: false, error: `Duplicate Old Dues Blocked! Flat ${flatNo} has no pending Old Dues.` };
    if (oldDuesAmt > totalPending) return { ok: false, error: `Old Dues amount (₹${oldDuesAmt}) exceeds pending dues (₹${totalPending}).` };
    let rem = oldDuesAmt;
    for (const rn of indices) {
      if (rem <= 0) break;
      const ra = Number(oldSh.getRange(rn, 5).getValue() || 0);
      if (rem >= ra) {
        oldSh.getRange(rn, 5).setValue(0);
        oldSh.getRange(rn, 6).setValue("Cleared");
        oldSh.getRange(rn, 7).setValue(todayStr);
        rem -= ra;
      } else {
        oldSh.getRange(rn, 5).setValue(ra - rem);
        oldSh.getRange(rn, 6).setValue("Partially Paid");
        oldSh.getRange(rn, 7).setValue(todayStr);
        rem = 0;
      }
    }
  }

  const totalAmount = Number(p.amount) || (oldDuesAmt + maintAmt);
  if (totalAmount <= 0) return { ok: false, error: "Total amount must be greater than 0." };

  const recId = "REC-" + Date.now();
  let attUrl = "", attName = "";
  if (p.attachment && p.attachment.base64) {
    const up = uploadAccountAttachmentToDrive(p.attachment, "RECEIPT", `${flatNo}_${recId}`);
    attUrl = up.url;
    attName = up.name;
  }

  appendByHeaders(sh, defaultHeaders, {
    "Receipt ID": recId,
    "Date": "'" + entryDate,
    "Flat No.": flatNo,
    "Owner Name": p.ownerName || "",
    "Paid By": p.paidBy || "Owner",
    "Category": p.category,
    "Maintenance Type": maintType || p.category,
    "Covered Months": requestedMonths.length ? "'" + requestedMonths.join(", ") : "",
    "Old Dues Paid": oldDuesAmt,
    "Maintenance Paid": maintAmt,
    "Payment Description": p.description || "",
    "Payment Mode": p.mode,
    "Transaction ID / Ref": p.transactionRef || "",
    "Amount": totalAmount,
    "Remarks": p.remarks || "",
    "Entered By": user.name,
    "Timestamp": new Date().toISOString(),
    "Received In": String(p.receivedIn || "Society Bank Account").trim(),
    "Attachment URL": safeCell(attUrl),
    "Attachment Name": safeCell(attName)
  });
  clearPortalCache();
  const recDest = String(p.receivedIn || "Society Bank Account").trim();
  const destMsg = recDest.toLowerCase().includes("society bank")
    ? "Added live to Society Bank Account."
    : `Added live to ${recDest}'s Cash / Fund Holding.`;
  return { ok: true, message: `Receipt saved to Account-receive (₹${totalAmount.toLocaleString("en-IN")}). ${destMsg}` };
}

function addExpense(p, user) {
  const { todayStr } = getTodayStrings();
  const entryDate = String(p.date || "").slice(0, 10);
  if (!entryDate || entryDate > todayStr) return { ok: false, error: `Future date (${entryDate}) is not allowed.` };

  const amt = Number(p.amount || 0);
  const mode = String(p.mode || "").trim();
  if (mode.startsWith("Cash - ")) {
    const holder = mode.replace("Cash - ", "").trim();
    const holdingMap = getCashHoldingBalanceMap(sheetToObjects(getCashBankSheet(), 15), sheetToObjects(getExpensesSheet(), 24), sheetToObjects(getReceiptsSheet(), 24));
    const avail = Number(holdingMap[holder] || 0);
    if (amt > avail + 0.009) {
      return { ok: false, error: `Expense (₹${amt}) exceeds ${holder}'s available cash (₹${avail}).` };
    }
  }

  const payType = String(p.paymentType || "Regular").trim() === "Advance Payment" ? "Advance Payment" : "Regular";
  const advFor = payType === "Advance Payment" ? String(p.advanceForMonth || "").trim() : "";
  const advNote = payType === "Advance Payment" ? String(p.advanceNote || "").trim() : "";
  const combinedRemarks = [
    payType === "Advance Payment" ? `[ADVANCE PAYMENT${advFor ? " — For " + advFor : ""}]` : "",
    advNote,
    String(p.remarks || "").trim()
  ].filter(Boolean).join(" | ");

  const expId = "EXP-" + Date.now();
  let attUrl = "", attName = "";
  if (p.attachment && p.attachment.base64) {
    const up = uploadAccountAttachmentToDrive(p.attachment, "EXPENSE", `${p.vendor || "Bill"}_${expId}`);
    attUrl = up.url;
    attName = up.name;
  }

  const sh = getExpensesSheet();
  appendByHeaders(sh, [
    "Expense ID", "Date", "Category", "Expense Description", "Vendor / Payee",
    "Payment Mode", "Transaction ID / Ref", "Amount", "Bill Ref", "Remarks", "Entered By", "Timestamp",
    "Payment Type", "Advance For", "Advance Status", "Final Bill Ref", "Settled Date", "Settled By", "Settlement Note",
    "Attachment URL", "Attachment Name"
  ], {
    "Expense ID": expId,
    "Date": "'" + entryDate,
    "Category": p.category,
    "Expense Description": p.description || "",
    "Vendor / Payee": p.vendor,
    "Payment Mode": mode,
    "Transaction ID / Ref": p.transactionRef || "",
    "Amount": amt,
    "Bill Ref": p.billRef || "",
    "Remarks": combinedRemarks,
    "Entered By": user.name,
    "Timestamp": new Date().toISOString(),
    "Payment Type": payType,
    "Advance For": advFor ? "'" + advFor : "",
    "Advance Status": payType === "Advance Payment" ? "Open" : "",
    "Final Bill Ref": "",
    "Settled Date": "",
    "Settled By": "",
    "Settlement Note": "",
    "Attachment URL": safeCell(attUrl),
    "Attachment Name": safeCell(attName)
  });

  if (p.upcomingId) {
    try { markUpcomingExpensePaid({ upcomingId: p.upcomingId, paidExpenseId: expId }, user); } catch (e) {}
  }

  clearPortalCache();
  return {
    ok: true,
    message: payType === "Advance Payment"
      ? `Advance Payment saved to ${sh.getName()} (₹${amt}${advFor ? " for " + advFor : ""}).`
      : `Expense saved to ${sh.getName()} (₹${amt}).`
  };
}


function settleAdvanceExpense(p, user) {
  requireSubRole(user, ["Admin", "Account"]);
  const { todayStr } = getTodayStrings();
  const expenseId = String(p.expenseId || "").trim();
  if (!expenseId) return { ok: false, error: "Expense ID is required." };

  const statusVal = String(p.settlementStatus || "Settled").trim() === "Adjusted" ? "Adjusted" : "Settled";
  const settledDate = String(p.settledDate || todayStr).slice(0, 10);
  if (settledDate > todayStr) return { ok: false, error: `Future settlement date (${settledDate}) is not allowed.` };

  const finalBillRef = String(p.finalBillRef || "").trim();
  const settlementNote = String(p.settlementNote || "").trim();
  const balanceAmt = Math.max(0, Number(p.balanceAmount || 0));
  const balanceMode = String(p.balanceMode || "Bank Transfer").trim();
  const balanceTxRef = String(p.balanceTxRef || "").trim();

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = getExpensesSheet();
    if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Expenses sheet is empty." };

    const maxHeaderCol = Math.min(Math.max(sh.getLastColumn(), 22), 25);
    let headers = sh.getRange(1, 1, 1, maxHeaderCol).getValues()[0].map(h => String(h || "").trim());
    while (headers.length && !headers[headers.length - 1]) headers.pop();
    const hLow = headers.map(h => h.toLowerCase());

    const ensureExpCol = (colName) => {
      let idx = hLow.indexOf(colName.toLowerCase());
      if (idx === -1) {
        idx = headers.length;
        ensureSheetColumns(sh, idx + 1);
        sh.getRange(1, idx + 1).setValue(colName);
        headers.push(colName);
        hLow.push(colName.toLowerCase());
      }
      return idx;
    };

    const idxId = hLow.indexOf("expense id");
    const idxCat = hLow.indexOf("category");
    const idxDesc = hLow.indexOf("expense description");
    const idxVendor = hLow.indexOf("vendor / payee");
    const idxAmt = hLow.indexOf("amount");
    const idxBill = ensureExpCol("Bill Ref");
    const idxRem = ensureExpCol("Remarks");
    const idxPayType = ensureExpCol("Payment Type");
    const idxAdvStatus = ensureExpCol("Advance Status");
    const idxFinalBill = ensureExpCol("Final Bill Ref");
    const idxSettledDate = ensureExpCol("Settled Date");
    const idxSettledBy = ensureExpCol("Settled By");
    const idxSettledNote = ensureExpCol("Settlement Note");
    const idxAttUrl = ensureExpCol("Attachment URL");
    const idxAttName = ensureExpCol("Attachment Name");

    if (idxId === -1) return { ok: false, error: "Expense ID column not found in Account-Expences." };

    const allRows = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
    let matchRowNum = -1;
    let matchedRow = null;
    for (let i = allRows.length - 1; i >= 0; i--) {
      if (String(allRows[i][idxId] || "").trim() === expenseId) {
        matchRowNum = i + 2;
        matchedRow = allRows[i];
        break;
      }
    }
    if (matchRowNum < 2 || !matchedRow) {
      return { ok: false, error: `Advance expense (${expenseId}) not found.` };
    }

    const curAdvStatus = String(matchedRow[idxAdvStatus] || "").trim().toLowerCase();
    if (curAdvStatus === "settled" || curAdvStatus === "adjusted") {
      return { ok: false, error: `This Advance Payment is already marked as ${matchedRow[idxAdvStatus]}.` };
    }

    // Optional balance payment validation (if additional balance is being paid against the final vendor bill)
    if (balanceAmt > 0 && balanceMode.startsWith("Cash - ")) {
      const holder = balanceMode.replace("Cash - ", "").trim();
      const holdingMap = getCashHoldingBalanceMap(sheetToObjects(getCashBankSheet(), 15), sheetToObjects(sh, 24), sheetToObjects(getReceiptsSheet(), 24));
      const avail = Number(holdingMap[holder] || 0);
      if (balanceAmt > avail + 0.009) {
        return { ok: false, error: `Final Balance Payment (₹${balanceAmt}) exceeds ${holder}'s available cash (₹${avail}).` };
      }
    }

    const origAdvAmt = idxAmt > -1 ? Number(matchedRow[idxAmt] || 0) : 0;
    const origCat = idxCat > -1 ? String(matchedRow[idxCat] || "Other").trim() : "Other";
    const origDesc = idxDesc > -1 ? String(matchedRow[idxDesc] || "").trim() : "";
    const origVendor = idxVendor > -1 ? String(matchedRow[idxVendor] || "").trim() : "";
    const existingBill = String(matchedRow[idxBill] || "").trim();
    const existingRem = String(matchedRow[idxRem] || "").trim();

    const settleTag = `[${statusVal.toUpperCase()} on ${settledDate}${finalBillRef ? " | Final Bill: " + finalBillRef : ""}${balanceAmt > 0 ? " | Balance Paid: ₹" + balanceAmt : ""}${settlementNote ? " | " + settlementNote : ""}]`;
    const updatedRem = existingRem ? `${existingRem} | ${settleTag}` : settleTag;

    sh.getRange(matchRowNum, idxPayType + 1).setValue("Advance Payment");
    sh.getRange(matchRowNum, idxAdvStatus + 1).setValue(statusVal);
    sh.getRange(matchRowNum, idxFinalBill + 1).setValue(safeCell(finalBillRef));
    sh.getRange(matchRowNum, idxSettledDate + 1).setValue("'" + settledDate);
    sh.getRange(matchRowNum, idxSettledBy + 1).setValue(safeCell(user.name));
    sh.getRange(matchRowNum, idxSettledNote + 1).setValue(safeCell(settlementNote));
    sh.getRange(matchRowNum, idxRem + 1).setValue(safeCell(updatedRem));
    if (finalBillRef && !existingBill) {
      sh.getRange(matchRowNum, idxBill + 1).setValue(safeCell(finalBillRef));
    }

    let finalAttUrl = "", finalAttName = "";
    if (p.attachment && p.attachment.base64) {
      const up = uploadAccountAttachmentToDrive(p.attachment, "FINAL_BILL", `${origVendor || "Vendor"}_${expenseId}`);
      finalAttUrl = up.url;
      finalAttName = up.name;
      const curAttUrl = String(matchedRow[idxAttUrl] || "").trim();
      if (!curAttUrl) {
        sh.getRange(matchRowNum, idxAttUrl + 1).setValue(safeCell(finalAttUrl));
        sh.getRange(matchRowNum, idxAttName + 1).setValue(safeCell(finalAttName));
      } else {
        sh.getRange(matchRowNum, idxRem + 1).setValue(safeCell(`${updatedRem} | Final Bill File: ${finalAttUrl}`));
      }
    }

    let balanceExpId = "";
    if (balanceAmt > 0) {
      balanceExpId = "EXP-" + (Date.now() + 1);
      appendByHeaders(sh, [
        "Expense ID", "Date", "Category", "Expense Description", "Vendor / Payee",
        "Payment Mode", "Transaction ID / Ref", "Amount", "Bill Ref", "Remarks", "Entered By", "Timestamp",
        "Payment Type", "Advance For", "Advance Status", "Final Bill Ref", "Settled Date", "Settled By", "Settlement Note",
        "Attachment URL", "Attachment Name"
      ], {
        "Expense ID": balanceExpId,
        "Date": "'" + settledDate,
        "Category": origCat,
        "Expense Description": `Final Balance Settlement (${origDesc || origVendor})`,
        "Vendor / Payee": origVendor,
        "Payment Mode": balanceMode,
        "Transaction ID / Ref": balanceTxRef,
        "Amount": balanceAmt,
        "Bill Ref": finalBillRef,
        "Remarks": `Balance paid against Advance ${expenseId} (Advance ₹${origAdvAmt} + Balance ₹${balanceAmt} = Total ₹${origAdvAmt + balanceAmt})${settlementNote ? " | " + settlementNote : ""}`,
        "Entered By": user.name,
        "Timestamp": new Date().toISOString(),
        "Payment Type": "Regular",
        "Advance For": "",
        "Advance Status": "",
        "Final Bill Ref": finalBillRef,
        "Settled Date": "",
        "Settled By": "",
        "Settlement Note": "",
        "Attachment URL": safeCell(finalAttUrl),
        "Attachment Name": safeCell(finalAttName)
      });
    }

    clearPortalCache();
    logAudit(user.name, user.subRole || user.role, "ADVANCE_EXPENSE_" + statusVal.toUpperCase(), `${expenseId} | ${origVendor} | Adv ₹${origAdvAmt}${balanceAmt > 0 ? " + Bal ₹" + balanceAmt : ""} | Bill: ${finalBillRef || "N/A"}`);

    return {
      ok: true,
      expenseId,
      balanceExpId,
      settlementStatus: statusVal,
      message: balanceAmt > 0
        ? `Advance Payment marked as ${statusVal} & Final Balance of ₹${balanceAmt.toLocaleString("en-IN")} recorded (Total Bill: ₹${(origAdvAmt + balanceAmt).toLocaleString("en-IN")}).`
        : `Advance Payment (${origVendor}, ₹${origAdvAmt.toLocaleString("en-IN")}) marked as ${statusVal}!`
    };
  } finally {
    lock.releaseLock();
  }
}


function attachAccountRecordFile(p, user) {
  requireSubRole(user, ["Admin", "Account"]);
  const recordType = String(p.recordType || "").trim().toLowerCase();
  const recordId = String(p.recordId || "").trim();
  if (!recordId || !p.attachment || !p.attachment.base64) {
    return { ok: false, error: "Record ID and Attachment file are required." };
  }

  const isRec = recordType === "receipt";
  const sh = isRec ? getReceiptsSheet() : getExpensesSheet();
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: "Target account sheet is empty." };

  const idColName = isRec ? "receipt id" : "expense id";
  const maxCol = Math.min(Math.max(sh.getLastColumn(), 21), 25);
  let headers = sh.getRange(1, 1, 1, maxCol).getValues()[0].map(h => String(h || "").trim());
  while (headers.length && !headers[headers.length - 1]) headers.pop();
  const hLow = headers.map(h => h.toLowerCase());

  const idxId = hLow.indexOf(idColName);
  if (idxId === -1) return { ok: false, error: `Column "${idColName}" not found.` };

  const ensureCol = colName => {
    let idx = hLow.indexOf(colName.toLowerCase());
    if (idx === -1) {
      idx = headers.length;
      ensureSheetColumns(sh, idx + 1);
      sh.getRange(1, idx + 1).setValue(colName);
      headers.push(colName);
      hLow.push(colName.toLowerCase());
    }
    return idx;
  };
  const idxAttUrl = ensureCol("Attachment URL");
  const idxAttName = ensureCol("Attachment Name");

  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
  let matchRow = -1;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][idxId] || "").trim() === recordId) {
      matchRow = i + 2;
      break;
    }
  }
  if (matchRow < 2) return { ok: false, error: `Record ${recordId} not found.` };

  const up = uploadAccountAttachmentToDrive(p.attachment, isRec ? "RECEIPT" : "EXPENSE", recordId);
  sh.getRange(matchRow, idxAttUrl + 1).setValue(safeCell(up.url));
  sh.getRange(matchRow, idxAttName + 1).setValue(safeCell(up.name));
  clearPortalCache();
  logAudit(user.name, user.subRole || user.role, "ACCOUNT_ATTACHMENT_UPLOADED", `${recordType.toUpperCase()} ${recordId} | ${up.name}`);
  return { ok: true, attachmentUrl: up.url, attachmentName: up.name, message: `Attachment "${up.name}" linked to ${recordId}!` };
}

function addCashBankEntry(p, user) {
  const { todayStr } = getTodayStrings();
  const entryDate = String(p.date || "").slice(0, 10);
  if (!entryDate || entryDate > todayStr) return { ok: false, error: `Future date (${entryDate}) is not allowed.` };

  const amt = Number(p.amount || 0);
  if (amt <= 0) return { ok: false, error: "Amount must be greater than 0." };

  const txType = String(p.txType || "").trim();
  const fromP = String(p.fromPerson || "").trim();
  const toP = String(p.toPerson || "").trim();

  if (txType === "Cash Handover (Member to Member)" || txType === "Cash Deposit to Bank") {
    if (!fromP) return { ok: false, error: "Select the cash holding member." };
    if (txType === "Cash Handover (Member to Member)" && (!toP || fromP.toLowerCase() === toP.toLowerCase())) {
      return { ok: false, error: "Select a different member to hand over cash to." };
    }
    const avail = Number(getCashHoldingBalanceMap(sheetToObjects(getCashBankSheet(), 15), sheetToObjects(getExpensesSheet(), 24), sheetToObjects(getReceiptsSheet(), 24))[fromP] || 0);
    if (amt > avail + 0.009) {
      return { ok: false, error: `Amount (₹${amt}) exceeds ${fromP}'s cash balance (₹${avail}).` };
    }
  }

  const recipientRole = String(p.recipientRole || "").trim();
  const paymentMode = String(p.paymentMode || "Cash").trim();
  appendByHeaders(getCashBankSheet(), [
    "Log ID", "Date", "Transaction Type", "Amount", "From Person",
    "To Person / Holder", "Reference / Slip No.", "Remarks", "Entered By", "Timestamp",
    "Recipient Role", "Payment Mode"
  ], {
    "Log ID": "CB-" + Date.now(),
    "Date": "'" + entryDate,
    "Transaction Type": txType,
    "Amount": amt,
    "From Person": fromP,
    "To Person / Holder": toP,
    "Reference / Slip No.": String(p.refNo || "").trim(),
    "Remarks": String(p.remarks || "").trim(),
    "Entered By": user.name,
    "Timestamp": new Date().toISOString(),
    "Recipient Role": recipientRole,
    "Payment Mode": paymentMode
  });
  clearPortalCache();
  return { ok: true, message: `${txType} recorded (₹${amt.toLocaleString("en-IN")} via ${paymentMode}). Society Bank & Cash balances updated live!` };
}

function addOldAccount(p) {
  const sh = getOrCreateSheet(SHEETS.OLD_ACC, [
    "Record Type", "Flat No.", "Owner Name", "Description", "Opening Balance / Pending Amount", "Status", "Updated Date"
  ]);
  ensureOldAccountColumns(sh);
  sh.appendRow([
    p.recordType, p.flatNo || "ALL", p.ownerName || "Previous Committee",
    p.description, Number(p.amount), p.status || "Pending", getTodayStrings().todayStr,
    "OLD-" + Date.now(), "", "", "Account"
  ]);
  clearPortalCache();
  return { ok: true, message: "Old Account record added." };
}

function saveTenantDetails(p, user) {
  const sh = getTenantSheet();
  const flatNo = user.role === "Admin" ? String(p.flatNo || "").trim() : String(user.flatNo || "").trim();
  const ownerName = user.role === "Admin" ? String(p.flatOwner || "").trim() : String(user.name || "").trim();
  const tenantName = String(p.tenantName || "").trim();
  if (!flatNo || !tenantName) return { ok: false, error: "Flat No. and Tenant Name are required." };

  const fLow = flatNo.toLowerCase();
  try {
    const flatsSh = findSheetCI(SHEETS.FLATS);
    if (flatsSh && flatsSh.getLastRow() > 1) {
      const fMatrix = flatsSh.getDataRange().getValues();
      const fh = fMatrix[0].map(x => String(x || "").trim().toLowerCase());
      const iFlat = fh.findIndex(x => x.includes("flat no") || x === "flat");
      const iStatus = fh.findIndex(x => x === "status" || x === "flat status" || x === "occupancy");
      const statColIdx = iStatus > -1 ? iStatus : 7;
      for (let i = 1; i < fMatrix.length; i++) {
        if (String(fMatrix[i][iFlat] || "").trim().toLowerCase() === fLow) {
          const flSt = String(fMatrix[i][statColIdx] || "Open").trim().toLowerCase();
          if (flSt.includes("closed")) {
            return { ok: false, error: `Flat ${flatNo} is currently declared CLOSED. Mark the flat as OPEN first before assigning a tenant.` };
          }
          break;
        }
      }
    }
  } catch (e) {}

  const allTenObjs = sheetToObjects(sh, 15);
  const existingActive = allTenObjs.find(t => {
    const tf = String(t["Flat No."] || "").trim().toLowerCase();
    const tn = String(t["Tenant Name"] || "").trim();
    const st = String(t["Tenant Status"] || t["Tanent Status"] || "Active").trim().toLowerCase();
    return tf === fLow && tn && !/vacated|removed|deleted|inactive/.test(st);
  });
  if (existingActive) {
    return {
      ok: false,
      error: `Flat ${flatNo} already has an active tenant (${existingActive["Tenant Name"]}). Please edit their tenure or remove/vacate them before adding a new tenant.`
    };
  }

  const pvDocUrl = (p.pvFile && p.pvFile.base64) ? uploadPvDocToDrive(p.pvFile, flatNo, tenantName) : "";
  const existingTenants = sheetToObjects(sh, 15).filter(t => String(t["Flat No."] || t["Tenant Name"] || "").trim());

  const cleanTenantMob = String(p.tenantMobile || "").replace(/\D/g, "").slice(-10);
  appendByHeaders(sh, [
    "Tenant ID", "Sr. No.", "Tower/ Wing", "Flat No.", "Tenant Name", "Flat Owner",
    "Password", "Rent Deed Start Date", "Rent Deed End Date", "Police Verification Status", "PV Doc", "Tenant Status", "Mobile Number"
  ], {
    "Tenant ID": "TEN-" + Date.now(),
    "Sr. No.": existingTenants.length + 1,
    "Tower/ Wing": p.tower || "",
    "Flat No.": flatNo,
    "Tenant Name": tenantName,
    "Flat Owner": ownerName,
    "Password": "'" + hashPassword(String(p.tenantPassword || "Tenant@123").trim()),
    "Rent Deed Start Date": p.startDate ? "'" + p.startDate : "",
    "Rent Deed End Date": p.endDate ? "'" + p.endDate : "",
    "Police Verification Status": p.policeStatus || "Pending",
    "PV Doc": pvDocUrl,
    "Tenant Status": p.tenantStatus || "Active",
    "Mobile Number": cleanTenantMob ? "'" + cleanTenantMob : ""
  });
  clearPortalCache();
  return { ok: true, message: "Tenant record & PV Doc saved successfully." };
}

function deleteTenant(p, user) {
  const sh = getTenantSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "No tenant records found." };
  const rows = sh.getDataRange().getValues();
  const headers = rows[0].map(x => String(x || "").trim());
  const h = headers.map(x => x.toLowerCase());
  const idxId = h.findIndex(x => x.includes("tenant id"));
  const idxTower = h.findIndex(x => x.includes("tower") || x.includes("wing"));
  const idxFlat = h.findIndex(x => x.includes("flat no") || x === "flat");
  const idxName = h.findIndex(x => x.includes("tenant name") || x.includes("tanent name"));
  const idxOwner = h.findIndex(x => x.includes("owner"));
  const idxPass = h.indexOf("password");
  const idxStart = h.findIndex(x => x.includes("start date"));
  const idxEnd = h.findIndex(x => x.includes("end date"));
  const idxPvStat = h.findIndex(x => x.includes("police verification"));
  const idxPvDoc = h.findIndex(x => x === "pv doc" || x.includes("police verification file"));
  let idxStatus = h.findIndex(x => x.includes("tenant status") || x.includes("tanent status"));
  const idxMob = h.findIndex(x => x.includes("mobile") || x.includes("phone") || x.includes("contact"));

  const targetRow = Number(p.rowIndex || 0);
  const targetId = String(p.tenantId || "").trim();
  const targetFlat = String(p.flatNo || "").trim().toLowerCase();
  const targetName = String(p.tenantName || "").trim().toLowerCase();

  let matchRow = -1;
  if (targetRow >= 2 && targetRow <= rows.length) {
    const r = rows[targetRow - 1];
    if ((!targetFlat || String(r[idxFlat] || "").trim().toLowerCase() === targetFlat) &&
        (!targetName || String(r[idxName] || "").trim().toLowerCase() === targetName)) {
      matchRow = targetRow;
    }
  }
  if (matchRow === -1) {
    for (let i = 1; i < rows.length; i++) {
      if ((targetId && idxId > -1 && String(rows[i][idxId] || "").trim() === targetId) ||
          (String(rows[i][idxFlat] || "").trim().toLowerCase() === targetFlat &&
           String(rows[i][idxName] || "").trim().toLowerCase() === targetName)) {
        matchRow = i + 1;
        break;
      }
    }
  }
  if (matchRow === -1) return { ok: false, error: "Tenant record not found." };
  const rowVals = rows[matchRow - 1];
  const rowFlat = idxFlat > -1 ? String(rowVals[idxFlat] || "").trim() : "";
  const rowName = idxName > -1 ? String(rowVals[idxName] || "").trim() : "";
  if (user.role === "Member" && rowFlat.toLowerCase() !== String(user.flatNo || "").trim().toLowerCase()) {
    return { ok: false, error: "Access denied. You can only remove tenants of your own flat." };
  }

  const { todayStr } = getTodayStrings();
  const oldSnapshot = {
    tenantId: idxId > -1 ? String(rowVals[idxId] || "").trim() : "",
    tower: idxTower > -1 ? String(rowVals[idxTower] || "").trim() : "",
    flatNo: rowFlat,
    tenantName: rowName,
    flatOwner: idxOwner > -1 ? String(rowVals[idxOwner] || "").trim() : "",
    mobile: idxMob > -1 ? String(rowVals[idxMob] || "").trim() : "",
    startDate: idxStart > -1 ? formatDateYMD(rowVals[idxStart]) : "",
    endDate: (idxEnd > -1 && String(rowVals[idxEnd] || "").trim()) ? formatDateYMD(rowVals[idxEnd]) : todayStr,
    policeStatus: idxPvStat > -1 ? String(rowVals[idxPvStat] || "").trim() : "",
    pvDoc: idxPvDoc > -1 ? String(rowVals[idxPvDoc] || "").trim() : "",
    passwordHash: idxPass > -1 ? String(rowVals[idxPass] || "").trim() : ""
  };

  const reason = String(p.reason || (user.role === "Admin" ? "Deleted by Admin" : "Vacated / Removed by Flat Owner")).trim();
  archiveResidentRecord({
    action: user.role === "Admin" ? "DELETED" : "VACATED",
    recordType: "Tenant",
    flatNo: oldSnapshot.flatNo,
    tower: oldSnapshot.tower,
    name: oldSnapshot.tenantName,
    ownerName: oldSnapshot.flatOwner,
    mobile: oldSnapshot.mobile,
    rentStart: oldSnapshot.startDate,
    rentEnd: oldSnapshot.endDate,
    pvStatus: oldSnapshot.policeStatus,
    pvDoc: oldSnapshot.pvDoc,
    oldSnapshot,
    newSummary: "Removed from active Tenant sheet",
    reason,
    actionBy: `${user.name} (${user.role})`
  });

  if (user.role === "Admin") {
    sh.deleteRow(matchRow);
  } else {
    if (idxStatus === -1) {
      idxStatus = headers.length;
      sh.getRange(1, idxStatus + 1).setValue("Tenant Status");
    }
    sh.getRange(matchRow, idxStatus + 1).setValue("Vacated / Removed");
    if (idxEnd > -1 && !String(rowVals[idxEnd] || "").trim()) {
      sh.getRange(matchRow, idxEnd + 1).setValue("'" + todayStr);
    }
  }

  clearPortalCache();
  logAudit(user.name, user.role, user.role === "Admin" ? "DELETE_TENANT_ARCHIVED" : "ARCHIVE_TENANT", `Flat ${rowFlat} -> ${rowName}`);
  return {
    ok: true,
    message: user.role === "Admin"
      ? `Tenant "${rowName}" (Flat ${rowFlat}) deleted from Tenant sheet & archived in Previous Records!`
      : `Tenant "${rowName}" (Flat ${rowFlat}) removed & archived safely.`
  };
}

/* ==================== ELEVATED ADMIN — FULL GOOGLE SHEETS EXPLORER ==================== */

function getAllSheetsRaw() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets().map(sh => {
    const lastRow = sh.getLastRow();
    const lastCol = sh.getLastColumn();
    const rows = (lastRow > 0 && lastCol > 0)
      ? sh.getRange(1, 1, lastRow, lastCol).getDisplayValues()
      : [];
    return {
      name: sh.getName(),
      sheetId: sh.getSheetId(),
      rowCount: lastRow,
      colCount: lastCol,
      maxRows: sh.getMaxRows(),
      maxCols: sh.getMaxColumns(),
      isHidden: sh.isSheetHidden(),
      rows
    };
  });

  return {
    ok: true,
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    fetchedAt: new Date().toISOString(),
    sheets
  };
}
/* ==================== SECURITIES GATE MANAGEMENT, VISITOR APPROVALS & PRIOR GUESTS ==================== */

function readAllSecuritiesList(allSheets) {
  const sh = findSecuritiesSheet(allSheets);
  if (!sh || sh.getLastRow() < 1) return [];
  return parseSecuritiesSheetRows(sh).records.map(r => ({
    row: r.row,
    username: r.username,
    name: r.name,
    shift: r.shift,
    gate: r.gate,
    status: r.status
  }));
}

function setSecuritiesEnabled({ enabled }, user) {
  requireRole(user, ["Admin"]);
  const flag = Boolean(enabled);
  saveSettingsKeys({ securitiesEnabled: flag ? "true" : "false" });
  clearPortalCache();
  logAudit(user.name, user.isElevated ? "ElevatedAdmin" : "Admin", "TOGGLE_SECURITIES", flag ? "ENABLED" : "DISABLED");
  return {
    ok: true,
    securitiesEnabled: flag,
    message: `Securities Gate Portal has been ${flag ? "ENABLED" : "DISABLED"} across the project.`
  };
}

function addSecurityGuard({ username, guardName, password, shift, gate }, user) {
  requireRole(user, ["Admin"]);
  const u = String(username || "").trim();
  const g = String(guardName || u).trim();
  const pw = String(password || "").trim();
  if (!u || pw.length < 4) return { ok: false, error: "Username and password (min 4 chars) are required." };

  const sh = getSecuritiesSheet();
  const parsed = parseSecuritiesSheetRows(sh);
  if (parsed.records.some(r => r.username.toLowerCase() === u.toLowerCase())) {
    return { ok: false, error: `Security username "${u}" already exists in Column A.` };
  }

  // Strictly Column A = Username, Column B = Password
  sh.appendRow([
    safeCell(u),
    "'" + hashPassword(pw),
    safeCell(g),
    safeCell(String(shift || "Day").trim()),
    safeCell(String(gate || "Main Gate").trim()),
    "Active"
  ]);
  clearPortalCache();
  logAudit(user.name, user.isElevated ? "ElevatedAdmin" : "Admin", "ADD_SECURITY_GUARD", `${u} (${g})`);
  return { ok: true, message: `Security guard "${u}" added (Col A: Username, Col B: Password).` };
}

function toggleSecurityGuardStatus({ username }, user) {
  requireRole(user, ["Admin"]);
  const target = String(username || "").trim().toLowerCase();
  const sh = findSecuritiesSheet();
  if (!sh || sh.getLastRow() < 1) return { ok: false, error: "Securities sheet is empty." };
  const parsed = parseSecuritiesSheetRows(sh);
  const rec = parsed.records.find(r => r.username.toLowerCase() === target);
  if (!rec) return { ok: false, error: "Guard not found in Column A of Securities sheet." };

  let iStat = -1;
  if (parsed.hasHeader) {
    for (let c = 2; c < parsed.headers.length; c++) {
      if (parsed.headers[c].includes("status")) { iStat = c; break; }
    }
  }
  if (iStat === -1) {
    iStat = Math.max(2, sh.getLastColumn());
    if (parsed.hasHeader) sh.getRange(1, iStat + 1).setValue("Status");
  }
  const next = rec.isActive ? "Disabled" : "Active";
  sh.getRange(rec.row, iStat + 1).setValue(next);
  clearPortalCache();
  logAudit(user.name, user.isElevated ? "ElevatedAdmin" : "Admin", "TOGGLE_GUARD_STATUS", `${username} -> ${next}`);
  return { ok: true, status: next, message: `Guard "${username}" is now ${next}.` };
}

function readVisitorRequestsList(allSheets, limit = 80, includeCleared = false) {
  const sh = getVisitorRequestsSheet(allSheets);
  if (sh.getLastRow() < 2) return [];
  const lim = Number(limit || 0);
  const startRow = lim > 0 ? Math.max(2, sh.getLastRow() - lim + 1) : 2;
  const count = sh.getLastRow() - startRow + 1;
  const colsToRead = Math.max(1, Math.min(sh.getLastColumn(), 18));
  const clearedBefore = includeCleared ? "" : String(getSettingsMap().visitorClearedBeforeIso || "").trim();
  const toIso = val => val instanceof Date ? val.toISOString() : String(val || "").trim();

  return sh.getRange(startRow, 1, count, colsToRead).getValues().reverse().map(r => ({
    requestId: String(r[0] || ""),
    flatNo: String(r[1] || ""),
    visitorName: String(r[2] || ""),
    category: String(r[3] || ""),
    idType: String(r[4] || ""),
    idNumber: String(r[5] || ""),
    vehicleNo: String(r[6] || ""),
    purpose: String(r[7] || ""),
    photoUrl: String(r[8] || ""),
    loggedBy: String(r[9] || ""),
    status: String(r[10] || "Pending"),
    actionBy: String(r[11] || ""),
    actionRole: String(r[12] || ""),
    entryTime: toIso(r[13]),
    actionTime: toIso(r[14]),
    exitTime: toIso(r[15]),
    targetRole: String(r[16] || "").trim(),
    targetResident: String(r[17] || "").trim()
  })).filter(v => {
    if (!clearedBefore) return true;
    if (!v.entryTime) return true;
    return String(v.entryTime) > clearedBefore;
  });
}

function visitorMatchesUser(v, user) {
  const myFlatKey = String(user.flatNo || "").trim().toLowerCase();
  if (!myFlatKey || String(v.flatNo || "").trim().toLowerCase() !== myFlatKey) return false;
  const tRole = String(v.targetRole || "").trim().toLowerCase();
  const myRole = String(user.role || "").trim().toLowerCase();
  if (!tRole) return true;
  if (tRole !== myRole) return false;
  if (myRole === "tenant" && v.targetResident) {
    return String(v.targetResident).trim().toLowerCase() === String(user.name || "").trim().toLowerCase();
  }
  return true;
}

function clearProjectVisitorList(p, user) {
  requireRole(user, ["Admin"]);
  const sh = getOrCreateSheet(SHEETS.SETTINGS, ["Setting Key", "Setting Value"]);
  const rows = sh.getDataRange().getValues();
  const nowIso = new Date().toISOString();
  let found = false;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || "").trim() === "visitorClearedBeforeIso") {
      sh.getRange(i + 1, 2).setValue(nowIso);
      found = true;
      break;
    }
  }
  if (!found) sh.appendRow(["visitorClearedBeforeIso", nowIso]);
  clearPortalCache();
  logAudit(user.name, user.isElevated ? "Master Admin" : "Admin", "VISITOR_LIST_CLEARED_UI_ONLY", `Cleared project view before ${nowIso} (Google Sheet rows preserved)`);
  return {
    ok: true,
    clearedBeforeIso: nowIso,
    message: "Visitor list cleared from the portal view! All historical rows remain safely preserved in the Google Sheet."
  };
}

function readPreapprovedGuestsList(allSheets, limit = 80) {
  const sh = getPreapprovedGuestsSheet(allSheets);
  if (sh.getLastRow() < 2) return [];
  const lim = Number(limit || 0);
  const startRow = lim > 0 ? Math.max(2, sh.getLastRow() - lim + 1) : 2;
  const count = sh.getLastRow() - startRow + 1;
  return sh.getRange(startRow, 1, count, 16).getValues().reverse().map(r => ({
    passId: String(r[0] || ""),
    passCode: String(r[1] || ""),
    flatNo: String(r[2] || ""),
    requestedBy: String(r[3] || ""),
    role: String(r[4] || ""),
    guestName: String(r[5] || ""),
    category: String(r[6] || ""),
    guestCount: Number(r[7] || 1),
    vehicleNo: String(r[8] || ""),
    expectedDate: r[9] instanceof Date ? Utilities.formatDate(r[9], Session.getScriptTimeZone(), "yyyy-MM-dd") : String(r[9] || "").replace(/^'/, ""),
    expectedTime: r[10] instanceof Date ? Utilities.formatDate(r[10], Session.getScriptTimeZone(), "hh:mm a") : String(r[10] || "").replace(/^'/, ""),
    notes: String(r[11] || ""),
    status: String(r[12] || "Expected"),
    checkedInBy: String(r[13] || ""),
    checkedInAt: String(r[14] || ""),
    createdAt: String(r[15] || "")
  }));
}

function uploadVisitorPhotoToDrive(base64DataUrl, flatNo, visitorName) {
  if (!base64DataUrl || !String(base64DataUrl).startsWith("data:")) {
    return { url: "", error: "" };
  }
  try {
    const match = /^data:([^;]+);base64,(.+)$/.exec(String(base64DataUrl));
    if (!match) return { url: "", error: "Invalid base64 image format." };
    const bytes = Utilities.base64Decode(match[2]);
    const it = DriveApp.getFoldersByName("GVH_Visitor_Photos");
    const folder = it.hasNext() ? it.next() : DriveApp.createFolder("GVH_Visitor_Photos");
    const safeName = `Flat${String(flatNo || "").replace(/[^a-zA-Z0-9_-]/g, "")}_${String(visitorName || "Visitor").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 30)}_${Date.now()}.jpg`;
    const file = folder.createFile(Utilities.newBlob(bytes, match[1], safeName));
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      Logger.log("Visitor photo share warning: " + shareErr.message);
    }
    return { url: `https://drive.google.com/thumbnail?id=${file.getId()}&sz=w800`, error: "" };
  } catch (e) {
    Logger.log("uploadVisitorPhotoToDrive error: " + e.message);
    return { url: "", error: e.message };
  }
}

function testVisitorPhotoDrive() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const sample1px = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
  const res = uploadVisitorPhotoToDrive(sample1px, "TEST", "DriveCheck");
  Logger.log("Drive Photo Test Result: " + JSON.stringify(res));
  return res;
}

function createVisitorRequest(p, user) {
  if (!isSecuritiesEnabled()) return { ok: false, error: "Securities module is disabled by Admin." };
  const flatNo = String(p.flatNo || "").trim();
  const visitorName = String(p.visitorName || "").trim();
  const category = String(p.category || "Visitor").trim();
  const idType = String(p.idType || "").trim();
  const idNumber = String(p.idNumber || "").trim();
  const vehicleNo = String(p.vehicleNo || "").trim().toUpperCase();
  const purpose = String(p.purpose || "").trim();

  if (!flatNo || !visitorName) {
    return { ok: false, error: "Flat No. and Visitor Name are required." };
  }

  const targetRole = String(p.targetRole || "").trim();
  const targetResident = String(p.targetResident || "").trim();
  const targetLoginId = String(p.targetLoginId || "").trim();

  const photoRes = p.photoBase64
    ? uploadVisitorPhotoToDrive(p.photoBase64, flatNo, visitorName)
    : { url: "", error: "" };
  const photoUrl = photoRes.url || "";
  const reqId = "VIS-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
  const nowIso = new Date().toISOString();

  getVisitorRequestsSheet().appendRow([
    reqId,
    safeCell(flatNo),
    safeCell(visitorName),
    safeCell(category),
    safeCell(idType),
    safeCell(idNumber),
    safeCell(vehicleNo),
    safeCell(purpose),
    safeCell(photoUrl),
    safeCell(user.name || user.loginId),
    "Pending",
    "",
    "",
    nowIso,
    "",
    "",
    safeCell(targetRole),
    safeCell(targetResident)
  ]);

  const targetTag = targetRole
    ? ` (${targetRole === "Tenant" ? "Tenant: " + (targetResident || "Resident") : "Owner: " + (targetResident || "Member")})`
    : "";
  const title = `🔔 Gate Approval Needed — Flat ${flatNo}${targetTag}`;
  const detailBits = [
    `${visitorName} (${category})`,
    idNumber ? `ID: ${idType ? idType + " " : ""}${idNumber}` : "",
    vehicleNo ? `Vehicle: ${vehicleNo}` : "",
    purpose ? `Note: ${purpose}` : ""
  ].filter(Boolean).join(" • ");
  const body = `${detailBits}. Tap now to Approve or Reject entry.`;

  const pushStats = dispatchPortalNotification({
    type: "VISITOR_ENTRY",
    title,
    body,
    targetScope: "Flat",
    flatNo,
    targetRole,
    targetName: targetResident,
    targetLoginId,
    sentBy: `Security (${user.name})`,
    extraData: {
      type: "VISITOR_ENTRY",
      requestId: reqId,
      flatNo,
      targetRole,
      targetResident,
      visitorName,
      category,
      idType,
      idNumber,
      vehicleNo,
      purpose,
      photoUrl
    }
  });

  clearPortalCache();
  logAudit(user.name, "Securities", "VISITOR_ENTRY_REQUEST", `${reqId} | Flat ${flatNo} | ${visitorName} (${category})`);
  const photoWarn = photoRes.error ? ` [Photo Warning: ${photoRes.error}]` : "";
  return {
    ok: true,
    requestId: reqId,
    photoUrl,
    photoError: photoRes.error || "",
    devicesSent: pushStats.sent,
    devicesAttempted: pushStats.attempted,
    message: (pushStats.attempted > 0
      ? `Approval ring sent to Flat ${flatNo}! (${pushStats.sent}/${pushStats.attempted} registered device(s) pushed)`
      : `Approval request saved for Flat ${flatNo}! (0 devices have clicked "Enable Mobile Alerts" for Flat ${flatNo} yet — resident will see it if portal is open.)`) + photoWarn
  };
}

function respondVisitorRequest({ requestId, decision }, user) {
  if (!isSecuritiesEnabled()) return { ok: false, error: "Securities module is disabled by Admin." };
  const dec = String(decision || "").trim().toLowerCase() === "approved" ? "Approved" : "Rejected";
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = getVisitorRequestsSheet();
    if (sh.getLastRow() < 2) return { ok: false, error: "Visitor request not found." };
    const rows = sh.getDataRange().getValues();
    let idx = -1;
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0] || "").trim() === String(requestId || "").trim()) {
        idx = i;
        break;
      }
    }
    if (idx < 1) return { ok: false, error: "Visitor request not found." };

    const flatNo = String(rows[idx][1] || "").trim();
    if (flatNo.toLowerCase() !== String(user.flatNo || "").trim().toLowerCase()) {
      return { ok: false, error: "You can only respond to visitors for your own flat." };
    }
    const curStatus = String(rows[idx][10] || "Pending").trim();
    if (curStatus !== "Pending") {
      return { ok: false, error: `This visitor request was already ${curStatus} by ${rows[idx][11] || "Resident"}.` };
    }

    const nowIso = new Date().toISOString();
    sh.getRange(idx + 1, 11, 1, 5).setValues([[
      dec,
      safeCell(user.name),
      safeCell(user.role),
      rows[idx][13],
      nowIso
    ]]);

    const vName = String(rows[idx][2] || "Visitor");
    const vCat = String(rows[idx][3] || "");
    dispatchPortalNotification({
      type: "VISITOR_DECISION",
      title: `${dec === "Approved" ? "✅ Entry APPROVED" : "❌ Entry REJECTED"} — Flat ${flatNo}`,
      body: `${vName} (${vCat}) was ${dec.toUpperCase()} by ${user.name} (${user.role}, Flat ${flatNo}).`,
      targetScope: "Securities",
      flatNo,
      targetRole: user.role,
      targetName: user.name,
      sentBy: `${user.name} (Flat ${flatNo})`,
      extraData: { type: "VISITOR_DECISION", requestId, status: dec, flatNo }
    });

    clearPortalCache();
    logAudit(user.name, user.role, "VISITOR_" + dec.toUpperCase(), `${requestId} | Flat ${flatNo} | ${vName}`);
    return { ok: true, status: dec, message: `Visitor ${vName} has been ${dec.toUpperCase()}. Security notified.` };
  } finally {
    lock.releaseLock();
  }
}

function markVisitorExited({ requestId }, user) {
  if (!isSecuritiesEnabled()) return { ok: false, error: "Securities module is disabled by Admin." };
  const sh = getVisitorRequestsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Visitor record not found." };
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === String(requestId || "").trim()) {
      const nowIso = new Date().toISOString();
      sh.getRange(i + 1, 11).setValue("Exited");
      sh.getRange(i + 1, 16).setValue(nowIso);
      clearPortalCache();
      logAudit(user.name, "Securities", "VISITOR_EXITED", `${requestId} | Flat ${rows[i][1]}`);
      return { ok: true, message: "Visitor marked as Exited." };
    }
  }
  return { ok: false, error: "Visitor record not found." };
}

function createPreapprovedGuest(p, user) {
  if (!isSecuritiesEnabled()) return { ok: false, error: "Securities module is currently disabled by Admin." };
  const guestName = String(p.guestName || "").trim();
  const category = String(p.category || "Guest").trim();
  const guestCount = Math.max(1, Number(p.guestCount || 1));
  const vehicleNo = String(p.vehicleNo || "").trim().toUpperCase();
  const expectedDate = String(p.expectedDate || "").trim();
  const expectedTime = String(p.expectedTime || "").trim();
  const notes = String(p.notes || "").trim();

  if (!guestName || !expectedDate) {
    return { ok: false, error: "Guest Name and Expected Date are required." };
  }

  const passId = "GP-" + Date.now() + "-" + Math.floor(Math.random() * 90 + 10);
  const passCode = String(Math.floor(1000 + Math.random() * 9000));
  const nowIso = new Date().toISOString();

  getPreapprovedGuestsSheet().appendRow([
    passId,
    passCode,
    safeCell(user.flatNo),
    safeCell(user.name),
    safeCell(user.role),
    safeCell(guestName),
    safeCell(category),
    guestCount,
    safeCell(vehicleNo),
    "'" + safeCell(expectedDate),
    "'" + safeCell(expectedTime),
    safeCell(notes),
    "Expected",
    "",
    "",
    nowIso
  ]);

  dispatchPortalNotification({
    type: "GUEST_PREAPPROVED",
    title: `🚪 Prior Guest Pass — Flat ${user.flatNo}`,
    body: `${guestName} (${category}, ${guestCount} guest) expected on ${expectedDate}${expectedTime ? " at " + expectedTime : ""}. Pass Code: ${passCode}`,
    targetScope: "Securities",
    flatNo: user.flatNo,
    targetRole: user.role,
    targetName: user.name,
    sentBy: `${user.name} (Flat ${user.flatNo})`,
    extraData: { type: "GUEST_PREAPPROVED", passId, passCode, flatNo: user.flatNo }
  });

  clearPortalCache();
  logAudit(user.name, user.role, "PREAPPROVE_GUEST", `Flat ${user.flatNo} | ${guestName} | Code ${passCode}`);
  return {
    ok: true,
    passId,
    passCode,
    message: `Guest "${guestName}" pre-approved for Flat ${user.flatNo}! Gate Pass Code: ${passCode}`
  };
}

function cancelPreapprovedGuest({ passId }, user) {
  const sh = getPreapprovedGuestsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Guest pass not found." };
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === String(passId || "").trim()) {
      if (String(rows[i][2] || "").trim().toLowerCase() !== String(user.flatNo || "").trim().toLowerCase()) {
        return { ok: false, error: "You can only cancel guest passes for your own flat." };
      }
      sh.getRange(i + 1, 13).setValue("Cancelled");
      clearPortalCache();
      logAudit(user.name, user.role, "CANCEL_GUEST_PASS", `${passId} | Flat ${user.flatNo}`);
      return { ok: true, message: "Pre-approved guest pass cancelled." };
    }
  }
  return { ok: false, error: "Guest pass not found." };
}

function checkInPreapprovedGuest({ passId }, user) {
  if (!isSecuritiesEnabled()) return { ok: false, error: "Securities module is disabled by Admin." };
  const sh = getPreapprovedGuestsSheet();
  if (sh.getLastRow() < 2) return { ok: false, error: "Guest pass not found." };
  const rows = sh.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || "").trim() === String(passId || "").trim()) {
      const curSt = String(rows[i][12] || "Expected").trim();
      if (curSt !== "Expected") return { ok: false, error: `Guest pass is already ${curSt}.` };
      const nowIso = new Date().toISOString();
      sh.getRange(i + 1, 13, 1, 3).setValues([["Checked In", safeCell(user.name), nowIso]]);

      const flatNo = String(rows[i][2] || "").trim();
      const guestName = String(rows[i][5] || "Guest").trim();
      const reqRole = String(rows[i][4] || "").trim();
      const reqBy = String(rows[i][3] || "").trim();
      dispatchPortalNotification({
        type: "GUEST_ARRIVED",
        title: `✅ Pre-Approved Guest Arrived — Flat ${flatNo}`,
        body: `Your pre-approved guest ${guestName} (Code ${rows[i][1]}) has been checked in at the gate by ${user.name}.`,
        targetScope: "Flat",
        flatNo,
        targetRole: reqRole,
        targetName: reqBy,
        sentBy: `Security (${user.name})`,
        extraData: { type: "GUEST_ARRIVED", passId, flatNo, targetRole: reqRole, targetResident: reqBy }
      });

      clearPortalCache();
      logAudit(user.name, "Securities", "CHECKIN_GUEST", `${passId} | Flat ${flatNo} | ${guestName}`);
      return { ok: true, message: `Guest "${guestName}" checked in for Flat ${flatNo}. Resident notified.` };
    }
  }
  return { ok: false, error: "Guest pass not found." };
}

function getSecurityLiveUpdates(p, user) {
  const secEnabled = isSecuritiesEnabled();
  if (user.role === "Securities") {
    if (!secEnabled) return { ok: false, sessionBlocked: true, error: "Securities portal has been disabled by Admin." };
    const secPerm = getCommPermissionsMap();
    const secAcc = getCommAccessForUser(getUserCommKey(user), "Securities", secPerm);
    const secCallOk = secAcc.canCall;
    if (secAcc.canChat) markIncomingChatDeliveredForUser(getUserCommKey(user));
    return {
      ok: true,
      securitiesEnabled: true,
      visitorRequests: readVisitorRequestsList(null, 60),
      preapprovedGuests: readPreapprovedGuestsList(null, 60),
      commBadges: getCommBadgeCountsForUser(getUserCommKey(user), secAcc, null),
      incomingVoiceCall: secCallOk ? findActiveIncomingCallForUser(getUserCommKey(user)) : null,
      incomingGroupCall: secCallOk ? findActiveIncomingGroupCallForUser(getUserCommKey(user)) : null
    };
  }
  const myFlatKey = String(user.flatNo || "").trim().toLowerCase();
  const out = {
    ok: true,
    securitiesEnabled: secEnabled,
    myPendingVisitors: [],
    myVisitorHistory: [],
    myPreapprovedGuests: [],
    latestPendencyNotif: null,
    incomingVoiceCall: null
  };
  try {
    const cPerm = getCommPermissionsMap();
    const cAcc = getCommAccessForUser(getUserCommKey(user), getCommRoleKey(user), cPerm);
    const uKey = getUserCommKey(user);
    if (cAcc.canCall) {
      out.incomingVoiceCall = findActiveIncomingCallForUser(uKey);
      out.incomingGroupCall = findActiveIncomingGroupCallForUser(uKey);
    }
    if (cAcc.canChat) {
      markIncomingChatDeliveredForUser(uKey);
    }
    out.commBadges = getCommBadgeCountsForUser(uKey, cAcc, null);
  } catch (e) {}
  if (secEnabled && (user.role === "Member" || user.role === "Tenant") && myFlatKey) {
    const allVis = readVisitorRequestsList(null, 80);
    const mine = allVis.filter(v => visitorMatchesUser(v, user));
    out.myPendingVisitors = mine.filter(v => v.status === "Pending");
    out.myVisitorHistory = mine.slice(0, 30);
    const allPre = readPreapprovedGuestsList(null, 80);
    out.myPreapprovedGuests = allPre.filter(g => g.flatNo.toLowerCase() === myFlatKey).slice(0, 30);
  }
  if ((user.role === "Member" || user.role === "Tenant") && myFlatKey) {
    try {
      const nSh = getNotifLogSheet();
      if (nSh.getLastRow() > 1) {
        const start = Math.max(2, nSh.getLastRow() - 25);
        const rows = nSh.getRange(start, 1, nSh.getLastRow() - start + 1, 10).getValues().reverse();
        const found = rows.find(r => String(r[1] || "") === "PENDENCY" && String(r[5] || "").trim().toLowerCase() === myFlatKey);
        if (found) {
          const cachedMap = getCachedJson("PENDENCY_CACHE");
          const mpCached = cachedMap && cachedMap[myFlatKey] ? cachedMap[myFlatKey] : null;
          // Only trigger live pendency popup if flat still has pending dues (> 0)
          if (!mpCached || (mpCached.hasPendency && Number(mpCached.flatPendingTotal || 0) > 0)) {
            out.latestPendencyNotif = {
              notifId: String(found[0] || ""),
              title: String(found[2] || ""),
              body: String(found[3] || ""),
              createdAt: String(found[9] || "")
            };
            if (mpCached) out.myPendency = mpCached;
          }
        }
      }
    } catch (e) {}
  }
  return out;
}
function getGateEntriesReport(p, user) {
  requireSubRole(user, ["Admin", "Head"]);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const allSheets = ss.getSheets();
  const includeCleared = Boolean(p && p.includeCleared);
  return {
    ok: true,
    fetchedAt: new Date().toISOString(),
    visitorClearedBeforeIso: String(getSettingsMap().visitorClearedBeforeIso || "").trim(),
    gateVisitorEntries: readVisitorRequestsList(allSheets, 0, includeCleared),
    gateGuestEntries: readPreapprovedGuestsList(allSheets, 0)
  };
}

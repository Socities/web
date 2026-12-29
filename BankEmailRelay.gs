/**
 * SOCITIES by Dixit — Companion External Gmail Relay (v19.5.4)
 * Deploy this tiny script ONLY if your Bank Statement arrives in a DIFFERENT Gmail account
 * and you want direct automatic fetching WITHOUT setting up email forwarding.
 *
 * 1-Minute Setup (on the Different Gmail Account):
 * 1. Go to https://script.google.com while signed in to the statement-carrying Gmail account.
 * 2. Click "New project", paste this entire file, and set RELAY_SECRET below (same secret you enter in SOCITIES by Dixit).
 * 3. Click Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone -> Deploy.
 * 4. Authorize Gmail permission when asked, copy the Web App URL (ends with /exec), and paste it into
 *    SOCITIES by Dixit -> Society Bank Statement -> Auto-Find Bank Statement from Email -> Different Email -> Direct Relay.
 */

const RELAY_SECRET = "CHANGE_ME_STRONG_SECRET_KEY";

function doPost(e) {
  try {
    const p = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const reqSecret = String(p.secret || "").trim();
    if (!RELAY_SECRET || RELAY_SECRET === "CHANGE_ME_STRONG_SECRET_KEY" || reqSecret !== RELAY_SECRET) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: "Unauthorized: Relay Secret Key mismatch. Ensure RELAY_SECRET in BankEmailRelay.gs matches the secret entered in SOCITIES by Dixit."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    const q = String(p.query || "has:attachment filename:(pdf OR xlsx OR xls OR csv) (statement OR passbook OR bank)").trim();
    const accountLast4 = String(p.accountLast4 || "").replace(/\D/g, "").slice(-4);
    const maxFiles = Math.max(1, Math.min(5, Number(p.maxFiles || 5)));
    const knownSet = new Set((Array.isArray(p.knownKeys) ? p.knownKeys : []).map(k => String(k || "").toLowerCase()));

    const threads = GmailApp.search(q, 0, 12);
    const files = [];
    let skippedCount = 0;

    for (let ti = 0; ti < threads.length && files.length < maxFiles; ti++) {
      const msgs = threads[ti].getMessages();
      for (let mi = msgs.length - 1; mi >= 0 && files.length < maxFiles; mi--) {
        const msg = msgs[mi];
        const msgId = msg.getId();
        const subject = String(msg.getSubject() || "");
        const plain = String(msg.getPlainBody() || "");
        if (accountLast4 && !`${subject} ${plain}`.includes(accountLast4)) continue;

        const atts = msg.getAttachments({ includeInlineImages: false, includeAttachments: true }) || [];
        for (let ai = 0; ai < atts.length && files.length < maxFiles; ai++) {
          const att = atts[ai];
          const fileName = String(att.getName() || "").trim();
          if (!/\.(pdf|xlsx|xls|csv)$/i.test(fileName)) continue;
          const dedupKey = `ext::${msgId}::${fileName}`.toLowerCase();
          if (knownSet.has(dedupKey)) {
            skippedCount++;
            continue;
          }
          knownSet.add(dedupKey);
          const blob = att.copyBlob();
          const bytes = blob.getBytes();
          if (bytes.length > 14 * 1024 * 1024) continue;
          files.push({
            dedupKey,
            fileName,
            mimeType: blob.getContentType() || "application/octet-stream",
            subject: subject.slice(0, 120),
            base64: Utilities.base64Encode(bytes)
          });
        }
      }
    }

    let ownerEmail = "";
    try { ownerEmail = Session.getEffectiveUser().getEmail() || ""; } catch (err) {}

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      ownerEmail,
      skippedCount,
      files
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: "External Gmail Relay error: " + (err && err.message ? err.message : err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    service: "SOCITIES by Dixit External Bank Statement Gmail Relay v19.5.4",
    status: "READY"
  })).setMimeType(ContentService.MimeType.JSON);
}

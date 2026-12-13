/**
 * The Main Squeeze — Nashville RSVP receiver.
 * Bound to the family celebration spreadsheet; appends one row per guest
 * to its RSVPs tab. The deployed web-app URL is configured in pages/rsvp.html.
 */
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.website) return reply_({ok:true});
    const email = clean_(payload.email, 254);
    const guests = Array.isArray(payload.guests) ? payload.guests.slice(0, 12) : [];
    if (!email || !guests.length) return reply_({ok:false, error:"Missing RSVP details."});

    const rows = guests.map(function (guest) {
      const baseball = guest.baseball === "Yes" ? "Yes" : guest.baseball === "No" ? "No" : "";
      const dinner = guest.dinner === "Yes" ? "Yes" : guest.dinner === "No" ? "No" : "";
      return [new Date(), email, clean_(guest.name, 120), baseball, dinner, clean_(guest.dietary, 300)];
    });
    if (rows.some(function (row) { return !row[2] || !row[3] || !row[4]; })) {
      return reply_({ok:false, error:"Complete every guest name and attendance choice."});
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss && ss.getSheetByName("RSVPs");
    if (!sheet) return reply_({ok:false, error:"RSVPs tab not found."});
    const lock = LockService.getDocumentLock();
    lock.waitLock(10000);
    try {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    } finally {
      lock.releaseLock();
    }
    return reply_({ok:true});
  } catch (err) {
    return reply_({ok:false, error:"Unable to save RSVP."});
  }
}

function clean_(value, maxLength) {
  const text = String(value || "").replace(/[\\u0000-\\u001f\\u007f]/g, "").trim().slice(0, maxLength);
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

function reply_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
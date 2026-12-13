/**
 * The Main Squeeze — Nashville RSVP receiver
 *
 * Attach this script to the Google Sheet that should receive replies:
 * Google Sheet → Extensions → Apps Script. Paste this file, save, then
 * Deploy → New deployment → Web app (execute as you; access: anyone).
 * Copy the deployment URL into SHEET_ENDPOINT in pages/rsvp.html.
 *
 * One row is written per guest, so each event's attendance and dietary
 * needs are easy to filter and count in the live spreadsheet.
 */
function doPost(e) {
  const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  if (payload.website) return json_({ ok: true });
  if (!payload.email || !Array.isArray(payload.guests) || !payload.guests.length) {
    return json_({ ok: false, error: "Missing RSVP details." });
  }

  const email = clean_(payload.email, 254);
  const guests = payload.guests.slice(0, 12).map(function (guest) {
    const baseball = guest.baseball === "Yes" ? "Yes" : guest.baseball === "No" ? "No" : "";
    const dinner = guest.dinner === "Yes" ? "Yes" : guest.dinner === "No" ? "No" : "";
    return [
      new Date(),
      email,
      clean_(guest.name, 120),
      baseball,
      dinner,
      clean_(guest.dietary, 300)
    ];
  });

  if (!email || guests.some(function (row) { return !row[2] || !row[3] || !row[4]; })) {
    return json_({ ok: false, error: "Please complete each guest’s name and attendance." });
  }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) return json_({ ok: false, error: "No spreadsheet is attached." });
  const sheet = spreadsheet.getSheetByName("RSVPs") || spreadsheet.insertSheet("RSVPs");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Submitted at", "Contact email", "Guest name", "Baseball game", "Saturday dinner", "Dietary needs"]);
    sheet.setFrozenRows(1);
  }
  guests.forEach(function (row) { sheet.appendRow(row); });
  return json_({ ok: true });
}

function clean_(value, maxLength) {
  const text = String(value || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, maxLength);
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
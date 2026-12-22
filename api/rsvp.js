// Same-origin RSVP receiver. The Google Apps Script returns JSON after its write.
const SHEET_ENDPOINT = process.env.RSVP_SHEET_ENDPOINT || "https://script.google.com/macros/s/AKfycbxvax-d4qypOLbNeGW3EYLMGF6HGltZ1hux2EB8RyfaH1XSKS3SkIDvqMc8Y40HdmK-UA/exec";
const MAX_GUESTS = 12;
const clean = (value) => typeof value === "string" ? value.trim() : "";
const attendance = (value) => value === "Yes" || value === "No";
const reject = (res, status, error) => res.status(status).json({ ok: false, error });

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return reject(res, 405, "Method not allowed.");
  }

  // Guests submit from this site; don't accept cross-origin browser requests.
  const origin = req.headers.origin;
  if (origin && origin !== "https://www.mainsqueeze.love" && origin !== "https://mainsqueeze.love" &&
      origin !== "https://" + req.headers.host) {
    return reject(res, 403, "Please submit from the wedding website.");
  }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
    return reject(res, 415, "Invalid request format.");
  }
  if (Number(req.headers["content-length"]) > 25000) {
    return reject(res, 413, "Response is too large.");
  }
  let payload = req.body;
  if (typeof payload === "string") {
    if (payload.length > 25000) return reject(res, 413, "Response is too large.");
    try { payload = JSON.parse(payload); } catch { return reject(res, 400, "Invalid RSVP."); }
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || clean(payload.website)) {
    return reject(res, 400, "Invalid RSVP.");
  }
  const email = clean(payload.email);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reject(res, 400, "Please provide a valid household email.");
  }
  if (!Array.isArray(payload.guests) || payload.guests.length < 1 || payload.guests.length > MAX_GUESTS) {
    return reject(res, 400, "Please include between 1 and 12 guests.");
  }

  const guests = [];
  for (const guest of payload.guests) {
    if (!guest || typeof guest !== "object") return reject(res, 400, "Invalid guest details.");
    const name = clean(guest.name);
    const dietary = clean(guest.dietary);
    if (!name || name.length > 120 || dietary.length > 300 ||
        !attendance(guest.baseball) || !attendance(guest.dinner)) {
      return reject(res, 400, "Please complete every guest's name and attendance choices.");
    }
    guests.push({ name, baseball: guest.baseball, dinner: guest.dinner, dietary });
  }

  try {
    const response = await fetch(SHEET_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ email, guests, website: "" }),
      redirect: "follow",
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) return reject(res, 502, "We couldn’t confirm your RSVP.");
    const result = await response.json();
    if (!result || result.ok !== true) {
      return reject(res, 502, "We couldn’t confirm your RSVP.");
    }
    return res.status(200).json({ ok: true });
  } catch {
    // An upstream timeout or malformed response is not evidence of a lost write.
    // Never retry a POST automatically, expose sheet details, or report false success.
    return reject(res, 502, "We couldn’t confirm your RSVP.");
  }
};

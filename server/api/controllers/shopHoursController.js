const ShopHoursSettings = require("../models/ShopHoursSettings");

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHOP_UTC_OFFSET_HOURS = -7;
const MAX_OVERRIDES = 50;
const MAX_NOTE_LENGTH = 200;
const TIME_RE = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_WEEKLY = [
  { day: "Sunday", open: "10:00 AM", close: "4:00 PM", closed: false },
  { day: "Monday", open: "11:00 AM", close: "7:00 PM", closed: false },
  { day: "Tuesday", open: "11:00 AM", close: "7:00 PM", closed: false },
  { day: "Wednesday", open: "11:00 AM", close: "7:00 PM", closed: false },
  { day: "Thursday", open: "11:00 AM", close: "7:00 PM", closed: false },
  { day: "Friday", open: "11:00 AM", close: "7:00 PM", closed: false },
  { day: "Saturday", open: "10:00 AM", close: "4:00 PM", closed: false },
];

const DEFAULT_OVERRIDES = [
  { date: "2026-12-24", closed: false, open: "10:00 AM", close: "3:00 PM", note: "" },
  { date: "2026-12-25", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-26", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-27", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-28", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-29", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-30", closed: true, open: "", close: "", note: "Closed" },
  { date: "2026-12-31", closed: true, open: "", close: "", note: "Closed" },
  { date: "2027-01-01", closed: true, open: "", close: "", note: "Closed" },
  { date: "2027-01-02", closed: false, open: "10:00 AM", close: "4:00 PM", note: "" },
  { date: "2027-01-03", closed: false, open: "10:00 AM", close: "4:00 PM", note: "" },
];

const DEFAULT_NOTE = "Seasonal hours in effect until further notice.";

function todayShopDate(now = new Date()) {
  const shifted = new Date(now.getTime() + SHOP_UTC_OFFSET_HOURS * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function validTime(value) {
  if (typeof value !== "string") return false;
  return TIME_RE.test(value.trim());
}

function normalizeWeekly(weekly) {
  if (!Array.isArray(weekly) || weekly.length !== 7) return null;
  const byDay = new Map();
  for (const row of weekly) {
    if (!row || typeof row !== "object") return null;
    if (!WEEKDAYS.includes(row.day)) return null;
    const closed = Boolean(row.closed);
    if (closed) {
      byDay.set(row.day, { day: row.day, open: "", close: "", closed: true });
      continue;
    }
    const open = String(row.open || "").trim();
    const close = String(row.close || "").trim();
    if (!validTime(open) || !validTime(close)) return null;
    byDay.set(row.day, { day: row.day, open, close, closed: false });
  }
  if (byDay.size !== 7) return null;
  return WEEKDAYS.map((day) => byDay.get(day));
}

function normalizeOverrides(list) {
  if (!Array.isArray(list) || list.length > MAX_OVERRIDES) return null;
  const seen = new Set();
  const out = [];
  for (const row of list) {
    if (!row || typeof row !== "object") return null;
    const date = String(row.date || "").trim();
    if (!DATE_RE.test(date) || seen.has(date)) return null;
    seen.add(date);
    const closed = Boolean(row.closed);
    const note = String(row.note || "").trim().slice(0, 120);
    if (closed) {
      out.push({ date, closed: true, open: "", close: "", note });
      continue;
    }
    const open = String(row.open || "").trim();
    const close = String(row.close || "").trim();
    if (!validTime(open) || !validTime(close)) return null;
    out.push({ date, closed: false, open, close, note });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

function filterActiveOverrides(overrides, now = new Date()) {
  const today = todayShopDate(now);
  return (overrides || []).filter((o) => o && o.date >= today);
}

function buildPayload(doc, now = new Date()) {
  const weekly =
    doc && Array.isArray(doc.weekly) && doc.weekly.length === 7 ? doc.weekly : DEFAULT_WEEKLY;
  const rawOverrides =
    doc && Array.isArray(doc.dateOverrides) && doc.dateOverrides.length
      ? doc.dateOverrides
      : DEFAULT_OVERRIDES;
  const scheduleNote =
    doc && typeof doc.scheduleNote === "string" && doc.scheduleNote.trim()
      ? doc.scheduleNote.trim().slice(0, MAX_NOTE_LENGTH)
      : DEFAULT_NOTE;
  return {
    weekly,
    dateOverrides: filterActiveOverrides(rawOverrides, now),
    scheduleNote,
  };
}

async function loadShopHours(now = new Date()) {
  const doc = await ShopHoursSettings.findById("shop-hours").lean();
  return buildPayload(doc, now);
}

async function ensureSeeded() {
  const existing = await ShopHoursSettings.findById("shop-hours").lean();
  if (existing) return;
  await ShopHoursSettings.create({
    _id: "shop-hours",
    weekly: DEFAULT_WEEKLY,
    dateOverrides: DEFAULT_OVERRIDES,
    scheduleNote: DEFAULT_NOTE,
  });
}

const getPublicShopHours = async (req, res) => {
  await ensureSeeded();
  res.status(200).json(await loadShopHours());
};

const getAdminShopHours = async (req, res) => {
  await ensureSeeded();
  const doc = await ShopHoursSettings.findById("shop-hours").lean();
  const base = buildPayload(doc);
  const rawOverrides =
    doc && Array.isArray(doc.dateOverrides) && doc.dateOverrides.length
      ? doc.dateOverrides
      : DEFAULT_OVERRIDES;
  res.status(200).json({
    ...base,
    dateOverrides: [...rawOverrides].sort((a, b) => a.date.localeCompare(b.date)),
  });
};

const updateShopHours = async (req, res) => {
  const body = req.body || {};
  const update = {};
  if (body.weekly !== undefined) {
    const weekly = normalizeWeekly(body.weekly);
    if (!weekly) return res.status(400).json({ error: "weekly must be 7 valid day rows" });
    update.weekly = weekly;
  }
  if (body.dateOverrides !== undefined) {
    const dateOverrides = normalizeOverrides(body.dateOverrides);
    if (!dateOverrides) return res.status(400).json({ error: "dateOverrides invalid" });
    update.dateOverrides = dateOverrides;
  }
  if (body.scheduleNote !== undefined) {
    if (typeof body.scheduleNote !== "string") {
      return res.status(400).json({ error: "scheduleNote must be a string" });
    }
    update.scheduleNote = body.scheduleNote.trim().slice(0, MAX_NOTE_LENGTH);
  }
  if (!Object.keys(update).length) return res.status(400).json({ error: "Nothing to update" });

  await ensureSeeded();
  const current = await ShopHoursSettings.findById("shop-hours").lean();
  const merged = {
    weekly: current?.weekly?.length === 7 ? current.weekly : DEFAULT_WEEKLY,
    dateOverrides:
      current?.dateOverrides?.length ? current.dateOverrides : DEFAULT_OVERRIDES,
    scheduleNote:
      typeof current?.scheduleNote === "string" ? current.scheduleNote : DEFAULT_NOTE,
    ...update,
  };

  const doc = await ShopHoursSettings.findByIdAndUpdate(
    "shop-hours",
    { $set: merged },
    { upsert: true, new: true }
  ).lean();
  res.status(200).json(buildPayload(doc));
};

module.exports = {
  getPublicShopHours,
  getAdminShopHours,
  updateShopHours,
};
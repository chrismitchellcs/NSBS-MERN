/**
 * Shop hours, contact details, and open/closed logic. Weekly hours and holiday overrides can be
 * loaded from /api/shop-hours/public; structured data in public/index.html should match weekly hours.
 */
export const SHOP_ADDRESS = {
  street: "1831 Lonsdale Avenue",
  city: "North Vancouver, BC",
  postalCode: "V7M 2J8",
};

export const SHOP_PHONE = { display: "(604) 929-6727", tel: "+16049296727" };

export const SHOP_EMAIL = "northshorebikeshop@gmail.com";

export const SHOP_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `North Shore Bike Shop, ${SHOP_ADDRESS.street}, ${SHOP_ADDRESS.city} ${SHOP_ADDRESS.postalCode}`
)}`;

/** Seasonal weekly default (API seed fallback). */
export const DEFAULT_SHOP_HOURS_CONFIG = {
  weekly: [
    { day: "Sunday", open: "10:00 AM", close: "4:00 PM", closed: false },
    { day: "Monday", open: "11:00 AM", close: "7:00 PM", closed: false },
    { day: "Tuesday", open: "11:00 AM", close: "7:00 PM", closed: false },
    { day: "Wednesday", open: "11:00 AM", close: "7:00 PM", closed: false },
    { day: "Thursday", open: "11:00 AM", close: "7:00 PM", closed: false },
    { day: "Friday", open: "11:00 AM", close: "7:00 PM", closed: false },
    { day: "Saturday", open: "10:00 AM", close: "4:00 PM", closed: false },
  ],
  dateOverrides: [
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
  ],
  scheduleNote: "Seasonal hours in effect until further notice.",
};

/** @deprecated use config.weekly */
export const SHOP_HOURS = DEFAULT_SHOP_HOURS_CONFIG.weekly;

const SHOP_UTC_OFFSET_HOURS = -7;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function normalizeConfig(config) {
  const base = config && config.weekly ? config : DEFAULT_SHOP_HOURS_CONFIG;
  return {
    weekly: base.weekly || DEFAULT_SHOP_HOURS_CONFIG.weekly,
    dateOverrides: Array.isArray(base.dateOverrides) ? base.dateOverrides : [],
    scheduleNote: base.scheduleNote || "",
  };
}

/** Day name and minutes after midnight at the shop right now. */
export function shopClock(now = new Date()) {
  const shifted = new Date(now.getTime() + SHOP_UTC_OFFSET_HOURS * 60 * 60 * 1000);
  return {
    day: WEEKDAYS[shifted.getUTCDay()],
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

/** Calendar date YYYY-MM-DD in shop (Vancouver fixed UTC−7) time. */
export function shopDateString(now = new Date()) {
  const shifted = new Date(now.getTime() + SHOP_UTC_OFFSET_HOURS * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addShopDays(shopDate, days) {
  const [y, m, d] = shopDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + days, 12, 0, 0);
  const shifted = new Date(utc);
  const yy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(shifted.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function shopDateToDayName(shopDate) {
  const [y, m, d] = shopDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d, 12, 0, 0);
  return WEEKDAYS[new Date(utc).getUTCDay()];
}

function overrideForDate(shopDate, config) {
  return config.dateOverrides.find((o) => o.date === shopDate) || null;
}

function weeklyRow(dayName, config) {
  return config.weekly.find((h) => h.day === dayName) || null;
}

/** Resolved hours for a shop calendar day (override wins). */
export function effectiveDayEntry(shopDate, configIn) {
  const config = normalizeConfig(configIn);
  const override = overrideForDate(shopDate, config);
  const dayName = shopDateToDayName(shopDate);
  if (override) {
    if (override.closed) {
      return { day: dayName, shopDate, closed: true, open: null, close: null, note: override.note || "" };
    }
    return {
      day: dayName,
      shopDate,
      closed: false,
      open: override.open,
      close: override.close,
      note: override.note || "",
      isOverride: true,
    };
  }
  const weekly = weeklyRow(dayName, config);
  if (!weekly || weekly.closed) {
    return { day: dayName, shopDate, closed: true, open: null, close: null, note: "" };
  }
  return {
    day: dayName,
    shopDate,
    closed: false,
    open: weekly.open,
    close: weekly.close,
    note: "",
    isOverride: false,
  };
}

/** "7:00 PM" → minutes after midnight (1140). */
function toMinutes(time) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(time).trim());
  if (!m) return null;
  let hours = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(m[2]);
}

/** "7:00 PM" → "7", "10:30 AM" → "10:30" for the compact summary. */
function toShortTime(time) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(time).trim());
  if (!m) return time;
  return m[2] === "00" ? m[1] : `${m[1]}:${m[2]}`;
}

/** Compact weekly summary, e.g. "Mon-Fri 11-7, Sat 10-4, Sun 10-4" (Monday-first). */
export function shopHoursSummary(configIn) {
  const config = normalizeConfig(configIn);
  const hours = config.weekly;
  const mondayFirst = [...hours.slice(1), hours[0]];
  const groups = [];
  mondayFirst.forEach((entry) => {
    if (entry.closed) return;
    const last = groups[groups.length - 1];
    if (last && last.open === entry.open && last.close === entry.close) {
      last.lastDay = entry.day;
    } else {
      groups.push({ firstDay: entry.day, lastDay: entry.day, open: entry.open, close: entry.close });
    }
  });
  return groups
    .map(({ firstDay, lastDay, open, close }) => {
      const days =
        firstDay === lastDay ? firstDay.slice(0, 3) : `${firstDay.slice(0, 3)}-${lastDay.slice(0, 3)}`;
      return `${days} ${toShortTime(open)}-${toShortTime(close)}`;
    })
    .join(", ");
}

/** Today's hours in shop time and whether the shop is open right now. */
export function todayHours(now = new Date(), configIn) {
  const config = normalizeConfig(configIn);
  const { minutes } = shopClock(now);
  const shopDate = shopDateString(now);
  const entry = effectiveDayEntry(shopDate, config);
  const { day } = entry;
  if (entry.closed || !entry.open || !entry.close) {
    return { day, shopDate, open: null, close: null, isOpen: false, beforeOpen: false, closedAllDay: true };
  }
  const openMin = toMinutes(entry.open);
  const closeMin = toMinutes(entry.close);
  const isOpen = openMin != null && closeMin != null && minutes >= openMin && minutes < closeMin;
  const beforeOpen = openMin != null && minutes < openMin;
  return {
    day,
    shopDate,
    open: entry.open,
    close: entry.close,
    isOpen,
    beforeOpen,
    closedAllDay: false,
    isOverride: Boolean(entry.isOverride),
  };
}

/** "7:00 PM" → "7 PM", "10:30 AM" → "10:30 AM". */
function toClock(time) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(time || "").trim());
  if (!m) return time;
  const suffix = m[3].toUpperCase();
  return m[2] === "00" ? `${m[1]} ${suffix}` : `${m[1]}:${m[2]} ${suffix}`;
}

/** Upcoming overrides on or after shop today (for Contact page). */
export function upcomingOverrideSummary(configIn, now = new Date(), withinDays = 21) {
  const config = normalizeConfig(configIn);
  const today = shopDateString(now);
  const end = addShopDays(today, withinDays);
  const active = config.dateOverrides.filter((o) => o.date >= today && o.date <= end);
  if (!active.length) return [];

  const lines = [];
  let i = 0;
  while (i < active.length) {
    const row = active[i];
    if (row.closed) {
      let j = i;
      while (j + 1 < active.length && active[j + 1].closed) {
        const next = active[j + 1];
        const prev = active[j];
        const prevD = new Date(`${prev.date}T12:00:00Z`);
        const nextD = new Date(`${next.date}T12:00:00Z`);
        const diffDays = (nextD - prevD) / (24 * 60 * 60 * 1000);
        if (diffDays !== 1) break;
        j += 1;
      }
      const startLabel = formatShortDate(active[i].date);
      const endLabel = i === j ? null : formatShortDate(active[j].date);
      lines.push({
        dates: i === j ? startLabel : `${startLabel} – ${endLabel}`,
        text: "Closed",
      });
      i = j + 1;
      continue;
    }
    lines.push({
      dates: formatShortDate(row.date),
      text: `${toClock(row.open)} – ${toClock(row.close)}`,
    });
    i += 1;
  }
  return lines;
}

function formatShortDate(shopDate) {
  const [y, m, d] = shopDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** True when any date override falls within the next `withinDays` shop days. */
export function hasSpecialScheduleAhead(configIn, now = new Date(), withinDays = 14) {
  const config = normalizeConfig(configIn);
  const today = shopDateString(now);
  const end = addShopDays(today, withinDays - 1);
  return config.dateOverrides.some((o) => o.date >= today && o.date <= end);
}

/** Effective hours for each of the next `dayCount` calendar days (shop time). */
export function nextShopDaysHours(configIn, now = new Date(), dayCount = 7) {
  const config = normalizeConfig(configIn);
  const today = shopDateString(now);
  const rows = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    const shopDate = addShopDays(today, offset);
    const eff = effectiveDayEntry(shopDate, config);
    const dayShort = shopDateToDayName(shopDate).slice(0, 3);
    const dateLabel = formatShortDate(shopDate);
    let label;
    if (offset === 0) label = `Today, ${dateLabel}`;
    else if (offset === 1) label = `Tomorrow, ${dateLabel}`;
    else label = `${dayShort}, ${dateLabel}`;
    rows.push({
      shopDate,
      label,
      closed: eff.closed,
      open: eff.open,
      close: eff.close,
      isToday: offset === 0,
      isTomorrow: offset === 1,
      isOverride: Boolean(overrideForDate(shopDate, config)),
    });
  }
  return rows;
}

/** One line for nav, e.g. "Closed Dec 25 – Jan 1". */
export function closureNoticeShort(configIn, now = new Date()) {
  const lines = upcomingOverrideSummary(configIn, now, 28);
  const closed = lines.find((l) => l.text === "Closed");
  if (!closed) return null;
  return `Closed ${closed.dates}`;
}

/** Seasonal weekly table only (no date overrides). */
export function seasonalWeeklyMondayFirst(configIn) {
  const config = normalizeConfig(configIn);
  const todayDay = shopClock().day;
  const mondayFirst = [...config.weekly.slice(1), config.weekly[0]];
  return mondayFirst.map((row) => {
    const isToday = row.day === todayDay;
    if (row.closed) {
      return { day: row.day, closed: true, open: null, close: null, isToday };
    }
    return { day: row.day, closed: false, open: row.open, close: row.close, isToday };
  });
}

function findNextOpen(now, config) {
  const shopDate = shopDateString(now);
  const { minutes } = shopClock(now);

  for (let offset = 0; offset <= 14; offset += 1) {
    const date = addShopDays(shopDate, offset);
    const entry = effectiveDayEntry(date, config);
    if (entry.closed || !entry.open) continue;
    const openMin = toMinutes(entry.open);
    if (openMin == null) continue;

    if (offset === 0) {
      if (minutes < openMin) {
        return { day: entry.day, open: entry.open, shopDate: date };
      }
      continue;
    }
    return { day: entry.day, open: entry.open, shopDate: date };
  }
  return null;
}

/** One-line status for the nav: "Open until 7 PM", "Opens 11 AM", "Closed until Mon 11 AM". */
export function shopStatus(now = new Date(), configIn) {
  const config = normalizeConfig(configIn);
  const today = todayHours(now, config);
  if (today.isOpen) return { isOpen: true, label: `Open until ${toClock(today.close)}` };
  if (today.beforeOpen && today.open) {
    return { isOpen: false, label: `Opens ${toClock(today.open)}` };
  }
  const next = findNextOpen(now, config);
  if (next) {
    const dayLabel = next.shopDate === today.shopDate ? next.day : next.day.slice(0, 3);
    return { isOpen: false, label: `Closed until ${dayLabel} ${toClock(next.open)}` };
  }
  return { isOpen: false, label: "Closed" };
}

/** Monday-first weekly rows with effective times for today only. */
export function weeklyHoursMondayFirst(configIn) {
  const config = normalizeConfig(configIn);
  const today = shopDateString();
  const todayDay = shopClock().day;
  const mondayFirst = [...config.weekly.slice(1), config.weekly[0]];
  return mondayFirst.map((row) => {
    const isToday = todayDay === row.day;
    if (isToday) {
      const eff = effectiveDayEntry(today, config);
      if (eff.closed) {
        return { day: row.day, closed: true, open: null, close: null, isToday: true };
      }
      return {
        day: row.day,
        closed: false,
        open: eff.open,
        close: eff.close,
        isToday: true,
        isOverride: eff.isOverride,
      };
    }
    if (row.closed) {
      return { day: row.day, closed: true, open: null, close: null, isToday: false };
    }
    return { day: row.day, closed: false, open: row.open, close: row.close, isToday: false };
  });
}
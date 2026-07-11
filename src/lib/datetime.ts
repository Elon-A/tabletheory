/** Business calendar helpers using an IANA timezone (e.g. Africa/Kampala). */

export const DEFAULT_TIMEZONE = "Africa/Kampala";

const COMMON_TIMEZONES = [
  "Africa/Kampala",
  "Africa/Nairobi",
  "Africa/Dar_es_Salaam",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Africa/Cairo",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "UTC",
] as const;

export function commonTimezones(): string[] {
  return [...COMMON_TIMEZONES];
}

export function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/** Today's calendar date in the business timezone as YYYY-MM-DD. */
export function todayInTimezone(timeZone: string = DEFAULT_TIMEZONE): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Normalize a MySQL DATE / ISO string / Date to YYYY-MM-DD. */
export function normalizeServiceDate(value: string | Date): string {
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // mysql2 DATE often arrives as JS Date at UTC midnight
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

export function dayMetaForTimezone(
  serviceDate: string | Date,
  timeZone: string = DEFAULT_TIMEZONE,
): { day: "today" | "tomorrow" | "later"; dayLabel: string; dateLabel: string } {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const dateOnly = normalizeServiceDate(serviceDate);
  const today = todayInTimezone(tz);
  const diff = Math.round(
    (Date.parse(`${dateOnly}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000,
  );

  const anchor = new Date(`${dateOnly}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(
    anchor,
  );
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(anchor);

  if (diff < 0) {
    return { day: "later", dayLabel: `Past · ${weekday}`, dateLabel };
  }
  if (diff === 0) return { day: "today", dayLabel: `Today · ${weekday}`, dateLabel };
  if (diff === 1) return { day: "tomorrow", dayLabel: `Tomorrow · ${weekday}`, dateLabel };
  return { day: "later", dayLabel: weekday, dateLabel };
}

/** Current clock HH:mm (24h) in the business timezone. */
export function nowTimeInTimezone(timeZone: string = DEFAULT_TIMEZONE): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  let h = parts.find((p) => p.type === "hour")?.value ?? "00";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  if (h === "24") h = "00";
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

/** Compare HH:mm strings (lexicographic works for zero-padded 24h). */
export function isAtOrAfterTime(nowHHMM: string, cutoffHHMM: string): boolean {
  return normalizeHHMM(nowHHMM) >= normalizeHHMM(cutoffHHMM);
}

export function normalizeHHMM(value: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return "10:00";
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function formatCutoffLabel(hhmm: string): string {
  const [hStr, mStr] = normalizeHHMM(hhmm).split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function addDaysISO(dateOnly: string, days: number): string {
  const d = new Date(`${dateOnly}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday (inclusive) of the week containing today in the business timezone. */
export function startOfWeekMonday(timeZone: string = DEFAULT_TIMEZONE): string {
  const today = todayInTimezone(timeZone);
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0 Sun … 6 Sat
  const offset = dow === 0 ? -6 : 1 - dow;
  return addDaysISO(today, offset);
}

export function endOfWeekSunday(timeZone: string = DEFAULT_TIMEZONE): string {
  return addDaysISO(startOfWeekMonday(timeZone), 6);
}

/**
 * True when ordering today's plate is closed (past cut-off).
 * Future service dates are never cut off by this rule.
 */
export function isTodayOrderCutoffPassed(
  serviceDate: string,
  cutoffHHMM: string,
  timeZone: string = DEFAULT_TIMEZONE,
): boolean {
  const today = todayInTimezone(timeZone);
  if (normalizeServiceDate(serviceDate) !== today) return false;
  return isAtOrAfterTime(nowTimeInTimezone(timeZone), cutoffHHMM);
}

/** Current clock time label in the business timezone (for admin UI). */
export function formatNowInTimezone(timeZone: string = DEFAULT_TIMEZONE): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
}


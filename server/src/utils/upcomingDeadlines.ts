const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const MIN_TZ_OFFSET_MINUTES = -840;
const MAX_TZ_OFFSET_MINUTES = 840;

export const UPCOMING_DEADLINES_LIMIT = 5;
export const UPCOMING_DEADLINES_WINDOW_DAYS = 7;

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export interface UpcomingDeadlineWindow {
  now: Date;
  dateOnlyStart: Date;
  dateOnlyEnd: Date;
  timestampEndExclusive: Date;
  dateOnlySortShiftMs: number;
  broadLowerBound: Date;
  broadUpperBound: Date;
}

function resolveValidTimeZone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 64) return null;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    return null;
  }
}

function resolveValidTzOffsetMinutes(raw: unknown): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const trimmed = typeof raw === 'string' ? raw.trim() : raw;
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < MIN_TZ_OFFSET_MINUTES || parsed > MAX_TZ_OFFSET_MINUTES) {
    return null;
  }
  return parsed;
}

function getZonedDateParts(date: Date, timeZone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const value = parts.find((part) => part.type === type)?.value;
    return value ? Number(value) : 0;
  };

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
}

/**
 * Returns (local wall-clock time as UTC ms) - (actual UTC ms) for a given instant in `timeZone`.
 * Positive for timezones east of UTC (e.g., +5.5h for Asia/Kolkata), negative west of UTC.
 */
function getTimeZoneOffsetEastMs(date: Date, timeZone: string): number {
  const truncatedMs = Math.trunc(date.getTime() / 1000) * 1000;
  const truncatedDate = new Date(truncatedMs);
  const { year, month, day, hour, minute, second } = getZonedDateParts(truncatedDate, timeZone);
  const wallClockAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  return wallClockAsUtcMs - truncatedMs;
}

/**
 * Converts local midnight (00:00:00.000) on the given calendar date in `timeZone` to a UTC Date.
 * Uses two-pass offset lookup so DST transition boundaries resolve accurately.
 */
function zonedLocalMidnightToUtc(year: number, month: number, day: number, timeZone: string): Date {
  const guessUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const offset1 = getTimeZoneOffsetEastMs(new Date(guessUtcMs), timeZone);
  const candidateMs = guessUtcMs - offset1;
  const offset2 = getTimeZoneOffsetEastMs(new Date(candidateMs), timeZone);
  return new Date(guessUtcMs - offset2);
}

function getLocalToday(now: Date, timeZone: string | null, tzOffsetMinutes: number | null): CalendarDate {
  if (timeZone) {
    const { year, month, day } = getZonedDateParts(now, timeZone);
    return { year, month, day };
  }
  if (tzOffsetMinutes !== null) {
    const shifted = new Date(now.getTime() - tzOffsetMinutes * MS_PER_MINUTE);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
    };
  }
  return {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate(),
  };
}

/**
 * Computes date-boundary window for "within the next 7 days, including today":
 * - Date-only dueDates (stored at 00:00:00.000Z from YYYY-MM-DD inputs) are matched by calendar day:
 *   [localToday 00:00Z, (localToday + 7 days) 00:00Z] inclusive.
 * - Timestamped dueDates (non-midnight UTC) are matched by exact instant:
 *   [now, localMidnight(localToday + 8 days)) so past times today are excluded as overdue
 *   and times through 23:59:59.999 on day +7 in the user's timezone are included.
 */
export function resolveUpcomingDeadlineWindow(
  now: Date,
  rawTimeZone?: unknown,
  rawTzOffsetMinutes?: unknown
): UpcomingDeadlineWindow {
  const timeZone = resolveValidTimeZone(rawTimeZone);
  const tzOffsetMinutes = timeZone ? null : resolveValidTzOffsetMinutes(rawTzOffsetMinutes);
  const today = getLocalToday(now, timeZone, tzOffsetMinutes);

  const dateOnlyStart = new Date(Date.UTC(today.year, today.month - 1, today.day));
  const dateOnlyEnd = new Date(
    Date.UTC(today.year, today.month - 1, today.day + UPCOMING_DEADLINES_WINDOW_DAYS)
  );

  let timestampEndExclusive: Date;
  let eastOffsetMs: number;

  if (timeZone) {
    timestampEndExclusive = zonedLocalMidnightToUtc(
      today.year,
      today.month,
      today.day + UPCOMING_DEADLINES_WINDOW_DAYS + 1,
      timeZone
    );
    eastOffsetMs = getTimeZoneOffsetEastMs(now, timeZone);
  } else if (tzOffsetMinutes !== null) {
    timestampEndExclusive = new Date(
      Date.UTC(today.year, today.month - 1, today.day + UPCOMING_DEADLINES_WINDOW_DAYS + 1) +
        tzOffsetMinutes * MS_PER_MINUTE
    );
    eastOffsetMs = -tzOffsetMinutes * MS_PER_MINUTE;
  } else {
    timestampEndExclusive = new Date(
      Date.UTC(today.year, today.month - 1, today.day + UPCOMING_DEADLINES_WINDOW_DAYS + 1)
    );
    eastOffsetMs = 0;
  }

  // Shift date-only UTC midnights to local end-of-day (23:59:59.999 local) so mixed sorting
  // orders timestamped tasks due today before all-day tasks due today, and all-day tasks due today
  // before any task due tomorrow across all UTC offsets.
  const dateOnlySortShiftMs = MS_PER_DAY - 1 - eastOffsetMs;

  const broadLowerBound = new Date(Math.min(now.getTime(), dateOnlyStart.getTime()));
  const broadUpperBound = new Date(
    Math.max(timestampEndExclusive.getTime(), dateOnlyEnd.getTime() + 1)
  );

  return {
    now,
    dateOnlyStart,
    dateOnlyEnd,
    timestampEndExclusive,
    dateOnlySortShiftMs,
    broadLowerBound,
    broadUpperBound,
  };
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;

export function parseDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO(now: Date = new Date()): string {
  return formatDate(now);
}

export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const date = parseDate(iso);
  return formatDate(date) === iso;
}

export function addDays(iso: string, days: number): string {
  const date = parseDate(iso);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

export function diffDays(later: string, earlier: string): number {
  const ms = parseDate(later).getTime() - parseDate(earlier).getTime();
  return Math.round(ms / 86_400_000);
}

export function compareDate(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Monday is 0. */
export function mondayIndex(iso: string): number {
  return (parseDate(iso).getDay() + 6) % 7;
}

export function weekdayLabel(iso: string): string {
  return WEEKDAYS[parseDate(iso).getDay()] ?? "";
}

export function formatLong(iso: string): string {
  const date = parseDate(iso);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${weekdayLabel(iso)}`;
}

export function formatMonthDay(iso: string): string {
  const date = parseDate(iso);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatMonthDayWeek(iso: string): string {
  return `${formatMonthDay(iso)} ${weekdayLabel(iso)}`;
}

export function formatYearMonthDay(iso: string): string {
  const date = parseDate(iso);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatYearMonth(iso: string): string {
  const date = parseDate(iso);
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

export function windowBounds(today: string, days: number): { start: string; end: string } {
  return { start: addDays(today, -(days - 1)), end: today };
}

export function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

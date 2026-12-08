import { addDays, diffDays, eachDate, windowBounds } from "./dates";
import { isMoodLevel, type MoodLevel } from "./mood";

export type DatedLevel = { date: string; level: MoodLevel };

export function currentStreak(recordDates: string[], today: string): number {
  const present = new Set(recordDates.filter((date) => date <= today));
  let cursor = present.has(today) ? today : addDays(today, -1);
  if (!present.has(cursor)) return 0;
  let count = 0;
  while (present.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function longestStreak(recordDates: string[], today: string): number {
  const dates = [...new Set(recordDates.filter((date) => date <= today))].sort();
  let best = 0;
  let run = 0;
  let previous = "";
  for (const date of dates) {
    run = previous && diffDays(date, previous) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

export function earliestDate(recordDates: string[], today: string): string | null {
  const dates = recordDates.filter((date) => date <= today).sort();
  return dates[0] ?? null;
}

export function recordsInWindow<T extends { date: string }>(items: T[], start: string, end: string): T[] {
  return items.filter((item) => item.date >= start && item.date <= end);
}

export function distribution(levels: MoodLevel[]): Record<MoodLevel, number> {
  const counts: Record<MoodLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const level of levels) counts[level] += 1;
  return counts;
}

export type CurveSegment = DatedLevel[];

export function curveSegments(points: DatedLevel[]): CurveSegment[] {
  const sorted = [...points].sort((left, right) => (left.date < right.date ? -1 : 1));
  const segments: CurveSegment[] = [];
  let current: CurveSegment = [];
  for (const point of sorted) {
    const previous = current[current.length - 1];
    if (!previous || diffDays(point.date, previous.date) === 1) current.push(point);
    else {
      segments.push(current);
      current = [point];
    }
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function trendWindow(today: string, days: 7 | 30 | 90): { start: string; end: string; dates: string[] } {
  const bounds = windowBounds(today, days);
  return { ...bounds, dates: eachDate(bounds.start, bounds.end) };
}

export function yearBounds(year: number, today: string): { start: string; end: string; reachable: boolean } {
  const start = `${year}-01-01`;
  const endOfYear = `${year}-12-31`;
  if (start > today) return { start, end: start, reachable: false };
  return { start, end: endOfYear < today ? endOfYear : today, reachable: true };
}

export function toDatedLevels(
  records: { recordDate: string; moodLevel: number }[],
  today: string,
): DatedLevel[] {
  const points: DatedLevel[] = [];
  for (const record of records) {
    if (record.recordDate <= today && isMoodLevel(record.moodLevel)) {
      points.push({ date: record.recordDate, level: record.moodLevel });
    }
  }
  return points;
}

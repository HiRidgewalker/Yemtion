import { addDays, mondayIndex } from "./dates";

export type YearCell = { kind: "outside" } | { kind: "day"; date: string };

export function buildYearColumns(year: number): YearCell[][] {
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  let cursor = addDays(first, -mondayIndex(first));
  const end = addDays(last, 6 - mondayIndex(last));
  const columns: YearCell[][] = [];
  while (cursor <= end) {
    const column: YearCell[] = [];
    for (let row = 0; row < 7; row += 1) {
      column.push(cursor.slice(0, 4) === String(year) ? { kind: "day", date: cursor } : { kind: "outside" });
      cursor = addDays(cursor, 1);
    }
    columns.push(column);
  }
  return columns;
}

export function monthLabels(columns: YearCell[][]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = [];
  let previous = "";
  columns.forEach((column, index) => {
    const firstDay = column.find((cell) => cell.kind === "day");
    if (!firstDay || firstDay.kind !== "day") return;
    const month = firstDay.date.slice(0, 7);
    if (month !== previous) {
      labels.push({ index, label: `${Number(month.slice(5))}月` });
      previous = month;
    }
  });
  return labels;
}

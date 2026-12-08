export type Point = { x: number; y: number };

function chaikin(points: Point[]): Point[] {
  let current = points.map((point) => ({ ...point }));
  for (let pass = 0; pass < 2; pass += 1) {
    const next: Point[] = [current[0]];
    for (let index = 0; index < current.length - 1; index += 1) {
      const start = current[index];
      const end = current[index + 1];
      next.push({ x: start.x * 0.75 + end.x * 0.25, y: start.y * 0.75 + end.y * 0.25 });
      next.push({ x: start.x * 0.25 + end.x * 0.75, y: start.y * 0.25 + end.y * 0.75 });
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
}

function format(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  const source = points.length < 3 ? points : chaikin(points);
  let path = `M${format(source[0].x)},${format(source[0].y)}`;
  for (let index = 0; index < source.length - 1; index += 1) {
    const previous = source[Math.max(0, index - 1)];
    const start = source[index];
    const end = source[index + 1];
    const after = source[Math.min(source.length - 1, index + 2)];
    const c1x = start.x + (end.x - previous.x) / 6;
    const c1y = start.y + (end.y - previous.y) / 6;
    const c2x = end.x - (after.x - start.x) / 6;
    const c2y = end.y - (after.y - start.y) / 6;
    path += ` C${format(c1x)},${format(c1y)} ${format(c2x)},${format(c2y)} ${format(end.x)},${format(end.y)}`;
  }
  return path;
}

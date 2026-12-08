export function visibleLength(text: string): number {
  const Segmenter = (Intl as typeof Intl & { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Segmenter) {
    return [...new Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;
  }
  return [...text].length;
}

export function normalizeDiary(text: string): string {
  return text.trim() === "" ? "" : text;
}

export function diaryPreview(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized;
}

export const MOOD_LEVELS = [1, 2, 3, 4, 5] as const;
export type MoodLevel = (typeof MOOD_LEVELS)[number];

export const MOODS: Record<MoodLevel, { label: string; emoji: string }> = {
  1: { label: "很低落", emoji: "😞" },
  2: { label: "有些低落", emoji: "🙁" },
  3: { label: "平静", emoji: "😐" },
  4: { label: "愉快", emoji: "🙂" },
  5: { label: "很愉快", emoji: "😄" },
};

export function isMoodLevel(value: number): value is MoodLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

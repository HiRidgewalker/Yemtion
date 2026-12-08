import { isMoodLevel, type MoodLevel } from "./mood";
import { normalizeDiary, visibleLength } from "./text";

export type MoodRecord = {
  recordId: string;
  recordDate: string;
  moodLevel: MoodLevel;
  diary: string;
  createdAt: string;
  updatedAt: string;
};

export class RecordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RecordError";
  }
}

export type SaveInput = {
  recordDate: string;
  moodLevel: MoodLevel;
  diary: string;
  today: string;
  now: Date;
};

export function prepareSave(existing: MoodRecord | null, input: SaveInput): MoodRecord | "unchanged" {
  if (input.recordDate > input.today) {
    throw new RecordError("记录日期尚未到达，请检查日期后再保存");
  }
  if (!isMoodLevel(input.moodLevel)) throw new RecordError("请选择一个心情");
  if (visibleLength(input.diary) > 2000) throw new RecordError("日记超过 2000 字");
  const diary = normalizeDiary(input.diary);
  const now = input.now.toISOString();
  if (!existing) {
    return {
      recordId: createId(),
      recordDate: input.recordDate,
      moodLevel: input.moodLevel,
      diary,
      createdAt: now,
      updatedAt: now,
    };
  }
  if (existing.moodLevel === input.moodLevel && existing.diary === diary) return "unchanged";
  return { ...existing, moodLevel: input.moodLevel, diary, updatedAt: now };
}

function createId(): string {
  return `rec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export type LoadState<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

export function interpretLoad<T>(data: T | null, error: unknown): LoadState<T> {
  if (error) return { status: "error" };
  if (data === null) return { status: "loading" };
  return { status: "ready", data };
}

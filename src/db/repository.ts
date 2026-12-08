import type { MoodLevel } from "../domain/mood";
import { prepareSave, type MoodRecord, type SaveInput } from "../domain/records";

export type SaveRequest = Omit<SaveInput, "now"> & { now?: Date };

export interface RecordRepository {
  list(): Promise<MoodRecord[]>;
  get(recordDate: string): Promise<MoodRecord | null>;
  save(input: SaveRequest): Promise<MoodRecord>;
  remove(recordDate: string): Promise<void>;
}

export class MemoryRepository implements RecordRepository {
  readonly records = new Map<string, MoodRecord>();

  async list(): Promise<MoodRecord[]> {
    return [...this.records.values()].sort((left, right) => (left.recordDate < right.recordDate ? -1 : 1));
  }

  async get(recordDate: string): Promise<MoodRecord | null> {
    return this.records.get(recordDate) ?? null;
  }

  async save(input: SaveRequest): Promise<MoodRecord> {
    const next = prepareSave(await this.get(input.recordDate), { ...input, now: input.now ?? new Date() });
    if (next === "unchanged") {
      const current = await this.get(input.recordDate);
      if (!current) throw new Error("missing record");
      return current;
    }
    this.records.set(next.recordDate, next);
    return next;
  }

  async remove(recordDate: string): Promise<void> {
    this.records.delete(recordDate);
  }
}

export function levelOf(value: number): MoodLevel {
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) return value;
  throw new Error("invalid mood");
}

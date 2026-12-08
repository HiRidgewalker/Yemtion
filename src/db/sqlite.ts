import { File } from "expo-file-system";
import { Platform } from "react-native";
import * as SQLite from "expo-sqlite";

import { levelOf, type RecordRepository, type SaveRequest } from "./repository";
import { prepareSave, type MoodRecord } from "../domain/records";

const DATABASE_NAME = "yemtion.db";
const LEGACY_DATABASE_NAME = "yemtions.db";

type Row = {
  record_id: string;
  record_date: string;
  mood_level: number;
  diary: string;
  created_at: string;
  updated_at: string;
};

function toRecord(row: Row): MoodRecord {
  return {
    recordId: row.record_id,
    recordDate: row.record_date,
    moodLevel: levelOf(row.mood_level),
    diary: row.diary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS mood_records (
    record_id TEXT PRIMARY KEY NOT NULL,
    record_date TEXT NOT NULL UNIQUE,
    mood_level INTEGER NOT NULL,
    diary TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

function ensureSchema(db: SQLite.SQLiteDatabase): void {
  db.execSync(SCHEMA);
}

function legacyShouldBeCopied(db: SQLite.SQLiteDatabase): boolean {
  if (Platform.OS === "web") return false;
  const table = db.getFirstSync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM sqlite_master WHERE type = 'table' AND name = 'mood_records'",
  );
  if ((table?.total ?? 0) > 0) return false;
  const directory = SQLite.defaultDatabaseDirectory;
  if (typeof directory !== "string" || directory.length === 0) return false;
  try {
    return new File(directory, LEGACY_DATABASE_NAME).exists;
  } catch {
    return false;
  }
}

function adoptLegacyDatabase(db: SQLite.SQLiteDatabase): void {
  let legacy: SQLite.SQLiteDatabase | null = null;
  try {
    legacy = SQLite.openDatabaseSync(LEGACY_DATABASE_NAME);
    const table = legacy.getFirstSync<{ total: number }>(
      "SELECT COUNT(*) AS total FROM sqlite_master WHERE type = 'table' AND name = 'mood_records'",
    );
    if ((table?.total ?? 0) === 0) return;
    SQLite.backupDatabaseSync({ sourceDatabase: legacy, destDatabase: db });
  } catch {
    // Keep the renamed database usable when the old file cannot be copied.
  } finally {
    legacy?.closeSync();
  }
}

export async function openRepository(): Promise<RecordRepository> {
  if (Platform.OS === "web") {
    await SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  const db = SQLite.openDatabaseSync(DATABASE_NAME);
  if (legacyShouldBeCopied(db)) adoptLegacyDatabase(db);
  ensureSchema(db);

  const repository: RecordRepository = {
    async list() {
      const rows = await db.getAllAsync<Row>("SELECT * FROM mood_records ORDER BY record_date ASC");
      return rows.map(toRecord);
    },
    async get(recordDate) {
      const row = await db.getFirstAsync<Row>("SELECT * FROM mood_records WHERE record_date = ?", [recordDate]);
      return row ? toRecord(row) : null;
    },
    async save(input: SaveRequest) {
      const existing = await repository.get(input.recordDate);
      const next = prepareSave(existing, { ...input, now: input.now ?? new Date() });
      if (next === "unchanged") {
        if (!existing) throw new Error("missing record");
        return existing;
      }
      await db.runAsync(
        `INSERT INTO mood_records (record_id, record_date, mood_level, diary, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(record_date) DO UPDATE SET
           mood_level = excluded.mood_level,
           diary = excluded.diary,
           updated_at = excluded.updated_at`,
        [next.recordId, next.recordDate, next.moodLevel, next.diary, next.createdAt, next.updatedAt],
      );
      return next;
    },
    async remove(recordDate) {
      await db.runAsync("DELETE FROM mood_records WHERE record_date = ?", [recordDate]);
    },
  };
  return repository;
}

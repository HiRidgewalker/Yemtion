import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { openRepository } from "../db/sqlite";
import type { RecordRepository, SaveRequest } from "../db/repository";
import type { MoodRecord } from "../domain/records";

type RecordsValue = {
  records: MoodRecord[] | null;
  error: Error | null;
  reload: () => Promise<void>;
  save: (input: SaveRequest) => Promise<MoodRecord>;
  remove: (recordDate: string) => Promise<void>;
};

const RecordsContext = createContext<RecordsValue | null>(null);

export function RecordsProvider({
  children,
  repository,
}: {
  children: ReactNode;
  repository?: RecordRepository;
}): React.JSX.Element {
  const [opened, setOpened] = useState<RecordRepository | null>(null);
  const repo = repository ?? opened;
  const [records, setRecords] = useState<MoodRecord[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (repository) return;
    let cancelled = false;
    void openRepository().then(
      (next) => {
        if (!cancelled) setOpened(next);
      },
      (cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause : new Error("暂时无法读取记录"));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const reload = useCallback(async () => {
    if (!repo) return;
    try {
      setRecords(await repo.list());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error("暂时无法读取记录"));
    }
  }, [repo]);

  useEffect(() => {
    if (!repo) return;
    let cancelled = false;
    void repo.list().then(
      (next) => {
        if (!cancelled) {
          setRecords(next);
          setError(null);
        }
      },
      (cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause : new Error("暂时无法读取记录"));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repo]);

  const save = useCallback(
    async (input: SaveRequest) => {
      if (!repo) throw new Error("暂时无法读取记录");
      const saved = await repo.save(input);
      await reload();
      return saved;
    },
    [repo, reload],
  );

  const remove = useCallback(
    async (recordDate: string) => {
      if (!repo) throw new Error("暂时无法读取记录");
      await repo.remove(recordDate);
      await reload();
    },
    [repo, reload],
  );

  const value = useMemo(() => ({ records, error, reload, save, remove }), [records, error, reload, save, remove]);
  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>;
}

export function useRecords(): RecordsValue {
  const value = useContext(RecordsContext);
  if (!value) throw new Error("RecordsProvider is missing");
  return value;
}

export function findRecord(records: MoodRecord[] | null, date: string): MoodRecord | null {
  return records?.find((record) => record.recordDate === date) ?? null;
}

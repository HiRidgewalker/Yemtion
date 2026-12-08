import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";

import { findRecord, useRecords } from "../../data/records";
import { formatLong, formatMonthDay, formatYearMonthDay, isValidDate } from "../../domain/dates";
import { MOODS, type MoodLevel } from "../../domain/mood";
import { useReview } from "../../state/review";
import { DateSheet, type DateSheetRef } from "../../features/date-sheet";
import { ActionButton, Body, ConfirmDialog, PaperCard, Screen, Title, usePalette } from "../../features/ui";
import { useToday } from "../../features/use-today";

export default function DayScreen(): React.JSX.Element {
  const colors = usePalette();
  const router = useRouter();
  const today = useToday();
  const { date } = useLocalSearchParams<{ date: string }>();
  const recordDate = typeof date === "string" ? date : "";
  const { records, error, reload, remove } = useRecords();
  const record = findRecord(records, recordDate);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sheetRef = useRef<DateSheetRef>(null);
  const levels = new Map<string, MoodLevel>((records ?? []).map((item) => [item.recordDate, item.moodLevel]));
  const future = recordDate > today;
  const readOnlyFuture = Boolean(record) && future;

  async function onDelete(): Promise<void> {
    setDeleting(true);
    setFailure(null);
    try {
      await remove(recordDate);
      setConfirmDelete(false);
    } catch {
      setFailure("删除失败，记录还在，请重试");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  if (!isValidDate(recordDate)) return <Screen><Title>日期无效</Title></Screen>;

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text onPress={() => router.back()} style={{ color: colors.ink, fontSize: 22 }}>←</Text>
        <Text onPress={() => sheetRef.current?.open()} style={{ color: colors.secondary }}>换一天</Text>
      </View>
      <View style={{ alignItems: "center", gap: 2 }}>
        <Title size={18}>{formatLong(recordDate)}</Title>
        <Text style={{ color: colors.secondary, fontSize: 12 }}>日期详情</Text>
      </View>
      {error ? (
        <PaperCard>
          <Body>暂时无法读取记录</Body>
          <ActionButton label="重试" onPress={() => void reload()} />
        </PaperCard>
      ) : records === null ? (
        <Body muted>正在读取这一天</Body>
      ) : record ? (
        <>
          <PaperCard>
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ fontSize: 40 }}>{MOODS[record.moodLevel].emoji}</Text>
              <Text style={{ color: colors.ink, fontSize: 22, fontWeight: "700" }}>{MOODS[record.moodLevel].label}</Text>
              <Text style={{ color: colors.secondary, fontSize: 12 }}>{record.diary ? "已记录 · 有日记" : "已记录 · 无日记"}</Text>
            </View>
          </PaperCard>
          <PaperCard>
            <Body>{record.diary || "这一天没有写日记"}</Body>
            {readOnlyFuture ? <Body muted>记录日期尚未到达，暂不可编辑</Body> : null}
          </PaperCard>
          <PaperCard>
            <Meta label="记录日期" value={formatYearMonthDay(record.recordDate)} />
            <Meta label="首次保存" value={savedAt(record.createdAt, record.recordDate !== record.createdAt.slice(0, 10))} />
            <Meta label="最近更新" value={savedAt(record.updatedAt, false)} />
          </PaperCard>
          {failure ? <Body>{failure}</Body> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {readOnlyFuture ? null : (
              <View style={{ flex: 1.6 }}>
                <ActionButton label="编辑" onPress={() => router.push(`/record/${recordDate}`)} />
              </View>
            )}
            <View style={{ flex: readOnlyFuture ? undefined : 1, alignSelf: "stretch" }}>
              <ActionButton label={deleting ? "删除中…" : "删除记录"} variant="outline" disabled={deleting} onPress={() => setConfirmDelete(true)} />
            </View>
          </View>
        </>
      ) : future ? (
        <PaperCard><Body>还没到这一天</Body></PaperCard>
      ) : (
        <PaperCard>
          <Body>{recordDate === today ? "今天还没有记录" : "这一天还没有记录"}</Body>
          <ActionButton label={recordDate === today ? "记录这一天" : "补记这一天"} onPress={() => router.push(`/record/${recordDate}`)} />
        </PaperCard>
      )}
      <ConfirmDialog
        open={confirmDelete}
        title={`删除 ${formatMonthDay(recordDate)} 的记录？`}
        body="这一天的心情和日记将一并删除，删除后无法恢复。"
        confirmLabel="删除"
        danger
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void onDelete()}
      />
      <DateSheet
        today={today}
        selectedDate={recordDate}
        levels={levels}
        sheetRef={sheetRef}
        onSelect={(next) => {
          useReview.getState().setSelectedDate(next);
          if (useReview.getState().mode === "year") useReview.getState().setYear(Number(next.slice(0, 4)));
          sheetRef.current?.close();
          router.replace(`/day/${next}`);
        }}
      />
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <Text style={{ color: colors.secondary, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontSize: 13, flexShrink: 1, textAlign: "right" }}>{value}</Text>
    </View>
  );
}

function savedAt(iso: string, backfill: boolean): string {
  const date = iso.slice(0, 10);
  const time = iso.slice(11, 16);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return iso;
  const label = `${formatMonthDay(date)} ${time}`;
  return backfill ? `${label} · 补记` : label;
}

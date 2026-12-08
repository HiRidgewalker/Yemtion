import { useImperativeHandle, useMemo, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatYearMonth, mondayIndex } from "../domain/dates";
import type { MoodLevel } from "../domain/mood";
import { usePalette } from "./ui";

export type DateSheetRef = { open: () => void; close: () => void };

export function DateSheet({
  today,
  selectedDate,
  levels,
  onSelect,
  sheetRef,
}: {
  today: string;
  selectedDate: string;
  levels: Map<string, MoodLevel>;
  onSelect: (date: string) => void;
  sheetRef: React.Ref<DateSheetRef>;
}): React.JSX.Element {
  const colors = usePalette();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(selectedDate.slice(0, 7) + "-01");
  useImperativeHandle(sheetRef, () => ({
    open: () => {
      setCursor(`${selectedDate.slice(0, 7)}-01`);
      setOpen(true);
    },
    close: () => setOpen(false),
  }), [selectedDate]);
  const cells = useMemo(() => monthCells(cursor), [cursor]);

  return (
    <Modal visible={open} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable
          accessibilityLabel="关闭日期选择"
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: colors.scrim, opacity: 0.4 }}
        />
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
          <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line, marginBottom: 12 }} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "700" }}>选择日期</Text>
            <Pressable onPress={() => onSelect(today)}><Text style={{ color: colors.secondary }}>回到今天</Text></Pressable>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Pressable onPress={() => setCursor(shiftMonth(cursor, -1))}><Text style={{ color: colors.ink, fontSize: 20 }}>‹</Text></Pressable>
            <Text style={{ color: colors.ink, fontWeight: "600" }}>{formatYearMonth(cursor)}</Text>
            <Pressable onPress={() => setCursor(shiftMonth(cursor, 1))}><Text style={{ color: colors.ink, fontSize: 20 }}>›</Text></Pressable>
          </View>
          <View style={{ flexDirection: "row", marginBottom: 6 }}>
            {["一", "二", "三", "四", "五", "六", "日"].map((label) => (
              <Text key={label} style={{ flex: 1, textAlign: "center", color: colors.tertiary, fontSize: 12 }}>{label}</Text>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {cells.map((date, index) => {
              if (!date) return <View key={`pad-${index}`} style={{ width: "14.28%", height: 40 }} />;
              const level = levels.get(date);
              const future = date > today && !level;
              return (
                <Pressable
                  key={date}
                  disabled={future}
                  onPress={() => onSelect(date)}
                  style={{ width: "14.28%", height: 44, alignItems: "center", justifyContent: "center", opacity: future ? 0.35 : 1 }}
                >
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: date === selectedDate ? colors.action : "transparent",
                  }}>
                    <Text style={{ color: date === selectedDate ? colors.onAction : colors.ink, fontSize: 14 }}>{Number(date.slice(8))}</Text>
                  </View>
                  {level && date !== selectedDate ? (
                    <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 2, backgroundColor: colors.mood[level - 1] }} />
                  ) : (
                    <View style={{ height: 6 }} />
                  )}
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.tertiary, fontSize: 12, marginTop: 8 }}>有记录的日子带心情色标记 · 未来日期不可选</Text>
        </View>
      </View>
    </Modal>
  );
}

function shiftMonth(iso: string, delta: number): string {
  const date = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 + delta, 1);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-01`;
}

function monthCells(monthStart: string): (string | null)[] {
  const year = Number(monthStart.slice(0, 4));
  const month = Number(monthStart.slice(5, 7));
  const days = new Date(year, month, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: mondayIndex(monthStart) }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push(`${monthStart.slice(0, 8)}${String(day).padStart(2, "0")}`);
  }
  return cells;
}

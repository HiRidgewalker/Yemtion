import { useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { MoodLevel } from "../domain/mood";
import { monthLabels, type YearCell } from "../domain/year";
import { usePalette } from "./ui";

const WEEKDAY_ROWS = [
  { row: 0, label: "周一" },
  { row: 2, label: "周三" },
  { row: 4, label: "周五" },
  { row: 6, label: "周日" },
];

export function YearGrid({
  columns,
  today,
  selectedDate,
  levels,
  onSelect,
}: {
  columns: YearCell[][];
  today: string;
  selectedDate: string;
  levels: Map<string, MoodLevel>;
  onSelect: (date: string) => void;
}): React.JSX.Element {
  const colors = usePalette();
  const labels = monthLabels(columns);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const todayColumn = columns.findIndex((column) => column.some((cell) => cell.kind === "day" && cell.date === today));

  useEffect(() => {
    const x = todayColumn > 0 ? Math.max(0, todayColumn * 16 - 48) : 0;
    const timer = setTimeout(() => scrollRef.current?.scrollTo({ x, animated: false }), 0);
    return () => clearTimeout(timer);
  }, [todayColumn]);

  return (
    <ScrollView ref={scrollRef} horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} style={{ alignSelf: "stretch", width: "100%" }}>
      <View>
        <View style={{ height: 18, position: "relative", marginLeft: 28 }}>
          {labels.map((label) => (
            <Text key={label.label + label.index} style={{ position: "absolute", left: label.index * 16, color: colors.tertiary, fontSize: 11 }}>
              {label.label}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: "row" }}>
          <View style={{ width: 28, height: 7 * 16 }}>
            {WEEKDAY_ROWS.map((item) => (
              <Text key={item.label} style={{ position: "absolute", top: item.row * 16, height: 16, color: colors.tertiary, fontSize: 10 }}>
                {item.label}
              </Text>
            ))}
          </View>
          {columns.map((column, columnIndex) => (
            <View key={columnIndex} style={{ width: 16 }}>
              {column.map((cell, row) => {
                if (cell.kind === "outside") return <View key={row} style={{ width: 14, height: 14, margin: 1 }} />;
                const level = levels.get(cell.date);
                const future = cell.date > today;
                const fill = level ? colors.mood[level - 1] : future ? colors.future : colors.empty;
                const marked = cell.date === selectedDate || cell.date === today;
                return (
                  <Pressable
                    key={cell.date}
                    disabled={future && !level}
                    onPress={() => onSelect(cell.date)}
                    style={{
                      width: 14,
                      height: 14,
                      margin: 1,
                      borderRadius: 7,
                      backgroundColor: fill,
                      borderWidth: marked ? 1.5 : 0,
                      borderColor: colors.ink,
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

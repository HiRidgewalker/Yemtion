import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef } from "react";
import { Pressable, Text, View } from "react-native";

import { useRecords } from "../../data/records";
import { addDays, formatLong, formatMonthDay, formatMonthDayWeek } from "../../domain/dates";
import { MOODS, type MoodLevel } from "../../domain/mood";
import { curveSegments, distribution, recordsInWindow, toDatedLevels, trendWindow, yearBounds } from "../../domain/stats";
import { diaryPreview } from "../../domain/text";
import { buildYearColumns } from "../../domain/year";
import { useReview, type TrendRange } from "../../state/review";
import { DateSheet, type DateSheetRef } from "../../features/date-sheet";
import { TrendChart } from "../../features/trend-chart";
import { ActionButton, Body, PaperCard, Screen, Title, usePalette } from "../../features/ui";
import { YearGrid } from "../../features/year-grid";
import { useToday } from "../../features/use-today";

const RANGES: TrendRange[] = [7, 30, 90];

export default function ReviewScreen(): React.JSX.Element {
  const colors = usePalette();
  const router = useRouter();
  const today = useToday();
  const review = useReview();
  const { records, error, reload } = useRecords();
  const sheetRef = useRef<DateSheetRef>(null);
  const dated = toDatedLevels(records ?? [], today);
  const levelMap = new Map(dated.map((item) => [item.date, item.level]));
  const window = trendWindow(today, review.range);
  const windowPoints = recordsInWindow(dated, window.start, window.end);
  const segments = curveSegments(windowPoints);
  const counts = distribution(windowPoints.map((point) => point.level));
  const selected = window.dates.includes(review.selectedDate) ? review.selectedDate : today;
  const selectedLevel = levelMap.get(selected);
  const selectedRecord = records?.find((record) => record.recordDate === selected);
  const year = yearBounds(review.year, today);
  const yearPoints = recordsInWindow(dated, year.start, year.end);
  const yearCounts = distribution(yearPoints.map((point) => point.level));
  const yearSelected = review.selectedDate.startsWith(`${review.year}-`)
    ? review.selectedDate
    : review.year === Number(today.slice(0, 4))
      ? today
      : `${review.year}-01-01`;
  const yearLevel = levelMap.get(yearSelected);
  const atStart = addDays(selected, -1) < window.start;
  const atEnd = addDays(selected, 1) > window.end;

  function openDay(date: string): void {
    review.setSelectedDate(date);
    router.push(`/day/${date}`);
  }

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Title size={20}>回顾</Title>
        <Pressable onPress={() => sheetRef.current?.open()} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <MaterialIcons name="calendar-month" size={18} color={colors.secondary} />
          <Text style={{ color: colors.secondary, fontSize: 14 }}>选日期</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", backgroundColor: colors.sunken, borderRadius: 20, padding: 4 }}>
        {(["trend", "year"] as const).map((mode) => (
          <Pressable key={mode} onPress={() => review.setMode(mode)} style={{ flex: 1, borderRadius: 16, paddingVertical: 8, backgroundColor: review.mode === mode ? colors.surface : "transparent" }}>
            <Text style={{ textAlign: "center", color: colors.ink, fontWeight: "600" }}>{mode === "trend" ? "趋势" : "年度"}</Text>
          </Pressable>
        ))}
      </View>
      {error ? (
        <PaperCard>
          <Body>暂时无法读取记录</Body>
          <ActionButton label="重试" onPress={() => void reload()} />
        </PaperCard>
      ) : records === null ? (
        <Body muted>正在读取记录</Body>
      ) : review.mode === "trend" ? (
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {RANGES.map((range) => (
              <Pressable key={range} onPress={() => review.setRange(range)} style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: review.range === range ? colors.action : colors.surface, borderWidth: 1, borderColor: colors.line }}>
                <Text style={{ color: review.range === range ? colors.onAction : colors.ink, fontSize: 13 }}>近 {range} 天</Text>
              </Pressable>
            ))}
          </View>
          <Body muted>{formatMonthDay(window.start)} – {formatMonthDay(window.end)}</Body>
          {windowPoints.length === 0 ? (
            <PaperCard>
              <Body>这段时间还没有记录</Body>
              <ActionButton label="看看今天" onPress={() => openDay(today)} />
            </PaperCard>
          ) : (
            <PaperCard>
              <TrendChart dates={window.dates} segments={segments} selectedDate={selected} onSelect={review.setSelectedDate} />
            </PaperCard>
          )}
          <PaperCard>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700", flex: 1 }}>{formatMonthDayWeek(selected)}</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Text onPress={() => { if (!atStart) review.setSelectedDate(addDays(selected, -1)); }} style={{ color: colors.secondary, fontSize: 18, opacity: atStart ? 0.3 : 1 }}>‹</Text>
                <Text onPress={() => { if (!atEnd) review.setSelectedDate(addDays(selected, 1)); }} style={{ color: colors.secondary, fontSize: 18, opacity: atEnd ? 0.3 : 1 }}>›</Text>
              </View>
            </View>
            {selectedLevel ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 18 }}>{MOODS[selectedLevel].emoji}</Text>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: "600" }}>{MOODS[selectedLevel].label}</Text>
              </View>
            ) : <Body>这一天未记录</Body>}
            {selectedRecord?.diary ? <Body muted lines={3}>{diaryPreview(selectedRecord.diary)}</Body> : null}
            <Pressable onPress={() => openDay(selected)} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: "600" }}>查看这一天</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.ink} />
            </Pressable>
          </PaperCard>
          <Distribution title={`已记录 ${windowPoints.length} / ${window.dates.length} 天`} aside={`近 ${review.range} 天`} counts={counts} total={windowPoints.length} />
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 16 }}>
            <Text onPress={() => review.setYear(review.year - 1)} style={{ color: colors.ink, fontSize: 22 }}>‹</Text>
            <Text style={{ color: colors.ink, fontWeight: "700", fontSize: 15 }}>{review.year} 年</Text>
            <Text onPress={() => review.year < Number(today.slice(0, 4)) && review.setYear(review.year + 1)} style={{ color: colors.ink, fontSize: 22, opacity: review.year < Number(today.slice(0, 4)) ? 1 : 0.3 }}>›</Text>
          </View>
          {!year.reachable ? (
            <PaperCard><Body>日期尚未到达</Body></PaperCard>
          ) : (
            <>
              <PaperCard>
                <YearGrid columns={buildYearColumns(review.year)} today={today} selectedDate={yearSelected} levels={levelMap} onSelect={review.setSelectedDate} />
                <YearLegend />
              </PaperCard>
              <PaperCard>
                <Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700" }}>{formatLong(yearSelected)}</Text>
                {yearLevel ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 18 }}>{MOODS[yearLevel].emoji}</Text>
                    <Text style={{ color: colors.ink, fontSize: 14, fontWeight: "600" }}>{MOODS[yearLevel].label}</Text>
                  </View>
                ) : <Body>{yearSelected > today ? "这一天还没到" : "这一天未记录"}</Body>}
                <Pressable onPress={() => openDay(yearSelected)} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Text style={{ color: colors.ink, fontSize: 14, fontWeight: "600" }}>查看这一天</Text>
                  <MaterialIcons name="chevron-right" size={18} color={colors.ink} />
                </Pressable>
              </PaperCard>
              <Distribution
                title={yearPoints.length === 0 ? "这一年还没有记录" : `已记录 ${yearPoints.length} / ${daysInclusive(year.start, year.end)} 天`}
                aside={yearPoints.length === 0 ? undefined : `${review.year} 年 ${formatMonthDay(year.start)} – ${formatMonthDay(year.end)}`}
                counts={yearCounts}
                total={yearPoints.length}
              />
            </>
          )}
        </>
      )}
      <DateSheet
        today={today}
        selectedDate={review.mode === "year" ? yearSelected : review.selectedDate}
        levels={levelMap}
        sheetRef={sheetRef}
        onSelect={(date) => {
          review.setSelectedDate(date);
          if (review.mode === "year") review.setYear(Number(date.slice(0, 4)));
          sheetRef.current?.close();
          router.push(`/day/${date}`);
        }}
      />
    </Screen>
  );
}

function YearLegend(): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden" }}>
        {colors.mood.map((color) => <View key={color} style={{ flex: 1, backgroundColor: color }} />)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: colors.tertiary, fontSize: 11 }}>很低落</Text>
        <Text style={{ color: colors.tertiary, fontSize: 11 }}>很愉快</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        <Swatch color={colors.empty} label="未记录" />
        <Swatch color={colors.future} label="未来" />
        <Swatch color="transparent" label="今天" outline />
      </View>
    </View>
  );
}

function Swatch({ color, label, outline = false }: { color: string; label: string; outline?: boolean }): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color, borderWidth: outline ? 1.5 : 0, borderColor: colors.ink }} />
      <Text style={{ color: colors.secondary, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

function Distribution({
  title,
  aside,
  counts,
  total,
}: {
  title: string;
  aside?: string;
  counts: Record<MoodLevel, number>;
  total: number;
}): React.JSX.Element {
  const colors = usePalette();
  return (
    <PaperCard>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Text style={{ color: colors.ink, fontWeight: "700", flex: 1 }}>{title}</Text>
        {aside ? <Text style={{ color: colors.secondary, fontSize: 12, flexShrink: 1, textAlign: "right" }}>{aside}</Text> : null}
      </View>
      {total === 0 ? <Body muted>暂无心情分布</Body> : ([1, 2, 3, 4, 5] as const).map((level) => (
        <View key={level} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 14 }}>{MOODS[level].emoji}</Text>
          <Text numberOfLines={1} style={{ width: 56, color: colors.secondary, fontSize: 12 }}>{MOODS[level].label}</Text>
          <View style={{ flex: 1, minWidth: 24, height: 8, borderRadius: 4, backgroundColor: colors.sunken }}>
            <View style={{ width: `${(counts[level] / total) * 100}%`, height: 8, borderRadius: 4, backgroundColor: colors.mood[level - 1] }} />
          </View>
          <Text style={{ width: 44, textAlign: "right", color: colors.ink, fontSize: 12 }}>{counts[level]} 天</Text>
        </View>
      ))}
    </PaperCard>
  );
}

function daysInclusive(start: string, end: string): number {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  return Math.round((endMs - startMs) / 86_400_000) + 1;
}

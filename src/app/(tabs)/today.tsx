import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { findRecord, useRecords } from "../../data/records";
import { formatLong, formatMonthDayWeek } from "../../domain/dates";
import { MOODS } from "../../domain/mood";
import { diaryPreview } from "../../domain/text";
import { currentStreak } from "../../domain/stats";
import { useNotice } from "../../state/notice";
import { useReview } from "../../state/review";
import { ActionButton, Body, PaperCard, Screen, Title, usePalette, Wash } from "../../features/ui";
import { useToday } from "../../features/use-today";

export default function TodayScreen(): React.JSX.Element {
  const colors = usePalette();
  const today = useToday();
  const router = useRouter();
  const { records, error, reload } = useRecords();
  const notice = useNotice();
  const record = findRecord(records, today);
  const streak = currentStreak(records?.map((item) => item.recordDate) ?? [], today);

  useEffect(() => {
    if (!notice.message) return;
    const timer = setTimeout(() => notice.clear(), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <Screen>
      <Title>今日</Title>
      <Body muted>{formatLong(today)}</Body>
      {notice.message ? <Body>{notice.message}</Body> : null}
      {error ? (
        <PaperCard>
          <Body>暂时无法读取记录</Body>
          <ActionButton label="重试" onPress={() => void reload()} />
        </PaperCard>
      ) : records === null ? (
        <PaperCard><Body muted>正在读取今天的记录</Body></PaperCard>
      ) : (
        <PaperCard>
          <Text style={{ color: colors.ink, fontSize: 16, fontWeight: "600" }}>今天整体感觉怎么样？</Text>
          {record ? (
            <Wash from={colors.moodStart} to={colors.moodEnd} radius={20} style={{ padding: 12, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Text style={{ fontSize: 40 }}>{MOODS[record.moodLevel].emoji}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: colors.ink, fontSize: 22, fontWeight: "700" }}>{MOODS[record.moodLevel].label}</Text>
                  <Text style={{ color: colors.secondary, fontSize: 12 }}>{formatMonthDayWeek(record.recordDate)} · 已记录</Text>
                </View>
              </View>
            </Wash>
          ) : (
            <Body muted>今天还没有记录。选一个最接近的总体心情就好。</Body>
          )}
          {record ? <Text style={{ color: colors.secondary, fontSize: 12 }}>随心日记</Text> : null}
          {record ? <Body lines={3}>{record.diary ? diaryPreview(record.diary) : "还没写日记，想写时随时补上"}</Body> : null}
          <ActionButton label={record ? "更新今天" : "记录今天"} onPress={() => router.push(`/record/${today}`)} />
        </PaperCard>
      )}
      <PaperCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <MaterialIcons name="local-fire-department" size={22} color={colors.secondary} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={{ color: colors.ink, fontSize: 16, fontWeight: "600" }}>连续记录 {streak} 天</Text>
            <Body muted>按记录日期计算，补记也计入</Body>
          </View>
        </View>
      </PaperCard>
      <PaperCard
        onPress={() => {
          useReview.getState().showTrend();
          router.push("/review");
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <MaterialIcons name="show-chart" size={20} color={colors.secondary} />
        <Text style={{ color: colors.ink, fontSize: 16, flex: 1 }}>看看最近的心情</Text>
        <MaterialIcons name="chevron-right" size={22} color={colors.tertiary} />
        </View>
      </PaperCard>
    </Screen>
  );
}

import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useRecords } from "../../data/records";
import { formatYearMonthDay } from "../../domain/dates";
import { earliestDate, longestStreak } from "../../domain/stats";
import { ActionButton, Body, PaperCard, Screen, Title, usePalette } from "../../features/ui";
import { useToday } from "../../features/use-today";

const HELP = [
  { title: "每天只需要一个总体心情", body: "同日期再次保存会替换当天的心情和日记，不会新增第二条记录；一天内的起伏可以写进当天的日记里。" },
  { title: "怎样补记和删除", body: "从回顾选择日期，进入这一天后再补记、修改或删除。删除会同时去掉心情和日记。" },
  { title: "曲线如何阅读", body: "纵轴是五档心情。只有相邻且都记过的日子会连起来，漏掉的日子留空，不会被当成很低落。" },
  { title: "贡献图如何阅读", body: "一天一个圆点，颜色在同一条渐变上表示心情。空点不是低落，更淡的点是还没到的日子。" },
  { title: "连续记录怎样计算", body: "按记录的日期计算，补记也算。今天还没记时，连续天数可以先算到昨天。" },
];

export default function MeScreen(): React.JSX.Element {
  const colors = usePalette();
  const today = useToday();
  const { records, error, reload } = useRecords();
  const [open, setOpen] = useState<string | null>(HELP[0]?.title ?? null);
  const dates = (records ?? []).map((record) => record.recordDate).filter((date) => date <= today);
  const earliest = earliestDate(dates, today);

  return (
    <Screen>
      <Title>我的</Title>
      {error ? (
        <PaperCard>
          <Body>暂时无法读取记录</Body>
          <ActionButton label="重试" onPress={() => void reload()} />
        </PaperCard>
      ) : records === null ? (
        <Body muted>正在读取记录</Body>
      ) : (
        <PaperCard>
          <Text style={{ color: colors.secondary, fontSize: 13 }}>我的记录</Text>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <BigStat value={String(dates.length)} caption="累计记录天数" />
            <BigStat value={String(longestStreak(dates, today))} caption="最长连续记录天数" />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 8 }}>
            <Text style={{ color: colors.secondary, fontSize: 13 }}>最早记录日期</Text>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" }}>
              {earliest ? formatYearMonthDay(earliest) : "—"}
            </Text>
          </View>
        </PaperCard>
      )}
      <PaperCard>
        <Text style={{ color: colors.secondary, fontSize: 13 }}>使用说明</Text>
        {HELP.map((item) => {
          const expanded = open === item.title;
          return (
            <Pressable key={item.title} onPress={() => setOpen(expanded ? null : item.title)} style={{ paddingVertical: 8, gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ color: colors.ink, fontWeight: "700", fontSize: 15, flex: 1 }}>{item.title}</Text>
                <MaterialIcons name={expanded ? "expand-less" : "expand-more"} size={22} color={colors.secondary} />
              </View>
              {expanded ? <Body muted>{item.body}</Body> : null}
            </Pressable>
          );
        })}
      </PaperCard>
    </Screen>
  );
}

function BigStat({ value, caption }: { value: string; caption: string }): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text style={{ color: colors.ink, fontSize: 28, fontWeight: "700" }}>{value}</Text>
      <Text style={{ color: colors.secondary, fontSize: 12 }}>{caption}</Text>
    </View>
  );
}

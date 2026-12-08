import { Canvas, Circle, LinearGradient, Path, Skia, vec } from "@shopify/react-native-skia";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import type { MoodLevel } from "../domain/mood";
import { smoothPath, type Point } from "../domain/smooth";
import type { CurveSegment } from "../domain/stats";
import { usePalette } from "./ui";

const LABELS: { level: MoodLevel; text: string }[] = [
  { level: 5, text: "很愉快" },
  { level: 4, text: "愉快" },
  { level: 3, text: "平静" },
  { level: 2, text: "有些低落" },
  { level: 1, text: "很低落" },
];

export function TrendChart({
  dates,
  segments,
  selectedDate,
  onSelect,
}: {
  dates: string[];
  segments: CurveSegment[];
  selectedDate: string;
  onSelect: (date: string) => void;
}): React.JSX.Element {
  const colors = usePalette();
  const [width, setWidth] = useState(0);
  const height = 168;
  const labelWidth = 64;
  const plotWidth = Math.max(width - labelWidth, 1);
  const top = 10;
  const bottom = height - 8;
  const yOf = (level: number): number => top + ((5 - level) / 4) * (bottom - top);
  const xOf = (date: string): number => {
    const index = Math.max(0, dates.indexOf(date));
    return 8 + (index / Math.max(dates.length - 1, 1)) * (plotWidth - 16);
  };
  const paths = segments
    .filter((segment) => segment.length > 1)
    .map((segment) => {
      const points: Point[] = segment.map((point) => ({ x: xOf(point.date), y: yOf(point.level) }));
      return Skia.Path.MakeFromSVGString(smoothPath(points));
    })
    .filter((path) => path !== null);
  const dots = segments.flat();

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={{ flexDirection: "row" }}>
        <View style={{ width: labelWidth, height }}>
          {LABELS.map((item) => (
            <Text key={item.level} style={{ position: "absolute", top: yOf(item.level) - 8, color: colors.tertiary, fontSize: 11 }}>
              {item.text}
            </Text>
          ))}
        </View>
        <Pressable
          style={{ width: plotWidth, height }}
          onPress={(event) => {
            const x = event.nativeEvent.locationX;
            let nearest = dates[0];
            let best = Number.POSITIVE_INFINITY;
            for (const date of dates) {
              const distance = Math.abs(xOf(date) - x);
              if (distance < best) {
                best = distance;
                nearest = date;
              }
            }
            if (nearest) onSelect(nearest);
          }}
        >
          {width > 0 ? (
            <Canvas style={{ width: plotWidth, height }}>
              {paths.map((path, index) => (
                <Path key={index} path={path} style="stroke" strokeWidth={3.5} strokeCap="round" strokeJoin="round">
                  <LinearGradient start={vec(0, height)} end={vec(0, 0)} colors={[...colors.mood]} />
                </Path>
              ))}
              {dots.map((dot) => (
                <Circle key={dot.date} cx={xOf(dot.date)} cy={yOf(dot.level)} r={dot.date === selectedDate ? 6 : 4.5} color={colors.mood[dot.level - 1]} />
              ))}
            </Canvas>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

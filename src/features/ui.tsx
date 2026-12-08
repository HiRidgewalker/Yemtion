import { MaterialIcons } from "@expo/vector-icons";
import { Button, Dialog } from "heroui-native";
import { useId, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, useColorScheme, useWindowDimensions, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { MOODS, type MoodLevel } from "../domain/mood";
import { palette, type AppPalette } from "../theme/palette";

export function usePalette(): AppPalette {
  return useColorScheme() === "dark" ? palette.dark : palette.light;
}

export function Screen({
  children,
  scroll = true,
  keyboard = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  keyboard?: boolean;
}): React.JSX.Element {
  const colors = usePalette();
  const { width } = useWindowDimensions();
  const frame = Math.min(width, 360);
  const body = scroll ? (
    <ScrollView
      style={{ width: frame, flex: 1, alignSelf: "center" }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 28 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ width: frame, flex: 1, alignSelf: "center", padding: 16, gap: 12 }}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      {keyboard ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

export function Wash({
  from,
  to,
  radius = 24,
  bordered = true,
  children,
  style,
}: {
  from: string;
  to: string;
  radius?: number;
  bordered?: boolean;
  children: ReactNode;
  style?: ViewStyle;
}): React.JSX.Element {
  const colors = usePalette();
  const gradientId = `wash${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
      }}
      style={[{ alignSelf: "stretch", width: "100%", borderRadius: radius, overflow: "hidden", borderWidth: bordered ? 1 : 0, borderColor: colors.line }, style]}
    >
      {size.width > 0 && size.height > 0 ? (
        <Svg width={size.width} height={size.height} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none">
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2={size.height} gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor={from} />
              <Stop offset="100%" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect width={size.width} height={size.height} fill={`url(#${gradientId})`} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

export function PaperCard({ children, onPress }: { children: ReactNode; onPress?: () => void }): React.JSX.Element {
  const colors = usePalette();
  const body = <View style={{ padding: 16, gap: 8 }}>{children}</View>;
  return (
    <Wash from={colors.surface} to={colors.surfaceEnd}>
      {onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body}
    </Wash>
  );
}

export function Title({ children, size = 24 }: { children: string; size?: number }): React.JSX.Element {
  const colors = usePalette();
  return <Text style={{ color: colors.ink, fontSize: size, fontWeight: "700", flexShrink: 1 }}>{children}</Text>;
}

export function Body({
  children,
  muted = false,
  lines,
}: {
  children: ReactNode;
  muted?: boolean;
  lines?: number;
}): React.JSX.Element {
  const colors = usePalette();
  return (
    <Text numberOfLines={lines} style={{ color: muted ? colors.secondary : colors.ink, fontSize: 15, lineHeight: 22, flexShrink: 1 }}>
      {children}
    </Text>
  );
}

export function MoodMark({ level, large = false }: { level: MoodLevel; large?: boolean }): React.JSX.Element {
  const colors = usePalette();
  const mood = MOODS[level];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Text style={{ fontSize: large ? 40 : 22 }}>{mood.emoji}</Text>
      <Text style={{ color: colors.ink, fontSize: large ? 22 : 16, fontWeight: "600" }}>{mood.label}</Text>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  disabled = false,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "danger" | "ghost" | "outline";
}): React.JSX.Element {
  return (
    <Button variant={variant} isDisabled={disabled} onPress={onPress} className="w-full">
      {label}
    </Button>
  );
}

export function MoodChoices({
  value,
  onChange,
}: {
  value: MoodLevel | null;
  onChange: (level: MoodLevel) => void;
}): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {([1, 2, 3, 4, 5] as const).map((level) => {
        const selected = value === level;
        const wash = colors.mood[level - 1];
        return (
          <Pressable
            key={level}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(level)}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 88,
              overflow: "hidden",
              borderRadius: 22,
              borderWidth: selected ? 1.5 : 1,
              borderColor: selected ? colors.moodStroke[level - 1] : colors.line,
              backgroundColor: selected ? wash : colors.surface,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 8,
              paddingHorizontal: 2,
            }}
          >
            <Text style={{ fontSize: 28 }}>{MOODS[level].emoji}</Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ color: colors.ink, fontSize: 12, marginTop: 4, textAlign: "center", alignSelf: "stretch" }}
            >
              {MOODS[level].label}
            </Text>
            {selected ? (
              <View
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: colors.moodStroke[level - 1],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="check" size={11} color={colors.surface} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}): React.JSX.Element {
  return (
    <Dialog isOpen={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{body}</Dialog.Description>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <ActionButton label="取消" variant="outline" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <ActionButton label={confirmLabel} variant={danger ? "danger" : "primary"} onPress={onConfirm} />
            </View>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

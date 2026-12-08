import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, TextInput, View } from "react-native";
import { z } from "zod";

import { findRecord, useRecords } from "../../data/records";
import { formatLong, isValidDate } from "../../domain/dates";
import { isMoodLevel, type MoodLevel } from "../../domain/mood";
import { RecordError } from "../../domain/records";
import { normalizeDiary, visibleLength } from "../../domain/text";
import { useNotice } from "../../state/notice";
import { ActionButton, Body, ConfirmDialog, MoodChoices, Screen, Title, usePalette, Wash } from "../../features/ui";
import { useToday } from "../../features/use-today";

const schema = z.object({
  moodLevel: z.custom<MoodLevel>((value) => isMoodLevel(Number(value)), "请选择一个心情"),
  diary: z.string().refine((value) => visibleLength(value) <= 2000, "日记最多 2000 个字"),
});

type FormValues = z.infer<typeof schema>;

export default function RecordScreen(): React.JSX.Element {
  const colors = usePalette();
  const router = useRouter();
  const today = useToday();
  const { date } = useLocalSearchParams<{ date: string }>();
  const recordDate = typeof date === "string" ? date : "";
  const { records, save } = useRecords();
  const existing = findRecord(records, recordDate);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const openedAsToday = recordDate === today;
  const future = isValidDate(recordDate) && recordDate > today;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { moodLevel: existing?.moodLevel ?? (undefined as unknown as MoodLevel), diary: existing?.diary ?? "" },
  });
  // react-hook-form's watch cannot be memoized by the React Compiler.
  // eslint-disable-next-line react-hooks/incompatible-library
  const diary = form.watch("diary") ?? "";
  const mood = form.watch("moodLevel");
  const count = visibleLength(diary);
  const dirty = existing
    ? existing.moodLevel !== mood || existing.diary !== normalizeDiary(diary)
    : isMoodLevel(Number(mood)) || normalizeDiary(diary) !== "";
  const unchanged = Boolean(existing) && existing?.moodLevel === mood && existing.diary === normalizeDiary(diary);

  const title = existing ? "编辑记录" : recordDate === today ? "记录今天" : "补记";

  async function onSave(values: FormValues): Promise<void> {
    if (!isValidDate(recordDate) || future) return;
    setSaving(true);
    setFailure(null);
    try {
      await save({ recordDate, moodLevel: values.moodLevel, diary: values.diary, today });
      useNotice.getState().show(`已保存 ${formatLong(recordDate).replace(/ 周.$/, "")}`);
      router.back();
    } catch (error) {
      setFailure(error instanceof RecordError ? error.message : "保存失败，你的输入还在，请重试");
    } finally {
      setSaving(false);
    }
  }

  function requestLeave(): void {
    if (dirty && !unchanged) setConfirmLeave(true);
    else router.back();
  }

  if (!isValidDate(recordDate)) {
    return <Screen><Title>日期无效</Title></Screen>;
  }

  return (
    <Screen keyboard>
      <PressBack label={title} onPress={requestLeave} date={formatLong(recordDate)} />
      {openedAsToday && recordDate !== today ? <Body>日期已变化，本次仍记录所示日期</Body> : null}
      {future ? <Body>还没到这一天，暂时不能保存</Body> : null}
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <Text style={{ color: colors.ink, fontSize: 13, fontWeight: "600" }}>心情</Text>
        <Text style={{ color: colors.secondary, fontSize: 11 }}>必选</Text>
      </View>
      <Controller
        control={form.control}
        name="moodLevel"
        render={({ field }) => (
          <MoodChoices value={isMoodLevel(Number(field.value)) ? field.value : null} onChange={field.onChange} />
        )}
      />
      {form.formState.errors.moodLevel ? <Body>{form.formState.errors.moodLevel.message}</Body> : null}
      <Text style={{ color: colors.secondary }}>日记，可选</Text>
      <Wash from={colors.surface} to={colors.surfaceEnd} style={{ borderColor: count > 2000 ? "#C4554A" : colors.line }}>
        <TextInput
          value={diary}
          onChangeText={(text) => form.setValue("diary", text, { shouldDirty: true, shouldValidate: true })}
          multiline
          placeholder="今天发生了什么？也可以写下心情变化的原因。"
          placeholderTextColor={colors.tertiary}
          style={{
            minHeight: 180,
            backgroundColor: "transparent",
            color: colors.ink,
            padding: 16,
            textAlignVertical: "top",
            fontSize: 16,
            lineHeight: 24,
          }}
        />
      </Wash>
      <Text style={{ color: count > 2000 ? "#C4554A" : colors.tertiary, textAlign: "right" }}>
        {count > 2000 ? `已超出 ${count - 2000} 个字` : `已写 ${count} / 2000`}
      </Text>
      {failure ? <Body>{failure}</Body> : null}
      <ActionButton
        label={saving ? "保存中…" : "保存"}
        disabled={saving || future || !isMoodLevel(Number(mood)) || count > 2000 || unchanged}
        onPress={() => void form.handleSubmit(onSave)()}
      />
      <ConfirmDialog
        open={confirmLeave}
        title="有内容尚未保存"
        body="离开后，这次修改不会写入记录。"
        confirmLabel="放弃更改"
        danger
        onClose={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          router.back();
        }}
      />
    </Screen>
  );
}

function PressBack({ label, date, onPress }: { label: string; date: string; onPress: () => void }): React.JSX.Element {
  const colors = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
      <Text onPress={onPress} style={{ color: colors.ink, fontSize: 22, lineHeight: 26 }}>←</Text>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Title size={18}>{label}</Title>
        <Text style={{ color: colors.secondary, fontSize: 12 }}>{date}</Text>
      </View>
    </View>
  );
}

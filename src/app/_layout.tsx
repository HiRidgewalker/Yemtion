import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import type { JSX } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { RecordsProvider } from "../data/records";
import "../global.css";

export default function RootLayout(): JSX.Element {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <RecordsProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="day/[date]" />
            <Stack.Screen name="record/[date]" />
          </Stack>
          <StatusBar style="auto" />
        </RecordsProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}

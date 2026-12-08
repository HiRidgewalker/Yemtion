import { MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { JSX } from "react";
import type { ColorValue } from "react-native";

function TabIcon({ name, color }: { name: keyof typeof MaterialIcons.glyphMap; color: ColorValue }): JSX.Element {
  const iconColor = color === null || typeof color === "number" ? undefined : color;
  return <MaterialIcons name={name} size={24} color={iconColor} />;
}

export default function TabsLayout(): JSX.Element {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="today"
        options={{
          title: "今日",
          tabBarIcon: ({ color }) => <TabIcon name="today" color={color} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: "回顾",
          tabBarIcon: ({ color }) => <TabIcon name="insights" color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: "我的",
          tabBarIcon: ({ color }) => <TabIcon name="person" color={color} />,
        }}
      />
    </Tabs>
  );
}

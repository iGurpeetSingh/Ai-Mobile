import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { Icon } from "../../src/components/Icon";
import { theme } from "../../src/constants/theme";

const icons = {
  index: "home-variant",
  tools: "widgets",
  activity: "history",
  settings: "cog-outline"
};

export default function TabLayout() {
  const bottom = Math.max(9, useSafeAreaInsets().bottom);
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.colors.primaryBright,
        tabBarInactiveTintColor: theme.colors.subtle,
        tabBarStyle: {
          height: 58 + bottom,
          paddingTop: 8,
          paddingBottom: bottom,
          backgroundColor: "#0A1120",
          borderTopColor: theme.colors.border
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color, size }) => (
          <Icon name={icons[route.name] || "circle"} size={size + 1} color={color} />
        )
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="tools" options={{ title: "Tools" }} />
      <Tabs.Screen name="activity" options={{ title: "Activity" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}

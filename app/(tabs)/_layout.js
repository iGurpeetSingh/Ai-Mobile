import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "../../src/constants/theme";

const icons = {
  index: "home-variant",
  tools: "widgets",
  activity: "history",
  settings: "cog-outline"
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.colors.primaryBright,
        tabBarInactiveTintColor: theme.colors.subtle,
        tabBarStyle: {
          height: 67,
          paddingTop: 8,
          paddingBottom: 9,
          backgroundColor: "#0A1120",
          borderTopColor: theme.colors.border
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={icons[route.name] || "circle"} size={size + 1} color={color} />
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

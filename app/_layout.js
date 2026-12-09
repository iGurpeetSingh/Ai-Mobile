import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { theme } from "../src/constants/theme";

export default function RootLayout() {
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: "fade" }} />
    </>
  );
}

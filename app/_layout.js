import { CallSheet } from "../src/components/CallSheet";
import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import { theme } from "../src/constants/theme";
import { loadVoiceLanguage } from "../src/services/preferencesStore";

export default function RootLayout() {
  useEffect(() => {
    loadVoiceLanguage();
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: "fade" }} />
      <CallSheet />
    </>
  );
}

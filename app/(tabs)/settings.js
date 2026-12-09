import { useSyncExternalStore } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "../../src/constants/theme";
import { apiConfig } from "../../src/config/api";
import { getVoiceLanguage, setVoiceLanguage, subscribeVoiceLanguage } from "../../src/services/preferencesStore";

function SettingRow({ icon, title, detail, value, color = theme.colors.primaryBright }) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: color + "1C" }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </View>
  );
}

export default function SettingsScreen() {
  const language = useSyncExternalStore(
    subscribeVoiceLanguage,
    getVoiceLanguage,
    getVoiceLanguage
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>PREFERENCES</Text>
        <Text style={styles.heading}>Settings</Text>
        <Text style={styles.description}>Configure Mitra's voice language and local permissions.</Text>

        <Text style={styles.section}>VOICE LANGUAGE</Text>
        <View style={styles.languageBox}>
          <Pressable onPress={() => setVoiceLanguage("hi-IN")} style={[styles.languageOption, language === "hi-IN" && styles.selected]}>
            <Text style={[styles.languageTitle, language === "hi-IN" && styles.selectedText]}>हिन्दी</Text>
            <Text style={styles.languageCaption}>Hindi (India)</Text>
          </Pressable>
          <Pressable onPress={() => setVoiceLanguage("en-IN")} style={[styles.languageOption, language === "en-IN" && styles.selected]}>
            <Text style={[styles.languageTitle, language === "en-IN" && styles.selectedText]}>English</Text>
            <Text style={styles.languageCaption}>English (India)</Text>
          </Pressable>
        </View>
        <Text style={styles.languageStatus}>Active voice language: {language === "hi-IN" ? "Hindi (India)" : "English (India)"}</Text>

        <Text style={styles.section}>APP STATUS</Text>
        <View style={styles.panel}>
          <SettingRow icon="microphone" title="Microphone" detail="Permission requested when you tap the mic" value="On demand" color={theme.colors.cyan} />
          <View style={styles.divider} />
          <SettingRow icon="account-box-outline" title="Contacts" detail="Permission requested only for contact actions" value="On demand" color={theme.colors.green} />
          <View style={styles.divider} />
          <SettingRow icon="database-outline" title="Activity storage" detail="Stored locally on this device" value="Local" color={theme.colors.amber} />
          <View style={styles.divider} />
          <SettingRow icon="cloud-off-outline" title="LLM API" detail="Not connected in this development phase" value={apiConfig.llmEnabled ? "On" : "Off"} color={theme.colors.primaryBright} />
        </View>

        <Text style={styles.section}>ABOUT MITRA</Text>
        <View style={styles.aboutCard}>
          <View style={styles.aboutIcon}><MaterialCommunityIcons name="robot-happy-outline" color="#FFFFFF" size={28} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aboutTitle}>Mitra AI · 0.1.0</Text>
            <Text style={styles.aboutText}>API-free foundation. Voice commands are parsed locally and actions use Android intents.</Text>
          </View>
        </View>

        <View style={styles.note}>
          <MaterialCommunityIcons name="information-outline" size={18} color={theme.colors.amber} />
          <Text style={styles.noteText}>Voice input uses the Android speech-recognition service. Hindi/English availability and offline support depend on the speech service and language packs installed on your phone.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, paddingBottom: 36 },
  eyebrow: { color: theme.colors.cyan, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  heading: { color: theme.colors.text, fontSize: 30, fontWeight: "900", marginTop: 7 },
  description: { color: theme.colors.muted, fontSize: 12, marginTop: 8, marginBottom: 22 },
  section: { color: theme.colors.subtle, fontSize: 10, letterSpacing: 1.7, fontWeight: "900", marginBottom: 10, marginTop: 9 },
  languageBox: { flexDirection: "row", gap: 10 },
  languageOption: { flex: 1, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, borderRadius: 16, padding: 14 },
  selected: { borderColor: theme.colors.primary, backgroundColor: "rgba(109,140,255,0.12)" },
  languageTitle: { color: theme.colors.text, fontSize: 14, fontWeight: "800" },
  selectedText: { color: theme.colors.primaryBright },
  languageCaption: { color: theme.colors.subtle, fontSize: 10, marginTop: 4 },
  languageStatus: { color: theme.colors.muted, fontSize: 10, marginTop: 9, marginBottom: 14 },
  panel: { borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 13, marginBottom: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 14 },
  rowIcon: { width: 38, height: 38, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  rowCopy: { flex: 1 },
  rowTitle: { color: theme.colors.text, fontSize: 12, fontWeight: "800" },
  rowDetail: { color: theme.colors.subtle, fontSize: 10, marginTop: 4 },
  value: { color: theme.colors.muted, fontSize: 10, fontWeight: "800" },
  divider: { height: 1, backgroundColor: theme.colors.border },
  aboutCard: { flexDirection: "row", alignItems: "center", gap: 13, padding: 15, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  aboutIcon: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "#6578E8" },
  aboutTitle: { color: theme.colors.text, fontSize: 13, fontWeight: "900" },
  aboutText: { color: theme.colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },
  note: { flexDirection: "row", gap: 9, padding: 13, backgroundColor: "rgba(255,191,105,0.08)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,191,105,0.15)", marginTop: 15 },
  noteText: { flex: 1, color: theme.colors.muted, fontSize: 10, lineHeight: 16 }
});

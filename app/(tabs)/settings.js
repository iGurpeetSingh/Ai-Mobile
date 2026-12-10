import { useState, useSyncExternalStore } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "../../src/components/Icon";
import { theme } from "../../src/constants/theme";
import { checkBackendConnections } from "../../src/services/remoteAssistant";
import { getVoiceLanguage, setVoiceLanguage, subscribeVoiceLanguage } from "../../src/services/preferencesStore";

function SettingRow({ icon, title, detail, value, color = theme.colors.primaryBright }) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: color + "1C" }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </View>
  );
}

function connectionLabel(service) {
  if (!service) return "Not tested";
  if (service.connected === true) return "Connected";
  switch (service.status) {
    case "missing_key":
    case "missing_configuration": return "Not configured";
    case "invalid_key":
    case "invalid_token": return "Check credential";
    case "proxy_configuration": return "Configure trusted proxy";
    case "tunnel_unavailable": return "Tunnel offline";
    case "output_limit": return "Increase output limit";
    case "empty_response": return "No AI reply";
    case "timeout": return "Timed out";
    case "rate_limited": return "Rate limited";
    case "unreachable": return "Offline";
    case "http_error":
    case "provider_error": return "Service error";
    default: return "Not connected";
  }
}

export default function SettingsScreen() {
  const language = useSyncExternalStore(
    subscribeVoiceLanguage,
    getVoiceLanguage,
    getVoiceLanguage
  );
  const [checking, setChecking] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null);

  const testConnections = async () => {
    setChecking(true);
    try {
      const result = await checkBackendConnections();
      setConnectionStatus({
        backend: { connected: true },
        ...result.services
      });
    } catch {
      setConnectionStatus({
        backend: { connected: false, status: "unreachable" },
        openRouter: { connected: false, status: "unreachable" },
        homeAssistant: { connected: false, status: "unreachable" }
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>PREFERENCES</Text>
        <Text style={styles.heading}>Settings</Text>
        <Text style={styles.description}>Configure Mitra's voice language and connected services.</Text>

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

        <Text style={styles.section}>CLOUD CONNECTIONS</Text>
        <View style={styles.panel}>
          <SettingRow
            icon="robot-happy-outline"
            title="OpenRouter AI"
            detail="Free-model chat through the private Vercel backend"
            value={connectionLabel(connectionStatus?.openRouter)}
            color={theme.colors.primaryBright}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="home-variant"
            title="Home Assistant"
            detail="Secure server-side connection check"
            value={connectionLabel(connectionStatus?.homeAssistant)}
            color={theme.colors.cyan}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="cloud-off-outline"
            title="Mitra backend"
            detail="Vercel serverless API"
            value={connectionStatus?.backend?.connected === false ? "Offline" : connectionStatus?.backend?.connected ? "Online" : "Not tested"}
            color={theme.colors.green}
          />
          <Pressable onPress={testConnections} disabled={checking} style={[styles.testButton, checking && styles.testButtonDisabled]}>
            {checking
              ? <ActivityIndicator color="#FFFFFF" size="small" />
              : <Icon name="check" color="#FFFFFF" size={16} />}
            <Text style={styles.testButtonText}>{checking ? "CHECKING CONNECTIONS..." : "TEST API CONNECTIONS"}</Text>
          </Pressable>
          <Text style={styles.testHint}>OpenRouter status performs a small free-model test request. Home Assistant is checked without exposing your token.</Text>
        </View>

        <Text style={styles.section}>PHONE FEATURES</Text>
        <View style={styles.panel}>
          <SettingRow icon="microphone" title="Microphone" detail="Wake phrase runs while Mitra stays active" value="Start / Stop" color={theme.colors.cyan} />
          <View style={styles.divider} />
          <SettingRow icon="account-box-outline" title="Contacts" detail="Permission requested only for contact actions" value="On demand" color={theme.colors.green} />
          <View style={styles.divider} />
          <SettingRow icon="database-outline" title="Activity storage" detail="Stored locally on this device" value="Local" color={theme.colors.amber} />
        </View>

        <Text style={styles.section}>ABOUT MITRA</Text>
        <View style={styles.aboutCard}>
          <View style={styles.aboutIcon}><Icon name="robot-happy-outline" color="#FFFFFF" size={28} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aboutTitle}>Mitra AI · 0.3.0</Text>
            <Text style={styles.aboutText}>Local phone commands, in-app wake phrase mode, and a private OpenRouter AI backend. Screen-off background wake and smart-device control require additional native service and secure device pairing.</Text>
          </View>
        </View>

        <View style={styles.note}>
          <Icon name="information-outline" size={18} color={theme.colors.amber} />
          <Text style={styles.noteText}>AI replies need internet and may be rate-limited by the free model provider. Phone commands such as alarms, calls, and message drafts continue to use local Android actions.</Text>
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
  testButton: { marginTop: 14, minHeight: 46, flexDirection: "row", gap: 9, borderRadius: 14, backgroundColor: theme.colors.primary, alignItems: "center", justifyContent: "center" },
  testButtonDisabled: { opacity: 0.65 },
  testButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  testHint: { color: theme.colors.subtle, fontSize: 9, lineHeight: 14, marginTop: 9, marginBottom: 13 },
  aboutCard: { flexDirection: "row", alignItems: "center", gap: 13, padding: 15, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  aboutIcon: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "#6578E8" },
  aboutTitle: { color: theme.colors.text, fontSize: 13, fontWeight: "900" },
  aboutText: { color: theme.colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },
  note: { flexDirection: "row", gap: 9, padding: 13, backgroundColor: "rgba(255,191,105,0.08)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,191,105,0.15)", marginTop: 15 },
  noteText: { flex: 1, color: theme.colors.muted, fontSize: 10, lineHeight: 16 }
});

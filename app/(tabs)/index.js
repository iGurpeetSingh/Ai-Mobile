import { useState } from "react";
import { ActivityIndicator, Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Icon } from "../../src/components/Icon";
import { AssistantOrb } from "../../src/components/AssistantOrb";
import { ActionTile } from "../../src/components/ActionTile";
import { SectionTitle } from "../../src/components/SectionTitle";
import { quickActions } from "../../src/data/quickActions";
import { useAssistant } from "../../src/hooks/useAssistant";
import { checkBackendConnections } from "../../src/services/remoteAssistant";
import { theme } from "../../src/constants/theme";

export default function HomeScreen() {
  const [draft, setDraft] = useState("");
  const [starting, setStarting] = useState(false);
  const [connectionSummary, setConnectionSummary] = useState("Voice activation बंद है।");
  const {
    isListening,
    isWorking,
    isWakeModeActive,
    isWakeWordAwake,
    transcript,
    reply,
    lastIntent,
    startListening,
    stopListening,
    startWakeWordMode,
    stopWakeWordMode,
    runTextCommand
  } = useAssistant();

  const handleMic = () => {
    if (isWakeModeActive) {
      stopWakeWordMode();
      setConnectionSummary("Mitra voice activation बंद है।");
    } else if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const toggleMitra = async () => {
    if (isWakeModeActive) {
      stopWakeWordMode();
      setConnectionSummary("Mitra voice activation बंद है।");
      return;
    }

    setStarting(true);
    const result = await startWakeWordMode();
    setStarting(false);
    if (!result.ok) {
      setConnectionSummary(result.message);
      Alert.alert("Mitra AI", result.message);
      return;
    }

    setConnectionSummary("Mic listener चालू है। Cloud services की जाँच हो रही है...");
    try {
      const health = await checkBackendConnections();
      const openRouter = health?.services?.openRouter?.connected ? "AI connected" : "AI offline";
      const homeAssistant = health?.services?.homeAssistant?.connected ? "Home Assistant connected" : "Home Assistant offline";
      setConnectionSummary(`${openRouter} • ${homeAssistant}`);
    } catch {
      setConnectionSummary("Voice listener चालू है • Cloud backend अभी नहीं जुड़ पाया।");
    }
  };

  const submitDraft = async () => {
    const value = draft.trim();
    if (!value) return;
    Keyboard.dismiss();
    setDraft("");
    await runTextCommand(value);
  };

  const runQuick = async (command) => {
    const result = await runTextCommand(command);
    if (result && !result.ok) Alert.alert("Mitra", result.message);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <LinearGradient colors={["#7F9AFF", "#7355D7"]} style={styles.brandIcon}>
              <Icon name="robot-happy-outline" size={23} color="#FFFFFF" />
            </LinearGradient>
            <View>
              <Text style={styles.brand}>MITRA <Text style={styles.brandAccent}>AI</Text></Text>
              <Text style={styles.brandCaption}>YOUR PERSONAL ASSISTANT</Text>
            </View>
          </View>
          <View style={styles.localBadge}>
            <View style={styles.dot} />
            <Text style={styles.localText}>{isWakeModeActive ? "VOICE ON" : "AI + LOCAL"}</Text>
          </View>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>HELLO THERE</Text>
          <Text style={styles.heading}>What can I do{"\n"}<Text style={styles.headingAccent}>for you today?</Text></Text>
          <Text style={styles.description}>Tap Start Mitra, then say “Hey Mitra” followed by a command. Local phone actions run first; general questions use Mitra's AI backend.</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: starting, selected: isWakeModeActive }}
          disabled={starting}
          onPress={toggleMitra}
          style={({ pressed }) => [
            styles.startButton,
            isWakeModeActive && styles.stopButton,
            pressed && styles.buttonPressed,
            starting && styles.buttonDisabled
          ]}
        >
          {starting
            ? <ActivityIndicator color="#FFFFFF" size="small" />
            : <Icon name={isWakeModeActive ? "mic-off" : "power"} size={19} color="#FFFFFF" />}
          <Text style={styles.startButtonText}>{starting ? "STARTING MITRA..." : isWakeModeActive ? "STOP MITRA" : "START MITRA"}</Text>
          <View style={[styles.buttonDot, isWakeModeActive && styles.activeButtonDot]} />
        </Pressable>
        <Text style={styles.connectionText}>{connectionSummary}</Text>
        <Text style={styles.wakeHint}>जब चालू हो, बोलें: “Hey Mitra” फिर अपना command बोलें। यह wake mode app खुला रहने पर काम करता है; screen-lock/background wake service अभी शामिल नहीं है।</Text>

        <AssistantOrb
          listening={isListening && !isWakeModeActive}
          working={isWorking}
          armed={isWakeModeActive}
          awake={isWakeWordAwake}
          onPress={handleMic}
        />
        {!isWakeModeActive ? <Text style={styles.micLabel}>{isWorking ? "WORKING ON IT..." : isListening ? "I'M LISTENING..." : "TAP TO TALK"}</Text> : null}
        {isWakeModeActive && isWakeWordAwake ? <Text style={styles.micLabel}>MITRA IS AWAKE</Text> : null}
        {!isWakeModeActive ? <Text style={styles.micHint}>Hindi and English voice commands</Text> : null}

        <View style={styles.transcriptCard}>
          <View style={styles.transcriptTop}>
            <Text style={styles.cardLabel}>YOU SAID</Text>
            <Icon name="waveform" size={18} color={theme.colors.cyan} />
          </View>
          <Text style={styles.transcriptText}>{transcript || "Your voice command will appear here..."}</Text>
          <View style={styles.divider} />
          <Text style={styles.cardLabel}>MITRA'S RESPONSE</Text>
          <Text style={styles.replyText}>{reply}</Text>
          <Text style={styles.intentText}>MODE: {lastIntent.replace(/_/g, " ")}</Text>
        </View>

        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Or type a command..."
            placeholderTextColor={theme.colors.subtle}
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={submitDraft}
          />
          <Pressable onPress={submitDraft} style={styles.sendButton}>
            <Icon name="send" color="#FFFFFF" size={20} />
          </Pressable>
        </View>

        <SectionTitle title="Quick actions" action="PHONE TOOLS" />
        <View style={styles.actionsGrid}>
          {quickActions.map((item) => (
            <View key={item.id} style={styles.actionWrap}>
              <ActionTile title={item.title} subtitle={item.subtitle} icon={item.icon} color={item.color} onPress={() => runQuick(item.command)} compact />
            </View>
          ))}
        </View>

        <LinearGradient colors={["rgba(109,140,255,0.15)", "rgba(65,217,208,0.06)"]} style={styles.tipCard}>
          <Icon name="shield-check-outline" size={22} color={theme.colors.cyan} />
          <View style={styles.tipCopy}>
            <Text style={styles.tipTitle}>Your privacy comes first</Text>
            <Text style={styles.tipText}>API credentials stay on the private backend. Calls and messages open the relevant phone app so you can confirm before sending. AI answers require an internet connection.</Text>
          </View>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 34 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  brand: { color: theme.colors.text, fontSize: 17, fontWeight: "900", letterSpacing: 1.4 },
  brandAccent: { color: theme.colors.primaryBright },
  brandCaption: { color: theme.colors.subtle, fontSize: 8, letterSpacing: 1.5, marginTop: 2, fontWeight: "700" },
  localBadge: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: "rgba(69,214,164,0.25)", backgroundColor: "rgba(69,214,164,0.08)", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 30 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.green },
  localText: { color: theme.colors.green, fontSize: 9, fontWeight: "800", letterSpacing: 0.9 },
  greeting: { marginTop: 30 },
  eyebrow: { color: theme.colors.cyan, fontWeight: "800", fontSize: 10, letterSpacing: 2 },
  heading: { color: theme.colors.text, fontSize: 32, lineHeight: 38, fontWeight: "900", marginTop: 9, letterSpacing: -0.8 },
  headingAccent: { color: theme.colors.primaryBright },
  description: { color: theme.colors.muted, fontSize: 13, lineHeight: 20, marginTop: 10, maxWidth: 330 },
  startButton: { marginTop: 22, minHeight: 54, borderRadius: 17, backgroundColor: "#315DDA", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 11, paddingHorizontal: 18 },
  stopButton: { backgroundColor: "#263A66" },
  buttonPressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.68 },
  startButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900", letterSpacing: 1.5 },
  buttonDot: { position: "absolute", right: 18, width: 8, height: 8, borderRadius: 4, backgroundColor: "#B8C8FF" },
  activeButtonDot: { backgroundColor: "#62F5D0" },
  connectionText: { color: theme.colors.cyan, fontSize: 10, textAlign: "center", marginTop: 10, fontWeight: "700" },
  wakeHint: { color: theme.colors.subtle, fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 7, marginBottom: 1 },
  micLabel: { textAlign: "center", color: theme.colors.text, fontSize: 11, fontWeight: "900", letterSpacing: 2, marginTop: -5 },
  micHint: { textAlign: "center", color: theme.colors.subtle, fontSize: 11, marginTop: 5 },
  transcriptCard: { marginTop: 23, padding: 16, backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border },
  transcriptTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardLabel: { fontSize: 9, color: theme.colors.subtle, fontWeight: "900", letterSpacing: 1.4 },
  transcriptText: { color: theme.colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, minHeight: 22 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 13 },
  replyText: { color: theme.colors.text, fontSize: 13, lineHeight: 20, marginTop: 8 },
  intentText: { color: theme.colors.primaryBright, fontSize: 9, fontWeight: "800", letterSpacing: 1, marginTop: 12 },
  inputRow: { flexDirection: "row", gap: 9, marginTop: 13, marginBottom: 22 },
  input: { flex: 1, height: 49, backgroundColor: theme.colors.surface, borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 15, color: theme.colors.text, fontSize: 13 },
  sendButton: { width: 49, height: 49, borderRadius: 15, backgroundColor: theme.colors.primary, alignItems: "center", justifyContent: "center" },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  actionWrap: { width: "47%" },
  tipCard: { flexDirection: "row", gap: 12, marginTop: 22, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: "rgba(109,140,255,0.18)" },
  tipCopy: { flex: 1 },
  tipTitle: { color: theme.colors.text, fontSize: 12, fontWeight: "800" },
  tipText: { color: theme.colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4 }
});

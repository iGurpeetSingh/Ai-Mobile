import { agent, Guri } from "../../src/components/Guri";
import { VoiceField } from "../../src/components/VoiceField";
import { useRef, useState } from "react";
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Icon } from "../../src/components/Icon";
import { AssistantOrb } from "../../src/components/AssistantOrb";
import { ActionTile } from "../../src/components/ActionTile";
import { SectionTitle } from "../../src/components/SectionTitle";
import { quickActions } from "../../src/data/quickActions";
import { useAssistant } from "../../src/hooks/useAssistant";
import { theme } from "../../src/constants/theme";

export default function HomeScreen() {
  const field = useRef(null);
  const [draft, setDraft] = useState("");
  const { isListening, isWorking, transcript, reply, voiceLanguage, startListening, stopListening, runTextCommand } = useAssistant();

  const handleMic = () => {
    if (agent?.status()) return Alert.alert("Guri","पहले बैकग्राउंड कॉलिंग बंद करें।");
    if (isListening) stopListening();
    else startListening();
  };

  const submitDraft = async () => {
    const value = draft.trim();
    if (!value || isListening || isWorking) return;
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
      <LinearGradient colors={["#172B4B", "#161A3A", "#080D1B", "#070B16"]} style={StyleSheet.absoluteFill} />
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
            <Text style={styles.localText}>{voiceLanguage === "hi-IN" ? "हिन्दी" : "ENGLISH"}</Text>
          </View>
        </View>

        <Guri busy={isListening || isWorking} />
        <View style={styles.greeting}>
          <Text style={styles.heading}>{isListening ? "Listening…" : isWorking ? "One moment…" : "How can I help?"}</Text>
          <Text style={styles.micHint}>{voiceLanguage === "hi-IN" ? "माइक दबाकर बोलें" : "Tap the mic to speak"}</Text>
        </View>
        <View style={{ marginHorizontal: -20 }}>
          <VoiceField listening={isListening} />
          <AssistantOrb listening={isListening} working={isWorking} onPress={handleMic} />
        </View>
        <Text style={styles.micLabel}>{isWorking ? "PROCESSING" : isListening ? "TAP TO FINISH" : "TAP TO TALK"}</Text>

        <Pressable accessibilityRole="button" disabled={isListening || isWorking}
          onPress={() => { setDraft("Call "); field.current?.focus(); }}>
          <LinearGradient colors={["#123A46", "#172843"]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={styles.call}>
            <View style={styles.phone}><Icon name="phone" color="#7EF7DC" size={22} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>VOICE CALL</Text>
              <Text style={styles.example}>{voiceLanguage === "hi-IN" ? "“सुमित को कॉल करो”" : "“Call Sumit”"}</Text>
            </View>
            <Icon name="chevron-right" color="#91D8D5" />
          </LinearGradient>
        </Pressable>

        {(!!transcript || !!reply) && <View style={styles.transcriptCard}>
          {!!transcript && <Text style={styles.transcriptText}>{transcript}</Text>}
          {!isListening && !isWorking && <Text accessibilityLiveRegion="polite" style={styles.replyText}>{reply}</Text>}
        </View>}

        <View style={styles.inputRow}>
          <TextInput
            ref={field}
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a command…"
            placeholderTextColor={theme.colors.subtle}
            style={styles.input}
            returnKeyType="send"
            onSubmitEditing={submitDraft}
          />
          <Pressable accessibilityLabel="Send command" disabled={isListening || isWorking} onPress={submitDraft} style={styles.sendButton}>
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
            <Text style={styles.tipText}>Contacts are matched on your phone. A single exact match calls after 3 seconds with Phone permission. You can cancel before dialing.</Text>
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
  greeting: { marginTop: 24, alignItems: "center" },
  heading: { color: theme.colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.9 },
  call: { marginTop: 22, padding: 15, flexDirection: "row", gap: 14, alignItems: "center", borderRadius: 22, borderWidth: 1, borderColor: "#74EDDC40" },
  phone: { padding: 12, backgroundColor: "#4FFFD51A", borderRadius: 16 },
  example: { fontSize: 17, fontWeight: "600", marginTop: 4, color: "#FFFFFF" },
  micLabel: { textAlign: "center", color: theme.colors.text, fontSize: 11, fontWeight: "900", letterSpacing: 2, marginTop: -5 },
  micHint: { textAlign: "center", color: theme.colors.muted, fontSize: 15, marginTop: 6 },
  transcriptCard: { marginTop: 23, padding: 16, backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border },
  cardLabel: { fontSize: 10, color: theme.colors.cyan, fontWeight: "900", letterSpacing: 1.4 },
  transcriptText: { color: theme.colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, minHeight: 22 },
  replyText: { color: theme.colors.text, fontSize: 13, lineHeight: 20, marginTop: 8 },
  inputRow: { flexDirection: "row", gap: 9, marginTop: 13, marginBottom: 22 },
  input: { flex: 1, height: 49, backgroundColor: theme.colors.surface, borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 15, color: theme.colors.text, fontSize: 13 },
  sendButton: { width: 49, height: 49, borderRadius: 15, backgroundColor: theme.colors.primary, alignItems: "center", justifyContent: "center" },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  actionWrap: { flexBasis: "46%", flexGrow: 1 },
  tipCard: { flexDirection: "row", gap: 12, marginTop: 22, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: "rgba(109,140,255,0.18)" },
  tipCopy: { flex: 1 },
  tipTitle: { color: theme.colors.text, fontSize: 12, fontWeight: "800" },
  tipText: { color: theme.colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4 }
});

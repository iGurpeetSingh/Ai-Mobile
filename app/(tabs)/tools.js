import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActionTile } from "../../src/components/ActionTile";
import { SectionTitle } from "../../src/components/SectionTitle";
import { toolCatalog } from "../../src/data/quickActions";
import { useAssistant } from "../../src/hooks/useAssistant";
import { theme } from "../../src/constants/theme";

export default function ToolsScreen() {
  const [command, setCommand] = useState("");
  const { runTextCommand, isWorking } = useAssistant();

  const run = async (value) => {
    const result = await runTextCommand(value);
    if (result) Alert.alert(result.ok ? "Mitra AI" : "Action needs attention", result.message);
  };

  const examples = [
    { label: "Set 7 AM alarm", command: "सुबह 7 बजे अलार्म लगाओ" },
    { label: "Open Wi-Fi settings", command: "Wi-Fi settings खोलो" },
    { label: "Open YouTube", command: "YouTube खोलो" }
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>DEVICE CONTROL</Text>
        <Text style={styles.heading}>Tools & Skills</Text>
        <Text style={styles.description}>These are local device actions. Each tool runs only after you ask for it.</Text>

        <View style={styles.notice}>
          <MaterialCommunityIcons name="shield-check" size={20} color={theme.colors.green} />
          <Text style={styles.noticeText}>No API key needed for the tools shown here.</Text>
        </View>

        <SectionTitle title="Available tools" />
        <View style={styles.toolList}>
          {toolCatalog.map((tool) => (
            <ActionTile
              key={tool.id}
              title={tool.title}
              subtitle={tool.detail + " · " + tool.status}
              icon={tool.icon}
              color={tool.color}
              onPress={() => setCommand(
                tool.id === "alarm" ? "कल सुबह 7 बजे अलार्म लगाओ" :
                tool.id === "wifi" ? "Wi-Fi settings खोलो" :
                tool.id === "bluetooth" ? "Bluetooth settings खोलो" :
                tool.id === "apps" ? "YouTube खोलो" :
                tool.id === "call" ? "राहुल को कॉल करो" :
                tool.id === "sms" ? "राहुल को SMS भेजो कि मैं पहुँच रहा हूँ" :
                "राहुल को WhatsApp पर मैसेज भेजो कि मैं पहुँच रहा हूँ"
              )}
            />
          ))}
        </View>

        <SectionTitle title="Try a command" />
        <View style={styles.commandBox}>
          <TextInput value={command} onChangeText={setCommand} placeholder="Example: सुबह 7 बजे अलार्म लगाओ" placeholderTextColor={theme.colors.subtle} style={styles.input} multiline />
          <Pressable disabled={isWorking || !command.trim()} onPress={() => run(command.trim())} style={[styles.runButton, (isWorking || !command.trim()) && styles.disabled]}>
            <MaterialCommunityIcons name="play" size={18} color="#FFFFFF" />
            <Text style={styles.runText}>{isWorking ? "Running..." : "Run local tool"}</Text>
          </Pressable>
        </View>

        <SectionTitle title="Command examples" />
        {examples.map((item) => (
          <Pressable key={item.label} onPress={() => setCommand(item.command)} style={styles.example}>
            <Text style={styles.exampleLabel}>{item.label}</Text>
            <Text style={styles.exampleCommand}>{item.command}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, paddingBottom: 34 },
  eyebrow: { color: theme.colors.cyan, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  heading: { color: theme.colors.text, fontSize: 30, fontWeight: "900", marginTop: 8 },
  description: { color: theme.colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8, marginBottom: 18 },
  notice: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 15, padding: 13, backgroundColor: "rgba(69,214,164,0.08)", borderWidth: 1, borderColor: "rgba(69,214,164,0.18)" },
  noticeText: { color: theme.colors.green, fontSize: 12, fontWeight: "700" },
  toolList: { gap: 9 },
  commandBox: { padding: 14, borderRadius: 18, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
  input: { minHeight: 62, color: theme.colors.text, fontSize: 13, textAlignVertical: "top" },
  runButton: { height: 46, borderRadius: 13, backgroundColor: theme.colors.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 },
  disabled: { opacity: 0.45 },
  runText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  example: { padding: 14, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 14, marginBottom: 8 },
  exampleLabel: { color: theme.colors.text, fontSize: 12, fontWeight: "800" },
  exampleCommand: { color: theme.colors.muted, fontSize: 11, marginTop: 5 }
});

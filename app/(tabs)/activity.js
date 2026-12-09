import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getHistory, clearHistory } from "../../src/services/historyStore";
import { theme } from "../../src/constants/theme";

export default function ActivityScreen() {
  const [items, setItems] = useState([]);

  const refresh = useCallback(async () => {
    setItems(await getHistory());
  }, []);

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  const confirmClear = () => {
    Alert.alert("Clear activity?", "This removes the activity history stored on this phone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: async () => { await clearHistory(); setItems([]); } }
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>LOCAL RECORD</Text>
            <Text style={styles.heading}>Activity</Text>
          </View>
          <Pressable onPress={confirmClear} disabled={!items.length} style={[styles.clearButton, !items.length && styles.dimmed]}>
            <MaterialCommunityIcons name="delete-outline" size={18} color={theme.colors.red} />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        </View>
        <Text style={styles.description}>Commands and results saved on this device only.</Text>

        {!items.length ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><MaterialCommunityIcons name="text-box-search-outline" size={34} color={theme.colors.primaryBright} /></View>
            <Text style={styles.emptyTitle}>No activity yet</Text>
            <Text style={styles.emptyText}>Your completed commands will appear here.</Text>
          </View>
        ) : items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={styles.itemTop}>
              <View style={[styles.statusIcon, { backgroundColor: item.ok ? "rgba(69,214,164,0.12)" : "rgba(255,191,105,0.12)" }]}>
                <MaterialCommunityIcons name={item.ok ? "check" : "information-outline"} size={18} color={item.ok ? theme.colors.green : theme.colors.amber} />
              </View>
              <View style={styles.itemTitleWrap}>
                <Text style={styles.command}>{item.command}</Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
              </View>
            </View>
            <Text style={styles.reply}>{item.reply}</Text>
            <Text style={styles.intent}>{String(item.intent).replace(/_/g, " ")}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, paddingBottom: 34 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: theme.colors.cyan, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  heading: { color: theme.colors.text, fontSize: 30, fontWeight: "900", marginTop: 7 },
  description: { color: theme.colors.muted, fontSize: 12, marginTop: 8, marginBottom: 20 },
  clearButton: { flexDirection: "row", gap: 5, alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,123,135,0.24)", paddingHorizontal: 11, paddingVertical: 9 },
  clearText: { color: theme.colors.red, fontSize: 11, fontWeight: "800" },
  dimmed: { opacity: 0.3 },
  empty: { minHeight: 300, borderRadius: 22, backgroundColor: theme.colors.surface, alignItems: "center", justifyContent: "center", padding: 25, borderColor: theme.colors.border, borderWidth: 1 },
  emptyIcon: { width: 74, height: 74, borderRadius: 24, backgroundColor: "rgba(109,140,255,0.12)", alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: theme.colors.text, fontSize: 17, fontWeight: "800", marginTop: 18 },
  emptyText: { color: theme.colors.muted, fontSize: 12, marginTop: 7, textAlign: "center" },
  item: { backgroundColor: theme.colors.surface, padding: 15, borderRadius: 17, borderColor: theme.colors.border, borderWidth: 1, marginBottom: 10 },
  itemTop: { flexDirection: "row", gap: 10, alignItems: "center" },
  statusIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  itemTitleWrap: { flex: 1 },
  command: { color: theme.colors.text, fontSize: 13, fontWeight: "800" },
  date: { color: theme.colors.subtle, fontSize: 10, marginTop: 4 },
  reply: { color: theme.colors.muted, fontSize: 12, lineHeight: 18, marginTop: 13 },
  intent: { color: theme.colors.primaryBright, fontSize: 9, fontWeight: "800", letterSpacing: 1, marginTop: 11 }
});

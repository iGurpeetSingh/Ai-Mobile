import { StyleSheet, Text, View } from "react-native";
import { theme } from "../constants/theme";

export function SectionTitle({ title, action }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {action ? <Text style={styles.action}>{action}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13, marginTop: 8 },
  title: { color: theme.colors.text, fontSize: 16, fontWeight: "800", letterSpacing: 0.1 },
  action: { color: theme.colors.primaryBright, fontSize: 12, fontWeight: "700" }
});

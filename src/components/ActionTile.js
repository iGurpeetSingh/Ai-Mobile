import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./Icon";
import { theme } from "../constants/theme";

export function ActionTile({ title, subtitle, icon, color = theme.colors.primary, onPress, compact = false }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}>
      <View style={[styles.iconBox, { backgroundColor: color + "1C" }]}>
        <Icon name={icon} size={compact ? 21 : 24} color={color} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {!compact && <Icon name="chevron-right" size={19} color={theme.colors.subtle} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 76,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    gap: 12
  },
  compact: { minHeight: 106, padding: 14, flexDirection: "column", alignItems: "flex-start", gap: 8 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.985 }] },
  iconBox: { width: 43, height: 43, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, gap: 3 },
  title: { color: theme.colors.text, fontSize: 14, fontWeight: "700" },
  subtitle: { color: theme.colors.muted, fontSize: 11, lineHeight: 15 }
});

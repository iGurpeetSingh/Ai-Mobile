import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { subscribeCall, getPendingCall } from "../services/callFlow";
import { Icon } from "./Icon";
import { theme } from "../constants/theme";

export function CallSheet() {
  const call = useSyncExternalStore(subscribeCall, getPendingCall, () => null);
  return call ? <Review call={call} /> : null;
}

function Review({ call }) {
  const [seconds, setSeconds] = useState(3);
  useEffect(() => {
    const cancel = () => call.finish(null);
    const subscription = AppState.addEventListener("change", state => {
      if (state !== "active") cancel();
    });
    const timer = call.auto && setInterval(() => {
      setSeconds(value => Math.max(0, value - 1));
    }, 1000);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [call]);
  useEffect(() => {
    if (seconds === 0) call.finish(call.targets[0]);
  }, [seconds, call]);

  return (
    <Modal transparent animationType="fade" onRequestClose={() => call.finish(null)}>
      <View style={s.overlay}>
        <LinearGradient colors={["#1B3050", "#10172D"]} style={s.panel}>
          <Text style={s.label}>MITRA  /  PHONE</Text>
          <Text accessibilityLiveRegion="polite" style={s.title}>
            {call.auto ? "Calling in " + seconds + "s" : call.direct ? "Choose who to call" : "Open in dialer"}
          </Text>
          {!call.direct && <Text style={s.note}>Phone permission is off. Tap a number to dial manually.</Text>}
          <FlatList data={call.targets} keyExtractor={item => item.phone}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => call.finish(item)} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={s.note}>{item.phone}</Text>
                </View>
                <Icon name="phone" color={theme.colors.green} />
              </Pressable>
            )} />
          <Pressable accessibilityRole="button" onPress={() => call.finish(null)} style={s.cancel}>
            <Text style={s.name}>Cancel</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20, backgroundColor: "#030717CB" },
  panel: { width: "100%", maxWidth: 420, maxHeight: "80%", borderRadius: 28, padding: 22 },
  label: { fontSize: 11, letterSpacing: 2, fontWeight: "700", color: theme.colors.cyan },
  title: { fontSize: 26, color: "white", fontWeight: "700", marginVertical: 12 },
  row: { flexDirection: "row", alignItems: "center", padding: 16, marginVertical: 5, backgroundColor: "#FFFFFF0D", borderRadius: 18 },
  name: { color: "white", fontSize: 17, fontWeight: "600" },
  note: { color: "#BDCDE7", fontSize: 15, marginTop: 4, marginBottom: 6 },
  cancel: { backgroundColor: "#99374C", borderRadius: 18, padding: 16, marginTop: 14, alignItems: "center" }
});

import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme, shadow } from "../constants/theme";

export function AssistantOrb({ listening, working, onPress }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: listening ? 1.12 : 1.035, duration: listening ? 520 : 1300, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: listening ? 520 : 1300, useNativeDriver: true })
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [listening, pulse]);

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.halo, { transform: [{ scale: pulse }] }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={listening ? "Stop listening" : "Start voice command"} onPress={onPress} style={styles.button}>
        <LinearGradient
          colors={listening ? ["#70E6DB", "#4B7BFF", "#6746D8"] : ["#6C8DFF", "#5865D9", "#7B55D6"]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.innerRing}>
            <MaterialCommunityIcons
              name={working ? "dots-horizontal" : listening ? "waveform" : "microphone"}
              size={48}
              color={theme.colors.white}
            />
          </View>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 218, alignItems: "center", justifyContent: "center" },
  halo: {
    position: "absolute",
    width: 188,
    height: 188,
    borderRadius: 94,
    backgroundColor: "rgba(102, 128, 255, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(142, 165, 255, 0.2)"
  },
  button: { width: 154, height: 154, borderRadius: 77, ...shadow.glow },
  gradient: { flex: 1, borderRadius: 77, alignItems: "center", justifyContent: "center" },
  innerRing: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center"
  }
});

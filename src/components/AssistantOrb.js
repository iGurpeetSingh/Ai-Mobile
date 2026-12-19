import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Icon } from "./Icon";
import { theme, shadow } from "../constants/theme";

export function AssistantOrb({ listening, working, onPress }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    const target = listening ? 1.12 : 1.035;
    const duration = listening ? 520 : 1300;
    pulse.value = withRepeat(
      withSequence(
        withTiming(target, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => cancelAnimation(pulse);
  }, [listening, pulse]);

  const animatedHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }]
  }));

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.halo, animatedHaloStyle]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={listening ? "Stop listening" : "Start voice command"}
        accessibilityState={{ busy: working }}
        disabled={working}
        onPress={onPress}
        style={styles.button}
      >
        <LinearGradient
          colors={listening ? ["#70E6DB", "#4B7BFF", "#6746D8"] : ["#77E9EE", "#416BF1", "#894CD6"]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.innerRing}>
            <Icon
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

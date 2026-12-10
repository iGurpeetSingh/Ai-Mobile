import { useEffect, useState } from "react";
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

const BLOBS = [
  { left: 28, top: -8, width: 78, height: 72, colors: ["#9EF7FF", "#398DFF"] },
  { left: 70, top: 16, width: 66, height: 74, colors: ["#77C9FF", "#5266FF"] },
  { left: 55, top: 66, width: 76, height: 68, colors: ["#A3B8FF", "#5551D8"] },
  { left: 4, top: 62, width: 75, height: 68, colors: ["#65E8F4", "#4476E8"] },
  { left: -8, top: 20, width: 70, height: 76, colors: ["#8CEBFF", "#4D83F4"] },
  { left: 39, top: 32, width: 68, height: 70, colors: ["#B0C7FF", "#5265D9"] }
];

export function AssistantOrb({ listening, working, armed = false, awake = false, onPress }) {
  const [visible, setVisible] = useState(!armed || awake || working);
  const spin = useSharedValue(0);
  const pulse = useSharedValue(1);
  const entrance = useSharedValue(1);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(1, { duration: listening || working ? 3300 : 7200, easing: Easing.linear }),
      -1,
      false
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(listening || working || awake ? 1.12 : 1.045, {
          duration: listening || working || awake ? 480 : 1450,
          easing: Easing.inOut(Easing.ease)
        }),
        withTiming(1, {
          duration: listening || working || awake ? 480 : 1450,
          easing: Easing.inOut(Easing.ease)
        })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [awake, listening, pulse, spin, working]);

  useEffect(() => {
    if (armed && !awake && !working) {
      entrance.value = withTiming(0.06, { duration: 720, easing: Easing.inOut(Easing.ease) });
      const timer = setTimeout(() => setVisible(false), 740);
      return () => clearTimeout(timer);
    }

    setVisible(true);
    entrance.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.ease) });
    return undefined;
  }, [armed, awake, entrance, working]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * entrance.value }],
    opacity: entrance.value
  }));
  const blobStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }, { scale: 1.08 }]
  }));
  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * entrance.value * 1.08 }],
    opacity: (listening || working || awake ? 0.9 : 0.52) * entrance.value
  }));

  if (!visible) return null;

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.halo, haloStyle]} />
      <Animated.View style={[styles.outerRing, haloStyle]} />
      <Animated.View style={[styles.button, orbStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? "Stop listening" : "Start voice command"}
          accessibilityState={{ busy: working }}
          onPress={onPress}
          style={styles.buttonPress}
        >
          <LinearGradient
            colors={["#132D70", "#1D4FB4", "#443AB5"]}
            start={{ x: 0.12, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.gradient}
          >
            <View style={styles.blobClip}>
              <Animated.View style={[styles.blobField, blobStyle]}>
                {BLOBS.map((blob, index) => (
                  <LinearGradient
                    key={index}
                    colors={blob.colors}
                    start={{ x: 0.12, y: 0.05 }}
                    end={{ x: 0.85, y: 1 }}
                    style={[
                      styles.blob,
                      {
                        left: blob.left,
                        top: blob.top,
                        width: blob.width,
                        height: blob.height
                      }
                    ]}
                  />
                ))}
              </Animated.View>
              <LinearGradient
                colors={["rgba(255,255,255,0.24)", "rgba(255,255,255,0.03)"]}
                style={styles.glass}
              />
            </View>
            <View style={styles.centerGlass}>
              <Icon
                name={working ? "dots-horizontal" : listening ? "waveform" : "mic"}
                size={34}
                color={theme.colors.white}
              />
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 228, alignItems: "center", justifyContent: "center" },
  halo: {
    position: "absolute",
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: "rgba(48, 133, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(119, 205, 255, 0.28)"
  },
  outerRing: {
    position: "absolute",
    width: 178,
    height: 178,
    borderRadius: 89,
    borderWidth: 1,
    borderColor: "rgba(121, 177, 255, 0.28)"
  },
  button: { width: 154, height: 154, borderRadius: 77, ...shadow.glow },
  buttonPress: { flex: 1, borderRadius: 77, overflow: "hidden" },
  gradient: { flex: 1, borderRadius: 77, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  blobClip: {
    position: "absolute",
    top: 5,
    bottom: 5,
    left: 5,
    right: 5,
    borderRadius: 72,
    overflow: "hidden"
  },
  blobField: { position: "absolute", width: 150, height: 150, left: 0, top: 0 },
  blob: { position: "absolute", borderRadius: 30, opacity: 0.88 },
  glass: { ...StyleSheet.absoluteFillObject, borderRadius: 72 },
  centerGlass: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.42)",
    backgroundColor: "rgba(18,48,117,0.34)",
    alignItems: "center",
    justifyContent: "center"
  }
});

import Svg, { Defs, LinearGradient, Stop, Path, RadialGradient, Rect } from "react-native-svg";

// Curves meet behind the microphone and fan out toward the edges.
const lines = Array.from({ length: 21 }, (_, i) => {
  const offset = (i - 10) * 4;
  return "M-10 " + (130 + offset) + " Q50 " + (30 - offset) +
    " 120 114 T240 114 Q315 " + (20 + offset) + " 370 " + (120 - offset);
});

export function VoiceField({ listening }) {
  return (
    <Svg pointerEvents="none" width="100%" height={240} viewBox="0 0 360 240"
      preserveAspectRatio="none" style={{ position: "absolute" }}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="46%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#697EFF" stopOpacity="0.68" />
          <Stop offset="1" stopColor="#5258EE" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="wave" x1="0%" x2="100%" y1="0%" y2="0%">
          <Stop offset="0" stopColor="#49F9DA" />
          <Stop offset="0.5" stopColor="#6593FF" />
          <Stop offset="1" stopColor="#C097FF" />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="240" fill="url(#glow)" />
      {lines.map(d => <Path key={d} d={d} stroke="url(#wave)" strokeWidth={0.85}
        opacity={listening ? 0.78 : 0.36} fill="none" />)}
    </Svg>
  );
}

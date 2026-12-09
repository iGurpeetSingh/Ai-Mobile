import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import * as Speech from "expo-speech";
import * as Haptics from "expo-haptics";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from "expo-speech-recognition";
import { runAssistantCommand } from "../services/assistantEngine";
import { addHistory } from "../services/historyStore";
import { getVoiceLanguage, subscribeVoiceLanguage } from "../services/preferencesStore";

export function useAssistant() {
  const [isListening, setIsListening] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("नमस्ते! मैं Mitra हूँ। बोलकर कोई command दो।");
  const [lastIntent, setLastIntent] = useState("READY");
  const voiceLanguage = useSyncExternalStore(
    subscribeVoiceLanguage,
    getVoiceLanguage,
    getVoiceLanguage
  );
  const finalHandled = useRef("");

  const speak = useCallback((text) => {
    Speech.stop();
    Speech.speak(text, {
      language: voiceLanguage,
      rate: 0.94,
      pitch: 1.0
    });
  }, [voiceLanguage]);

  const runTextCommand = useCallback(async (text) => {
    const cleanText = String(text || "").trim();
    if (!cleanText || isWorking) return null;

    setIsWorking(true);
    setTranscript(cleanText);
    try {
      const result = await runAssistantCommand(cleanText);
      setReply(result.message);
      setLastIntent(result.intent || "UNKNOWN");
      await addHistory({
        id: String(Date.now()),
        command: cleanText,
        reply: result.message,
        intent: result.intent || "UNKNOWN",
        ok: Boolean(result.ok),
        createdAt: new Date().toISOString()
      });
      await Haptics.notificationAsync(
        result.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
      );
      speak(result.message);
      return result;
    } finally {
      setIsWorking(false);
    }
  }, [isWorking, speak]);

  useSpeechRecognitionEvent("start", () => setIsListening(true));
  useSpeechRecognitionEvent("end", () => setIsListening(false));
  useSpeechRecognitionEvent("error", (event) => {
    setIsListening(false);
    const message = event?.message || "Voice recognition में समस्या आई।";
    setReply(message);
  });
  useSpeechRecognitionEvent("result", (event) => {
    const first = event?.results?.[0];
    const spokenText = first?.transcript || "";
    if (spokenText) setTranscript(spokenText);
    if (first?.isFinal && spokenText && finalHandled.current !== spokenText) {
      finalHandled.current = spokenText;
      ExpoSpeechRecognitionModule.stop();
      runTextCommand(spokenText);
    }
  });

  const startListening = useCallback(async () => {
    try {
      if (Platform.OS !== "android") {
        setReply("इस first build में voice commands Android पर उपलब्ध हैं।");
        return;
      }
      finalHandled.current = "";
      setTranscript("");
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setReply("Microphone permission नहीं मिली। Android Settings में अनुमति दो।");
        return;
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      ExpoSpeechRecognitionModule.start({
        lang: voiceLanguage,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false
      });
    } catch (error) {
      setIsListening(false);
      setReply(error?.message || "Microphone शुरू नहीं हो पाया।");
    }
  }, [voiceLanguage]);

  const stopListening = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
    setIsListening(false);
  }, []);

  return {
    isListening,
    isWorking,
    transcript,
    reply,
    lastIntent,
    voiceLanguage,
    startListening,
    stopListening,
    runTextCommand
  };
}

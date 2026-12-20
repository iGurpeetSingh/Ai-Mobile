import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { useFocusEffect } from "expo-router";
import { Platform, AppState } from "react-native";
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
  const [reply, setReply] = useState("");
  const [lastIntent, setLastIntent] = useState("READY");
  const voiceLanguage = useSyncExternalStore(
    subscribeVoiceLanguage,
    getVoiceLanguage,
    getVoiceLanguage
  );
  const listening = useRef(false);
  const busy = useRef(false);

  useFocusEffect(useCallback(() => {
    const cancel = () => {
      if (!listening.current) return;
      listening.current = false;
      ExpoSpeechRecognitionModule.abort();
      setIsListening(false);
    };
    const sub = AppState.addEventListener("change", state => {
      if (state === "background") cancel();
    });
    return () => { sub.remove(); cancel(); };
  }, []));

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
    if (!cleanText || busy.current || listening.current) return null;
    busy.current = true;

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
      if (result.intent !== "CALL_CONTACT" || !result.ok) speak(result.message);
      return result;
    } finally {
      busy.current = false;
      setIsWorking(false);
    }
  }, [speak]);

  // Only the tab that armed the microphone may consume one final result.
  useSpeechRecognitionEvent("end", () => {
    listening.current = false;
    setIsListening(false);
  });
  useSpeechRecognitionEvent("error", event => {
    if (!listening.current) return;
    listening.current = false;
    setIsListening(false);
    setReply(event?.message || "Voice recognition में समस्या आई।");
  });
  useSpeechRecognitionEvent("result", event => {
    if (!listening.current || AppState.currentState !== "active") return;
    const text = event?.results?.[0]?.transcript?.trim();
    if (!text) return;
    setTranscript(text);
    if (event.isFinal) {
      listening.current = false;
      setIsListening(false);
      runTextCommand(text);
    }
  });

  const startListening = useCallback(async () => {
    try {
      if (Platform.OS !== "android") {
        setReply("इस first build में voice commands Android पर उपलब्ध हैं।");
        return;
      }
      if (busy.current || listening.current) return;
      listening.current = true;
      await Speech.stop();
      setTranscript("");
      setReply("");
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!listening.current) return;
      if (!permission.granted) {
        listening.current = false;
        setReply("Microphone permission नहीं मिली। Android Settings में अनुमति दो।");
        return;
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (!listening.current) return;
      setIsListening(true);
      ExpoSpeechRecognitionModule.start({
        lang: voiceLanguage,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false
      });
    } catch (error) {
      listening.current = false;
      setIsListening(false);
      setReply(error?.message || "Microphone शुरू नहीं हो पाया।");
    }
  }, [voiceLanguage]);

  const stopListening = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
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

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
import { isCloseWakeCommand, parseWakePhrase } from "../services/wakeWord";

export function useAssistant() {
  const [isListening, setIsListening] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [isWakeModeActive, setIsWakeModeActive] = useState(false);
  const [isWakeWordAwake, setIsWakeWordAwake] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("नमस्ते! मैं Mitra हूँ। बोलकर कोई command दो।");
  const [lastIntent, setLastIntent] = useState("READY");
  const voiceLanguage = useSyncExternalStore(
    subscribeVoiceLanguage,
    getVoiceLanguage,
    getVoiceLanguage
  );

  const finalHandled = useRef("");
  const wakeModeRef = useRef(false);
  const wakeReadyRef = useRef(false);
  const awakeRef = useRef(false);
  const workingRef = useRef(false);
  const speakingRef = useRef(false);
  const restartTimerRef = useRef(null);
  const wakeTimeoutRef = useRef(null);

  const startWakeRecognition = useCallback(async () => {
    if (!wakeModeRef.current || speakingRef.current || workingRef.current) return;
    finalHandled.current = "";
    await ExpoSpeechRecognitionModule.start({
      lang: voiceLanguage,
      interimResults: true,
      maxAlternatives: 1,
      continuous: true,
      requiresOnDeviceRecognition: false
    });
  }, [voiceLanguage]);

  const scheduleWakeRecognition = useCallback((delay = 450) => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = setTimeout(() => {
      if (wakeModeRef.current && !speakingRef.current && !workingRef.current) {
        startWakeRecognition().catch((error) => {
          setReply(error?.message || "Wake-word सुनना दोबारा शुरू नहीं हो पाया।");
        });
      }
    }, delay);
  }, [startWakeRecognition]);

  const speak = useCallback((text) => {
    Speech.stop();
    if (wakeModeRef.current) {
      speakingRef.current = true;
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        // The recognizer may already have ended.
      }
    }
    Speech.speak(text, {
      language: voiceLanguage,
      rate: 0.94,
      pitch: 1.0,
      onDone: () => {
        speakingRef.current = false;
        if (wakeModeRef.current) scheduleWakeRecognition();
      },
      onStopped: () => {
        speakingRef.current = false;
        if (wakeModeRef.current) scheduleWakeRecognition();
      },
      onError: () => {
        speakingRef.current = false;
        if (wakeModeRef.current) scheduleWakeRecognition();
      }
    });
  }, [scheduleWakeRecognition, voiceLanguage]);

  const runTextCommand = useCallback(async (text) => {
    const cleanText = String(text || "").trim();
    if (!cleanText || workingRef.current) return null;

    workingRef.current = true;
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
      workingRef.current = false;
      setIsWorking(false);
      if (wakeModeRef.current) {
        wakeReadyRef.current = false;
        awakeRef.current = false;
        setIsWakeWordAwake(false);
      }
    }
  }, [speak]);

  const stopWakeWordMode = useCallback(() => {
    wakeModeRef.current = false;
    wakeReadyRef.current = false;
    awakeRef.current = false;
    speakingRef.current = false;
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
    restartTimerRef.current = null;
    wakeTimeoutRef.current = null;
    Speech.stop();
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // Safe when no recognition session is active.
    }
    setIsWakeModeActive(false);
    setIsWakeWordAwake(false);
    setIsListening(false);
  }, []);

  const startWakeWordMode = useCallback(async () => {
    if (Platform.OS !== "android") {
      return { ok: false, message: "Wake phrase mode अभी Android पर ही उपलब्ध है।" };
    }
    if (Number(Platform.Version) < 33) {
      return { ok: false, message: "Continuous wake phrase mode के लिए Android 13 या नया version चाहिए।" };
    }

    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        return { ok: false, message: "Microphone permission नहीं मिली। Android Settings में अनुमति दो।" };
      }

      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
      wakeModeRef.current = true;
      wakeReadyRef.current = false;
      awakeRef.current = false;
      setIsWakeModeActive(true);
      setIsWakeWordAwake(false);
      setReply("Mitra चालू है। बोलो: Hey Mitra.");
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await startWakeRecognition();
      return { ok: true, message: "Mitra voice activation चालू है।" };
    } catch (error) {
      stopWakeWordMode();
      return {
        ok: false,
        message: error?.message || "Mitra का microphone listener शुरू नहीं हो पाया।"
      };
    }
  }, [startWakeRecognition, stopWakeWordMode]);

  useSpeechRecognitionEvent("start", () => setIsListening(true));
  useSpeechRecognitionEvent("end", () => {
    setIsListening(false);
    if (wakeModeRef.current && !speakingRef.current && !workingRef.current) {
      scheduleWakeRecognition(650);
    }
  });
  useSpeechRecognitionEvent("error", (event) => {
    setIsListening(false);
    const message = event?.message || "Voice recognition में समस्या आई।";
    setReply(message);
    if (wakeModeRef.current && !speakingRef.current && !workingRef.current) {
      scheduleWakeRecognition(900);
    }
  });
  useSpeechRecognitionEvent("result", (event) => {
    const first = event?.results?.[0];
    const spokenText = first?.transcript || "";
    if (spokenText) setTranscript(spokenText);
    if (event?.isFinal !== true || !spokenText || finalHandled.current === spokenText) return;
    finalHandled.current = spokenText;

    if (wakeModeRef.current) {
      const wake = parseWakePhrase(spokenText);
      if (wake.matched) {
        if (wake.command) {
          if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
          wakeReadyRef.current = false;
          awakeRef.current = true;
          setIsWakeWordAwake(true);
          if (isCloseWakeCommand(wake.command)) {
            awakeRef.current = false;
            setIsWakeWordAwake(false);
            setReply("ठीक है, Mitra orb बंद हो गया।");
            speak("ठीक है।");
            return;
          }
          runTextCommand(wake.command);
        } else {
          wakeReadyRef.current = true;
          awakeRef.current = true;
          setIsWakeWordAwake(true);
          setReply("जी, बताइए।");
          speak("जी, बताइए।");
          if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
          wakeTimeoutRef.current = setTimeout(() => {
            wakeReadyRef.current = false;
            awakeRef.current = false;
            setIsWakeWordAwake(false);
          }, 10000);
        }
        return;
      }

      if (wakeReadyRef.current) {
        wakeReadyRef.current = false;
        if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
        if (isCloseWakeCommand(spokenText)) {
          awakeRef.current = false;
          setIsWakeWordAwake(false);
          setReply("ठीक है, Mitra orb बंद हो गया।");
          speak("ठीक है।");
          return;
        }
        awakeRef.current = true;
        setIsWakeWordAwake(true);
        runTextCommand(spokenText);
      }
      return;
    }

    runTextCommand(spokenText);
  });

  const startListening = useCallback(async () => {
    try {
      if (Platform.OS !== "android") {
        setReply("इस build में voice commands Android पर उपलब्ध हैं।");
        return;
      }
      if (wakeModeRef.current) stopWakeWordMode();
      finalHandled.current = "";
      setTranscript("");
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setReply("Microphone permission नहीं मिली। Android Settings में अनुमति दो।");
        return;
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await ExpoSpeechRecognitionModule.start({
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
  }, [stopWakeWordMode, voiceLanguage]);

  const stopListening = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
    setIsListening(false);
  }, []);

  return {
    isListening,
    isWorking,
    isWakeModeActive,
    isWakeWordAwake,
    transcript,
    reply,
    lastIntent,
    voiceLanguage,
    startListening,
    stopListening,
    startWakeWordMode,
    stopWakeWordMode,
    runTextCommand
  };
}

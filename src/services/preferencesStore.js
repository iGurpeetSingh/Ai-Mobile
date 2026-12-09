import AsyncStorage from "@react-native-async-storage/async-storage";

const LANGUAGE_KEY = "mitra-ai:voice-language:v1";
const SUPPORTED_LANGUAGES = new Set(["hi-IN", "en-IN"]);
let currentLanguage = "hi-IN";
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getVoiceLanguage() {
  return currentLanguage;
}

export function subscribeVoiceLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function loadVoiceLanguage() {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (SUPPORTED_LANGUAGES.has(saved)) {
      currentLanguage = saved;
      notify();
    }
  } catch (error) {
    console.warn("Could not load voice language preference:", error);
  }
  return currentLanguage;
}

export async function setVoiceLanguage(language) {
  if (!SUPPORTED_LANGUAGES.has(language)) {
    throw new Error("Unsupported voice language.");
  }
  currentLanguage = language;
  notify();
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, language);
  } catch (error) {
    console.warn("Could not save voice language preference:", error);
  }
  return currentLanguage;
}

import AsyncStorage from "@react-native-async-storage/async-storage";

const HISTORY_KEY = "mitra-ai:activity:v1";

export async function getHistory() {
  try {
    const saved = await AsyncStorage.getItem(HISTORY_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.warn("Could not read local activity history:", error);
    return [];
  }
}

export async function addHistory(entry) {
  try {
    const current = await getHistory();
    const next = [entry, ...current].slice(0, 60);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch (error) {
    console.warn("Could not save local activity history:", error);
    return [];
  }
}

export async function clearHistory() {
  await AsyncStorage.removeItem(HISTORY_KEY);
}

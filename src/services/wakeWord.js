const WAKE_PHRASES = [
  "hey mitra",
  "hi mitra",
  "hello mitra",
  "हे मित्रा",
  "हे मित्र",
  "ए मित्रा",
  "हाय मित्रा",
  "मित्रा",
  "मित्रो",
  "मित्र",
  "mitra"
];

function normalizeSpeech(value) {
  return String(value || "")
    .toLocaleLowerCase("hi-IN")
    .replace(/[,.!?;:।]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseWakePhrase(value) {
  const normalized = normalizeSpeech(value);
  for (const phrase of WAKE_PHRASES) {
    if (normalized === phrase) return { matched: true, command: "" };
    if (normalized.startsWith(phrase + " ")) {
      return { matched: true, command: normalized.slice(phrase.length).trim() };
    }
  }
  return { matched: false, command: normalized };
}

export function isCloseWakeCommand(value) {
  const normalized = normalizeSpeech(value);
  const closeCommands = new Set([
    "बंद कर दो",
    "बंद करो",
    "बंद हो जाओ",
    "ऑफ कर दो",
    "ऑफ करो",
    "सो जाओ",
    "चुप हो जाओ",
    "off",
    "off kar do",
    "off karo",
    "band kar do",
    "band karo",
    "band ho jao",
    "close",
    "close the orb",
    "close ho jao",
    "hide",
    "hide yourself",
    "hide kar do",
    "go to sleep",
    "stop showing",
    "please close",
    "orb बंद कर दो"
  ]);
  return closeCommands.has(normalized);
}

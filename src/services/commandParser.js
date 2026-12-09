const clean = (value) =>
  String(value || "")
    .toLocaleLowerCase()
    .replace(/[.,!?।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const parseTime = (text) => {
  const match = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/i);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = (match[3] || "").toLowerCase();
  const saysMorning = /(subah|सुबह|morning|am)/i.test(text);
  const saysEvening = /(shaam|शाम|raat|रात|evening|night|pm)/i.test(text);

  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  if (meridiem === "pm" || (!meridiem && saysEvening && hour < 12)) hour = hour === 12 ? 12 : hour + 12;
  if (meridiem === "am" || (!meridiem && saysMorning && hour === 12)) hour = hour === 12 ? 0 : hour;
  return { hour, minute };
};

const extractContactEnglish = (text, verbs) => {
  const pattern = new RegExp("^(?:please\\s+)?(?:" + verbs + ")\\s+(?:to\\s+)?(.+?)(?:\\s+please)?$");
  const match = text.match(pattern);
  return match ? match[1].trim() : null;
};

export function parseCommand(input) {
  const text = clean(input);
  if (!text) return { type: "UNKNOWN", raw: input || "" };

  if (/(alarm|अलार्म|wake me|उठा दो|उठाना|जगा दो|जगाना)/i.test(text)) {
    const time = parseTime(text);
    if (!time) return { type: "NEED_TIME", raw: input };
    return {
      type: "SET_ALARM",
      payload: {
        ...time,
        label: "Mitra AI alarm",
        dayHint: /(kal|कल|tomorrow)/i.test(text) ? "tomorrow" : "next"
      },
      raw: input
    };
  }

  if (/(wifi|wi-fi|वाई ?फाई)/i.test(text)) {
    return { type: "OPEN_WIFI_SETTINGS", payload: {}, raw: input };
  }

  if (/(bluetooth|ब्लूटूथ)/i.test(text)) {
    return { type: "OPEN_BLUETOOTH_SETTINGS", payload: {}, raw: input };
  }

  const whatsappHindi = text.match(/^(.+?)\s+को\s+(?:whatsapp|व्हाट्सएप)\s+पर\s+(?:मैसेज|message)\s+भेजो\s+कि\s+(.+)$/i);
  const whatsappEnglish = text.match(/^(?:send\s+)?(?:a\s+)?whatsapp\s+(?:message\s+)?to\s+(.+?)\s+(?:saying|that)\s+(.+)$/i);
  if (whatsappHindi || whatsappEnglish) {
    const match = whatsappHindi || whatsappEnglish;
    return { type: "SEND_WHATSAPP", payload: { contactName: match[1].trim(), body: match[2].trim() }, raw: input };
  }

  const smsHindi = text.match(/^(.+?)\s+को\s+(?:sms|मैसेज|संदेश)\s+भेजो\s+कि\s+(.+)$/i);
  const smsEnglish = text.match(/^(?:send\s+)?(?:an?\s+)?(?:sms|text|message)\s+to\s+(.+?)\s+(?:saying|that)\s+(.+)$/i);
  if (smsHindi || smsEnglish) {
    const match = smsHindi || smsEnglish;
    return { type: "SEND_SMS", payload: { contactName: match[1].trim(), body: match[2].trim() }, raw: input };
  }

  const callHindi = text.match(/^(.+?)\s+को\s+(?:कॉल|फोन)\s*(?:करो|लगाओ|मिलाओ)?$/i);
  const callEnglish = extractContactEnglish(text, "call|phone|dial");
  if (callHindi || callEnglish) {
    return { type: "CALL_CONTACT", payload: { contactName: (callHindi ? callHindi[1] : callEnglish).trim() }, raw: input };
  }

  const appMap = [
    { patterns: ["youtube", "यूट्यूब"], packageName: "com.google.android.youtube", appName: "YouTube" },
    { patterns: ["whatsapp", "व्हाट्सएप"], packageName: "com.whatsapp", appName: "WhatsApp" },
    { patterns: ["chrome", "क्रोम"], packageName: "com.android.chrome", appName: "Chrome" },
    { patterns: ["maps", "google maps", "मैप"], packageName: "com.google.android.apps.maps", appName: "Google Maps" },
    { patterns: ["gmail", "जीमेल"], packageName: "com.google.android.gm", appName: "Gmail" }
  ];
  const app = appMap.find((item) => item.patterns.some((name) => text.includes(name)) && /(open|launch|खोल|चलाओ)/i.test(text));
  if (app) return { type: "OPEN_APP", payload: app, raw: input };

  if (/(help|मदद|क्या कर सकते)/i.test(text)) return { type: "HELP", payload: {}, raw: input };
  return { type: "UNKNOWN", raw: input };
}

export const supportedCommandExamples = [
  "कल सुबह 7 बजे अलार्म लगाओ",
  "Wi-Fi settings खोलो",
  "Bluetooth settings खोलो",
  "YouTube खोलो",
  "Call Rahul",
  "राहुल को कॉल करो",
  "राहुल को WhatsApp पर मैसेज भेजो कि मैं घर आ रहा हूं"
];

const clean = (value) =>
  String(value || "")
    .toLocaleLowerCase()
    .replace(/^(?:hey|hello|hi)?\\s*(?:guri|गुरी|गुरि)[, ]*/i, "")
    .replace(/[०-९]/g, (digit) => String("०१२३४५६७८९".indexOf(digit)))
    .replace(/[.,!?।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const hindiNumbers = {
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5,
  छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15,
  सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
  तीस: 30, चालीस: 40, पचास: 50, साठ: 60
};

const parseDurationSeconds = (text) => {
  const wordPattern = Object.keys(hindiNumbers).sort((a, b) => b.length - a.length).join("|");
  const match = text.match(new RegExp("(\\d{1,3}|" + wordPattern + ")\\s*(seconds?|secs?|सेकंड|मिनट|minutes?|mins?|घंटे|घंटा|hours?|hrs?)"));
  if (!match) return null;
  const amount = /^\d+$/.test(match[1]) ? Number(match[1]) : hindiNumbers[match[1]];
  const unit = match[2];
  const multiplier = /मिनट|minutes?|mins?/i.test(unit) ? 60 : /घंटे|घंटा|hours?|hrs?/i.test(unit) ? 3600 : 1;
  const seconds = amount * multiplier;
  return Number.isInteger(seconds) && seconds > 0 && seconds <= 86400 ? seconds : null;
};

const parseTime = (text) => {
  const numericMatch = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/i);
  let hour;
  let minute = 0;
  let meridiem = "";

  if (numericMatch) {
    hour = Number(numericMatch[1]);
    minute = Number(numericMatch[2] || 0);
    meridiem = (numericMatch[3] || "").toLowerCase();
  } else {
    const wordPattern = Object.keys(hindiNumbers).sort((a, b) => b.length - a.length).join("|");
    const wordMatch = text.match(new RegExp("(" + wordPattern + ")\\s*(?:बजे|baje)?"));
    if (!wordMatch) return null;
    hour = hindiNumbers[wordMatch[1]];
  }

  const saysMorning = /(subah|सुबह|morning|am)/i.test(text);
  const saysAfternoonOrEvening = /(dopahar|दोपहर|shaam|शाम|raat|रात|evening|afternoon|night|pm)/i.test(text);
  const saysMidnight = /(raat|रात|midnight)/i.test(text) && hour === 12;

  if (minute < 0 || minute > 59) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "pm") hour = hour === 12 ? 12 : hour + 12;
    if (meridiem === "am") hour = hour === 12 ? 0 : hour;
  } else if (hour < 0 || hour > 23) {
    return null;
  } else if (hour <= 12) {
    if (saysMidnight) hour = 0;
    else if (saysAfternoonOrEvening && hour < 12) hour += 12;
    else if (saysMorning && hour === 12) hour = 0;
  }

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

  if (/(timer|टाइमर|countdown)/i.test(text) || /\d+\s*(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|सेकंड|मिनट|घंटे|घंटा)/i.test(text)) {
    const seconds = parseDurationSeconds(text);
    if (!seconds) return { type: "NEED_TIMER_DURATION", raw: input };
    return { type: "SET_TIMER", payload: { seconds, label: "Guri timer" }, raw: input };
  }

  if (/(alarm|अलार्म|wake me|उठा दो|उठा देना|उठाना|जगा दो|जगा देना|जगाना|उठा लेना)/i.test(text)) {
    const time = parseTime(text);
    if (!time) return { type: "NEED_TIME", raw: input };
    return {
      type: "SET_ALARM",
      payload: {
        ...time,
        label: "Guri alarm",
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

  const callHindi = text.match(/^(.+?)\s+को\s+(?:कॉल|फोन)\s*(?:करो|करना|कर दो|लगाओ|मिलाओ)?$/i);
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
  const app = appMap.find((item) => item.patterns.some((name) => text.includes(name)) && /(open|launch|खोल|चलाओ|ओपन)/i.test(text));
  if (app) return { type: "OPEN_APP", payload: app, raw: input };

  if (/(help|मदद|क्या कर सकते)/i.test(text)) return { type: "HELP", payload: {}, raw: input };
  return { type: "UNKNOWN", raw: input };
}

export const supportedCommandExamples = [
  "कल सुबह 7 बजे अलार्म लगाओ",
  "10 मिनट का timer लगाओ",
  "Set a timer for 30 seconds",
  "Wi-Fi settings खोलो",
  "Bluetooth settings खोलो",
  "YouTube खोलो",
  "ओपन यूट्यूब",
  "Guri सुमित भाई को कॉल करो",
  "Call Rahul",
  "राहुल को कॉल करो",
  "राहुल को WhatsApp पर मैसेज भेजो कि मैं घर आ रहा हूं"
];

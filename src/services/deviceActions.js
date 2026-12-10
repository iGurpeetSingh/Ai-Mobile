import { Linking, Platform } from "react-native";
import * as Contacts from "expo-contacts/legacy";
import * as IntentLauncher from "expo-intent-launcher";

const APP_LABELS = {
  "com.google.android.youtube": "YouTube",
  "com.whatsapp": "WhatsApp",
  "com.android.chrome": "Chrome",
  "com.google.android.apps.maps": "Google Maps",
  "com.google.android.gm": "Gmail"
};

function requireAndroid() {
  if (Platform.OS !== "android") {
    throw new Error("यह action अभी Android पर उपलब्ध है।");
  }
}

function normalizePhone(value) {
  return String(value || "").replace(/[^+\d]/g, "");
}

async function findPhoneForContact(contactName) {
  const directNumber = normalizePhone(contactName);
  if (directNumber.length >= 7) return directNumber;

  const permission = await Contacts.requestPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Contact खोजने के लिए Contacts permission जरूरी है।");
  }

  const response = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.PhoneNumbers],
    pageSize: 1000
  });
  const query = String(contactName || "").toLocaleLowerCase().replace(/\\b(bhai|brother|जी|जीजी|भाई|भैया)\\b/gi, "").replace(/\\s+/g, " ").trim();
  const matches = (response.data || []).filter((contact) => {
    const fullName = [contact.name, contact.firstName, contact.middleName, contact.lastName]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    const normalizedName = fullName.replace(/\\b(bhai|brother|जी|जीजी|भाई|भैया)\\b/gi, "").replace(/\\s+/g, " ").trim();\n    return normalizedName.includes(query) || query.split(" ").filter(Boolean).every((part) => normalizedName.includes(part));
  });

  const contactsWithPhone = matches.filter((contact) =>
    Array.isArray(contact.phoneNumbers) && contact.phoneNumbers.some((phone) => phone.number)
  );

  if (contactsWithPhone.length === 0) {
    throw new Error('"' + contactName + '" नाम का नंबर Contacts में नहीं मिला।');
  }
  if (contactsWithPhone.length > 1) {
    throw new Error('"' + contactName + '" नाम के कई Contacts मिले। पूरा नाम बोलो।');
  }

  return normalizePhone(contactsWithPhone[0].phoneNumbers[0].number);
}

export async function setTimer({ seconds, label = "Guri timer" }) {
  requireAndroid();
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 86400) {
    throw new Error("Timer की अवधि 1 सेकंड से 24 घंटे के बीच होनी चाहिए।");
  }
  await IntentLauncher.startActivityAsync("android.intent.action.SET_TIMER", {
    extra: {
      "android.intent.extra.alarm.LENGTH": seconds,
      "android.intent.extra.alarm.MESSAGE": label,
      "android.intent.extra.alarm.SKIP_UI": true
    }
  });
  return { message: Math.round(seconds / 60) + " मिनट का timer Android Clock को भेज दिया है। Clock app में timer confirm कर लो।" };
}

export async function setAlarm({ hour, minute, label = "Guri alarm" }) {
  requireAndroid();
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new Error("अलार्म का समय सही नहीं है।");
  }

  await IntentLauncher.startActivityAsync("android.intent.action.SET_ALARM", {
    extra: {
      "android.intent.extra.alarm.HOUR": hour,
      "android.intent.extra.alarm.MINUTES": minute,
      "android.intent.extra.alarm.MESSAGE": label,
      "android.intent.extra.alarm.SKIP_UI": true
    }
  });

  const time = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  return {
    message: "Android Clock को " + time + " का alarm request भेज दिया है। Clock app में alarm दिखाई दे रहा है या नहीं, एक बार जाँच लो।"
  };
}

export async function openDialer(contactName) {
  const phone = await findPhoneForContact(contactName);
  const url = "tel:" + phone;
  const supported = await Linking.canOpenURL(url);
  if (!supported) throw new Error("इस फोन पर Dialer उपलब्ध नहीं है।");
  await Linking.openURL(url);
  return { message: contactName + " का नंबर Dialer में खोल दिया है। Call बटन तुम दबाओगे।" };
}

export async function openSmsComposer(contactName, body) {
  const phone = await findPhoneForContact(contactName);
  const separator = Platform.OS === "ios" ? "&" : "?";
  const url = "sms:" + phone + separator + "body=" + encodeURIComponent(body || "");
  await Linking.openURL(url);
  return { message: "SMS तैयार कर दिया है। Message भेजने के लिए SMS app में Send दबाओ।" };
}

export async function openWhatsAppChat(contactName, body) {
  const phone = await findPhoneForContact(contactName);
  const internationalDigits = phone.replace(/\D/g, "");
  if (!internationalDigits) throw new Error("Contact का valid phone number नहीं मिला।");
  const suffix = body ? "?text=" + encodeURIComponent(body) : "";
  await Linking.openURL("https://wa.me/" + internationalDigits + suffix);
  return { message: "WhatsApp chat खोलने की request भेज दी है। Message भेजना तुम्हारे नियंत्रण में रहेगा।" };
}

export async function openWifiSettings() {
  requireAndroid();
  await IntentLauncher.startActivityAsync("android.settings.WIFI_SETTINGS");
  return { message: "Wi-Fi settings खोल दी हैं। Android के नियमों के कारण app सीधे Wi-Fi ON/OFF नहीं करती।" };
}

export async function openBluetoothSettings() {
  requireAndroid();
  await IntentLauncher.startActivityAsync("android.settings.BLUETOOTH_SETTINGS");
  return { message: "Bluetooth settings खोल दी हैं। Bluetooth switch तुम Android settings में बदल सकते हो।" };
}

export async function openInstalledApp(packageName) {
  requireAndroid();
  if (!APP_LABELS[packageName]) throw new Error("यह app अभी supported app list में नहीं है।");
  await IntentLauncher.openApplication(packageName);
  return { message: APP_LABELS[packageName] + " खोलने की request भेज दी है।" };
}

export async function executeDeviceAction(intent) {
  const payload = intent.payload || {};
  switch (intent.type) {
    case "SET_ALARM":
      return setAlarm(payload);
    case "SET_TIMER":
      return setTimer(payload);
    case "NEED_TIMER_DURATION":
      throw new Error("कितने समय का timer लगाना है? उदाहरण: 10 मिनट का timer लगाओ।");
    case "CALL_CONTACT":
      return openDialer(payload.contactName);
    case "SEND_SMS":
      return openSmsComposer(payload.contactName, payload.body);
    case "SEND_WHATSAPP":
      return openWhatsAppChat(payload.contactName, payload.body);
    case "OPEN_WIFI_SETTINGS":
      return openWifiSettings();
    case "OPEN_BLUETOOTH_SETTINGS":
      return openBluetoothSettings();
    case "OPEN_APP":
      return openInstalledApp(payload.packageName);
    case "HELP":
      return { message: "मैं alarm, timer, contact call, SMS draft, WhatsApp chat, Wi-Fi/Bluetooth settings और YouTube/Chrome/Gmail/Maps खोल सकता हूँ।" };
    default:
      throw new Error("यह command अभी local tools में उपलब्ध नहीं है।");
  }
}

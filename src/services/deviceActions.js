import { callTargets, phoneNumber } from "./callTargets";
import { reviewCall } from "./callFlow";
import { Linking, Platform, PermissionsAndroid, AppState } from "react-native";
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
  const query = String(contactName || "").toLocaleLowerCase().trim();
  const matches = (response.data || []).filter((contact) => {
    const fullName = [contact.name, contact.firstName, contact.middleName, contact.lastName]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    return fullName.includes(query);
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

export async function setAlarm({ hour, minute, label = "Mitra AI alarm" }) {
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

let placingCall = false;

async function callContact(query) {
  requireAndroid();
  if (placingCall) throw new Error("एक कॉल पहले से चल रही है।");
  placingCall = true;
  try {
    let contacts = [];
    if (!phoneNumber(query)) {
      if (!/\p{L}/u.test(query)) throw new Error("सही नाम या 7 से 15 अंकों का नंबर बोलें।");
      const permission = await Contacts.requestPermissionsAsync();
      if (!permission.granted) throw new Error("नाम खोजने के लिए Contacts की अनुमति दें या पूरा नंबर बोलें।");
      const result = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers] });
      contacts = result.data;
    }
    const targets = callTargets(query, contacts);
    if (!targets.length) throw new Error("नंबर नहीं मिला। पूरा नाम या नंबर बोलें।");
    const permission = PermissionsAndroid.PERMISSIONS.CALL_PHONE;
    const direct = await PermissionsAndroid.check(permission) ||
      (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
    if (AppState.currentState !== "active") throw new Error("कॉल रोक दी गई।");
    const selected = await reviewCall(targets, direct);
    if (!selected || AppState.currentState !== "active") throw new Error("कॉल रद्द कर दी गई।");
    const data = "tel:" + selected.phone;
    if (direct) {
      try {
        await IntentLauncher.startActivityAsync("android.intent.action.CALL", { data });
        return { message: "कॉल की रिक्वेस्ट फ़ोन को भेज दी गई।" };
      } catch {
        // Never retry a direct call. Allow manual dialing if Android refuses it.
      }
    }
    await Linking.openURL(data);
    return { message: "डायलर में नंबर खोल दिया है। कॉल बटन दबाएँ।" };
  } finally {
    placingCall = false;
  }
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
    case "CALL_CONTACT":
      return callContact(payload.contactName);
    case "NEED_CONTACT":
      throw new Error("किसे कॉल करना है? नाम या पूरा नंबर बोलें।");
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
      return { message: "मैं अभी alarm, contact call, SMS draft, WhatsApp chat, Wi-Fi/Bluetooth settings और YouTube/Chrome/Gmail/Maps खोल सकता हूँ।" };
    default:
      throw new Error("यह command अभी local tools में उपलब्ध नहीं है।");
  }
}

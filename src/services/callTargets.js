const digits = value => String(value ?? "").replace(/[०-९]/g, d => "०१२३४५६७८९".indexOf(d));
const nameKey = value => digits(value).normalize("NFC").toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

export function phoneNumber(value) {
  const number = digits(value).replace(/[\s().-]/g, "");
  return /^\+?[0-9]{7,15}$/.test(number) ? number : null;
}

// Conservative Hindi-to-Latin candidates. Only identical names can auto-dial.
const sounds = {
  क:"k", ख:"kh", ग:"g", घ:"gh", च:"ch", छ:"chh", ज:"j", झ:"jh", ट:"t", ठ:"th",
  ड:"d", ढ:"dh", त:"t", थ:"th", द:"d", ध:"dh", न:"n", ण:"n", प:"p", फ:"ph",
  ब:"b", भ:"bh", म:"m", य:"y", र:"r", ल:"l", व:"v", स:"s", श:"sh", ष:"sh", ह:"h",
  अ:"a", आ:"a", इ:"i", ई:"i", उ:"u", ऊ:"u", ए:"e", ओ:"o", "ा":"a", "ि":"i",
  "ी":"i", "ु":"u", "ू":"u", "े":"e", "ो":"o", "ै":"ai", "ौ":"au", "ं":"n", "्":"", "़":""
};
function roman(key) {
  return key.replace(/([क-ह])(?=[क-ह])/g, "$1a")
    .replace(/[\u0900-\u097f]/g, ch => sounds[ch] ?? ch)
    .replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u");
}

export function callTargets(query, contacts = []) {
  const direct = phoneNumber(query);
  if (direct) return [{ phone: direct, name: "Phone number", exact: true }];
  const key = nameKey(query);
  if (!key || !/\p{L}/u.test(key) || /[*#;,]/.test(query)) return [];
  const matches = new Map();
  const alias = value => roman(value.replace(/ (भाई|bhai|जी|ji)$/, ""));
  const spoken = alias(key);
  for (const contact of contacts) {
    const name = contact.name || [contact.firstName, contact.middleName, contact.lastName].filter(Boolean).join(" ");
    const saved = nameKey(name);
    const exact = saved === key;
    const candidate = alias(saved);
    if (!exact && candidate !== spoken && !candidate.startsWith(spoken + " ")) continue;
    for (const entry of contact.phoneNumbers || []) {
      const phone = phoneNumber(entry.number);
      if (phone && !matches.get(phone)?.exact) matches.set(phone, { name, phone, exact });
    }
  }
  return [...matches.values()].sort((a, b) => Number(b.exact) - Number(a.exact));
}

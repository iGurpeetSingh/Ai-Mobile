const HONORIFICS = new Set([
  "bhai", "bro", "brother", "bhaiya", "bhैया", "भाई", "भैया", "जी", "जीजी",
  "sir", "madam", "mr", "mrs", "श्री", "श्रीमती"
]);

const DEVANAGARI = {
  अ:"a", आ:"aa", इ:"i", ई:"i", उ:"u", ऊ:"u", ऋ:"ri", ए:"e", ऐ:"ai", ओ:"o", औ:"au",
  क:"k", ख:"kh", ग:"g", घ:"gh", ङ:"n", च:"ch", छ:"chh", ज:"j", झ:"jh", ञ:"n",
  ट:"t", ठ:"th", ड:"d", ढ:"dh", ण:"n", त:"t", थ:"th", द:"d", ध:"dh", न:"n",
  प:"p", फ:"ph", ब:"b", भ:"bh", म:"m", य:"y", र:"r", ल:"l", व:"v",
  श:"sh", ष:"sh", स:"s", ह:"h", क्ष:"ksh", त्र:"tr", ज्ञ:"gy"
};
const MATRAS = { "ा":"a", "ि":"i", "ी":"i", "ु":"u", "ू":"u", "ृ":"ri", "े":"e", "ै":"ai", "ो":"o", "ौ":"au", "ं":"n", "ः":"h", "ँ":"n" };

function transliterateDevanagari(value) {
  const chars = Array.from(value);
  let output = "";
  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];
    if (char === "्") continue;
    if (DEVANAGARI[char]) {
      output += DEVANAGARI[char];
      const next = chars[i + 1];
      if (MATRAS[next]) {
        output += MATRAS[next];
        i += 1;
      } else if (next === "्") {
        i += 1;
      } else if (!next || !DEVANAGARI[next]) {
        output += "a";
      } else {
        output += "a";
      }
    } else if (MATRAS[char]) {
      output += MATRAS[char];
    } else {
      output += char;
    }
  }
  return output.replace(/a$/i, "");
}

export function normalizeContactName(value) {
  const cleaned = String(value || "")
    .normalize("NFKD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[\\p{Extended_Pictographic}\\p{Emoji_Presentation}]/gu, " ")
    .replace(/[^\\p{L}\\p{N}\\s]/gu, " ")
    .toLocaleLowerCase()
    .replace(/\\s+/g, " ")
    .trim();
  const withoutHonorifics = cleaned.split(" ").filter((part) => part && !HONORIFICS.has(part)).join(" ");
  return transliterateDevanagari(withoutHonorifics)
    .replace(/[^a-z0-9\\s]/g, " ")
    .replace(/\\s+/g, " ")
    .trim();
}

export function scoreContactName(query, contactName) {
  const normalizedQuery = normalizeContactName(query);
  const normalizedContact = normalizeContactName(contactName);
  if (!normalizedQuery || !normalizedContact) return 0;
  if (normalizedQuery === normalizedContact) return 100;
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const contactTokens = normalizedContact.split(" ").filter(Boolean);
  const allTokensMatch = queryTokens.every((token) =>
    contactTokens.some((candidate) => candidate === token || candidate.startsWith(token) || token.startsWith(candidate))
  );
  if (allTokensMatch) return 90;
  if (normalizedContact.includes(normalizedQuery)) return 80;
  return 0;
}

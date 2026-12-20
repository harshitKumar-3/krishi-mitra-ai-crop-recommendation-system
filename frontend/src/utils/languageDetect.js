export function countDevanagariAndLatin(text) {
  if (!text || typeof text !== "string") {
    return { devanagari: 0, latin: 0 };
  }
  const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return { devanagari, latin };
}

export function detectTextLanguage(text) {
  const { devanagari, latin } = countDevanagariAndLatin(text);
  if (devanagari === 0 && latin === 0) return "en";
  if (devanagari >= 2 && latin === 0) return "hi";
  if (devanagari >= 3 && devanagari >= latin * 0.4) return "hi";
  return "en";
}

export function satisfiesTargetLanguage(text, targetLang) {
  if (!text || typeof text !== "string" || !text.trim()) return true;
  const { devanagari, latin } = countDevanagariAndLatin(text);
  if (devanagari === 0 && latin === 0) return true;
  if (targetLang === "hi") {
    return (
      devanagari >= 2 &&
      (latin === 0 || (devanagari >= 3 && devanagari >= latin * 0.4))
    );
  }
  return devanagari <= 2;
}

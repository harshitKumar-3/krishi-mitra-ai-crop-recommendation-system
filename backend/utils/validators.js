function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeLanguage(lang) {
  return cleanString(lang).toLowerCase() === "en" ? "en" : "hi";
}

function isValidPhone(phone) {
  const cleaned = cleanString(phone);
  if (!cleaned || cleaned.length > 25) return false;
  const digits = cleaned.replace(/[\s\-()]/g, "");
  return /^\+?\d{7,15}$/.test(digits);
}

function isValidEmail(email) {
  const cleaned = cleanString(email);
  if (!cleaned || cleaned.length > 150) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
}

function validateAdvisoryPayload(body = {}) {
  const name = cleanString(body.name);
  const phone = cleanString(body.phone);
  const landSize = Number(body.landSize);
  const soilType = cleanString(body.soilType);
  const irrigationSource = cleanString(body.irrigationSource);

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (!isValidPhone(phone)) {
    return { error: "Please provide a valid phone number (7 to 15 digits)." };
  }
  if (!Number.isFinite(landSize) || landSize <= 0 || landSize > 100000) {
    return { error: "Land size must be a positive number." };
  }
  if (!["sandy", "clay", "loamy"].includes(soilType)) {
    return { error: "Please select a valid soil type." };
  }
  if (!["canal", "tubeWell", "rainfed"].includes(irrigationSource)) {
    return { error: "Please select a valid irrigation source." };
  }

  const previousCrops = Array.isArray(body.previousCrops)
    ? body.previousCrops
        .map(cleanString)
        .filter((c) => c.length > 0 && c.length <= 50)
        .slice(0, 20)
    : [];

  const inputsUsed = Array.isArray(body.inputsUsed)
    ? body.inputsUsed
        .map(cleanString)
        .filter((i) => i.length > 0 && i.length <= 80)
        .slice(0, 10)
    : [];

  return {
    data: {
      name,
      phone,
      landSize,
      soilType,
      irrigationSource,
      previousCrops,
      inputsUsed,
      language: normalizeLanguage(body.lang),
    },
  };
}

function validateContactPayload(body = {}) {
  const name = cleanString(body.name);
  const email = cleanString(body.email);
  const phone = cleanString(body.phone);
  const message = cleanString(body.message);

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (!isValidEmail(email)) {
    return { error: "Please provide a valid email address." };
  }
  if (phone && !isValidPhone(phone)) {
    return { error: "Please provide a valid phone number." };
  }
  if (message.length < 5 || message.length > 2000) {
    return { error: "Message must be between 5 and 2000 characters." };
  }

  return {
    data: {
      name,
      email,
      phone: phone || null,
      message,
    },
  };
}

function validateSmsPayload(body = {}) {
  const phone = cleanString(body.phone);
  const location = cleanString(body.location);
  const question = cleanString(body.question);

  if (!isValidPhone(phone)) {
    return { error: "Please provide a valid phone number (7 to 15 digits)." };
  }
  if (location.length < 2 || location.length > 200) {
    return { error: "Location must be between 2 and 200 characters." };
  }
  if (question.length < 3 || question.length > 1000) {
    return { error: "Question must be between 3 and 1000 characters." };
  }

  return {
    data: {
      phone,
      location,
      question,
      language: normalizeLanguage(body.lang),
    },
  };
}

function validateTranslatePayload(body = {}) {
  const rawLang = cleanString(body.targetLang || body.lang).toLowerCase();
  if (!rawLang || !["hi", "hindi", "en", "english"].includes(rawLang)) {
    return { error: "targetLang must be either 'hi' or 'en'." };
  }
  const targetLang = normalizeLanguage(rawLang);
  if (!Array.isArray(body.texts) || body.texts.length === 0 || body.texts.length > 25) {
    return { error: "texts must be an array of 1 to 25 strings." };
  }

  const texts = body.texts.map((item) => cleanString(item));
  if (texts.some((t) => t.length === 0 || t.length > 4000)) {
    return { error: "Each text item must be between 1 and 4000 characters." };
  }

  return {
    data: {
      texts,
      targetLang,
    },
  };
}

module.exports = {
  normalizeLanguage,
  validateAdvisoryPayload,
  validateContactPayload,
  validateSmsPayload,
  validateTranslatePayload,
};

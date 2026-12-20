const {
  parsePhoneNumberFromString,
  getCountryCallingCode,
  isSupportedCountry,
} = require("libphonenumber-js");

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeLanguage(lang) {
  return cleanString(lang).toLowerCase() === "en" ? "en" : "hi";
}

function isAllowedPhoneCharacters(value) {
  return /^\+?[\d\s\-()]+$/.test(value) && value.indexOf("+", 1) === -1;
}

function validateAndNormalizePhone(rawPhone, rawCountry) {
  const cleaned = cleanString(rawPhone);
  const explicitCountry = cleanString(rawCountry).toUpperCase();

  if (!cleaned || cleaned.length > 25 || !isAllowedPhoneCharacters(cleaned)) {
    const isIndiaTarget = !explicitCountry || explicitCountry === "IN";
    return {
      isValid: false,
      error: isIndiaTarget
        ? "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
        : "Enter a valid phone number for the selected country.",
    };
  }

  const compact = cleaned.replace(/[\s\-()]/g, "");

  if (explicitCountry && !isSupportedCountry(explicitCountry)) {
    return {
      isValid: false,
      error: "Please select a valid country code.",
    };
  }

  let targetCountry = explicitCountry;
  if (!targetCountry) {
    if (compact.startsWith("+")) {
      const autoParsed = parsePhoneNumberFromString(compact);
      if (!autoParsed || !autoParsed.country) {
        return {
          isValid: false,
          error: "Enter a valid phone number for the selected country.",
        };
      }
      targetCountry = autoParsed.country;
    } else {
      targetCountry = "IN";
    }
  }

  if (targetCountry === "IN") {
    let nationalTen = null;
    if (compact.startsWith("+")) {
      if (compact.startsWith("+91") && /^\d{10}$/.test(compact.slice(3))) {
        nationalTen = compact.slice(3);
      }
    } else if (/^\d{10}$/.test(compact)) {
      nationalTen = compact;
    }

    if (!nationalTen || !/^[6-9]\d{9}$/.test(nationalTen)) {
      return {
        isValid: false,
        error: "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
      };
    }

    const e164 = `+91${nationalTen}`;
    const parsed = parsePhoneNumberFromString(e164, "IN");
    if (!parsed || !parsed.isValid() || parsed.country !== "IN") {
      return {
        isValid: false,
        error: "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
      };
    }

    return {
      isValid: true,
      normalized: parsed.number,
      country: "IN",
    };
  }

  const expectedCallingCode = getCountryCallingCode(targetCountry);
  if (compact.startsWith("00")) {
    return {
      isValid: false,
      error: "Enter a valid phone number for the selected country.",
    };
  }

  const parsed = parsePhoneNumberFromString(compact, targetCountry);
  if (
    !parsed ||
    !parsed.isValid() ||
    parsed.countryCallingCode !== expectedCallingCode
  ) {
    return {
      isValid: false,
      error: "Enter a valid phone number for the selected country.",
    };
  }

  return {
    isValid: true,
    normalized: parsed.number,
    country: parsed.country || targetCountry,
  };
}

function isValidEmail(email) {
  const cleaned = cleanString(email);
  if (!cleaned || cleaned.length > 150) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
}

function validateAdvisoryPayload(body = {}) {
  const name = cleanString(body.name);
  const phoneCheck = validateAndNormalizePhone(body.phone, body.phoneCountry);
  const landSize = Number(body.landSize);
  const soilType = cleanString(body.soilType);
  const irrigationSource = cleanString(body.irrigationSource);

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (!phoneCheck.isValid) {
    return { error: phoneCheck.error };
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
      phone: phoneCheck.normalized,
      phoneCountry: phoneCheck.country,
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
  const phoneRaw = cleanString(body.phone);
  const message = cleanString(body.message);

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (!isValidEmail(email)) {
    return { error: "Please provide a valid email address." };
  }
  let normalizedPhone = null;
  let phoneCountry = null;
  if (phoneRaw) {
    const phoneCheck = validateAndNormalizePhone(phoneRaw, body.phoneCountry);
    if (!phoneCheck.isValid) {
      return { error: phoneCheck.error };
    }
    normalizedPhone = phoneCheck.normalized;
    phoneCountry = phoneCheck.country;
  }
  if (message.length < 5 || message.length > 2000) {
    return { error: "Message must be between 5 and 2000 characters." };
  }

  return {
    data: {
      name,
      email,
      phone: normalizedPhone,
      phoneCountry,
      message,
    },
  };
}

function validateSmsPayload(body = {}) {
  const phoneCheck = validateAndNormalizePhone(body.phone, body.phoneCountry);
  const location = cleanString(body.location);
  const question = cleanString(body.question);

  if (!phoneCheck.isValid) {
    return { error: phoneCheck.error };
  }
  if (location.length < 2 || location.length > 200) {
    return { error: "Location must be between 2 and 200 characters." };
  }
  if (question.length < 3 || question.length > 1000) {
    return { error: "Question must be between 3 and 1000 characters." };
  }

  return {
    data: {
      phone: phoneCheck.normalized,
      phoneCountry: phoneCheck.country,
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
  validateAndNormalizePhone,
  validateAdvisoryPayload,
  validateContactPayload,
  validateSmsPayload,
  validateTranslatePayload,
};

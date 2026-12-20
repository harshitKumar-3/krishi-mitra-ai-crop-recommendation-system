import {
  parsePhoneNumberFromString,
  getCountryCallingCode,
  isSupportedCountry,
} from "libphonenumber-js";

export const PHONE_COUNTRIES = [
  { code: "IN", dialCode: "+91", en: "India", hi: "भारत", placeholder: "9876543210" },
  { code: "US", dialCode: "+1", en: "United States", hi: "अमेरिका (US)", placeholder: "2024561111" },
  { code: "GB", dialCode: "+44", en: "United Kingdom", hi: "ब्रिटेन (UK)", placeholder: "7911123456" },
  { code: "CA", dialCode: "+1", en: "Canada", hi: "कनाडा", placeholder: "4165550199" },
  { code: "AU", dialCode: "+61", en: "Australia", hi: "ऑस्ट्रेलिया", placeholder: "412345678" },
  { code: "AE", dialCode: "+971", en: "UAE", hi: "यूएई (UAE)", placeholder: "501234567" },
  { code: "SG", dialCode: "+65", en: "Singapore", hi: "सिंगापुर", placeholder: "81234567" },
  { code: "NP", dialCode: "+977", en: "Nepal", hi: "नेपाल", placeholder: "9841234567" },
  { code: "BD", dialCode: "+880", en: "Bangladesh", hi: "बांग्लादेश", placeholder: "1712345678" },
];

export function getPhoneErrorMessage(code, isHindi) {
  if (code === "REQUIRED") {
    return isHindi
      ? "कृपया फ़ोन नंबर दर्ज करें।"
      : "Please enter a phone number.";
  }
  if (code === "IN_INVALID") {
    return isHindi
      ? "6, 7, 8 या 9 से शुरू होने वाला सही 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।"
      : "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.";
  }
  return isHindi
    ? "चुने गए देश के लिए सही फ़ोन नंबर दर्ज करें।"
    : "Enter a valid phone number for the selected country.";
}

export function validatePhoneInput(rawPhone, countryCode = "IN", { required = true } = {}) {
  const cleaned = typeof rawPhone === "string" ? rawPhone.trim() : "";
  const country = isSupportedCountry(countryCode) ? countryCode : "IN";

  if (!cleaned) {
    if (!required) {
      return { isValid: true, normalized: "", country, errorCode: null };
    }
    return { isValid: false, normalized: "", country, errorCode: "REQUIRED" };
  }

  if (
    cleaned.length > 25 ||
    !/^\+?[\d\s\-()]+$/.test(cleaned) ||
    cleaned.indexOf("+", 1) !== -1
  ) {
    return {
      isValid: false,
      normalized: "",
      country,
      errorCode: country === "IN" ? "IN_INVALID" : "INTL_INVALID",
    };
  }

  const compact = cleaned.replace(/[\s\-()]/g, "");

  if (country === "IN") {
    let nationalTen = null;
    if (compact.startsWith("+")) {
      if (compact.startsWith("+91") && /^\d{10}$/.test(compact.slice(3))) {
        nationalTen = compact.slice(3);
      }
    } else if (/^\d{10}$/.test(compact)) {
      nationalTen = compact;
    }

    if (!nationalTen || !/^[6-9]\d{9}$/.test(nationalTen)) {
      return { isValid: false, normalized: "", country, errorCode: "IN_INVALID" };
    }

    const e164 = `+91${nationalTen}`;
    const parsed = parsePhoneNumberFromString(e164, "IN");
    if (!parsed || !parsed.isValid() || parsed.country !== "IN") {
      return { isValid: false, normalized: "", country, errorCode: "IN_INVALID" };
    }

    return {
      isValid: true,
      normalized: parsed.number,
      country: "IN",
      errorCode: null,
    };
  }

  if (compact.startsWith("00")) {
    return { isValid: false, normalized: "", country, errorCode: "INTL_INVALID" };
  }

  const expectedCallingCode = getCountryCallingCode(country);
  const parsed = parsePhoneNumberFromString(compact, country);
  if (
    !parsed ||
    !parsed.isValid() ||
    parsed.countryCallingCode !== expectedCallingCode
  ) {
    return { isValid: false, normalized: "", country, errorCode: "INTL_INVALID" };
  }

  return {
    isValid: true,
    normalized: parsed.number,
    country: parsed.country || country,
    errorCode: null,
  };
}

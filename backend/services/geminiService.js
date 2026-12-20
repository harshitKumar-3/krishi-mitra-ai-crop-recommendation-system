const { GoogleGenerativeAI } = require("@google/generative-ai");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

const MODEL_NAME = "gemini-3.5-flash-lite";
const translationCache = new Map();
const MAX_TRANSLATION_CACHE = 500;

function setCachedTranslation(key, value) {
  if (translationCache.size >= MAX_TRANSLATION_CACHE) {
    const firstKey = translationCache.keys().next().value;
    translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

function getSystemInstruction(lang) {
  if (lang === "en") {
    return "You are an expert Indian agricultural advisor. Always write your entire response in simple, clear English for Indian farmers, regardless of the language of the user's question or data.";
  }
  return "आप एक अनुभवी भारतीय कृषि विशेषज्ञ हैं। उपयोगकर्ता चाहे अंग्रेज़ी, हिंग्लिश या हिंदी किसी भी भाषा में सवाल पूछे, आपको अपना पूरा उत्तर केवल सरल, सहज और गाँव के किसानों के समझने योग्य हिंदी (देवनागरी लिपि) में ही देना है। उत्तर में अंग्रेज़ी वाक्य बिल्कुल न लिखें (केवल जरूरी खाद कोड जैसे NPK या किस्म का नाम लिख सकते हैं)।";
}

function getModelForLanguage(lang) {
  if (!genAI) return null;
  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    systemInstruction: getSystemInstruction(lang),
  });
}

function getTranslatorModel(targetLang) {
  if (!genAI) return null;
  const instruction =
    targetLang === "hi"
      ? "You are a strict literal translator from English to simple Indian Hindi (Devanagari script only). NEVER answer questions, NEVER add greetings, explanations, or extra sentences. If the input is a short question like 'which crop is useful', output ONLY its translated question like 'कौन सी फसल उपयोगी है?'. Preserve existing bullet points and **bold** formatting without adding new sections."
      : "You are a strict literal translator from Hindi to simple, natural English. NEVER answer questions, NEVER add greetings, explanations, or extra sentences. If the input is a short question, output ONLY the translated question. Preserve existing bullet points and **bold** formatting without adding new sections.";
  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    systemInstruction: instruction,
  });
}

async function generateWithRetry(model, prompt, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await model.generateContent(prompt);
    } catch (err) {
      lastError = err;
      const msg = err?.message || "";
      const isTransient = msg.includes("503") || msg.includes("429") || msg.includes("high demand");
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
  throw lastError;
}

function countScriptChars(text = "") {
  const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return { devanagari, latin };
}

function isHindiDevanagari(text = "") {
  const { devanagari, latin } = countScriptChars(text);
  if (devanagari === 0) return false;
  if (latin === 0) return devanagari >= 2;
  return devanagari >= 3 && devanagari >= latin * 0.4;
}

function detectTextLanguage(text = "") {
  return isHindiDevanagari(text) ? "hi" : "en";
}

function isTargetLanguageSatisfied(text = "", targetLang = "hi") {
  const { devanagari } = countScriptChars(text);
  if (targetLang === "hi") {
    return isHindiDevanagari(text);
  }
  return devanagari <= 2;
}

function extractJsonText(raw = "") {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  return match ? match[0] : cleaned;
}

function collectRecommendationText(parsed) {
  const parts = [];
  if (parsed?.location) {
    parts.push(
      parsed.location.detected_location,
      parsed.location.weather_summary,
      parsed.location.soil_summary
    );
  }
  const crops =
    parsed?.ai_crop_recommendations?.recommended_crops ||
    parsed?.recommended_crops ||
    [];
  for (const c of crops) {
    parts.push(
      c?.name,
      c?.reason,
      c?.explanation,
      c?.["sustainability note"] ?? c?.sustainability_note
    );
  }
  return parts.filter(Boolean).join(" ");
}

async function ensureTextLanguage(text, targetLang, { translateOnly = false } = {}) {
  if (isTargetLanguageSatisfied(text, targetLang)) {
    return {
      text,
      responseLanguage: targetLang,
      languageMismatch: false,
    };
  }
  const initialLang = detectTextLanguage(text);

  // Automatic single rewrite pass if Gemini drifted from targetLang
  try {
    const model = translateOnly
      ? getTranslatorModel(targetLang)
      : getModelForLanguage(targetLang);
    if (model) {
      const rewritePrompt = translateOnly
        ? targetLang === "hi"
          ? `नीचे दिए गए पाठ का केवल सटीक हिंदी अनुवाद करें (देवनागरी लिपि में)। यदि यह प्रश्न है तो केवल प्रश्न का अनुवाद करें, उसका उत्तर न दें:\n\n${text}`
          : `Translate ONLY the following text literally into simple English. If it is a question, translate ONLY the question—do not answer it:\n\n${text}`
        : targetLang === "hi"
          ? `नीचे दिए गए कृषि पाठ को पूरी तरह सरल, बोलचाल की हिंदी (देवनागरी लिपि) में लिखें। यदि कोई मार्कडाउन बोल्ड (**...**) या बुलेट बिंदु हैं तो उन्हें बनाए रखें, लेकिन कोई भी अंग्रेज़ी वाक्य न रखें:\n\n${text}`
          : `Translate and rewrite the following agricultural text completely into simple, clear English for Indian farmers. Preserve bullet points and **bold** formatting if present, and do not keep Hindi/Devanagari words:\n\n${text}`;
      const retryResult = await generateWithRetry(model, rewritePrompt);
      const rewritten = retryResult?.response?.text()?.trim();
      if (rewritten) {
        const satisfied = isTargetLanguageSatisfied(rewritten, targetLang);
        const finalLang = satisfied ? targetLang : detectTextLanguage(rewritten);
        return {
          text: rewritten,
          responseLanguage: finalLang,
          languageMismatch: finalLang !== targetLang,
        };
      }
    }
  } catch (err) {
    console.error("Language rewrite fallback error:", err.message);
  }

  return {
    text,
    responseLanguage: initialLang,
    languageMismatch: initialLang !== targetLang,
  };
}

async function ensureRecommendationJsonLanguage(parsed, targetLang) {
  const sampleText = collectRecommendationText(parsed);
  const initialLang = detectTextLanguage(sampleText);

  if (initialLang === targetLang) {
    return {
      parsed,
      responseLanguage: targetLang,
      languageMismatch: false,
    };
  }

  try {
    const model = getModelForLanguage(targetLang);
    if (model) {
      const translatePrompt =
        targetLang === "hi"
          ? `नीचे दिए गए JSON की सभी अंग्रेज़ी keys (जैसे location, detected_location, weather_summary, soil_summary, ai_crop_recommendations, recommended_crops, name, reason, estimate time, water requirements, explanation, fertilizer requirement, pesticides requirement, expected yield range, sustainability note) बिल्कुल वैसी ही रखें, लेकिन सभी string values का अनुवाद सरल, गाँव के किसानों के समझने योग्य हिंदी (देवनागरी लिपि) में करें। केवल वैध JSON भेजें:\n\n${JSON.stringify(parsed)}`
          : `Keep all JSON keys exactly as they are, and translate all string values into simple, clear English for Indian farmers. Output ONLY valid JSON:\n\n${JSON.stringify(parsed)}`;

      const retryResult = await generateWithRetry(model, translatePrompt);
      const jsonText = extractJsonText(retryResult?.response?.text() || "");
      const reparsed = JSON.parse(jsonText);
      const finalLang = detectTextLanguage(collectRecommendationText(reparsed));
      return {
        parsed: reparsed,
        responseLanguage: finalLang,
        languageMismatch: finalLang !== targetLang,
      };
    }
  } catch (err) {
    console.error("Recommendation JSON language rewrite error:", err.message);
  }

  return {
    parsed,
    responseLanguage: initialLang,
    languageMismatch: initialLang !== targetLang,
  };
}

function getLanguageRule(lang, isJson = false) {
  if (lang === "en") {
    return isJson
      ? "Write all JSON string values in simple, easy-to-understand English for Indian farmers. Keep JSON property keys exact."
      : "Write the entire response in simple, easy-to-understand English for Indian farmers.";
  }
  return isJson
    ? "अति महत्वपूर्ण: सभी JSON values सरल, बोलचाल की हिंदी (देवनागरी लिपि) में लिखें ताकि गाँव का किसान आसानी से समझ सके। केवल JSON property keys अंग्रेज़ी में रखें।"
    : "अति महत्वपूर्ण: पूरा उत्तर केवल सरल, बोलचाल की हिंदी (देवनागरी लिपि) में लिखें। अंग्रेज़ी वाक्यों का उपयोग न करें।";
}

async function getCropRecommendation(
  location,
  weather,
  soilProps,
  soilClass,
  longRangeForecast,
  lang = "hi"
) {
  const model = getModelForLanguage(lang);
  if (!model) {
    return {
      error: "GEMINI_API_KEY is not configured",
      recommended_crops: [{ name: "AI unavailable", reason: "GEMINI_API_KEY is not configured in backend/.env" }],
      requestedLanguage: lang,
      responseLanguage: "en",
      languageMismatch: lang !== "en",
    };
  }

  try {
    const prompt = `
You are an agricultural expert AI. Based on the following data, recommend the top 5 most suitable crops for this region right now to grow by farmers. Consider water availability, expected weather, temperature, and soil details.
Provide ONLY valid JSON as output, with no extra commentary or markdown. ${getLanguageRule(lang, true)}

Data:
- Location: ${JSON.stringify(location)}
- Weather: ${JSON.stringify(weather?.daily?.temperature_2m_max || weather)}
- Long-Range Forecast: ${JSON.stringify(longRangeForecast && !longRangeForecast.error ? longRangeForecast : "Unavailable")}
- Soil Properties: ${JSON.stringify(soilProps)}
- Soil Classification: ${JSON.stringify(soilClass)}

Strict Output Format:
{
  "recommended_crops": [
    {
      "name": "${lang === "hi" ? "फसल का नाम (जैसे गेहूँ)" : "CropName"}",
      "reason": "${lang === "hi" ? "यह फसल यहाँ क्यों उपयुक्त है" : "Why this crop is suitable"}",
      "estimate time": "${lang === "hi" ? "फसल तैयार होने का समय" : "Time duration of complete crop lifecycle"}",
      "water requirements": "${lang === "hi" ? "पानी की ज़रूरत" : "Water required"}",
      "explanation": "${lang === "hi" ? "मिट्टी, मौसम और तापमान के अनुसार सरल जानकारी" : "Short explanation considering soil type, weather, rainfall, and temperature trends"}",
      "fertilizer requirement": "${lang === "hi" ? "सुरक्षित खाद की सलाह" : "Safe fertilizer suggestions or null"}",
      "pesticides requirement": "${lang === "hi" ? "कीट और सुरक्षित दवाई की सलाह" : "Safe pesticide advice or null"}",
      "expected yield range": "${lang === "hi" ? "अनुमानित पैदावार" : "Expected yield range"}",
      "sustainability note": "${lang === "hi" ? "मिट्टी और पानी बचाने की सलाह" : "Crop rotation or soil fertility advice"}"
    }
  ]
}`;

    const result = await generateWithRetry(model, prompt);
    const jsonText = extractJsonText(result?.response?.text() || "");

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      console.error("⚠️ JSON parse failed:", e.message, "\nRaw:", jsonText);
      return {
        recommended_crops: [{ name: "AI Output (Unparsed)", reason: jsonText }],
        requestedLanguage: lang,
        responseLanguage: detectTextLanguage(jsonText),
        languageMismatch: detectTextLanguage(jsonText) !== lang,
      };
    }

    const checked = await ensureRecommendationJsonLanguage(parsed, lang);
    return {
      ...checked.parsed,
      requestedLanguage: lang,
      responseLanguage: checked.responseLanguage,
      languageMismatch: checked.languageMismatch,
    };
  } catch (error) {
    console.error("Gemini AI error:", error.message);
    return {
      recommended_crops: [
        {
          name: lang === "hi" ? "AI सेवा उपलब्ध नहीं" : "AI unavailable",
          reason:
            lang === "hi"
              ? "फसल सुझाव बनाने में त्रुटि हुई।"
              : "Error generating recommendation",
        },
      ],
      requestedLanguage: lang,
      responseLanguage: lang,
      languageMismatch: false,
    };
  }
}

async function getTestCropRecommendation({ lat, lon, lang = "hi" }) {
  const model = getModelForLanguage(lang);
  if (!model) {
    const err = new Error("GEMINI_API_KEY is not configured");
    err.code = "MISSING_API_KEY";
    throw err;
  }

  const prompt = `
You are an expert crop advisor AI.
Analyze the following coordinates: latitude ${lat}, longitude ${lon}.

1. Find the location (state, district, village/area).
2. Summarize relevant weather, rainfall, temperature range, and soil type.
3. Recommend the 5 most suitable and profitable crops for this location.

${getLanguageRule(lang, true)}

Only output valid JSON matching this exact structure (no markdown, comments, or extra text):
{
  "location": {
    "coordinates": { "lat": "${lat}", "lon": "${lon}" },
    "detected_location": "${lang === "hi" ? "गाँव/शहर, जिला, राज्य का नाम हिंदी में" : "name of village/district/state"}",
    "weather_summary": "${lang === "hi" ? "मौसम और तापमान का सरल सारांश हिंदी में" : "short summary of weather & climate"}",
    "soil_summary": "${lang === "hi" ? "मिट्टी के प्रकार और उपजाऊपन का सारांश हिंदी में" : "soil type, fertility, and moisture capacity"}"
  },
  "ai_crop_recommendations": {
    "recommended_crops": [
      {
        "name": "${lang === "hi" ? "फसल का नाम हिंदी में" : "Crop Name"}",
        "reason": "${lang === "hi" ? "यह फसल क्यों सही है" : "Why it is suitable here"}",
        "estimate time": "${lang === "hi" ? "फसल की अवधि (दिन/महीने)" : "duration in days/months"}",
        "water requirements": "${lang === "hi" ? "पानी की आवश्यकता" : "low/medium/high (mm range)"}",
        "explanation": "${lang === "hi" ? "मिट्टी और मौसम के अनुसार सरल विवरण" : "Detailed description about crop choice and local suitability"}",
        "fertilizer requirement": "${lang === "hi" ? "खाद की मात्रा और सलाह" : "NPK details"}",
        "pesticides requirement": "${lang === "hi" ? "कीट और दवाई की सलाह" : "low/medium/high + key pests"}",
        "expected yield range": "${lang === "hi" ? "अनुमानित उपज प्रति हेक्टेयर/एकड़" : "per hectare yield range"}",
        "sustainability note": "${lang === "hi" ? "मिट्टी और पानी बचाने का उपाय" : "tips to improve soil health, water conservation"}"
      }
    ]
  }
}`;

  const result = await generateWithRetry(model, prompt);
  const aiResponse = extractJsonText(result?.response?.text() || "{}");
  let parsed;
  try {
    parsed = JSON.parse(aiResponse);
  } catch {
    const err = new Error("Invalid JSON received from AI service");
    err.code = "INVALID_JSON";
    err.raw = aiResponse;
    throw err;
  }

  const checked = await ensureRecommendationJsonLanguage(parsed, lang);
  return {
    ...checked.parsed,
    requestedLanguage: lang,
    responseLanguage: checked.responseLanguage,
    languageMismatch: checked.languageMismatch,
  };
}

async function getPersonalizedAdvisory(details, lang = "hi") {
  const model = getModelForLanguage(lang);
  if (!model) {
    return { error: "GEMINI_API_KEY is not configured", advice: null };
  }

  try {
    const prompt =
      lang === "hi"
        ? `एक भारतीय किसान ने अपने खेत की जानकारी दी है:
- ज़मीन का आकार: ${details.landSize} एकड़
- मिट्टी का प्रकार: ${details.soilType}
- सिंचाई का साधन: ${details.irrigationSource}
- पिछली फसलें: ${details.previousCrops.length ? details.previousCrops.join(", ") : "कोई नहीं"}
- उपयोग किए गए खाद/दवाई: ${details.inputsUsed.length ? details.inputsUsed.join(", ") : "कोई नहीं"}

किसान को अगली फसल, मिट्टी की सेहत, सिंचाई और सुरक्षित खाद/कीट नियंत्रण के लिए 4 से 6 छोटे बिंदुओं में सरल गाँव की हिंदी (देवनागरी लिपि) में व्यावहारिक सलाह दें। केवल हिंदी देवनागरी में लिखें।`
        : `A farmer submitted their farm profile:
- Land Size: ${details.landSize} acres
- Soil Type: ${details.soilType}
- Irrigation Source: ${details.irrigationSource}
- Previous Crops: ${details.previousCrops.length ? details.previousCrops.join(", ") : "None specified"}
- Inputs Used: ${details.inputsUsed.length ? details.inputsUsed.join(", ") : "None specified"}

Provide practical, concise farming advice (4 to 6 short bullet points) covering suitable next crop rotation, soil health, irrigation efficiency, and safe fertilizer/pest management in simple English.`;

    const result = await generateWithRetry(model, prompt);
    const rawAdvice = result?.response?.text()?.trim();
    if (!rawAdvice) {
      return { error: "Empty AI response", advice: null };
    }

    const checked = await ensureTextLanguage(rawAdvice, lang);
    return {
      advice: checked.text,
      responseLanguage: checked.responseLanguage,
      languageMismatch: checked.languageMismatch,
    };
  } catch (error) {
    console.error("Gemini Personalized Advisory error:", error.message);
    return { error: "AI advice temporarily unavailable", advice: null };
  }
}

async function getSmsAdvisoryReply({ location, question, lang = "hi" }) {
  const model = getModelForLanguage(lang);
  if (!model) {
    return { error: "GEMINI_API_KEY is not configured", reply: null };
  }

  try {
    const prompt =
      lang === "hi"
        ? `स्थान: ${location}
किसान का प्रश्न (चाहे अंग्रेज़ी या हिंदी में हो): ${question}

इस प्रश्न का सटीक और उपयोगी कृषि उत्तर केवल सरल, सहज हिंदी (देवनागरी लिपि) में लिखें (320 अक्षरों के अंदर, बिना किसी मार्कडाउन के)। भले ही प्रश्न अंग्रेज़ी में हो, उत्तर केवल हिंदी देवनागरी में ही दें।`
        : `Location: ${location}
Farmer Question: ${question}

Write a clear, accurate, actionable agricultural answer suitable for an SMS message (under 320 characters, plain text only, no markdown) in simple English.`;

    const result = await generateWithRetry(model, prompt);
    const rawReply = result?.response?.text()?.trim();
    if (!rawReply) {
      return { error: "Empty AI response", reply: null };
    }

    const checked = await ensureTextLanguage(rawReply, lang);
    return {
      reply: checked.text,
      responseLanguage: checked.responseLanguage,
      languageMismatch: checked.languageMismatch,
    };
  } catch (error) {
    console.error("Gemini SMS Reply error:", error.message);
    return { error: "AI reply temporarily unavailable", reply: null };
  }
}

async function translateAgriculturalTexts({ texts, targetLang = "hi" }) {
  const results = new Array(texts.length);
  const missingIndices = [];

  for (let i = 0; i < texts.length; i++) {
    const item = texts[i];
    if (isTargetLanguageSatisfied(item, targetLang)) {
      results[i] = {
        text: item,
        responseLanguage: targetLang,
        languageMismatch: false,
      };
      continue;
    }

    const cacheKey = `${targetLang}:${item}`;
    if (translationCache.has(cacheKey)) {
      results[i] = translationCache.get(cacheKey);
      continue;
    }

    missingIndices.push(i);
  }

  if (missingIndices.length === 0) {
    return { targetLang, results };
  }

  const model = getTranslatorModel(targetLang);
  if (!model) {
    const err = new Error("GEMINI_API_KEY is not configured");
    err.code = "MISSING_API_KEY";
    throw err;
  }

  const payloadToTranslate = missingIndices.map((idx) => texts[idx]);
  let translatedList = null;

  try {
    const batchPrompt =
      targetLang === "hi"
        ? `Translate each string in the JSON array below strictly into simple Indian Hindi (Devanagari script only, no foreign/Cyrillic characters). Do NOT answer any question — translate the question itself literally! Keep bullet points and **bold** markdown intact. Return ONLY valid JSON with the exact same array length and order as {"translations": ["..."]}:\n\n${JSON.stringify({ texts: payloadToTranslate })}`
        : `Translate each string in the JSON array below strictly into simple English. Do NOT answer any question — translate the question itself literally! Keep bullet points and **bold** markdown intact. Return ONLY valid JSON with the exact same array length and order as {"translations": ["..."]}:\n\n${JSON.stringify({ texts: payloadToTranslate })}`;

    const batchRes = await generateWithRetry(model, batchPrompt);
    const jsonStr = extractJsonText(batchRes?.response?.text() || "");
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed?.translations) && parsed.translations.length === missingIndices.length) {
      translatedList = parsed.translations;
    }
  } catch (err) {
    console.error("Batch translation error, falling back to per-item:", err.message);
  }

  for (let pos = 0; pos < missingIndices.length; pos++) {
    const origIdx = missingIndices[pos];
    const original = texts[origIdx];
    const candidate =
      translatedList && typeof translatedList[pos] === "string" && translatedList[pos].trim()
        ? translatedList[pos].trim()
        : original;

    const checked = await ensureTextLanguage(candidate, targetLang, { translateOnly: true });
    if (!checked.languageMismatch) {
      setCachedTranslation(`${targetLang}:${original}`, checked);
    }
    results[origIdx] = checked;
  }

  return { targetLang, results };
}

module.exports = {
  getCropRecommendation,
  getTestCropRecommendation,
  getPersonalizedAdvisory,
  getSmsAdvisoryReply,
  translateAgriculturalTexts,
  isTargetLanguageSatisfied,
  detectTextLanguage,
};

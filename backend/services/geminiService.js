const { GoogleGenerativeAI } = require("@google/generative-ai");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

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

async function getCropRecommendation(location, weather, soilProps, soilClass, longRangeForecast) {
  if (!genAI) {
    return {
      error: "GEMINI_API_KEY is not configured",
      recommended_crops: [{ name: "AI unavailable", reason: "GEMINI_API_KEY is not configured in backend/.env" }],
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    const prompt = `
You are an agricultural expert AI. Based on the following data, recommend the top 5 most suitable crops for this region right now to grow by farmers based on given data. Also consider water availability, expected weather, temperature, and soil details for the current and next few months.
Provide ONLY valid JSON as output, with no extra commentary or markdown, and write all values in simple, easy-to-understand English for Indian farmers.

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
      "name": "CropName",
      "reason": "Why this crop is suitable",
      "estimate time": "Time duration of complete crop lifecycle",
      "water requirements": "Water required",
      "explanation": "Short explanation considering soil type, weather, rainfall, and temperature trends",
      "fertilizer requirement": "Safe fertilizer suggestions or null",
      "pesticides requirement": "Safe pesticide advice or null",
      "expected yield range": "Expected yield range",
      "sustainability note": "Crop rotation or soil fertility advice"
    }
  ]
}`;

    const result = await generateWithRetry(model, prompt);
    let text = result.response.text();
    text = text.replace(/```json|```/g, "").trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      text = jsonMatch[0];
    }

    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("⚠️ JSON parse failed:", e.message, "\nRaw:", text);
      return { recommended_crops: [{ name: "AI Output (Unparsed)", reason: text }] };
    }
  } catch (error) {
    console.error("Gemini AI error:", error.message);
    return { recommended_crops: [{ name: "AI unavailable", reason: "Error generating recommendation" }] };
  }
}

async function getPersonalizedAdvisory(details) {
  if (!genAI) {
    return { error: "GEMINI_API_KEY is not configured", advice: null };
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const prompt = `
You are an expert Indian agricultural advisor. A farmer submitted their farm profile:
- Land Size: ${details.landSize} acres
- Soil Type: ${details.soilType}
- Irrigation Source: ${details.irrigationSource}
- Previous Crops: ${details.previousCrops.length ? details.previousCrops.join(", ") : "None specified"}
- Inputs Used: ${details.inputsUsed.length ? details.inputsUsed.join(", ") : "None specified"}

Provide practical, concise farming advice (4 to 6 short bullet points in plain English) covering suitable next crop rotation, soil health, irrigation efficiency, and safe fertilizer/pest management. Do not include markdown headings or unnecessary fluff.`;

    const result = await generateWithRetry(model, prompt);
    const advice = result?.response?.text()?.trim();
    return advice ? { advice } : { error: "Empty AI response", advice: null };
  } catch (error) {
    console.error("Gemini Personalized Advisory error:", error.message);
    return { error: "AI advice temporarily unavailable", advice: null };
  }
}

async function getSmsAdvisoryReply({ location, question }) {
  if (!genAI) {
    return { error: "GEMINI_API_KEY is not configured", reply: null };
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const prompt = `
You are KrishiMitra's SMS farming advisor for Indian farmers.
Location: ${location}
Farmer Question: ${question}

Write a clear, accurate, actionable agricultural answer suitable for an SMS message (under 320 characters, plain text only, no markdown).`;

    const result = await generateWithRetry(model, prompt);
    const reply = result?.response?.text()?.trim();
    return reply ? { reply } : { error: "Empty AI response", reply: null };
  } catch (error) {
    console.error("Gemini SMS Reply error:", error.message);
    return { error: "AI reply temporarily unavailable", reply: null };
  }
}

module.exports = {
  getCropRecommendation,
  getPersonalizedAdvisory,
  getSmsAdvisoryReply,
};

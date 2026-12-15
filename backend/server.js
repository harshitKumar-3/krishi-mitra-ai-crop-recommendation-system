// const express = require("express");
// require("dotenv").config();

// const recommendationRoutes = require("./routes/recommendationRoutes");

// const app = express();
// app.use(express.json());

// const PORT = process.env.PORT || 3000;

// app.get("/health",(req,res)=>{
//   res.send("All Is Okay Server Running");
// })

// // Routes
// app.use("/recommendation", recommendationRoutes);

// // Start server
// app.listen(PORT, () => {
//   console.log(`✅ Server running at http://localhost:${PORT}`);
// });






const express = require("express");
const app = express();
require("dotenv").config();

// Trust first proxy hop (e.g., Render / reverse proxy) so rate limiting uses client IP
app.set("trust proxy", 1);

const cors = require("cors");
const isProd = process.env.NODE_ENV === "production";
const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((o) => o.trim())
      .filter((o) => Boolean(o) && o !== "*")
  : null;

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (configuredOrigins && configuredOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
  })
);

const { GoogleGenerativeAI } = require("@google/generative-ai");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const recommendationRoutes = require("./routes/recommendationRoutes");
const advisoryRoutes = require("./routes/advisoryRoutes");
const contactRoutes = require("./routes/contactRoutes");
const smsRoutes = require("./routes/smsRoutes");
const { getWeatherDetails } = require("./services/weatherService");
const { createRateLimiter } = require("./utils/rateLimiter");

const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 });

app.use(express.json({ limit: "100kb" }));

const PORT = process.env.PORT || 3000;

// Gemini AI Setup
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;
const geminiModel = genAI ? genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" }) : null;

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

// Health Check
app.get("/health", (req, res) => {
  res.send("✅ All Is Okay — Server Running");
});

// Live Weather Data (Open-Meteo)
app.get("/weather", async (req, res) => {
  const { lat, lon } = req.query;
  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (!lat || !lon || Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    return res.status(400).json({ error: "Valid lat and lon query params are required" });
  }

  try {
    const weather = await getWeatherDetails(latNum, lonNum);
    if (weather?.error || !weather?.hourly?.time?.length) {
      return res.status(502).json({ error: weather?.error || "Weather data unavailable" });
    }

    const nowHour = new Date().toISOString().slice(0, 13) + ":00";
    let idx = weather.hourly.time.indexOf(nowHour);
    if (idx === -1) {
      idx = Math.max(0, weather.hourly.time.length - 1);
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyIdx = weather.daily?.time ? weather.daily.time.indexOf(todayStr) : -1;

    const soilMoistureRaw = weather.hourly.soil_moisture_0_1cm?.[idx];
    const soilMoisturePct =
      typeof soilMoistureRaw === "number" ? Number((soilMoistureRaw * 100).toFixed(1)) : null;

    res.json({
      coordinates: { lat: latNum, lon: lonNum },
      timestamp: weather.hourly.time[idx],
      current: {
        temperature: weather.hourly.temperature_2m?.[idx] ?? null,
        temperatureUnit: weather.hourly_units?.temperature_2m || "°C",
        humidity: weather.hourly.relative_humidity_2m?.[idx] ?? null,
        humidityUnit: weather.hourly_units?.relative_humidity_2m || "%",
        windSpeed: weather.hourly.wind_speed_10m?.[idx] ?? null,
        windSpeedUnit: weather.hourly_units?.wind_speed_10m || "km/h",
        soilMoisture: soilMoisturePct,
        soilMoistureUnit: "%",
        rainfall: weather.hourly.precipitation?.[idx] ?? null,
        rainfallUnit: weather.hourly_units?.precipitation || "mm",
        dailyRainfall: dailyIdx >= 0 ? (weather.daily.precipitation_sum?.[dailyIdx] ?? null) : null,
      },
    });
  } catch (error) {
    console.error("Weather endpoint error:", error.message);
    res.status(500).json({ error: "Failed to fetch weather data" });
  }
});

// // 🌾 TEST RECOMMENDATION ROUTE (NO location API, Gemini handles everything)
// app.get("/test-recommendation", async (req, res) => {
//   try {
//     const { lat, lon } = req.query;
//     if (!lat || !lon) {
//       return res.status(400).json({ error: "lat and lon query params are required" });
//     }

//     // 🔥 Directly give Gemini the coordinates, let it figure out soil, weather, and crops
//     const prompt = `
// You are an expert crop advisor AI.
// Analyze the following coordinates: latitude ${lat}, longitude ${lon}.

// 1. Find the exact location (state, district, village if possible).
// 2. Get relevant weather details, rainfall, temperature range, and soil type for this location.
// 3. Recommend the 5 most efficient and profitable crops for this location based on soil, climate, and profitability.

// Return STRICTLY valid JSON in this format:
// do not add jsonn or any symbol or text  json direclty send in { "location" :{} , "ai_crop_recommendations":{}}
// {
//   "location": {
//     "coordinates": { "lat": "${lat}", "lon": "${lon}" },
//     "detected_location": "string - name of village/district/state",
//     "weather_summary": "short summary of weather & climate",
//     "soil_summary": "soil type, fertility, and moisture capacity"
//   },
//   "ai_crop_recommendations": {
//     "recommended_crops": [
//       {
//         "name": "Crop Name",
//         "reason": "Why it is suitable here",
//         "estimate time": "duration in days/months",
//         "water requirements": "low/medium/high (mm range)",
//         "explanation": "Detailed description about crop choice and local suitability",
//         "fertilizer requirement": "NPK details",
//         "pesticides requirement": "low/medium/high + key pests",
//         "expected yield range": "per hectare yield range",
//         "sustainability note": "tips to improve soil health, water conservation"
//       }
//     ]
//   }
// }
// Only output valid JSON. Do not include markdown, comments, or extra text.
//     `;

//     // Call Gemini
//     const result = await generateWithRetry(geminiModel, prompt);
//     const aiResponse = result?.response?.text() || "{}";

//     res.setHeader("Content-Type", "application/json");
//     res.send(aiResponse); // ✅ Send raw Gemini output

//   } catch (error) {
//     console.error("❌ Test Recommendation Error:", error.message);
//     res.status(500).json({
//       error: "Failed to generate crop recommendation",
//       details: error.message,
//     });
//   }
// });







app.get("/test-recommendation", apiLimiter, async (req, res) => {
  try {
    const { lat, lon } = req.query;
    if (!lat || !lon) {
      return res.status(400).json({ error: "lat and lon query params are required" });
    }

    if (!geminiModel) {
      return res.status(500).json({
        error: isProd
          ? "AI recommendation service is not configured"
          : "GEMINI_API_KEY is not configured in backend/.env",
      });
    }

    const prompt = `
You are an expert crop advisor AI.
Analyze the following coordinates: latitude ${lat}, longitude ${lon}.

1. Find the exact location (state, district, village if possible).
2. Get relevant weather details, rainfall, temperature range, and soil type for this location.
3. Recommend the 5 most efficient and profitable crops for this location based on soil, climate, and profitability.

Only output valid JSON matching this exact structure (no markdown, comments, or extra text):
{
  "location": {
    "coordinates": { "lat": "${lat}", "lon": "${lon}" },
    "detected_location": "string - name of village/district/state",
    "weather_summary": "short summary of weather & climate",
    "soil_summary": "soil type, fertility, and moisture capacity"
  },
  "ai_crop_recommendations": {
    "recommended_crops": [
      {
        "name": "Crop Name",
        "reason": "Why it is suitable here",
        "estimate time": "duration in days/months",
        "water requirements": "low/medium/high (mm range)",
        "explanation": "Detailed description about crop choice and local suitability",
        "fertilizer requirement": "NPK details",
        "pesticides requirement": "low/medium/high + key pests",
        "expected yield range": "per hectare yield range",
        "sustainability note": "tips to improve soil health, water conservation"
      }
    ]
  }
}
    `;

    const result = await generateWithRetry(geminiModel, prompt);
    let aiResponse = result?.response?.text() || "{}";

    // ✅ Remove ```json and ``` from Gemini output if present
    aiResponse = aiResponse.replace(/```json|```/g, "").trim();
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      aiResponse = jsonMatch[0];
    }

    // ✅ Parse to ensure it's valid JSON before sending
    let parsed;
    try {
      parsed = JSON.parse(aiResponse);
    } catch {
      console.error("❌ Invalid JSON from Gemini:", aiResponse);
      return res.status(500).json({
        error: "Invalid JSON received from AI service",
        ...(isProd ? {} : { raw: aiResponse }),
      });
    }

    res.json(parsed); // ✅ Send proper JSON response

  } catch (error) {
    console.error("❌ Test Recommendation Error:", error.message);
    res.status(500).json({
      error: "Failed to generate crop recommendation",
      ...(isProd ? {} : { details: error.message }),
    });
  }
});





// Main Recommendation & Feature Routes
app.use("/recommendation", apiLimiter, recommendationRoutes);
app.use("/advisory", advisoryRoutes);
app.use("/contact", contactRoutes);
app.use("/sms", smsRoutes);

// Global error handler (sanitized in production)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err?.message === "CORS origin not allowed") {
    return res.status(403).json({ error: "Origin not allowed by CORS policy." });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }
  console.error("Unhandled server error:", err?.message || err);
  return res.status(500).json({
    error: isProd ? "Internal server error" : err?.message || "Internal server error",
  });
});

// Keep-alive ping (for Render free tier)
setInterval(() => console.log("⏳ Keep-alive ping..."), 5 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
//////finalll

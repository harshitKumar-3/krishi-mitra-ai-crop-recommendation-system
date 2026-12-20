const { validateTranslatePayload } = require("../utils/validators");
const { translateAgriculturalTexts } = require("../services/geminiService");

exports.translateTexts = async (req, res) => {
  const { data, error } = validateTranslatePayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const result = await translateAgriculturalTexts({
      texts: data.texts,
      targetLang: data.targetLang,
    });
    return res.json(result);
  } catch (err) {
    if (err?.code === "MISSING_API_KEY") {
      return res.status(503).json({
        error: "Translation service is temporarily unavailable.",
      });
    }
    console.error("Translate endpoint error:", err.message);
    return res.status(502).json({
      error: "Failed to translate texts. Please try again.",
    });
  }
};

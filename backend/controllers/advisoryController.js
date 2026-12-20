const crypto = require("crypto");
const { prependRecord } = require("../utils/jsonStore");
const { validateAdvisoryPayload } = require("../utils/validators");
const { getPersonalizedAdvisory } = require("../services/geminiService");

const COLLECTION = "advisories";

exports.createAdvisory = async (req, res) => {
  const { data, error } = validateAdvisoryPayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const aiResult = await getPersonalizedAdvisory(data, data.language);

  const record = {
    id: crypto.randomUUID(),
    ...data,
    aiAdvice: aiResult.advice || null,
    aiStatus: aiResult.advice ? "generated" : "unavailable",
    responseLanguage: aiResult.responseLanguage || null,
    languageMismatch: Boolean(aiResult.languageMismatch),
    createdAt: new Date().toISOString(),
  };

  try {
    await prependRecord(COLLECTION, record);
    return res.status(201).json({
      message: "Advisory request saved successfully.",
      advisory: record,
    });
  } catch (err) {
    console.error("Advisory save error:", err.message);
    return res.status(500).json({ error: "Failed to save advisory request." });
  }
};

const crypto = require("crypto");
const { prependRecord } = require("../utils/jsonStore");
const { validateSmsPayload } = require("../utils/validators");
const { getSmsAdvisoryReply } = require("../services/geminiService");

const COLLECTION = "sms";

function isSmsGatewayConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );
}

exports.createSmsRequest = async (req, res) => {
  const { data, error } = validateSmsPayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const gatewayConfigured = isSmsGatewayConfigured();
  const aiResult = await getSmsAdvisoryReply({
    location: data.location,
    question: data.question,
  });

  const hasReply = Boolean(aiResult.reply);
  const record = {
    id: crypto.randomUUID(),
    phone: data.phone,
    location: data.location,
    question: data.question,
    status: hasReply ? "completed" : "pending",
    response:
      aiResult.reply ||
      "AI reply temporarily unavailable. Your query has been saved locally.",
    smsGatewayConfigured: gatewayConfigured,
    deliveryStatus: "simulated_dry_run",
    deliveryNote:
      "Safe dry-run mode: SMS gateway credentials are not configured. No real SMS was sent.",
    createdAt: new Date().toISOString(),
  };

  try {
    await prependRecord(COLLECTION, record);
    return res.status(201).json({
      message: "SMS request saved in safe dry-run mode.",
      sms: record,
    });
  } catch (err) {
    console.error("SMS save error:", err.message);
    return res.status(500).json({ error: "Failed to save SMS request." });
  }
};

exports.getSmsStatus = (req, res) => {
  return res.json({
    smsGatewayConfigured: isSmsGatewayConfigured(),
  });
};

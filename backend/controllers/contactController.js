const crypto = require("crypto");
const { prependRecord } = require("../utils/jsonStore");
const { validateContactPayload } = require("../utils/validators");

const COLLECTION = "contacts";

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

exports.createContact = async (req, res) => {
  const { data, error } = validateContactPayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const smtpConfigured = isSmtpConfigured();

  const record = {
    id: crypto.randomUUID(),
    ...data,
    emailDelivered: false,
    deliveryMode: smtpConfigured ? "smtp_not_implemented" : "stored_locally_only",
    createdAt: new Date().toISOString(),
  };

  try {
    await prependRecord(COLLECTION, record);
    return res.status(201).json({
      message:
        "Message saved to backend storage. Automated email delivery is not configured.",
      emailDelivered: false,
      contact: record,
    });
  } catch (err) {
    console.error("Contact save error:", err.message);
    return res.status(500).json({ error: "Failed to save contact message." });
  }
};

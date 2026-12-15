const express = require("express");
const router = express.Router();
const { createSmsRequest, getSmsStatus } = require("../controllers/smsController");
const { createRateLimiter } = require("../utils/rateLimiter");

const postLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

router.get("/status", getSmsStatus);
router.get("/", (req, res) => {
  return res.status(403).json({
    error: "Authentication required to access stored SMS records.",
  });
});
router.post("/", postLimiter, createSmsRequest);

module.exports = router;

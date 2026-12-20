const express = require("express");
const router = express.Router();
const { translateTexts } = require("../controllers/translateController");
const { createRateLimiter } = require("../utils/rateLimiter");

const translateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 });

router.post("/", translateLimiter, translateTexts);

module.exports = router;

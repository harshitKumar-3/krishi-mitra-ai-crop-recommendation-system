const express = require("express");
const router = express.Router();
const { createContact } = require("../controllers/contactController");
const { createRateLimiter } = require("../utils/rateLimiter");

const postLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

router.post("/", postLimiter, createContact);

module.exports = router;

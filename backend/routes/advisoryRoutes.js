const express = require("express");
const router = express.Router();
const { createAdvisory } = require("../controllers/advisoryController");
const { createRateLimiter } = require("../utils/rateLimiter");

const postLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

router.get("/", (req, res) => {
  return res.status(403).json({
    error: "Authentication required to access stored advisory records.",
  });
});
router.post("/", postLimiter, createAdvisory);

module.exports = router;

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  const hits = new Map();

  function cleanupExpired(now) {
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) {
        hits.delete(key);
      }
    }
  }

  const cleanupIntervalMs = Math.min(windowMs, 5 * 60 * 1000);
  const timer = setInterval(() => cleanupExpired(Date.now()), cleanupIntervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: "Too many requests. Please wait a moment and try again.",
      });
    }

    entry.count += 1;
    return next();
  };
}

module.exports = { createRateLimiter };

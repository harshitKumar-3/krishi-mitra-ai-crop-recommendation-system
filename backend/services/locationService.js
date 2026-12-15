const axios = require("axios");

async function getLocationDetails(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    const { data } = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "KrishiMitra/1.0 (https://github.com/krishimitra; crop-advisory-app)",
        "Accept-Language": "en",
      },
    });
    return data;
  } catch (err) {
    console.error("Location API failed:", err.message);
    return { error: "Location data unavailable" };
  }
}

module.exports = { getLocationDetails };

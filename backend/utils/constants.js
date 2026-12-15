const OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";
const TOMORROWIO_BASE = "https://api.tomorrow.io/v4/weather/forecast";
const TOMORROWIO_API_KEY = process.env.TOMORROWIO_API_KEY;

const SOILGRIDS_PROPERTIES_URL = "https://rest.isric.org/soilgrids/v2.0/properties/query";
const SOILGRIDS_CLASSIFICATION_URL = "https://rest.isric.org/soilgrids/v2.0/classification/query";

const soilProperties = ["bdod", "cec", "clay", "nitrogen", "ocd", "phh2o", "sand", "silt", "soc", "wv0033", "wv1500"];
const soilDepths = ["0-5cm", "5-15cm", "15-30cm"];
const soilValues = ["mean"];

module.exports = {
  OPEN_METEO_BASE,
  TOMORROWIO_BASE,
  TOMORROWIO_API_KEY,
  SOILGRIDS_PROPERTIES_URL,
  SOILGRIDS_CLASSIFICATION_URL,
  soilProperties,
  soilDepths,
  soilValues,
};

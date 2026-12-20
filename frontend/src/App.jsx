import { Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";

import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import Impact from "./pages/Impact.jsx";
import Contact from "./pages/Contact.jsx";
import Advisory from "./pages/Advisory.jsx";
import CropGuide from "./pages/CropGuide.jsx";
import Footer from "./components/FF.jsx";
import Cards from "./components/Cards.jsx";
import SmsSupport from "./pages/SmsSupport.jsx";
import Weather from "./pages/Weather";
import { useLanguage } from "./context/languageUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

const requestCache = new Map();

function sanitizeResponse(text) {
  return text
    .replace(/^```json/, "")
    .replace(/```$/, "")
    .trim();
}

function fetchRecommendationOnce(latitude, longitude, lang) {
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)},${lang}`;
  if (requestCache.has(key)) {
    return requestCache.get(key);
  }

  const promise = fetch(
    `${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}&lang=${lang}`
  )
    .then(async (response) => {
      const text = await response.text();
      const cleanText = sanitizeResponse(text);
      let data;
      try {
        data = cleanText ? JSON.parse(cleanText) : {};
      } catch {
        throw new Error("Recommendation service returned an invalid response");
      }

      if (!response.ok || data.error) {
        throw new Error(data.error || "Failed to fetch crop recommendations");
      }
      return data;
    })
    .catch((err) => {
      requestCache.delete(key);
      throw err;
    });

  requestCache.set(key, promise);
  return promise;
}

export default function App() {
  const { lang, isHindi } = useLanguage();
  const [coords, setCoords] = useState({ lat: null, lon: null });
  const [geoError, setGeoError] = useState(
    hasGeolocation ? null : "LOCATION_UNSUPPORTED"
  );
  const [recState, setRecState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!hasGeolocation) return;

    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!cancelled) {
          setCoords({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          });
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        if (!cancelled) {
          setGeoError("LOCATION_DENIED");
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const currentKey =
    coords.lat && coords.lon
      ? `${coords.lat.toFixed(4)},${coords.lon.toFixed(4)},${lang}`
      : null;

  useEffect(() => {
    if (!currentKey) return;

    let cancelled = false;
    fetchRecommendationOnce(coords.lat, coords.lon, lang)
      .then((data) => {
        if (!cancelled) {
          setRecState({ key: currentKey, data, error: null });
        }
      })
      .catch((error) => {
        console.error("Error fetching crop recommendation:", error);
        if (!cancelled) {
          setRecState({
            key: currentKey,
            data: null,
            error: error.message || "FETCH_FAILED",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentKey, coords.lat, coords.lon, lang]);

  const cropLoading = Boolean(!geoError && (!currentKey || recState.key !== currentKey));
  const resolvedGeoError =
    geoError === "LOCATION_UNSUPPORTED"
      ? isHindi
        ? "आपका ब्राउज़र लोकेशन सपोर्ट नहीं करता।"
        : "Geolocation is not supported by your browser."
      : geoError === "LOCATION_DENIED"
        ? isHindi
          ? "लोकेशन की अनुमति नहीं मिली। कृपया ब्राउज़र में लोकेशन चालू करें।"
          : "Location permission denied or unavailable. Please enable location access."
        : null;
  const rawRecError = recState.key === currentKey ? recState.error : null;
  const resolvedRecError =
    rawRecError === "FETCH_FAILED" || rawRecError === "Failed to fetch crop recommendations"
      ? isHindi
        ? "फसल सुझाव लोड नहीं हो सके। कृपया कुछ देर बाद पुनः प्रयास करें।"
        : "Unable to fetch crop recommendations."
      : rawRecError === "Recommendation service returned an invalid response"
        ? isHindi
          ? "सलाह सेवा से सही जानकारी नहीं मिली।"
          : rawRecError
        : rawRecError;
  const cropError = resolvedGeoError || resolvedRecError;
  const cropData = recState.key === currentKey ? recState.data : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-grow">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                cropData={cropData}
                cropLoading={cropLoading}
                cropError={cropError}
                coords={coords}
              />
            }
          />
          <Route path="/impact" element={<Impact />} />
          <Route path="/advisory" element={<Advisory />} />
          <Route path="/sms-support" element={<SmsSupport />} />
          <Route
            path="/crop-guide"
            element={
              <div className="min-h-screen bg-green-50 pt-24 pb-12 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto">
                  <h1 className="text-3xl font-bold text-green-800 mb-6">
                    {isHindi ? "सुझाई गई फसलें" : "Recommended Crops"}
                  </h1>
                  <CropGuide
                    soilData={cropData}
                    latitude={coords.lat}
                    longitude={coords.lon}
                    loadingOverride={cropLoading}
                    errorOverride={cropError}
                  />
                </div>
              </div>
            }
          />
          <Route path="/contact" element={<Contact />} />
          <Route path="/weather" element={<Weather coords={coords} />} />
        </Routes>
      </div>

      <Cards />
      <Footer />
    </div>
  );
}

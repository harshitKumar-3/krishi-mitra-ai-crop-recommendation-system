import { Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";

import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import Impact from "./pages/Impact.jsx";
import Contact from "./pages/Contact.jsx";
import Advisory from "./pages/Advisory.jsx";
import Footer from "./components/FF.jsx";
import Cards from "./components/Cards.jsx";
import SmsSupport from "./pages/SmsSupport.jsx";
import Weather from "./pages/Weather";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

let cachedRequest = null;

function sanitizeResponse(text) {
  return text
    .replace(/^```json/, "") // remove starting ```json
    .replace(/```$/, "")     // remove ending ```
    .trim();
}

function fetchRecommendationOnce(latitude, longitude) {
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  if (cachedRequest && cachedRequest.key === key) {
    return cachedRequest.promise;
  }

  const promise = fetch(
    `${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}`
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
      if (cachedRequest && cachedRequest.key === key) {
        cachedRequest = null;
      }
      throw err;
    });

  cachedRequest = { key, promise };
  return promise;
}

export default function App() {
  const [coords, setCoords] = useState({ lat: null, lon: null });
  const [cropData, setCropData] = useState(null);
  const [cropLoading, setCropLoading] = useState(hasGeolocation);
  const [cropError, setCropError] = useState(
    hasGeolocation ? null : "Geolocation is not supported by your browser."
  );

  useEffect(() => {
    if (!hasGeolocation) return;

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        if (!cancelled) {
          setCoords({ lat: latitude, lon: longitude });
        }

        try {
          const data = await fetchRecommendationOnce(latitude, longitude);
          if (!cancelled) {
            setCropData(data);
            setCropError(null);
          }
        } catch (error) {
          console.error("Error fetching crop recommendation:", error);
          if (!cancelled) {
            setCropError(error.message || "Unable to fetch crop recommendations");
          }
        } finally {
          if (!cancelled) {
            setCropLoading(false);
          }
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        if (!cancelled) {
          setCropError("Location permission denied or unavailable. Please enable location access.");
          setCropLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  // ✅ render crop cards if data available
  const renderCropCards = () => {
    if (cropLoading) {
      return <p className="p-6 pt-24 text-gray-500">Loading crop recommendations...</p>;
    }

    if (cropError) {
      return (
        <div className="p-6 pt-24 max-w-2xl mx-auto">
          <div className="p-4 border border-red-300 bg-red-50 text-red-700 rounded-xl">
            <p className="font-semibold">Unable to load crop recommendations</p>
            <p className="text-sm mt-1">{cropError}</p>
          </div>
        </div>
      );
    }

    const crops = cropData?.ai_crop_recommendations?.recommended_crops || [];

    return (
      <div className="p-6 pt-24 max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Recommended Crops</h1>

        {cropData?.location?.detected_location && (
          <div className="mb-6 p-4 border rounded-xl bg-green-50 text-sm text-gray-700 space-y-1">
            <p><strong>Location:</strong> {cropData.location.detected_location}</p>
            {cropData.location.weather_summary && (
              <p><strong>Weather:</strong> {cropData.location.weather_summary}</p>
            )}
            {cropData.location.soil_summary && (
              <p><strong>Soil:</strong> {cropData.location.soil_summary}</p>
            )}
          </div>
        )}

        {crops.length === 0 ? (
          <p className="text-gray-500">No crop recommendations available for this location.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {crops.map((crop, index) => (
              <div
                key={index}
                className="p-4 border rounded-xl shadow-md bg-white hover:shadow-lg transition"
              >
                <h2 className="text-xl font-semibold text-green-700 mb-2">{crop.name}</h2>
                <p className="text-gray-600 mb-2">{crop.reason}</p>

                <ul className="text-sm text-gray-700 space-y-1">
                  <li><strong>⏳ Time:</strong> {crop["estimate time"] ?? crop.estimate_time}</li>
                  <li><strong>💧 Water:</strong> {crop["water requirements"] ?? crop.water_requirements}</li>
                  <li><strong>🌱 Fertilizer:</strong> {crop["fertilizer requirement"] ?? crop.fertilizer_requirement}</li>
                  <li><strong>🛡️ Pesticides:</strong> {crop["pesticides requirement"] ?? crop.pesticides_requirement}</li>
                  <li><strong>🌾 Yield:</strong> {crop["expected yield range"] ?? crop.expected_yield_range}</li>
                  <li><strong>♻️ Note:</strong> {crop["sustainability note"] ?? crop.sustainability_note}</li>
                </ul>
                {crop.explanation && (
                  <p className="text-sm text-gray-600 mt-3">{crop.explanation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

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
          {/* ✅ Show crop cards directly here */}
          <Route path="/crop-guide" element={renderCropCards()} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/weather" element={<Weather coords={coords} />} />
        </Routes>
      </div>

      <Cards />
      <Footer />
    </div>
  );
}

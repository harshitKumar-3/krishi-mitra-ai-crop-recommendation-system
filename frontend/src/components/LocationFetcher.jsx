import React, { useState, useEffect } from "react";
import CropGuide from "../pages/CropGuide";
import { useLanguage } from "../context/languageUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

function LocationFetcher({
  cropData: sharedCropData,
  cropLoading: sharedLoading,
  cropError: sharedError,
  coords: sharedCoords,
}) {
  const { lang, isHindi } = useLanguage();
  const usesSharedState = sharedLoading !== undefined;
  const [coords, setCoords] = useState({ lat: null, lon: null });
  const [soilData, setSoilData] = useState(null);
  const [loading, setLoading] = useState(!usesSharedState && hasGeolocation);
  const [error, setError] = useState(
    !usesSharedState && !hasGeolocation
      ? isHindi
        ? "आपका ब्राउज़र लोकेशन सपोर्ट नहीं करता।"
        : "Geolocation is not supported by your browser."
      : null
  );

  useEffect(() => {
    if (usesSharedState || !hasGeolocation) return;

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const latitude = pos.coords.latitude;
        const longitude = pos.coords.longitude;

        if (!cancelled) {
          setCoords({ lat: latitude, lon: longitude });
        }

        try {
          const res = await fetch(
            `${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}&lang=${lang}`
          );
          const data = await res.json();
          if (!res.ok || data.error) {
            throw new Error(data.error || "Unable to fetch crop recommendations");
          }
          if (!cancelled) {
            setSoilData(data);
          }
        } catch (err) {
          console.error("Error fetching data:", err);
          if (!cancelled) {
            setError(
              err.message ||
                (isHindi
                  ? "फसल सुझाव प्राप्त नहीं हो सके।"
                  : "Unable to fetch crop recommendations")
            );
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      },
      (err) => {
        console.error("Error getting location:", err);
        if (!cancelled) {
          setError(
            isHindi
              ? "लोकेशन की अनुमति नहीं मिली।"
              : "Location access denied or unavailable."
          );
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [usesSharedState, lang, isHindi]);

  const activeCoords = usesSharedState ? sharedCoords || { lat: null, lon: null } : coords;
  const activeLoading = usesSharedState ? sharedLoading : loading;
  const activeError = usesSharedState ? sharedError : error;
  const activeData = usesSharedState ? sharedCropData : soilData;

  return (
    <div className="space-y-8">
      {/* Location Status Card */}
      <div className="bg-white shadow-md rounded-2xl p-6 sm:p-8 border border-green-100 max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <span className="text-4xl shrink-0" aria-hidden="true">📍</span>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
                {activeCoords.lat && activeCoords.lon
                  ? isHindi
                    ? "आपका स्थान मिल गया"
                    : "Location Detected"
                  : isHindi
                    ? "आपका स्थान पता लगाया जा रहा है..."
                    : "Share Your Location"}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {isHindi
                  ? "स्थानीय मौसम और मिट्टी के अनुसार फसल सलाह के लिए आपकी लोकेशन सुरक्षित रूप से उपयोग की जाती है।"
                  : "We use your location securely to provide crop advice tailored to local weather and soil."}
              </p>
            </div>
          </div>

          {activeCoords.lat && activeCoords.lon && (
            <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2 text-sm text-green-900 font-medium shrink-0">
              {isHindi ? "निर्देशांक:" : "Coordinates:"}{" "}
              {activeCoords.lat.toFixed(4)}, {activeCoords.lon.toFixed(4)}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations / Loading / Error */}
      <CropGuide
        soilData={activeData}
        latitude={activeCoords.lat}
        longitude={activeCoords.lon}
        loadingOverride={activeLoading}
        errorOverride={activeError}
      />
    </div>
  );
}

export default LocationFetcher;

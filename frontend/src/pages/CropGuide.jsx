import React, { useEffect, useState } from "react";
import { useLanguage } from "../context/languageUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

function CropGuide({
  soilData: initialSoilData,
  latitude,
  longitude,
  loadingOverride,
  errorOverride,
}) {
  const { lang, isHindi } = useLanguage();
  const [fetchState, setFetchState] = useState({ key: null, data: null, error: null });
  const coordKey =
    latitude && longitude && loadingOverride === undefined
      ? `${latitude},${longitude},${lang}`
      : null;

  useEffect(() => {
    if (initialSoilData || loadingOverride !== undefined || !coordKey) return;

    let cancelled = false;

    fetch(`${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}&lang=${lang}`)
      .then(async (res) => {
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        if (!res.ok || data.error) {
          throw new Error(
            data.error ||
              (isHindi
                ? "फसल जानकारी लोड करने में समस्या आई।"
                : "Failed to fetch data")
          );
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) {
          setFetchState({ key: coordKey, data, error: null });
        }
      })
      .catch((err) => {
        console.error("Error fetching data:", err);
        if (!cancelled) {
          setFetchState({
            key: coordKey,
            data: null,
            error:
              err.message ||
              (isHindi
                ? "फसल सुझाव लोड नहीं हो सके।"
                : "Unable to fetch crop recommendations"),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialSoilData, loadingOverride, coordKey, latitude, longitude, lang, isHindi]);

  const loading =
    loadingOverride !== undefined
      ? loadingOverride
      : Boolean(!initialSoilData && coordKey && fetchState.key !== coordKey);

  const error =
    errorOverride !== undefined
      ? errorOverride
      : !initialSoilData && fetchState.key === coordKey
        ? fetchState.error
        : null;

  const soilData =
    initialSoilData || (fetchState.key === coordKey ? fetchState.data : null);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-8 text-center">
        <p className="text-green-800 font-medium text-lg">
          {isHindi
            ? "आपकी फसलों की जानकारी तैयार की जा रही है..."
            : "Loading crop recommendations..."}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-300 text-red-700 rounded-2xl p-6 text-center max-w-2xl mx-auto">
        <p className="font-semibold">
          {isHindi
            ? "फसल सलाह लोड करने में समस्या आई"
            : "Unable to load crop recommendations"}
        </p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (!soilData) return null;

  const crops = soilData.ai_crop_recommendations?.recommended_crops || [];
  const hasLanguageMismatch = Boolean(soilData.languageMismatch);

  return (
    <div className="space-y-8 text-left">
      {hasLanguageMismatch && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-sm">
          {isHindi
            ? "सूचना: AI सुझाव इस बार अंग्रेज़ी में मिले हैं क्योंकि हिंदी अनुवाद उपलब्ध नहीं हो सका।"
            : "Note: The AI response was returned in its original language because translation was unavailable."}
        </div>
      )}

      {/* Location, Weather & Soil Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-green-700 mb-2">
            📍 {isHindi ? "पहचाना गया स्थान" : "Detected Location"}
          </h3>
          <p className="text-gray-800 text-sm leading-relaxed">
            {soilData.location?.detected_location || "—"}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-green-700 mb-2">
            🌦️ {isHindi ? "मौसम का सारांश" : "Weather Summary"}
          </h3>
          <p className="text-gray-800 text-sm leading-relaxed">
            {soilData.location?.weather_summary || "—"}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-green-700 mb-2">
            🌱 {isHindi ? "मिट्टी का सारांश" : "Soil Summary"}
          </h3>
          <p className="text-gray-800 text-sm leading-relaxed">
            {soilData.location?.soil_summary || "—"}
          </p>
        </div>
      </div>

      {/* Recommended Crops Grid */}
      <div>
        <h2 className="text-2xl font-bold text-green-800 mb-4">
          🌾 {isHindi ? "आपके क्षेत्र के लिए उपयुक्त 5 फसलें" : "Top Recommended Crops"}
        </h2>

        {crops.length === 0 ? (
          <p className="text-gray-600">
            {isHindi
              ? "इस स्थान के लिए अभी कोई फसल सुझाव उपलब्ध नहीं है।"
              : "No crop recommendations available for this location."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {crops.map((crop, idx) => (
              <div
                key={idx}
                className="bg-white border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-xl font-bold text-green-800 mb-2">
                    {crop.name}
                  </h3>
                  <p className="text-gray-700 text-sm mb-4 leading-relaxed">
                    {crop.reason}
                  </p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-green-50/70 rounded-xl p-4 mb-4">
                    <div>
                      <dt className="font-semibold text-green-900">
                        ⏳ {isHindi ? "फसल अवधि" : "Duration"}
                      </dt>
                      <dd className="text-gray-700">
                        {crop["estimate time"] ?? crop.estimate_time ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-green-900">
                        💧 {isHindi ? "पानी की ज़रूरत" : "Water Needs"}
                      </dt>
                      <dd className="text-gray-700">
                        {crop["water requirements"] ?? crop.water_requirements ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-green-900">
                        🌱 {isHindi ? "खाद / उर्वरक" : "Fertilizer"}
                      </dt>
                      <dd className="text-gray-700">
                        {crop["fertilizer requirement"] ?? crop.fertilizer_requirement ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-green-900">
                        🛡️ {isHindi ? "कीट और दवाई" : "Pest Care"}
                      </dt>
                      <dd className="text-gray-700">
                        {crop["pesticides requirement"] ?? crop.pesticides_requirement ?? "—"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-green-900">
                        🌾 {isHindi ? "अनुमानित पैदावार" : "Expected Yield"}
                      </dt>
                      <dd className="text-gray-700">
                        {crop["expected yield range"] ?? crop.expected_yield_range ?? "—"}
                      </dd>
                    </div>
                  </dl>

                  {crop.explanation && (
                    <p className="text-sm text-gray-700 leading-relaxed mb-3">
                      <strong className="text-gray-900">
                        {isHindi ? "विस्तार:" : "Explanation:"}
                      </strong>{" "}
                      {crop.explanation}
                    </p>
                  )}
                </div>

                {(crop["sustainability note"] ?? crop.sustainability_note) && (
                  <div className="pt-3 border-t border-green-100 text-sm text-green-900 bg-green-50/50 -mx-6 -mb-6 px-6 py-3 rounded-b-2xl">
                    <strong>
                      ♻️ {isHindi ? "टिकाऊ खेती सलाह:" : "Sustainability Tip:"}
                    </strong>{" "}
                    {crop["sustainability note"] ?? crop.sustainability_note}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default CropGuide;

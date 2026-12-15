import React, { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

function CropGuide({ soilData: initialSoilData, latitude, longitude }) {
  const [fetchState, setFetchState] = useState({ key: null, data: null, error: null });
  const coordKey = latitude && longitude ? `${latitude},${longitude}` : null;

  useEffect(() => {
    if (initialSoilData || !coordKey) return;

    let cancelled = false;

    fetch(`${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || "Failed to fetch data");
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
            error: err.message || "Unable to fetch crop recommendations",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialSoilData, coordKey, latitude, longitude]);

  const loading = Boolean(!initialSoilData && coordKey && fetchState.key !== coordKey);
  const error = !initialSoilData && fetchState.key === coordKey ? fetchState.error : null;
  const soilData = initialSoilData || (fetchState.key === coordKey ? fetchState.data : null);

  if (loading) return <p className="text-center mt-4">Fetching crop recommendation...</p>;
  if (error) return <p className="text-red-600 text-center mt-4">{error}</p>;
  if (!soilData) return null;

  const crops = soilData.ai_crop_recommendations?.recommended_crops || [];

  return (
    <div className="p-4 text-left">
      {/* 📌 Location Info */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <h2 className="text-2xl font-bold text-green-700 mb-2">📍 Location Details</h2>
        <p><strong>Detected Location:</strong> {soilData.location?.detected_location}</p>
        <p><strong>Soil Summary:</strong> {soilData.location?.soil_summary}</p>
        <p><strong>Weather Summary:</strong> {soilData.location?.weather_summary}</p>
      </div>

      {/* 📌 Crop Recommendations */}
      <h2 className="text-2xl font-bold text-green-700 mb-4">🌱 Recommended Crops</h2>
      <div className="grid md:grid-cols-2 gap-6">
        {crops.map((crop, idx) => (
          <div key={idx} className="bg-green-50 border border-green-200 rounded-lg shadow-md p-4">
            <h3 className="text-xl font-semibold text-green-800 mb-2">{crop.name}</h3>
            <p><strong>Reason:</strong> {crop.reason}</p>
            <p><strong>Estimate Time:</strong> {crop["estimate time"] ?? crop.estimate_time}</p>
            <p><strong>Water Requirements:</strong> {crop["water requirements"] ?? crop.water_requirements}</p>
            <p><strong>Fertilizer Requirement:</strong> {crop["fertilizer requirement"] ?? crop.fertilizer_requirement}</p>
            <p><strong>Pesticides Requirement:</strong> {crop["pesticides requirement"] ?? crop.pesticides_requirement}</p>
            <p><strong>Expected Yield:</strong> {crop["expected yield range"] ?? crop.expected_yield_range}</p>
            <p className="mt-2 text-gray-700"><strong>Explanation:</strong> {crop.explanation}</p>
            <p className="mt-2 text-gray-700"><strong>Sustainability Note:</strong> {crop["sustainability note"] ?? crop.sustainability_note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CropGuide;

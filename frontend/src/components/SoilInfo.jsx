import React from "react";
import Cards from "./Cards";

function SoilInfo({ soilData }) {
  if (!soilData) return null;

  const { location, ai_crop_recommendations } = soilData;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Detected Location</h2>
        <p>{location.detected_location}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">Weather Summary</h2>
        <p>{location.weather_summary}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">Soil Summary</h2>
        <p>{location.soil_summary}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">Recommended Crops</h2>
        {ai_crop_recommendations.recommended_crops.map((crop, index) => (
          <Cards key={index} data={crop} />
        ))}
      </div>
    </div>
  );
}

export default SoilInfo;

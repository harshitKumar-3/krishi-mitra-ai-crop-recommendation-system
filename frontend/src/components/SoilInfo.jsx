import React from "react";
import Cards from "./Cards";
import { useLanguage } from "../context/languageUtils";

function SoilInfo({ soilData }) {
  const { isHindi } = useLanguage();
  if (!soilData) return null;

  const { location, ai_crop_recommendations } = soilData;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">
          {isHindi ? "पहचाना गया स्थान" : "Detected Location"}
        </h2>
        <p>{location.detected_location}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">
          {isHindi ? "मौसम का सारांश" : "Weather Summary"}
        </h2>
        <p>{location.weather_summary}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">
          {isHindi ? "मिट्टी का सारांश" : "Soil Summary"}
        </h2>
        <p>{location.soil_summary}</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold">
          {isHindi ? "सुझाई गई फसलें" : "Recommended Crops"}
        </h2>
        {ai_crop_recommendations.recommended_crops.map((crop, index) => (
          <Cards key={index} data={crop} />
        ))}
      </div>
    </div>
  );
}

export default SoilInfo;

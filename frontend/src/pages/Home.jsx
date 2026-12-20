import React from "react";
import LocationFetcher from "../components/LocationFetcher";
import { useLanguage } from "../context/languageUtils";

export default function Home({ cropData, cropLoading, cropError, coords }) {
  const { isHindi } = useLanguage();

  return (
    <div className="min-h-screen bg-green-50 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-green-800 leading-tight">
            {isHindi ? "कृषि मित्र में आपका स्वागत है" : "Welcome to KrishiMitra"}
          </h1>
          <p className="text-green-700 font-medium text-base sm:text-lg">
            {isHindi
              ? "Welcome to KrishiMitra • स्मार्ट खेती और सही फसल सलाह"
              : "कृषि मित्र • Smart AI Crop & Weather Guidance"}
          </p>
          <p className="text-gray-700 text-base sm:text-lg leading-relaxed">
            {isHindi
              ? "आपके खेत की लोकेशन, मौसम और मिट्टी के अनुसार सबसे उपयुक्त और लाभदायक फसलों की AI-आधारित जानकारी।"
              : "Your AI-powered farming companion for smart crop recommendations and personalized agricultural advice."}
          </p>
        </div>

        {/* Location Banner + Live Recommendations */}
        <LocationFetcher
          cropData={cropData}
          cropLoading={cropLoading}
          cropError={cropError}
          coords={coords}
        />
      </div>
    </div>
  );
}

import React from "react";
import LocationFetcher from "../components/LocationFetcher";

export default function Home({ cropData, cropLoading, cropError, coords }) {
  return (
    <div className="min-h-screen bg-green-50 flex flex-col items-center justify-center px-6 py-16 mt-20">
      {/* Hero Section */}
      <div className="text-center max-w-2xl">
        <h1 className="text-5xl font-extrabold text-green-800 mb-4">
          Welcome to KrishiMitra
        </h1>
        <h2 className="text-xl text-green-700 mb-2">
          कृषि मित्र में आपका स्वागत है
        </h2>
        <p className="text-gray-700 text-lg mb-12">
          Your AI-powered farming companion for smart crop recommendations and
          personalized agricultural advice
        </p>
      </div>

      {/* Location Card */}
      <div className="bg-white shadow-lg rounded-2xl p-8 max-w-md w-full text-center border border-gray-200">
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <span className="text-green-600 text-5xl">📍</span>
        </div>

        <h3 className="text-2xl font-bold text-gray-800">Share Your Location</h3>
        <p className="text-green-700 font-medium mb-2">
          अपना स्थान साझा करें
        </p>
        <p className="text-gray-600 mb-6">
          We need your location to provide personalized crop recommendations
          based on local weather and soil conditions.
        </p>

        {/* Use LocationFetcher */}
        <LocationFetcher
          cropData={cropData}
          cropLoading={cropLoading}
          cropError={cropError}
          coords={coords}
        />

        <p className="text-gray-500 text-sm mt-4">
          Your location data is secure and used only for crop recommendations
        </p>
      </div>
    </div>
  );
}

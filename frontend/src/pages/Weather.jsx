// src/pages/Weather.jsx
import React, { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

export default function Weather({ coords }) {
  const [resolvedCoords, setResolvedCoords] = useState(
    coords?.lat && coords?.lon ? coords : { lat: null, lon: null }
  );
  const [weatherState, setWeatherState] = useState({ key: null, data: null, error: null });
  const [geoError, setGeoError] = useState(
    coords?.lat && coords?.lon
      ? null
      : hasGeolocation
        ? null
        : "Geolocation is not supported by your browser."
  );

  const activeCoords = coords?.lat && coords?.lon ? coords : resolvedCoords;
  const coordKey =
    activeCoords.lat && activeCoords.lon
      ? `${Number(activeCoords.lat).toFixed(4)},${Number(activeCoords.lon).toFixed(4)}`
      : null;

  useEffect(() => {
    if (coordKey || !hasGeolocation) return;

    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!cancelled) {
          setResolvedCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        }
      },
      () => {
        if (!cancelled) {
          setGeoError("Location permission denied or unavailable. Please enable location access.");
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [coordKey]);

  useEffect(() => {
    if (!coordKey) return;

    let cancelled = false;
    fetch(`${API_BASE}/weather?lat=${activeCoords.lat}&lon=${activeCoords.lon}`)
      .then(async (res) => {
        const text = await res.text();
        let data;
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          throw new Error("Weather service returned an invalid response");
        }
        if (!res.ok || data.error) {
          throw new Error(data.error || "Unable to fetch weather data");
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) {
          setWeatherState({ key: coordKey, data, error: null });
        }
      })
      .catch((err) => {
        console.error("Weather fetch error:", err);
        if (!cancelled) {
          setWeatherState({
            key: coordKey,
            data: null,
            error: err.message || "Unable to fetch weather data",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [coordKey, activeCoords.lat, activeCoords.lon]);

  const loading = Boolean(!geoError && (!coordKey || weatherState.key !== coordKey));
  const error = geoError || (weatherState.key === coordKey ? weatherState.error : null);
  const current = weatherState.key === coordKey ? weatherState.data?.current : null;

  const weatherData = current
    ? [
        {
          title: "Temperature",
          value: current.temperature !== null ? `${current.temperature}${current.temperatureUnit}` : "N/A",
        },
        {
          title: "Humidity",
          value: current.humidity !== null ? `${current.humidity}${current.humidityUnit}` : "N/A",
        },
        {
          title: "Wind Speed",
          value: current.windSpeed !== null ? `${current.windSpeed} ${current.windSpeedUnit}` : "N/A",
        },
        {
          title: "Soil Moisture",
          value: current.soilMoisture !== null ? `${current.soilMoisture}${current.soilMoistureUnit}` : "N/A",
        },
        {
          title: "Rainfall",
          value: current.rainfall !== null ? `${current.rainfall} ${current.rainfallUnit}` : "N/A",
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-6 mt-20">
      <h2 className="text-3xl font-bold text-center text-green-800 mb-4">
        Weather Data
      </h2>
      {coordKey && (
        <p className="text-center text-sm text-gray-500 mb-12">
          Coordinates: {Number(activeCoords.lat).toFixed(4)}, {Number(activeCoords.lon).toFixed(4)}
        </p>
      )}

      {loading && (
        <p className="text-center text-gray-600 mt-10">Loading live weather data...</p>
      )}

      {!loading && error && (
        <div className="max-w-md mx-auto bg-red-50 border border-red-300 text-red-700 rounded-xl p-4 text-center">
          {error}
        </div>
      )}

      {!loading && !error && weatherData.length > 0 && (
        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
          {weatherData.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl shadow-md p-6 text-center border border-gray-200"
            >
              <h3 className="text-lg font-semibold text-green-700">{item.title}</h3>
              <p className="text-xl mt-2">{item.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

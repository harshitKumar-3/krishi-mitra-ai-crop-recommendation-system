import React, { useEffect, useState } from "react";
import { useLanguage } from "../context/languageUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

export default function Weather({ coords }) {
  const { isHindi } = useLanguage();
  const [resolvedCoords, setResolvedCoords] = useState(
    coords?.lat && coords?.lon ? coords : { lat: null, lon: null }
  );
  const [weatherState, setWeatherState] = useState({ key: null, data: null, error: null });
  const [geoError, setGeoError] = useState(
    coords?.lat && coords?.lon
      ? null
      : hasGeolocation
        ? null
        : "LOCATION_UNSUPPORTED"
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
          setGeoError("LOCATION_DENIED");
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
          throw new Error("WEATHER_INVALID_RESPONSE");
        }
        if (!res.ok || data.error) {
          throw new Error(data.error || "WEATHER_FETCH_ERROR");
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
            error: err.message || "WEATHER_FETCH_ERROR",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [coordKey, activeCoords.lat, activeCoords.lon]);

  const loading = Boolean(!geoError && (!coordKey || weatherState.key !== coordKey));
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
  const rawWeatherError = weatherState.key === coordKey ? weatherState.error : null;
  const resolvedWeatherError =
    rawWeatherError === "WEATHER_INVALID_RESPONSE"
      ? isHindi
        ? "मौसम सेवा से सही जानकारी नहीं मिली।"
        : "Weather service returned an invalid response"
      : rawWeatherError === "WEATHER_FETCH_ERROR"
        ? isHindi
          ? "मौसम की जानकारी लोड नहीं हो सकी।"
          : "Unable to fetch weather data"
        : rawWeatherError;
  const error = resolvedGeoError || resolvedWeatherError;
  const current = weatherState.key === coordKey ? weatherState.data?.current : null;
  const naLabel = isHindi ? "उपलब्ध नहीं" : "N/A";

  const weatherData = current
    ? [
        {
          title: isHindi ? "तापमान" : "Temperature",
          value:
            current.temperature !== null
              ? `${current.temperature}${current.temperatureUnit}`
              : naLabel,
        },
        {
          title: isHindi ? "नमी (आर्द्रता)" : "Humidity",
          value:
            current.humidity !== null
              ? `${current.humidity}${current.humidityUnit}`
              : naLabel,
        },
        {
          title: isHindi ? "हवा की गति" : "Wind Speed",
          value:
            current.windSpeed !== null
              ? `${current.windSpeed} ${current.windSpeedUnit}`
              : naLabel,
        },
        {
          title: isHindi ? "मिट्टी की नमी" : "Soil Moisture",
          value:
            current.soilMoisture !== null
              ? `${current.soilMoisture}${current.soilMoistureUnit}`
              : naLabel,
        },
        {
          title: isHindi ? "बारिश" : "Rainfall",
          value:
            current.rainfall !== null
              ? `${current.rainfall} ${current.rainfallUnit}`
              : naLabel,
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-16 px-4 sm:px-6">
      <h2 className="text-3xl font-bold text-center text-green-800 mb-3">
        {isHindi ? "ताज़ा मौसम की जानकारी" : "Weather Data"}
      </h2>
      {coordKey && (
        <p className="text-center text-sm text-gray-500 mb-10">
          {isHindi ? "निर्देशांक:" : "Coordinates:"}{" "}
          {Number(activeCoords.lat).toFixed(4)}, {Number(activeCoords.lon).toFixed(4)}
        </p>
      )}

      {loading && (
        <p className="text-center text-gray-600 mt-10">
          {isHindi ? "ताज़ा मौसम डेटा लोड हो रहा है..." : "Loading live weather data..."}
        </p>
      )}

      {!loading && error && (
        <div className="max-w-md mx-auto bg-red-50 border border-red-300 text-red-700 rounded-xl p-4 text-center">
          {error}
        </div>
      )}

      {!loading && !error && weatherData.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 max-w-5xl mx-auto">
          {weatherData.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl shadow-md p-6 text-center border border-gray-200"
            >
              <h3 className="text-lg font-semibold text-green-700">{item.title}</h3>
              <p className="text-xl font-bold text-gray-800 mt-2">{item.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from "react";
import CropGuide from "../pages/CropGuide";


const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const hasGeolocation = typeof navigator !== "undefined" && Boolean(navigator.geolocation);

function LocationFetcher({
  cropData: sharedCropData,
  cropLoading: sharedLoading,
  cropError: sharedError,
  coords: sharedCoords,
}) {
  const usesSharedState = sharedLoading !== undefined;
  const [coords, setCoords] = useState({ lat: null, lon: null });
  const [soilData, setSoilData] = useState(null);
  const [loading, setLoading] = useState(!usesSharedState && hasGeolocation);
  const [error, setError] = useState(
    !usesSharedState && !hasGeolocation ? "Geolocation is not supported by your browser." : null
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
            `${API_BASE}/test-recommendation?lat=${latitude}&lon=${longitude}`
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
            setError(err.message || "Unable to fetch crop recommendations");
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
          setError("Location access denied or unavailable.");
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [usesSharedState]);

  const activeCoords = usesSharedState ? sharedCoords || { lat: null, lon: null } : coords;
  const activeLoading = usesSharedState ? sharedLoading : loading;
  const activeError = usesSharedState ? sharedError : error;
  const activeData = usesSharedState ? sharedCropData : soilData;

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">
        {activeCoords.lat && activeCoords.lon ? "Location Detected" : "Fetching Your Location..."}
      </h1>
      {activeCoords.lat && activeCoords.lon && (
        <p className="text-sm text-gray-600 mb-3">
          Coordinates: {activeCoords.lat.toFixed(4)}, {activeCoords.lon.toFixed(4)}
        </p>
      )}

      {activeLoading && <p className="text-gray-600">Loading crop recommendations...</p>}
      {!activeLoading && activeError && (
        <p className="text-red-600 text-sm">{activeError}</p>
      )}
      {!activeLoading && !activeError && activeData && (
        <CropGuide
          soilData={activeData}
          latitude={activeCoords.lat}
          longitude={activeCoords.lon}
        />
      )}
    </div>
  );
}

export default LocationFetcher;


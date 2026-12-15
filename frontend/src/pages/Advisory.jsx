import React, { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

const INPUT_OPTIONS = [
  "Organic fertilizers",
  "Pesticide spray",
  "Fungicide",
  "None",
];

export default function Advisory() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [landSize, setLandSize] = useState("");
  const [soilType, setSoilType] = useState("");
  const [irrigationSource, setIrrigationSource] = useState("");
  const [selectedCrop, setSelectedCrop] = useState("");
  const [previousCrops, setPreviousCrops] = useState([]);
  const [inputsUsed, setInputsUsed] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [savedAdvisory, setSavedAdvisory] = useState(null);

  const handleAddCrop = () => {
    if (selectedCrop && !previousCrops.includes(selectedCrop)) {
      setPreviousCrops([...previousCrops, selectedCrop]);
      setSelectedCrop("");
    }
  };

  const handleToggleInput = (item) => {
    setInputsUsed((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setLandSize("");
    setSoilType("");
    setIrrigationSource("");
    setSelectedCrop("");
    setPreviousCrops([]);
    setInputsUsed([]);
    setError(null);
    setSavedAdvisory(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/advisory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          landSize: Number(landSize),
          soilType,
          irrigationSource,
          previousCrops,
          inputsUsed,
        }),
      });

      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("Server returned an invalid response.");
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit advisory request.");
      }

      setSavedAdvisory(data.advisory);
    } catch (err) {
      setError(err.message || "Unable to submit advisory request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (savedAdvisory) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center px-4 pt-24 pb-12">
        <div className="bg-white shadow-lg rounded-2xl p-8 max-w-2xl w-full">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-green-700 mb-2">
              Thank you, {savedAdvisory.name}! Your advisory request has been saved.
            </h2>
            <p className="text-gray-700 text-lg mb-4">
              धन्यवाद! आपका सलाह अनुरोध सुरक्षित कर लिया गया है।
            </p>
          </div>

          {savedAdvisory.aiAdvice ? (
            <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-5 text-left">
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                Personalized AI Agricultural Advice
              </h3>
              <p className="text-gray-700 whitespace-pre-line text-sm leading-relaxed">
                {savedAdvisory.aiAdvice}
              </p>
            </div>
          ) : (
            <p className="text-sm text-gray-600 text-center mt-2">
              AI advice is temporarily unavailable, but your farm details have been saved.
            </p>
          )}

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={handleReset}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 py-12 px-6 mt-16">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
          Personalized Advisory
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Share your farming details to get personalized recommendations.
        </p>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Name / नाम
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="mt-2 border rounded-lg px-4 py-2 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Phone Number / फ़ोन नंबर
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  required
                  className="mt-2 border rounded-lg px-4 py-2 w-full"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">
                Land Size (acres) / भूमि का आकार (एकड़)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={landSize}
                onChange={(e) => setLandSize(e.target.value)}
                placeholder="E.g. 2.5 acres"
                required
                className="mt-2 border rounded-lg px-4 py-2 w-full"
              />
            </div>
          </div>

          {/* Soil & Irrigation */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Soil & Irrigation</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Soil Type / मिट्टी का प्रकार
                </label>
                <select
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  className="mt-2 border rounded-lg px-4 py-2 w-full"
                  required
                >
                  <option value="">Select soil type</option>
                  <option value="sandy">Sandy</option>
                  <option value="clay">Clay</option>
                  <option value="loamy">Loamy</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Irrigation Source / सिंचाई का साधन
                </label>
                <select
                  value={irrigationSource}
                  onChange={(e) => setIrrigationSource(e.target.value)}
                  className="mt-2 border rounded-lg px-4 py-2 w-full"
                  required
                >
                  <option value="">Select irrigation type</option>
                  <option value="canal">Canal</option>
                  <option value="tubeWell">Tube Well</option>
                  <option value="rainfed">Rainfed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Previous Crops */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Previous Crops</h2>
            <label className="block text-sm font-medium text-gray-700">
              Crop History / पिछली फसलें
            </label>
            <div className="flex gap-2 mt-2">
              <select
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="border rounded-lg px-4 py-2 w-full"
              >
                <option value="">Select a crop</option>
                <option value="wheat">Wheat</option>
                <option value="rice">Rice</option>
                <option value="maize">Maize</option>
              </select>
              <button
                type="button"
                onClick={handleAddCrop}
                className="bg-green-500 text-white px-4 rounded-lg"
              >
                Add
              </button>
            </div>
            {previousCrops.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {previousCrops.map((crop) => (
                  <span
                    key={crop}
                    className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm capitalize"
                  >
                    {crop}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Pesticides & Fertilizers */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Pesticides & Fertilizers</h2>
            <div className="grid md:grid-cols-2 gap-2">
              {INPUT_OPTIONS.map((item, index) => (
                <label key={index} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={inputsUsed.includes(item)}
                    onChange={() => handleToggleInput(item)}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white py-3 rounded-lg text-lg font-semibold"
          >
            {submitting ? "Submitting... / जमा हो रहा है..." : "Submit / जमा करें"}
          </button>
        </form>
      </div>
    </div>
  );
}

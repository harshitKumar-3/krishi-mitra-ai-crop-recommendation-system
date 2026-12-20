import React, { useState, useEffect } from "react";
import { useLanguage } from "../context/languageUtils";
import FormattedAiText from "../components/FormattedAiText";
import PhoneNumberInput from "../components/PhoneNumberInput";
import {
  detectTextLanguage,
  satisfiesTargetLanguage,
} from "../utils/languageDetect";
import {
  validatePhoneInput,
  getPhoneErrorMessage,
} from "../utils/phoneValidation";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

const INPUT_OPTIONS = [
  { value: "Organic fertilizers", hi: "जैविक खाद", en: "Organic fertilizers" },
  { value: "Pesticide spray", hi: "कीटनाशक छिड़काव", en: "Pesticide spray" },
  { value: "Fungicide", hi: "फफूंदनाशक दवा", en: "Fungicide" },
  { value: "None", hi: "कोई नहीं", en: "None" },
];

const CROP_LABELS = {
  wheat: { hi: "गेहूँ", en: "Wheat" },
  rice: { hi: "धान (चावल)", en: "Rice" },
  maize: { hi: "मक्का", en: "Maize" },
};

const SOIL_LABELS = {
  sandy: { hi: "रेतीली मिट्टी", en: "Sandy" },
  clay: { hi: "चिकनी मिट्टी", en: "Clay" },
  loamy: { hi: "दोमट मिट्टी", en: "Loamy" },
};

const IRRIGATION_LABELS = {
  canal: { hi: "नहर", en: "Canal" },
  tubeWell: { hi: "ट्यूबवेल / बोरवेल", en: "Tube Well" },
  rainfed: { hi: "बारिश पर आधारित", en: "Rainfed" },
};

export default function Advisory() {
  const { lang, isHindi } = useLanguage();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("IN");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [landSize, setLandSize] = useState("");
  const [soilType, setSoilType] = useState("");
  const [irrigationSource, setIrrigationSource] = useState("");
  const [selectedCrop, setSelectedCrop] = useState("");
  const [previousCrops, setPreviousCrops] = useState([]);
  const [inputsUsed, setInputsUsed] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [savedAdvisory, setSavedAdvisory] = useState(null);
  const [adviceTranslations, setAdviceTranslations] = useState({});
  const [failedTranslationKeys, setFailedTranslationKeys] = useState({});

  const handleAddCrop = () => {
    if (selectedCrop && !previousCrops.includes(selectedCrop)) {
      setPreviousCrops([...previousCrops, selectedCrop]);
      setSelectedCrop("");
    }
  };

  const handleRemoveCrop = (cropToRemove) => {
    setPreviousCrops((prev) => prev.filter((c) => c !== cropToRemove));
  };

  const handleToggleInput = (item) => {
    setInputsUsed((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setPhoneCountry("IN");
    setPhoneTouched(false);
    setLandSize("");
    setSoilType("");
    setIrrigationSource("");
    setSelectedCrop("");
    setPreviousCrops([]);
    setInputsUsed([]);
    setError(null);
    setSavedAdvisory(null);
    setAdviceTranslations({});
    setFailedTranslationKeys({});
  };

  useEffect(() => {
    if (!savedAdvisory?.aiAdvice) return;
    const key = `${savedAdvisory.id}:${lang}`;
    if (adviceTranslations[key] || failedTranslationKeys[key]) return;
    if (satisfiesTargetLanguage(savedAdvisory.aiAdvice, lang)) return;

    const controller = new AbortController();
    let cancelled = false;

    fetch(`${API_BASE}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texts: [savedAdvisory.aiAdvice],
        targetLang: lang,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        if (!res.ok) {
          throw new Error(data.error || "Failed to translate advisory.");
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        const translated = data?.results?.[0];
        if (translated?.text) {
          setAdviceTranslations((prev) => ({
            ...prev,
            [key]: {
              text: translated.text,
              responseLanguage:
                translated.responseLanguage || detectTextLanguage(translated.text),
              languageMismatch: Boolean(translated.languageMismatch),
            },
          }));
        } else {
          setFailedTranslationKeys((prev) => ({ ...prev, [key]: true }));
        }
      })
      .catch((err) => {
        if (!cancelled && err?.name !== "AbortError") {
          setFailedTranslationKeys((prev) => ({ ...prev, [key]: true }));
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [savedAdvisory, lang, adviceTranslations, failedTranslationKeys]);

  const phoneCheck = validatePhoneInput(phone, phoneCountry, { required: true });
  const isPhoneInvalid =
    (phone.trim().length > 0 || phoneTouched) && !phoneCheck.isValid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPhoneTouched(true);
    if (!phoneCheck.isValid) {
      setError(getPhoneErrorMessage(phoneCheck.errorCode, isHindi));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/advisory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: phoneCheck.normalized,
          phoneCountry,
          landSize: Number(landSize),
          soilType,
          irrigationSource,
          previousCrops,
          inputsUsed,
          lang,
        }),
      });

      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          isHindi
            ? "सर्वर से सही जवाब नहीं मिला।"
            : "Server returned an invalid response."
        );
      }

      if (!res.ok) {
        throw new Error(
          data.error ||
            (isHindi
              ? "सलाह अनुरोध जमा करने में समस्या आई।"
              : "Failed to submit advisory request.")
        );
      }

      setSavedAdvisory(data.advisory);
      if (data.advisory?.aiAdvice) {
        const initialLang =
          data.advisory.responseLanguage ||
          detectTextLanguage(data.advisory.aiAdvice) ||
          lang;
        setAdviceTranslations({
          [`${data.advisory.id}:${initialLang}`]: {
            text: data.advisory.aiAdvice,
            responseLanguage: initialLang,
            languageMismatch: Boolean(data.advisory.languageMismatch),
          },
        });
        setFailedTranslationKeys({});
      }
    } catch (err) {
      setError(
        err.message ||
          (isHindi
            ? "सलाह अनुरोध जमा नहीं हो सका।"
            : "Unable to submit advisory request.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (savedAdvisory) {
    const activeKey = `${savedAdvisory.id}:${lang}`;
    const cachedAdvice = adviceTranslations[activeKey];
    const originalAdviceLang =
      savedAdvisory.responseLanguage ||
      detectTextLanguage(savedAdvisory.aiAdvice) ||
      lang;
    const displayedAdviceText = cachedAdvice?.text || savedAdvisory.aiAdvice;
    const displayedAdviceLang = cachedAdvice
      ? cachedAdvice.responseLanguage
      : originalAdviceLang;
    const displayedMismatch = cachedAdvice
      ? Boolean(cachedAdvice.languageMismatch)
      : Boolean(
          savedAdvisory.aiAdvice &&
            !satisfiesTargetLanguage(savedAdvisory.aiAdvice, lang)
        );
    const isTranslatingAdvice = Boolean(
      savedAdvisory.aiAdvice &&
        !cachedAdvice &&
        !failedTranslationKeys[activeKey] &&
        !satisfiesTargetLanguage(savedAdvisory.aiAdvice, lang)
    );

    return (
      <div className="min-h-screen bg-green-50 pt-28 pb-14 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-2xl border border-green-100 p-6 sm:p-10 space-y-6">
          <div className="text-center border-b border-green-100 pb-6">
            <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full mb-3">
              {isHindi ? "अनुरोध सुरक्षित हो गया" : "Request Saved"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-green-800">
              {isHindi
                ? `धन्यवाद, ${savedAdvisory.name}! आपकी खेती की जानकारी सुरक्षित कर ली गई है।`
                : `Thank you, ${savedAdvisory.name}! Your advisory request has been saved.`}
            </h2>
          </div>

          {/* Submitted Farm Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-gray-50 rounded-xl p-4 text-sm">
            <div>
              <p className="text-gray-500">{isHindi ? "ज़मीन" : "Land Size"}</p>
              <p className="font-semibold text-gray-800">
                {savedAdvisory.landSize} {isHindi ? "एकड़" : "acres"}
              </p>
            </div>
            <div>
              <p className="text-gray-500">{isHindi ? "मिट्टी" : "Soil Type"}</p>
              <p className="font-semibold text-gray-800">
                {SOIL_LABELS[savedAdvisory.soilType]?.[lang] || savedAdvisory.soilType}
              </p>
            </div>
            <div>
              <p className="text-gray-500">{isHindi ? "सिंचाई" : "Irrigation"}</p>
              <p className="font-semibold text-gray-800">
                {IRRIGATION_LABELS[savedAdvisory.irrigationSource]?.[lang] ||
                  savedAdvisory.irrigationSource}
              </p>
            </div>
            <div>
              <p className="text-gray-500">{isHindi ? "पिछली फसलें" : "Previous Crops"}</p>
              <p className="font-semibold text-gray-800">
                {savedAdvisory.previousCrops?.length
                  ? savedAdvisory.previousCrops
                      .map((c) => CROP_LABELS[c]?.[lang] || c)
                      .join(", ")
                  : isHindi
                    ? "कोई नहीं"
                    : "None"}
              </p>
            </div>
          </div>

          {/* AI Advice Box */}
          {savedAdvisory.aiAdvice ? (
            <div className="bg-green-50 border-l-4 border-green-600 rounded-xl p-6 text-left shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                <h3 className="text-lg sm:text-xl font-bold text-green-900">
                  🌾{" "}
                  {isHindi
                    ? "आपके खेत के लिए व्यक्तिगत AI सलाह"
                    : "Personalized AI Agricultural Advice"}
                </h3>
                {displayedAdviceLang && (
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      displayedMismatch
                        ? "bg-amber-100 text-amber-900"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {displayedAdviceLang === "hi"
                      ? isHindi
                        ? "भाषा: हिंदी"
                        : "Language: Hindi"
                      : isHindi
                        ? "भाषा: अंग्रेज़ी (हिंदी अनुवाद उपलब्ध नहीं)"
                        : "Language: English"}
                  </span>
                )}
              </div>
              {isTranslatingAdvice && (
                <p className="text-xs font-medium text-green-700 mb-2 animate-pulse">
                  {isHindi
                    ? "हिंदी में अनुवाद हो रहा है..."
                    : "Translating advice to English..."}
                </p>
              )}
              <FormattedAiText
                text={displayedAdviceText}
                className="text-sm sm:text-base"
              />
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-sm text-amber-900">
              {isHindi
                ? "AI सलाह अभी उपलब्ध नहीं हो सकी, लेकिन आपका फॉर्म विवरण सुरक्षित कर लिया गया है।"
                : "AI advice is temporarily unavailable, but your farm details have been saved."}
            </div>
          )}

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="bg-green-700 hover:bg-green-800 text-white px-6 py-2.5 rounded-lg font-semibold transition"
            >
              {isHindi ? "नया सलाह अनुरोध भरें" : "Submit Another Request"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto bg-white shadow-lg rounded-2xl border border-green-100 p-6 sm:p-10">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-green-800 mb-2">
            {isHindi ? "व्यक्तिगत कृषि सलाह" : "Personalized Advisory"}
          </h1>
          <p className="text-gray-600 text-base">
            {isHindi
              ? "अपने खेत, मिट्टी और सिंचाई की जानकारी भरें और तुरंत AI खेती सलाह पाएं।"
              : "Share your farming details to receive personalized crop and soil recommendations."}
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-300 text-red-700 rounded-xl p-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <section className="bg-gray-50/70 rounded-xl p-5 sm:p-6 border border-gray-100 space-y-5">
            <h2 className="text-lg font-bold text-green-900 border-b border-gray-200 pb-2">
              {isHindi ? "1. बुनियादी जानकारी" : "1. Basic Information"}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "किसान का नाम *" : "Name *"}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isHindi ? "अपना नाम लिखें" : "Enter your name"}
                  required
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full bg-white focus:ring-2 focus:ring-green-500 focus:outline-none"
                />
              </div>
              <PhoneNumberInput
                id="advisory-phone"
                label={isHindi ? "मोबाइल नंबर *" : "Phone Number *"}
                countryCode={phoneCountry}
                onCountryChange={(nextCountry) => {
                  setPhoneCountry(nextCountry);
                  setError(null);
                }}
                value={phone}
                onChange={(nextVal) => {
                  setPhone(nextVal);
                  setError(null);
                }}
                onBlur={() => setPhoneTouched(true)}
                required={true}
                isHindi={isHindi}
                showError={phoneTouched}
                bgWhite={true}
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "ज़मीन का आकार (एकड़) *" : "Land Size (acres) *"}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={landSize}
                  onChange={(e) => setLandSize(e.target.value)}
                  placeholder={isHindi ? "उदा. 2.5" : "E.g. 2.5"}
                  required
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full bg-white focus:ring-2 focus:ring-green-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Soil & Irrigation */}
          <section className="bg-gray-50/70 rounded-xl p-5 sm:p-6 border border-gray-100 space-y-5">
            <h2 className="text-lg font-bold text-green-900 border-b border-gray-200 pb-2">
              {isHindi ? "2. मिट्टी और सिंचाई" : "2. Soil & Irrigation"}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "मिट्टी का प्रकार *" : "Soil Type *"}
                </label>
                <select
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full bg-white focus:ring-2 focus:ring-green-500 focus:outline-none"
                  required
                >
                  <option value="">
                    {isHindi ? "मिट्टी चुनें" : "Select soil type"}
                  </option>
                  <option value="sandy">{SOIL_LABELS.sandy[lang]}</option>
                  <option value="clay">{SOIL_LABELS.clay[lang]}</option>
                  <option value="loamy">{SOIL_LABELS.loamy[lang]}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "सिंचाई का साधन *" : "Irrigation Source *"}
                </label>
                <select
                  value={irrigationSource}
                  onChange={(e) => setIrrigationSource(e.target.value)}
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full bg-white focus:ring-2 focus:ring-green-500 focus:outline-none"
                  required
                >
                  <option value="">
                    {isHindi ? "सिंचाई का साधन चुनें" : "Select irrigation type"}
                  </option>
                  <option value="canal">{IRRIGATION_LABELS.canal[lang]}</option>
                  <option value="tubeWell">{IRRIGATION_LABELS.tubeWell[lang]}</option>
                  <option value="rainfed">{IRRIGATION_LABELS.rainfed[lang]}</option>
                </select>
              </div>
            </div>
          </section>

          {/* Previous Crops & Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-gray-50/70 rounded-xl p-5 sm:p-6 border border-gray-100 space-y-4">
              <h2 className="text-lg font-bold text-green-900 border-b border-gray-200 pb-2">
                {isHindi ? "3. पिछली फसलें" : "3. Previous Crops"}
              </h2>
              <label className="block text-sm font-medium text-gray-700">
                {isHindi ? "पिछली बोई गई फसल चुनें" : "Select crop history"}
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full bg-white focus:ring-2 focus:ring-green-500 focus:outline-none"
                >
                  <option value="">
                    {isHindi ? "फसल चुनें" : "Select a crop"}
                  </option>
                  <option value="wheat">{CROP_LABELS.wheat[lang]}</option>
                  <option value="rice">{CROP_LABELS.rice[lang]}</option>
                  <option value="maize">{CROP_LABELS.maize[lang]}</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddCrop}
                  className="bg-green-600 hover:bg-green-700 text-white px-5 rounded-lg font-medium shrink-0 transition"
                >
                  {isHindi ? "जोड़ें" : "Add"}
                </button>
              </div>
              {previousCrops.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {previousCrops.map((crop) => (
                    <span
                      key={crop}
                      className="inline-flex items-center gap-1.5 bg-green-100 text-green-900 px-3 py-1 rounded-full text-sm font-medium"
                    >
                      {CROP_LABELS[crop]?.[lang] || crop}
                      <button
                        type="button"
                        onClick={() => handleRemoveCrop(crop)}
                        aria-label={`Remove ${crop}`}
                        className="text-green-700 hover:text-red-600 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-gray-50/70 rounded-xl p-5 sm:p-6 border border-gray-100 space-y-4">
              <h2 className="text-lg font-bold text-green-900 border-b border-gray-200 pb-2">
                {isHindi ? "4. खाद और दवाई का उपयोग" : "4. Pesticides & Fertilizers"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {INPUT_OPTIONS.map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 bg-white border border-gray-200 rounded-lg px-3 py-2.5 cursor-pointer hover:border-green-400"
                  >
                    <input
                      type="checkbox"
                      checked={inputsUsed.includes(item.value)}
                      onChange={() => handleToggleInput(item.value)}
                      className="accent-green-600 w-4 h-4"
                    />
                    <span className="text-sm text-gray-800">{item[lang]}</span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <button
            type="submit"
            disabled={submitting || isPhoneInvalid}
            className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white py-3.5 rounded-xl text-lg font-semibold shadow-sm transition"
          >
            {submitting
              ? isHindi
                ? "AI सलाह तैयार हो रही है..."
                : "Generating AI Advice..."
              : isHindi
                ? "सलाह प्राप्त करें / जमा करें"
                : "Get Advisory / Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}

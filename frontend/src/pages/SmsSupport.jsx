import React, { useState, useEffect, useMemo } from "react";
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
const STORAGE_KEY = "smsRequests";

function loadOwnRequests() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SMSSupport() {
  const { lang, isHindi } = useLanguage();
  const [requests, setRequests] = useState(loadOwnRequests);
  const [gatewayConfigured, setGatewayConfigured] = useState(false);

  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("IN");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [location, setLocation] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [failedTranslationKeys, setFailedTranslationKeys] = useState({});

  const phoneCheck = validatePhoneInput(phone, phoneCountry, { required: true });
  const isPhoneInvalid =
    (phone.trim().length > 0 || phoneTouched) && !phoneCheck.isValid;

  const pendingRecords = useMemo(() => {
    return requests.filter((req) => {
      if (!req?.id) return false;
      if (req.translations?.[lang]) return false;
      if (failedTranslationKeys[`${req.id}:${lang}`]) return false;
      const qNeeds =
        Boolean(req.question) && !satisfiesTargetLanguage(req.question, lang);
      const rNeeds =
        Boolean(req.response) && !satisfiesTargetLanguage(req.response, lang);
      return qNeeds || rNeeds;
    });
  }, [requests, lang, failedTranslationKeys]);

  const isTranslatingHistory = pendingRecords.length > 0;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // Ignore storage errors
    }
  }, [requests]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/sms/status`)
      .then(async (res) => {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      })
      .then((data) => {
        if (!cancelled && typeof data.smsGatewayConfigured === "boolean") {
          setGatewayConfigured(data.smsGatewayConfigured);
        }
      })
      .catch(() => {
        // Keep safe default (false)
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!pendingRecords.length) return;

    const items = [];
    const selectedRecordIds = new Set();

    for (const req of pendingRecords) {
      const qNeeds =
        Boolean(req.question) && !satisfiesTargetLanguage(req.question, lang);
      const rNeeds =
        Boolean(req.response) && !satisfiesTargetLanguage(req.response, lang);
      const neededCount = (qNeeds ? 1 : 0) + (rNeeds ? 1 : 0);

      if (items.length + neededCount > 24 && selectedRecordIds.size > 0) {
        break;
      }

      selectedRecordIds.add(req.id);
      if (qNeeds) {
        items.push({ id: req.id, field: "question", text: req.question });
      }
      if (rNeeds) {
        items.push({ id: req.id, field: "response", text: req.response });
      }
    }

    if (!items.length) return;

    const controller = new AbortController();
    let cancelled = false;

    fetch(`${API_BASE}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texts: items.map((item) => item.text),
        targetLang: lang,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        if (!res.ok) {
          throw new Error(data.error || "Translation failed.");
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        const results = Array.isArray(data?.results) ? data.results : [];
        const updatesById = new Map();

        items.forEach((item, idx) => {
          const translated = results[idx];
          if (!updatesById.has(item.id)) {
            updatesById.set(item.id, {});
          }
          if (translated?.text) {
            updatesById.get(item.id)[item.field] = translated;
          }
        });

        const failedIds = [];
        setRequests((prev) =>
          prev.map((req) => {
            if (!selectedRecordIds.has(req.id)) return req;
            const upd = updatesById.get(req.id) || {};
            const qEntry = upd.question;
            const rEntry = upd.response;

            const qOk =
              !req.question ||
              satisfiesTargetLanguage(req.question, lang) ||
              (qEntry?.text && !qEntry.languageMismatch);
            const rOk =
              !req.response ||
              satisfiesTargetLanguage(req.response, lang) ||
              (rEntry?.text && !rEntry.languageMismatch);

            if (!qOk || !rOk) {
              failedIds.push(`${req.id}:${lang}`);
            }

            const nextQuestion = qEntry?.text || req.question;
            const nextResponse = rEntry?.text || req.response;
            const nextResponseLang = nextResponse
              ? rEntry?.responseLanguage || detectTextLanguage(nextResponse)
              : null;

            return {
              ...req,
              translations: {
                ...(req.translations || {}),
                [lang]: {
                  question: nextQuestion,
                  response: nextResponse,
                  responseLanguage: nextResponseLang,
                  languageMismatch: !rOk,
                },
              },
            };
          })
        );

        if (failedIds.length) {
          setFailedTranslationKeys((prev) => {
            const next = { ...prev };
            failedIds.forEach((k) => {
              next[k] = true;
            });
            return next;
          });
        }
      })
      .catch((err) => {
        if (!cancelled && err?.name !== "AbortError") {
          setFailedTranslationKeys((prev) => {
            const next = { ...prev };
            selectedRecordIds.forEach((id) => {
              next[`${id}:${lang}`] = true;
            });
            return prev === next ? prev : next;
          });
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [pendingRecords, lang]);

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
      const res = await fetch(`${API_BASE}/sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneCheck.normalized,
          phoneCountry,
          location,
          question,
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
              ? "अनुरोध पूरा करने में समस्या आई।"
              : "Failed to process SMS request.")
        );
      }

      if (data.sms) {
        setRequests((prev) => [data.sms, ...prev]);
        setGatewayConfigured(Boolean(data.sms.smsGatewayConfigured));
      }

      setPhone("");
      setPhoneCountry("IN");
      setPhoneTouched(false);
      setLocation("");
      setQuestion("");
    } catch (err) {
      setError(
        err.message ||
          (isHindi
            ? "अनुरोध पूरा नहीं हो सका।"
            : "Unable to process SMS request.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-green-800 mb-2">
            {isHindi ? "SMS सहायता" : "SMS Support"}
          </h1>
          <p className="text-gray-700 text-base">
            {isHindi
              ? "अपना सवाल लिखें — AI द्वारा खेती का जवाब यहीं तैयार होकर सेव हो जाएगा।"
              : "Ask your farming question to receive an AI-generated reply saved in your request history."}
          </p>
        </div>

        {/* Truthful SMS Gateway Notice */}
        {!gatewayConfigured && (
          <div className="max-w-4xl mx-auto mb-8 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl px-5 py-4 text-sm shadow-sm">
            <p className="font-bold mb-1">
              ⚠️{" "}
              {isHindi
                ? "SMS डिलीवरी उपलब्ध नहीं है (केवल AI उत्तर और रिकॉर्ड मोड)"
                : "SMS Delivery Unavailable (No SMS Gateway Configured)"}
            </p>
            <p>
              {isHindi
                ? "इस समय कोई असली SMS गेटवे (जैसे Twilio/MSG91) जुड़ा नहीं है। आपका प्रश्न AI द्वारा प्रोसेस करके यहीं स्क्रीन पर उत्तर दिखाया जाता है और सुरक्षित रखा जाता है — आपके फोन पर असली SMS नहीं भेजा जाता।"
                : "No real SMS gateway is configured on the server. Your request is processed by AI and saved locally, and the reply is shown below — no actual SMS is sent to your mobile phone."}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Side: Form */}
          <div className="lg:col-span-5 bg-white shadow-md rounded-2xl border border-green-100 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-green-900 mb-6">
              {isHindi ? "खेती का सवाल पूछें" : "Submit Crop Query"}
            </h2>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <PhoneNumberInput
                id="sms-phone"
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
              />

              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  {isHindi ? "गाँव / जिला / राज्य *" : "Location *"}
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={
                    isHindi
                      ? "उदा. मेरठ, उत्तर प्रदेश"
                      : "Village, District, State"
                  }
                  required
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full focus:ring-2 focus:ring-green-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  {isHindi ? "आपका प्रश्न *" : "Your Question *"}
                </label>
                <textarea
                  rows="4"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    isHindi
                      ? "फसल, मौसम, खाद या कीट के बारे में पूछें..."
                      : "Ask about crops, weather, fertilizers, or pests..."
                  }
                  required
                  className="border border-gray-300 rounded-lg px-4 py-2.5 w-full focus:ring-2 focus:ring-green-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || isPhoneInvalid}
                className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white py-3 rounded-xl text-base font-semibold transition"
              >
                {submitting
                  ? isHindi
                    ? "AI उत्तर तैयार हो रहा है..."
                    : "Generating AI Reply..."
                  : isHindi
                    ? "📩 प्रश्न भेजें (AI उत्तर पाएं)"
                    : "📩 Process Query & Generate Reply"}
              </button>
            </form>
          </div>

          {/* Right Side: History (Current Browser Only) */}
          <div className="lg:col-span-7 bg-white shadow-md rounded-2xl border border-green-100 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
              <h2 className="text-xl font-bold text-green-900">
                {isHindi
                  ? "आपके पूछे गए सवाल (इस ब्राउज़र का इतिहास)"
                  : "Your Processed Requests"}
              </h2>
              {isTranslatingHistory && (
                <span className="text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full animate-pulse">
                  {isHindi
                    ? "इतिहास का हिंदी अनुवाद हो रहा है..."
                    : "Translating history to English..."}
                </span>
              )}
            </div>

            {requests.length === 0 ? (
              <p className="text-gray-500 py-8 text-center">
                {isHindi
                  ? "अभी तक इस ब्राउज़र से कोई सवाल नहीं पूछा गया है।"
                  : "No requests submitted from this browser yet."}
              </p>
            ) : (
              <div className="space-y-4">
                {requests.map((req) => {
                  const cachedTranslation = req.translations?.[lang];
                  const displayedQuestion =
                    cachedTranslation?.question || req.question;
                  const displayedResponse =
                    cachedTranslation?.response || req.response;
                  const displayedResponseLang =
                    cachedTranslation?.responseLanguage ||
                    (displayedResponse
                      ? detectTextLanguage(displayedResponse)
                      : req.responseLanguage || lang);
                  const displayedMismatch = cachedTranslation
                    ? Boolean(cachedTranslation.languageMismatch)
                    : Boolean(
                        displayedResponse &&
                          !satisfiesTargetLanguage(displayedResponse, lang)
                      );

                  return (
                    <div
                      key={req.id}
                      className={`border rounded-xl p-5 space-y-2 ${
                        req.status === "completed"
                          ? "border-green-200 bg-green-50/60"
                          : "border-orange-300 bg-orange-50/60"
                      }`}
                    >
                      {/* Request Processing Status vs Actual SMS Delivery Status */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {req.status === "completed" ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-green-100 text-green-800 px-2.5 py-1 rounded-full">
                              <img src="/gre.webp" alt="Processed" className="w-4 h-4" />
                              {isHindi ? "AI उत्तर तैयार" : "AI Query Processed"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-orange-100 text-orange-800 px-2.5 py-1 rounded-full">
                              <img
                                src="/orange.png"
                                alt="Pending"
                                className="w-4 h-4 animate-spin"
                              />
                              {isHindi ? "प्रतीक्षा में" : "Pending"}
                            </span>
                          )}

                          <span
                            className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full ${
                              req.smsGatewayConfigured
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}
                          >
                            {req.smsGatewayConfigured
                              ? isHindi
                                ? "SMS भेजा गया"
                                : "SMS Delivered"
                              : isHindi
                                ? "SMS नहीं भेजा गया (गेटवे उपलब्ध नहीं)"
                                : "SMS Not Delivered (No Gateway)"}
                          </span>
                        </div>

                        <span className="text-xs text-gray-500">
                          {req.createdAt
                            ? new Date(req.createdAt).toLocaleString(
                                isHindi ? "hi-IN" : "en-IN"
                              )
                            : ""}
                        </span>
                      </div>

                      <div className="text-sm text-gray-800 space-y-1 pt-1">
                        <p>
                          <strong>{isHindi ? "फ़ोन:" : "Phone:"}</strong> {req.phone}
                        </p>
                        <p>
                          <strong>{isHindi ? "स्थान:" : "Location:"}</strong>{" "}
                          {req.location}
                        </p>
                        <p>
                          <strong>{isHindi ? "प्रश्न:" : "Query:"}</strong>{" "}
                          {displayedQuestion}
                        </p>
                      </div>

                      {displayedResponse && (
                        <div className="mt-2 bg-white border border-green-200 rounded-lg p-3 text-sm text-green-900 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <strong>{isHindi ? "AI उत्तर:" : "AI Reply:"}</strong>
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                displayedMismatch
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {displayedResponseLang === "hi"
                                ? isHindi
                                  ? "भाषा: हिंदी"
                                  : "Language: Hindi"
                                : isHindi
                                  ? "भाषा: अंग्रेज़ी"
                                  : "Language: English"}
                            </span>
                          </div>
                          <FormattedAiText
                            text={displayedResponse}
                            className="text-sm text-green-950"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

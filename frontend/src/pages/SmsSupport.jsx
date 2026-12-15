import React, { useState, useEffect } from "react";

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
  const [requests, setRequests] = useState(loadOwnRequests);
  const [gatewayConfigured, setGatewayConfigured] = useState(false);

  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // Ignore localStorage quota/privacy errors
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
        // Keep safe default (false) if status check fails
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, location, question }),
      });

      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("Server returned an invalid response.");
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to process SMS request.");
      }

      if (data.sms) {
        setRequests((prev) => [data.sms, ...prev]);
        setGatewayConfigured(Boolean(data.sms.smsGatewayConfigured));
      }

      setPhone("");
      setLocation("");
      setQuestion("");
    } catch (err) {
      setError(err.message || "Unable to process SMS request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50 py-12 px-6 mt-16">
      <h1 className="text-3xl font-bold text-center text-green-800 mb-2">
        SMS Support
      </h1>
      <p className="text-center text-gray-600 mb-4">
        SMS सहायता <br />
        Get crop recommendations via SMS when internet is not available.
      </p>

      {!gatewayConfigured && (
        <div className="max-w-4xl mx-auto mb-8 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-sm text-center">
          <strong>Safe Dry-Run Mode:</strong> Real SMS gateway credentials are not configured. Queries receive genuine AI-generated agricultural replies and are saved locally without sending paid SMS.
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
        {/* Left Side: Form */}
        <div className="bg-white shadow-lg rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">
            Send SMS Request / SMS अनुरोध भेजें
          </h2>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block mb-1 font-medium">
                Phone Number / फ़ोन नंबर *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                required
                className="border rounded-lg px-4 py-2 w-full mb-4"
              />
            </div>

            <div>
              <label className="block mb-1 font-medium">Location / स्थान *</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Village, District, State / गाँव, जिला, राज्य"
                required
                className="border rounded-lg px-4 py-2 w-full mb-4"
              />
            </div>

            <div>
              <label className="block mb-1 font-medium">
                Your Question / आपका प्रश्न *
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about crops, weather, fertilizers, market prices... / फसल, मौसम, उर्वरक, बाजार दर के बारे में पूछें..."
                required
                className="border rounded-lg px-4 py-2 w-full"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white py-3 rounded-lg text-lg font-semibold"
            >
              {submitting
                ? "Generating AI Reply... / उत्तर तैयार हो रहा है..."
                : "📩 Send SMS Request / SMS भेजें"}
            </button>
          </form>
        </div>

        {/* Right Side: History (Current Browser Only) */}
        <div className="bg-white shadow-lg rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4">
            Your Request History / आपका अनुरोध इतिहास
          </h2>

          {requests.length === 0 ? (
            <p className="text-gray-500">No SMS requests sent from this browser yet</p>
          ) : (
            <div className="space-y-4">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className={`border rounded-lg p-4 ${
                    req.status === "completed"
                      ? "border-green-400 bg-green-50"
                      : "border-orange-400 bg-orange-50"
                  }`}
                >
                  {/* Status */}
                  <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                    {req.status === "completed" ? (
                      <span className="flex items-center gap-2 font-bold text-green-600">
                        <img
                          src="/gre.webp"
                          alt="Completed"
                          className="w-5 h-5"
                        />
                        Completed / पूर्ण
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 font-bold text-orange-500">
                        <img
                          src="/orange.png"
                          alt="Pending"
                          className="w-5 h-5 animate-spin"
                        />
                        Pending / लंबित
                      </span>
                    )}
                    <span className="text-sm text-gray-500">
                      {req.createdAt ? new Date(req.createdAt).toLocaleString() : ""}
                    </span>
                  </div>

                  {/* Details */}
                  <p>
                    <strong>Phone:</strong> {req.phone}
                  </p>
                  <p>
                    <strong>Location:</strong> {req.location}
                  </p>
                  <p>
                    <strong>Query:</strong> {req.question}
                  </p>

                  {req.response && (
                    <p className="mt-2 text-green-700">
                      <strong>AI Response:</strong> {req.response}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-amber-800">
                    <strong>SMS Delivery:</strong>{" "}
                    {req.smsGatewayConfigured
                      ? "Sent via SMS gateway"
                      : "Simulated (SMS gateway not configured)"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

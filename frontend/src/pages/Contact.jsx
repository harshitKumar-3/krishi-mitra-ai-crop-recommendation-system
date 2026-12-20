import React, { useState } from "react";
import { useLanguage } from "../context/languageUtils";
import PhoneNumberInput from "../components/PhoneNumberInput";
import {
  validatePhoneInput,
  getPhoneErrorMessage,
} from "../utils/phoneValidation";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export default function Contact() {
  const { isHindi } = useLanguage();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("IN");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [savedResult, setSavedResult] = useState(null);

  const phoneCheck = validatePhoneInput(phone, phoneCountry, { required: false });
  const isPhoneInvalid = phone.trim().length > 0 && !phoneCheck.isValid;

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
      const res = await fetch(`${API_BASE}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phoneCheck.normalized,
          phoneCountry: phoneCheck.normalized ? phoneCountry : undefined,
          message,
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
              ? "संदेश सहेजने में समस्या आई।"
              : "Failed to save message.")
        );
      }

      setSavedResult(data);
      setName("");
      setEmail("");
      setPhone("");
      setPhoneCountry("IN");
      setPhoneTouched(false);
      setMessage("");
    } catch (err) {
      setError(
        err.message ||
          (isHindi ? "संदेश भेजा नहीं जा सका।" : "Unable to save contact message.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50/50 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Side */}
        <div className="lg:col-span-5 space-y-5">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-green-800">
            {isHindi ? "हमसे जुड़ें" : "Join Us"}
          </h1>
          <p className="text-gray-700 leading-relaxed">
            {isHindi
              ? "कृषि मित्र पूरे भारत के किसानों, कृषि विशेषज्ञों और स्थानीय समुदायों को AI फसल सलाह, मिट्टी की जानकारी और ताज़ा मौसम मार्गदर्शन से जोड़ता है।"
              : "KrishiMitra connects farmers, agricultural researchers, and local communities with AI-powered crop recommendations, soil insights, and live weather guidance across India."}
          </p>
          <p className="text-gray-700 leading-relaxed">
            {isHindi
              ? "यदि आपके पास खेती से जुड़ा कोई सुझाव है, किसान सहायता कार्यक्रम में जुड़ना चाहते हैं, या मदद चाहिए, तो कृपया फॉर्म भरकर अपना संदेश सुरक्षित करें।"
              : "Have a question about crop planning, want to collaborate on farmer outreach, or need help using KrishiMitra? Submit your message using the form."}
          </p>

          <div className="bg-white rounded-2xl border border-green-100 p-4 shadow-sm">
            <img
              className="w-full h-auto rounded-xl object-contain"
              src="/water.png"
              alt="Sustainable farming and irrigation"
            />
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl shadow-md border border-green-100 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-green-900 mb-6">
            {isHindi ? "संदेश भेजें" : "Send a Message"}
          </h2>

          {savedResult ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-300 text-green-900 rounded-xl p-6 text-center space-y-2">
                <h3 className="text-xl font-bold">
                  {isHindi
                    ? "धन्यवाद! आपका संदेश सुरक्षित कर लिया गया है।"
                    : "Thank you! Your message has been saved."}
                </h3>
                <p className="text-sm text-green-800">
                  {isHindi
                    ? "आपका संपर्क अनुरोध सर्वर रिकॉर्ड में सफलतापूर्वक दर्ज हो गया है।"
                    : "Your contact submission has been saved in backend storage."}
                </p>
              </div>

              {!savedResult.emailDelivered && (
                <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-4 text-sm text-center">
                  <strong>{isHindi ? "ध्यान दें:" : "Note:"}</strong>{" "}
                  {isHindi
                    ? "ईमेल सेवा (SMTP) कॉन्फ़िगर नहीं है, इसलिए कोई ईमेल नहीं भेजा गया है — संदेश केवल स्थानीय रिकॉर्ड में सुरक्षित किया गया है।"
                    : "Automated email delivery (SMTP) is not configured, so no email was sent — your message was saved locally only."}
                </div>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setSavedResult(null)}
                  className="bg-green-700 hover:bg-green-800 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition"
                >
                  {isHindi ? "एक और संदेश लिखें" : "Send Another Message"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {isHindi ? "नाम *" : "Name *"}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-green-500 focus:outline-none"
                    placeholder={isHindi ? "आपका नाम" : "Your Name"}
                  />
                </div>

                <PhoneNumberInput
                  id="contact-phone"
                  label={isHindi ? "फ़ोन नंबर" : "Phone"}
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
                  required={false}
                  isHindi={isHindi}
                  showError={phoneTouched}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "ईमेल *" : "Email *"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {isHindi ? "संदेश *" : "Message *"}
                </label>
                <textarea
                  rows="4"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder={
                    isHindi ? "अपना संदेश यहाँ लिखें..." : "Write your message..."
                  }
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={submitting || isPhoneInvalid}
                className="w-full bg-green-700 text-white py-3 rounded-xl font-semibold hover:bg-green-800 disabled:opacity-60 transition"
              >
                {submitting
                  ? isHindi
                    ? "सहेजा जा रहा है..."
                    : "Saving..."
                  : isHindi
                    ? "संदेश सहेजें"
                    : "Submit"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

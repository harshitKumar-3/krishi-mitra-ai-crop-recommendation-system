import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/languageUtils";

export default function Footer() {
  const { isHindi } = useLanguage();

  return (
    <footer className="bg-green-800 text-white py-10">
      <div className="container mx-auto text-center space-y-4">
        <h3 className="text-2xl font-bold">
          KrishiMitra <span className="font-normal ml-2">कृषि मित्र</span>
        </h3>

        <p className="text-sm text-green-100 px-4">
          {isHindi
            ? "किसानों की मदद के लिए AI-आधारित खेती और फसल मार्गदर्शन"
            : "Empowering farmers with AI-powered agricultural guidance"}
        </p>

        <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 px-4 text-sm">
          <Link to="/weather" className="hover:underline">
            {isHindi ? "मौसम की जानकारी" : "Weather Data"}
          </Link>

          <span>•</span>
          <Link to="/crop-guide" className="hover:underline">
            {isHindi ? "फसल सुझाव" : "Crop Recommendations"}
          </Link>

          <span>•</span>
          <span className="opacity-50 cursor-not-allowed">
            {isHindi ? "मंडी भाव (जल्द)" : "Market Prices"}
          </span>

          <span>•</span>
          <Link to="/sms-support" className="hover:underline">
            {isHindi ? "SMS सहायता" : "SMS Support"}
          </Link>
        </div>

        <p className="text-xs text-gray-200">
          {isHindi
            ? "© 2025 कृषि मित्र (KrishiMitra)। पूरे भारत के किसानों के लिए।"
            : "© 2025 KrishiMitra. Supporting farmers across India."}
        </p>
      </div>
    </footer>
  );
}

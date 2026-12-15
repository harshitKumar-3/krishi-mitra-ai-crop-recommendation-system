// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-green-800 text-white py-10">
      <div className="container mx-auto text-center space-y-4">
        {/* Website name with Hindi */}
        <h3 className="text-2xl font-bold">
          KrishiMitra <span className="font-normal ml-2">कृषि मित्र</span>
        </h3>

        {/* Tagline */}
        <p className="text-sm">
          Empowering farmers with AI-powered agricultural guidance
        </p>

        {/* Footer links */}
        <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 px-4 text-sm">
          {/* ✅ Real link */}
          <Link to="/weather" className="hover:underline">
            Weather Data
          </Link>

          <span>•</span>
          <Link to="/crop-guide" className="hover:underline">
            Crop Recommendations
          </Link>

          <span>•</span>
          {/* ❌ Dummy disabled */}
          <span className="opacity-50 cursor-not-allowed">Market Prices</span>

          <span>•</span>
          <Link to="/sms-support" className="hover:underline">
            SMS Support
          </Link>
        </div>

        {/* Copyright */}
        <p className="text-xs text-gray-200">
          © 2025 KrishiMitra. Supporting farmers across India.
        </p>
      </div>
    </footer>
  );
}


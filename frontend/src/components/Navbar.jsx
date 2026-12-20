import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../context/languageUtils";

function LanguageSelector({ lang, setLang }) {
  return (
    <div
      className="inline-flex items-center rounded-full bg-white/90 border border-green-700/20 p-0.5 shadow-sm"
      role="group"
      aria-label="Language selector"
    >
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${
          lang === "hi"
            ? "bg-green-800 text-white"
            : "text-green-900 hover:bg-green-100"
        }`}
      >
        हिंदी
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${
          lang === "en"
            ? "bg-green-800 text-white"
            : "text-green-900 hover:bg-green-100"
        }`}
      >
        English
      </button>
    </div>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { lang, setLang, isHindi } = useLanguage();

  const linkClass = ({ isActive }) =>
    isActive
      ? "text-red-700 font-semibold border-b-2 border-red-600 pb-1"
      : "hover:text-red-700 transition";

  const links = [
    { to: "/", label: isHindi ? "होम" : "Home", end: true },
    { to: "/crop-guide", label: isHindi ? "फसल गाइड" : "Crop Guide" },
    { to: "/sms-support", label: isHindi ? "SMS सहायता" : "SMS Support" },
    { to: "/advisory", label: isHindi ? "सलाह" : "Advisory" },
    { to: "/impact", label: isHindi ? "प्रभाव" : "Impact" },
    { to: "/contact", label: isHindi ? "संपर्क" : "Contact" },
  ];

  return (
    <nav className="fixed top-0 w-full z-50 bg-[#90C67C] text-green-900 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 py-3.5 gap-3">
        {/* Left - Logo */}
        <div className="flex items-center space-x-2.5 shrink-0">
          <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
          <span className="text-xl font-bold tracking-tight">
            {isHindi ? "कृषि मित्र" : "KrishiMitra"}
          </span>
        </div>

        {/* Links + Language Toggle - Desktop */}
        <div className="hidden md:flex items-center space-x-6">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} end={item.end}>
              {item.label}
            </NavLink>
          ))}
          <LanguageSelector lang={lang} setLang={setLang} />
        </div>

        {/* Language Toggle + Mobile Menu */}
        <div className="md:hidden flex items-center gap-2 relative">
          <LanguageSelector lang={lang} setLang={setLang} />
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-md focus:outline-none hover:bg-green-700/10"
          >
            <span className="text-2xl leading-none">☰</span>
          </button>
          {open && (
            <div className="absolute right-0 top-12 w-48 bg-white text-green-800 rounded-lg shadow-lg border border-green-100 py-1">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2.5 hover:bg-green-50"
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

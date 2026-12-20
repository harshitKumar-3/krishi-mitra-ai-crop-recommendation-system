import React, { useState, useEffect } from "react";
import { LanguageContext, STORAGE_KEY } from "./languageUtils";

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getInitialLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === "hi" ? "en" : "hi"));

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, isHindi: lang === "hi" }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

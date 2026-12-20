import { createContext, useContext } from "react";

export const STORAGE_KEY = "krishimitra_lang";

export const LanguageContext = createContext({
  lang: "hi",
  setLang: () => {},
  toggleLang: () => {},
  isHindi: true,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

import React from "react";
import {
  PHONE_COUNTRIES,
  validatePhoneInput,
  getPhoneErrorMessage,
} from "../utils/phoneValidation";

export default function PhoneNumberInput({
  id = "phone-input",
  label,
  countryCode = "IN",
  onCountryChange,
  value,
  onChange,
  onBlur,
  required = true,
  isHindi = true,
  showError = false,
  bgWhite = false,
}) {
  const selectedCountry =
    PHONE_COUNTRIES.find((c) => c.code === countryCode) || PHONE_COUNTRIES[0];
  const check = validatePhoneInput(value, countryCode, { required });
  const hasTypedValue = typeof value === "string" && value.trim().length > 0;
  const shouldDisplayError = !check.isValid && (hasTypedValue || showError);
  const errorText = shouldDisplayError
    ? getPhoneErrorMessage(check.errorCode, isHindi)
    : null;

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block mb-1.5 text-sm font-medium text-gray-700"
        >
          {label}
        </label>
      )}
      <div className="flex gap-2 items-stretch">
        <select
          aria-label={isHindi ? "देश कोड चुनें" : "Select country code"}
          value={selectedCountry.code}
          onChange={(e) => onCountryChange(e.target.value)}
          className={`border border-gray-300 rounded-lg px-2 py-2.5 text-sm text-gray-800 shrink-0 w-[108px] sm:w-[122px] focus:ring-2 focus:ring-green-500 focus:outline-none ${
            bgWhite ? "bg-white" : "bg-gray-50"
          }`}
        >
          {PHONE_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.dialCode} - {isHindi ? c.hi : c.en}
            </option>
          ))}
        </select>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={selectedCountry.placeholder}
          required={required}
          aria-invalid={shouldDisplayError ? "true" : "false"}
          aria-describedby={shouldDisplayError ? `${id}-error` : undefined}
          className={`border rounded-lg px-3.5 py-2.5 min-w-0 flex-1 focus:ring-2 focus:outline-none ${
            bgWhite ? "bg-white" : ""
          } ${
            shouldDisplayError
              ? "border-red-500 focus:ring-red-400"
              : "border-gray-300 focus:ring-green-500"
          }`}
        />
      </div>

      {errorText && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-red-600"
        >
          {errorText}
        </p>
      )}
    </div>
  );
}

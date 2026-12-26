/**
 * Indian language list for Mayura and Sarvam Translate. Mayura covers 11
 * languages; Sarvam Translate covers 23. Codes are BCP-47.
 */
export type SarvamLanguage = {
  code: string;
  label: string;
  nativeLabel: string;
  mayura: boolean;
};

export const SARVAM_LANGUAGES: SarvamLanguage[] = [
  { code: "en-IN", label: "English", nativeLabel: "English", mayura: true },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", mayura: true },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা", mayura: true },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", mayura: true },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", mayura: true },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी", mayura: true },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી", mayura: true },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", mayura: true },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം", mayura: true },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ", mayura: true },
  { code: "or-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ", mayura: true },
  { code: "as-IN", label: "Assamese", nativeLabel: "অসমীয়া", mayura: false },
  { code: "ur-IN", label: "Urdu", nativeLabel: "اردو", mayura: false },
  { code: "ne-IN", label: "Nepali", nativeLabel: "नेपाली", mayura: false },
  { code: "si-IN", label: "Sinhala", nativeLabel: "සිංහල", mayura: false },
  { code: "ks-IN", label: "Kashmiri", nativeLabel: "کٲشُر", mayura: false },
  { code: "sd-IN", label: "Sindhi", nativeLabel: "سنڌي", mayura: false },
  { code: "kok-IN", label: "Konkani", nativeLabel: "कोंकणी", mayura: false },
  { code: "mai-IN", label: "Maithili", nativeLabel: "मैथिली", mayura: false },
  { code: "sat-IN", label: "Santali", nativeLabel: "ᱥᱟᱱᱛᱟᱲᱤ", mayura: false },
  { code: "doi-IN", label: "Dogri", nativeLabel: "डोगरी", mayura: false },
  { code: "mni-IN", label: "Manipuri", nativeLabel: "ꯃꯤꯇꯩ ꯂꯣꯟ", mayura: false },
  { code: "brx-IN", label: "Bodo", nativeLabel: "बड़ो", mayura: false },
];

export const MAYURA_LANGUAGES = SARVAM_LANGUAGES.filter(
  (language) => language.mayura,
);

export const DEFAULT_LANGUAGE_CODE = "en-IN";

export function isSarvamLanguage(code: string): boolean {
  return SARVAM_LANGUAGES.some((language) => language.code === code);
}

export function languageLabel(code: string): string {
  return (
    SARVAM_LANGUAGES.find((language) => language.code === code)?.label ?? code
  );
}

/**
 * Mayura is best for short and medium text; Sarvam Translate handles
 * long-form text. Callers can override the model explicitly.
 */
export function translationModelForText(
  text: string,
  requested?: string | null,
): "mayura:v1" | "sarvam-translate:v1" {
  if (requested === "mayura:v1" || requested === "sarvam-translate:v1") {
    return requested;
  }
  return text.length > 800 ? "sarvam-translate:v1" : "mayura:v1";
}

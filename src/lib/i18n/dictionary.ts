/**
 * UI language dictionary for the workspace chrome. The 11 Mayura
 * languages are covered. Page content and AI answers are translated on
 * demand with Mayura or Sarvam Translate through /api/translate.
 */
export type UiLocale =
  | "en-IN"
  | "hi-IN"
  | "bn-IN"
  | "ta-IN"
  | "te-IN"
  | "mr-IN"
  | "gu-IN"
  | "kn-IN"
  | "ml-IN"
  | "pa-IN"
  | "or-IN";

export const UI_LOCALES: Array<{
  code: UiLocale;
  label: string;
  nativeLabel: string;
}> = [
  { code: "en-IN", label: "English", nativeLabel: "English" },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം" },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ" },
  { code: "or-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
];

export type NavLabelKey =
  | "overview"
  | "ambassadors"
  | "journeys"
  | "graph"
  | "events"
  | "campaigns"
  | "projects"
  | "leaderboards"
  | "geography"
  | "analytics"
  | "insights"
  | "reports"
  | "integrations"
  | "settings"
  | "assistant"
  | "translate"
  | "documents"
  | "voice"
  | "studio";

const EN: Record<NavLabelKey, string> = {
  overview: "Overview",
  ambassadors: "Ambassadors",
  journeys: "Journeys",
  graph: "Evidence Graph",
  events: "Events",
  campaigns: "Campaigns",
  projects: "Projects",
  leaderboards: "Leaderboards",
  geography: "Geography",
  analytics: "Analytics",
  insights: "AI Insights",
  reports: "Reports",
  integrations: "Integrations",
  settings: "Settings",
  assistant: "Assistant",
  translate: "Translate",
  documents: "Documents",
  voice: "Voice Agent",
  studio: "Content Studio",
};

export const NAV_LABELS: Record<UiLocale, Record<NavLabelKey, string>> = {
  "en-IN": EN,
  "hi-IN": {
    overview: "अवलोकन",
    ambassadors: "राजदूत",
    journeys: "यात्राएँ",
    graph: "प्रमाण ग्राफ़",
    events: "कार्यक्रम",
    campaigns: "अभियान",
    projects: "परियोजनाएँ",
    leaderboards: "लीडरबोर्ड",
    geography: "भूगोल",
    analytics: "विश्लेषण",
    insights: "AI अंतर्दृष्टि",
    reports: "रिपोर्ट",
    integrations: "एकीकरण",
    settings: "सेटिंग्स",
    assistant: "सहायक",
    translate: "अनुवाद",
    documents: "दस्तावेज़",
    voice: "वॉइस एजेंट",
    studio: "कंटेंट स्टूडियो",
  },
  "bn-IN": {
    overview: "ওভারভিউ",
    ambassadors: "অ্যাম্বাসেডর",
    journeys: "যাত্রা",
    graph: "প্রমাণ গ্রাফ",
    events: "ইভেন্ট",
    campaigns: "ক্যাম্পেইন",
    projects: "প্রকল্প",
    leaderboards: "লিডারবোর্ড",
    geography: "ভূগোল",
    analytics: "বিশ্লেষণ",
    insights: "AI অন্তর্দৃষ্টি",
    reports: "রিপোর্ট",
    integrations: "ইন্টিগ্রেশন",
    settings: "সেটিংস",
    assistant: "সহায়ক",
    translate: "অনুবাদ",
    documents: "নথি",
    voice: "ভয়েস এজেন্ট",
    studio: "কনটেন্ট স্টুডিও",
  },
  "ta-IN": {
    overview: "மேலோட்டம்",
    ambassadors: "தூதர்கள்",
    journeys: "பயணங்கள்",
    graph: "சான்று வரைபடம்",
    events: "நிகழ்வுகள்",
    campaigns: "பிரச்சாரங்கள்",
    projects: "திட்டங்கள்",
    leaderboards: "தலைமைப் பட்டியல்",
    geography: "புவியியல்",
    analytics: "பகுப்பாய்வு",
    insights: "AI நுண்ணறிவு",
    reports: "அறிக்கைகள்",
    integrations: "ஒருங்கிணைப்புகள்",
    settings: "அமைப்புகள்",
    assistant: "உதவியாளர்",
    translate: "மொழிபெயர்ப்பு",
    documents: "ஆவணங்கள்",
    voice: "குரல் முகவர்",
    studio: "உள்ளடக்க ஸ்டூடியோ",
  },
  "te-IN": {
    overview: "అవలోకనం",
    ambassadors: "రాయబారులు",
    journeys: "ప్రయాణాలు",
    graph: "ఆధార గ్రాఫ్",
    events: "ఈవెంట్‌లు",
    campaigns: "ప్రచారాలు",
    projects: "ప్రాజెక్ట్‌లు",
    leaderboards: "లీడర్‌బోర్డ్‌లు",
    geography: "భూగోళం",
    analytics: "విశ్లేషణలు",
    insights: "AI అంతర్దృష్టులు",
    reports: "నివేదికలు",
    integrations: "ఇంటిగ్రేషన్‌లు",
    settings: "సెట్టింగ్‌లు",
    assistant: "సహాయకుడు",
    translate: "అనువాదం",
    documents: "పత్రాలు",
    voice: "వాయిస్ ఏజెంట్",
    studio: "కంటెంట్ స్టూడియో",
  },
  "mr-IN": {
    overview: "आढावा",
    ambassadors: "राजदूत",
    journeys: "प्रवास",
    graph: "पुरावा आलेख",
    events: "कार्यक्रम",
    campaigns: "मोहिमा",
    projects: "प्रकल्प",
    leaderboards: "लीडरबोर्ड",
    geography: "भूगोल",
    analytics: "विश्लेषण",
    insights: "AI अंतर्दृष्टी",
    reports: "अहवाल",
    integrations: "एकत्रीकरण",
    settings: "सेटिंग्ज",
    assistant: "सहाय्यक",
    translate: "भाषांतर",
    documents: "दस्तऐवज",
    voice: "व्हॉइस एजंट",
    studio: "कंटेंट स्टुडिओ",
  },
  "gu-IN": {
    overview: "ઝાંખી",
    ambassadors: "રાજદૂતો",
    journeys: "મુસાફરીઓ",
    graph: "પુરાવા ગ્રાફ",
    events: "ઇવેન્ટ્સ",
    campaigns: "ઝુંબેશ",
    projects: "પ્રોજેક્ટ્સ",
    leaderboards: "લીડરબોર્ડ",
    geography: "ભૂગોળ",
    analytics: "વિશ્લેષણ",
    insights: "AI આંતરદૃષ્ટિ",
    reports: "અહેવાલો",
    integrations: "એકીકરણ",
    settings: "સેટિંગ્સ",
    assistant: "સહાયક",
    translate: "અનુવાદ",
    documents: "દસ્તાવેજો",
    voice: "વોઇસ એજન્ટ",
    studio: "કન્ટેન્ટ સ્ટુડિયો",
  },
  "kn-IN": {
    overview: "ಅವಲೋಕನ",
    ambassadors: "ರಾಯಭಾರಿಗಳು",
    journeys: "ಪ್ರಯಾಣಗಳು",
    graph: "ಸಾಕ್ಷ್ಯ ಗ್ರಾಫ್",
    events: "ಈವೆಂಟ್‌ಗಳು",
    campaigns: "ಅಭಿಯಾನಗಳು",
    projects: "ಯೋಜನೆಗಳು",
    leaderboards: "ಲೀಡರ್‌ಬೋರ್ಡ್‌ಗಳು",
    geography: "ಭೂಗೋಳ",
    analytics: "ವಿಶ್ಲೇಷಣೆ",
    insights: "AI ಒಳನೋಟಗಳು",
    reports: "ವರದಿಗಳು",
    integrations: "ಸಂಯೋಜನೆಗಳು",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    assistant: "ಸಹಾಯಕ",
    translate: "ಅನುವಾದ",
    documents: "ದಾಖಲೆಗಳು",
    voice: "ವಾಯ್ಸ್ ಏಜೆಂಟ್",
    studio: "ಕಂಟೆಂಟ್ ಸ್ಟುಡಿಯೋ",
  },
  "ml-IN": {
    overview: "അവലോകനം",
    ambassadors: "അംബാസഡർമാർ",
    journeys: "യാത്രകൾ",
    graph: "തെളിവ് ഗ്രാഫ്",
    events: "ഇവന്റുകൾ",
    campaigns: "കാമ്പെയ്‌നുകൾ",
    projects: "പ്രോജക്റ്റുകൾ",
    leaderboards: "ലീഡർബോർഡുകൾ",
    geography: "ഭൂമിശാസ്ത്രം",
    analytics: "വിശകലനം",
    insights: "AI ഉൾക്കാഴ്ചകൾ",
    reports: "റിപ്പോർട്ടുകൾ",
    integrations: "സംയോജനങ്ങൾ",
    settings: "ക്രമീകരണങ്ങൾ",
    assistant: "സഹായി",
    translate: "വിവർത്തനം",
    documents: "രേഖകൾ",
    voice: "വോയ്സ് ഏജന്റ്",
    studio: "കണ്ടന്റ് സ്റ്റുഡിയോ",
  },
  "pa-IN": {
    overview: "ਸੰਖੇਪ",
    ambassadors: "ਰਾਜਦੂਤ",
    journeys: "ਯਾਤਰਾਵਾਂ",
    graph: "ਸਬੂਤ ਗ੍ਰਾਫ਼",
    events: "ਸਮਾਗਮ",
    campaigns: "ਮੁਹਿੰਮਾਂ",
    projects: "ਪ੍ਰੋਜੈਕਟ",
    leaderboards: "ਲੀਡਰਬੋਰਡ",
    geography: "ਭੂਗੋਲ",
    analytics: "ਵਿਸ਼ਲੇਸ਼ਣ",
    insights: "AI ਸੂਝ",
    reports: "ਰਿਪੋਰਟਾਂ",
    integrations: "ਏਕੀਕਰਣ",
    settings: "ਸੈਟਿੰਗਾਂ",
    assistant: "ਸਹਾਇਕ",
    translate: "ਅਨੁਵਾਦ",
    documents: "ਦਸਤਾਵੇਜ਼",
    voice: "ਵਾਇਸ ਏਜੰਟ",
    studio: "ਕੰਟੈਂਟ ਸਟੂਡੀਓ",
  },
  "or-IN": {
    overview: "ସମୀକ୍ଷା",
    ambassadors: "ରାଜଦୂତ",
    journeys: "ଯାତ୍ରା",
    graph: "ପ୍ରମାଣ ଗ୍ରାଫ୍",
    events: "ଇଭେଣ୍ଟ",
    campaigns: "ଅଭିଯାନ",
    projects: "ପ୍ରକଳ୍ପ",
    leaderboards: "ଲିଡରବୋର୍ଡ",
    geography: "ଭୂଗୋଳ",
    analytics: "ବିଶ୍ଳେଷଣ",
    insights: "AI ଅନ୍ତର୍ଦୃଷ୍ଟି",
    reports: "ରିପୋର୍ଟ",
    integrations: "ସଂଯୋଗ",
    settings: "ସେଟିଂସ୍",
    assistant: "ସହାୟକ",
    translate: "ଅନୁବାଦ",
    documents: "ଦଲିଲ",
    voice: "ଭଏସ୍ ଏଜେଣ୍ଟ",
    studio: "କଣ୍ଟେଣ୍ଟ ଷ୍ଟୁଡିଓ",
  },
};

export const UI_LANGUAGE_COOKIE = "ui_language";

export function resolveUiLocale(value: string | undefined | null): UiLocale {
  if (value && value in NAV_LABELS) {
    return value as UiLocale;
  }
  return "en-IN";
}

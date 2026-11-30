// ============================================================================
// بيانات الأماكن - fashtak-feen
// ⚠️ PLACEHOLDER DATA - pending verification ⚠️
// The places below are real, well-known Alexandria spots, but prices and
// details are ESTIMATES that have NOT been verified yet. A research pass is
// collecting the full verified dataset; this file will be swapped with it.
// Schema per place:
//   name_ar, name_en, area, category (cafe|restaurant|dessert|sea|activity),
//   price_min, price_max (EGP per person), maps_url, rating (Google),
//   tags[], notes, why (short Arabic line), verified (false until verified)
// ============================================================================

const AREAS = [
  { id: "any",          label: "أي حتة في إسكندرية 🌍" },
  { id: "sidi-gaber",   label: "سيدي جابر" },
  { id: "gleem",        label: "جليم" },
  { id: "san-stefano",  label: "سان ستيفانو" },
  { id: "smouha",       label: "سموحة" },
  { id: "kafr-abdo",    label: "كفر عبده" },
  { id: "bahary",       label: "بحري / الدوان تاون" },
  { id: "sporting",     label: "سبورتنج" },
  { id: "miami-mandara",label: "ميامي / المندرة" },
  { id: "agami",        label: "العجمي" },
  { id: "stanley",      label: "ستانلي" }
];

function mapsQuery(name) {
  return "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(name + " Alexandria Egypt");
}

const PLACES = [
  {
    name_ar: "تريانون", name_en: "Trianon",
    area: "bahary", category: "cafe",
    price_min: 100, price_max: 250,
    maps_url: mapsQuery("Trianon Raml Station"),
    rating: 4.3, tags: ["كلاسيك", "تاريخي", "حلويات"],
    notes: "من أقدم وأشهر قهاوي إسكندرية في محطة الرمل.",
    why: "قهوة أسكندرانية أصيلة في مكان عمره أكتر من 100 سنة",
    verified: false
  },
  {
    name_ar: "ديليس", name_en: "Delices",
    area: "bahary", category: "dessert",
    price_min: 100, price_max: 250,
    maps_url: mapsQuery("Delices Patisserie Alexandria"),
    rating: 4.2, tags: ["حلويات", "تاريخي"],
    notes: "باتيسري وكافيه كلاسيكي قدام البحر في محطة الرمل.",
    why: "حلويات شرقي وفرنساوي بطعم إسكندرية القديمة",
    verified: false
  },
  {
    name_ar: "محامج البرازيلية", name_en: "Brazilian Coffee Stores",
    area: "bahary", category: "cafe",
    price_min: 60, price_max: 150,
    maps_url: mapsQuery("Brazilian Coffee Stores Alexandria"),
    rating: 4.1, tags: ["قهوة", "كلاسيك"],
    notes: "محمصة وقهوة شهيرة في وسط البلد.",
    why: "قهوة سادة ومحوجة على الأصل في وسط البلد",
    verified: false
  },
  {
    name_ar: "فيش ماركت", name_en: "Fish Market",
    area: "stanley", category: "restaurant",
    price_min: 400, price_max: 800,
    maps_url: mapsQuery("Fish Market Restaurant Stanley Alexandria"),
    rating: 4.2, tags: ["سمك", "فيو بحر"],
    notes: "مطعم سمك شهير على كوبري ستانلي بإطلالة بحرية.",
    why: "سمك طازة وانت قاعد فوق البحر حرفيًا",
    verified: false
  },
  {
    name_ar: "قرية بلبع", name_en: "Balbaa Village",
    area: "miami-mandara", category: "restaurant",
    price_min: 300, price_max: 600,
    maps_url: mapsQuery("Balbaa Village Alexandria"),
    rating: 4.0, tags: ["سمك", "عائلات"],
    notes: "من أشهر مطاعم السمك في إسكندرية.",
    why: "اسم له تاريخ في السمك الأسكندراني",
    verified: false
  },
  {
    name_ar: "كوبري ستانلي", name_en: "Stanley Bridge",
    area: "stanley", category: "sea",
    price_min: 0, price_max: 50,
    maps_url: mapsQuery("Stanley Bridge Alexandria"),
    rating: 4.6, tags: ["كورنيش", "مجاني", "تصوير"],
    notes: "أيقونة الكورنيش، ممشى مجاني وإطلالة على خليج ستانلي.",
    why: "أشهر ممشى في إسكندرية، والصور هناك بتتكلم",
    verified: false
  },
  {
    name_ar: "قلعة قايتباي", name_en: "Qaitbay Citadel",
    area: "bahary", category: "activity",
    price_min: 50, price_max: 100,
    maps_url: mapsQuery("Qaitbay Citadel"),
    rating: 4.5, tags: ["تاريخ", "بحر", "تذاكر"],
    notes: "قلعة تاريخية على البحر في بحري، تذكرة دخول رمزية للمصريين.",
    why: "تاريخ وبحر في نفس المكان، من أجمل قلاع مصر",
    verified: false
  },
  {
    name_ar: "حدائق المنتزه", name_en: "Montaza Gardens",
    area: "miami-mandara", category: "activity",
    price_min: 25, price_max: 100,
    maps_url: mapsQuery("Montaza Palace Gardens"),
    rating: 4.4, tags: ["حدائق", "بحر", "تذاكر"],
    notes: "حدائق واسعة على البحر مع شواطئ وممشى.",
    why: "خضرة وبحر ومساحات مفتوحة ليوم هادي",
    verified: false
  },
  {
    name_ar: "كوستا كوفي سان ستيفانو", name_en: "Costa Coffee San Stefano",
    area: "san-stefano", category: "cafe",
    price_min: 80, price_max: 200,
    maps_url: mapsQuery("Costa Coffee San Stefano Alexandria"),
    rating: 4.2, tags: ["كافيه", "مول"],
    notes: "فرع كوستا في سان ستيفانو جراند بلازا.",
    why: "قهوة مظبوطة في أشيك منطقة في إسكندرية",
    verified: false
  },
  {
    name_ar: "كاريبو كوفي سموحة", name_en: "Caribou Coffee Smouha",
    area: "smouha", category: "cafe",
    price_min: 90, price_max: 200,
    maps_url: mapsQuery("Caribou Coffee Smouha Alexandria"),
    rating: 4.1, tags: ["كافيه", "قعدة"],
    notes: "كافيه في قلب سموحة مناسب للقعدات.",
    why: "قعدة هادية في أحلى مناطق سموحة",
    verified: false
  },
  {
    name_ar: "برو آند تشيو", name_en: "Brew & Chew",
    area: "kafr-abdo", category: "restaurant",
    price_min: 200, price_max: 400,
    maps_url: mapsQuery("Brew and Chew Kafr Abdo Alexandria"),
    rating: 4.3, tags: ["برجر", "كافيه", "شبابي"],
    notes: "مطعم وكافيه شبابي في كفر عبده.",
    why: "أكل وقعدة شبابية في أرقى شوارع إسكندرية",
    verified: false
  },
  {
    name_ar: "كورنيش سيدي جابر", name_en: "Sidi Gaber Corniche",
    area: "sidi-gaber", category: "sea",
    price_min: 0, price_max: 50,
    maps_url: mapsQuery("Sidi Gaber Corniche Alexandria"),
    rating: 4.3, tags: ["كورنيش", "مجاني"],
    notes: "ممشى الكورنيش في سيدي جابر على البحر مباشرة.",
    why: "مشوار بحر مجاني وهوا إسكندرية الأصلي",
    verified: false
  }
];

// Export for Node testing (no-op in browser)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { AREAS, PLACES };
}

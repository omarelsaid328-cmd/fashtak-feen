// أماكن مسحوبة من الخطط (مش متحملة في index.html) لحد ما تتراجع.
// زفيريون: إحداثيات الـpin الحقيقية (31.3233, 30.0616) برّه الـ10 مناطق (ناحية أبو قير)،
// ولقيناه متصنف "بحري" غلط. يرجع للخطط لو اتضافت منطقة أبو قير.
const PENDING_PLACES = [
  { name_ar: "زفيريون", name_en: "Zephyrion", area: "bahary", category: "restaurant",
    price_min: 200, price_max: 450,
    maps_url: "https://www.google.com/maps/place/%D9%85%D8%B7%D8%B9%D9%85+%D8%B2%D9%81%D9%8A%D8%B1%D9%8A%D9%88%D9%86+%D9%84%D9%84%D8%A3%D8%B3%D9%85%D8%A7%D9%83%E2%80%AD/data=!4m7!3m6!1s0x14f5d14c32f7bca1:0x891a7cecae0eaa00!8m2!3d31.3232854!4d30.0615643",
    rating: 4.3, tags: [],
    notes: "الأسعار تقديرية من المراجعات.",
    why: "سمك طازة على الطريقة الأسكندرانية", try: ["السمك الطازة على الطريقة الأسكندرانية"], verified: false }
];

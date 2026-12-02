// ============================================================================
// fashtak-feen - منطق الموقع
// ============================================================================
const CAT_ICON = {
  cafe: '<svg viewBox="0 0 24 24"><path d="M4 9h12v5a5 5 0 01-5 5H9a5 5 0 01-5-5z"/><path d="M16 10h2a2.5 2.5 0 010 5h-2"/><path d="M8 3v3M12 3v3"/></svg>',
  restaurant: '<svg viewBox="0 0 24 24"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 005 0V3M7 11v10"/><path d="M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/></svg>',
  dessert: '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 0114 0z"/><path d="M6 12l6 9 6-9"/></svg>',
  sea: '<svg viewBox="0 0 24 24"><path d="M2 9c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3-1.5 5-.5"/><path d="M2 14c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3-1.5 5-.5"/><path d="M2 19c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3-1.5 5-.5"/></svg>',
  activity: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>'
};
// صور حقيقية من Wikimedia Commons لمعالم عامة بس (ترخيص حر، والمصور بيظهر تحت الصورة). باقي الأماكن بأيقونة النوع.
const PLACE_PHOTOS = {
  "Bibliotheca Alexandrina": { file: "Egypt,_Alexandria,_Bibliotheca_Alexandrina.jpg", author: "Vyacheslav Argenberg", lic: "CC BY 4.0", licUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:Egypt,_Alexandria,_Bibliotheca_Alexandrina.jpg" },
  "Montaza Palace & Royal Gardens": { file: "Montaza_Palace_-_Alexandria_-_Egypt_01.jpg", author: "Nivycubbins", lic: "CC BY-SA 3.0", licUrl: "https://creativecommons.org/licenses/by-sa/3.0/", page: "https://commons.wikimedia.org/wiki/File:Montaza_Palace_-_Alexandria_-_Egypt_01.jpg" }
};
function photoHtml(p) {
  const ph = PLACE_PHOTOS[p.name_en];
  if (!ph) return "";
  const src = "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(ph.file).replace(/%2C/g, ",") + "?width=640";
  return `<figure class="stop-photo"><img src="${src}" alt="${p.name_ar}" loading="lazy" onerror="this.closest('figure').remove()"><figcaption>صورة: ${ph.author} · <a href="${ph.licUrl}" target="_blank" rel="noopener">${ph.lic}</a> · <a href="${ph.page}" target="_blank" rel="noopener">Wikimedia Commons</a></figcaption></figure>`;
}
if (typeof window !== "undefined") window.__photoHtml = photoHtml;
const SITE_NAME = "شمّة هوا";
const SITE_EN = "Shammet Hawa";

const CATEGORY_LABELS = {
  cafe: "كافيه",
  restaurant: "مطعم",
  dessert: "حلويات",
  sea: "بحر / كورنيش",
  activity: "مكان / نشاط"
};


// المناطق القريبة من بعضها (ترتيب من الأقرب للأبعد) - تُستخدم عند نقص منطقة معينة
const NEARBY = {
  "agami":         [], // العجمي بعيد عن بحري (حوالي ١٥ كم): مفيش استعارة من مناطق تانية، والخطة بتقصر لو أماكنه قليلة
  "bahary":        ["kafr-abdo", "sporting", "smouha", "sidi-gaber"],
  "kafr-abdo":     ["smouha", "sporting", "bahary", "sidi-gaber"],
  "smouha":        ["kafr-abdo", "sporting", "sidi-gaber", "bahary"],
  "sporting":      ["sidi-gaber", "smouha", "kafr-abdo", "gleem"],
  "sidi-gaber":    ["sporting", "gleem", "stanley", "smouha", "kafr-abdo"],
  "gleem":         ["stanley", "sidi-gaber", "san-stefano", "sporting"],
  "stanley":       ["gleem", "san-stefano", "sidi-gaber"],
  "san-stefano":   ["stanley", "gleem", "miami-mandara", "sidi-gaber"],
  "miami-mandara": ["san-stefano", "stanley", "gleem"]
};

// أماكن "البحر": تصنيف sea + كل كافيه/مطعم/مكان على الكورنيش أو فيو بحر (من الـ tags)
function isSeaSpot(p) {
  return p.category === "sea" ||
    (p.tags || []).some((t) => /بحر|كورنيش/.test(t));
}

// قوالب اليوم لكل وضع (صبح / ليل): نوع الفسحة المختار هو اللي يفرض المحطات
// الأساسية، والتصنيفات التانية تكملية بس. المحطات مرتبة من أول اليوم لآخره.
// كل محطة: cats أساسية + backup احتياطي + strict (نلتزم بالتصنيف حتى لو خرجنا
// بره المنطقة) + preferSea (نفضّل أماكن البحر جوه نفس الطبقة).
const SLOT_TEMPLATES = {
  mixed: {
    morning: [
      { key: "coffee",   time: "قهوة الصبح",    cats: ["cafe"],       backup: ["dessert"],   frac: 0.20 },
      { key: "activity", time: "نشاط الضهر",    cats: ["sea"],        backup: ["activity"], strict: true, frac: 0.10 },
      { key: "lunch",    time: "غدا الضهر",     cats: ["restaurant"], backup: [],            frac: 0.45 },
      { key: "dessert",  time: "حلو العصرية",   cats: ["dessert"],    backup: ["cafe"],      frac: 0.25 }
    ],
    night: [
      { key: "sunset",   time: "لفة الغروب",    cats: ["sea"],        backup: ["cafe"], strict: true, frac: 0.10 },
      { key: "dinner",   time: "العشا",          cats: ["restaurant"], backup: [], frac: 0.45 },
      { key: "dessert",  time: "الحلو",          cats: ["dessert"],    backup: ["cafe"], frac: 0.20 },
      { key: "sahra",    time: "السهرة",         cats: ["cafe", "activity"], backup: [], frac: 0.25 }
    ]
  },
  cafes: {
    morning: [
      { key: "cafe1",    time: "قعدة الصبح",     cats: ["cafe"],    backup: ["dessert"], frac: 0.38 },
      { key: "cafe2",    time: "قعدة الضهر",     cats: ["cafe"],    backup: ["dessert"], frac: 0.32 },
      { key: "dessert",  time: "الختام",         cats: ["dessert"], backup: ["cafe"],    frac: 0.30 }
    ],
    night: [
      { key: "cafe1",    time: "قعدة الغروب",    cats: ["cafe"],    backup: ["dessert"], frac: 0.35 },
      { key: "cafe2",    time: "قعدة السهرة",    cats: ["cafe"],    backup: ["dessert"], frac: 0.35 },
      { key: "dessert",  time: "الحلو بالليل",   cats: ["dessert"], backup: ["cafe"],    frac: 0.30 }
    ]
  },
  sea: {
    morning: [
      { key: "sea1",     time: "الصبح على البحر",       cats: ["sea"],        strict: true, backup: ["activity"], frac: 0.15 },
      { key: "coffee",   time: "قهوة الضهرية",          cats: ["cafe"],       preferSea: true, backup: [], frac: 0.25 },
      { key: "lunch",    time: "غدا بالبحر",   timeAlt: "غدا الضهر", cats: ["restaurant"], preferSea: true, backup: [], frac: 0.45 },
      { key: "sea2",     time: "العصرية على الكورنيش",  cats: ["sea"],        strict: true, backup: ["dessert", "cafe"], frac: 0.15 }
    ],
    night: [
      { key: "sea1",     time: "غروب الكورنيش",         cats: ["sea"],        strict: true, backup: ["activity"], frac: 0.10 },
      { key: "coffee",   time: "قهوة على الهوا",        cats: ["cafe"],       preferSea: true, backup: [], frac: 0.25 },
      { key: "dinner",   time: "عشا بالبحر",   timeAlt: "العشا",     cats: ["restaurant"], preferSea: true, backup: [], frac: 0.50 },
      { key: "sea2",     time: "السهرة على البحر",      cats: ["sea"],        strict: true, backup: ["cafe"], frac: 0.15 }
    ]
  },
  food: {
    morning: [
      { key: "meal1",    time: "فطار الصبح",     cats: ["restaurant"], backup: [],          frac: 0.35 },
      { key: "meal2",    time: "غدا الضهر",      cats: ["restaurant"], backup: [],          frac: 0.30 },
      { key: "dessert",  time: "حلو بالعصرية",   cats: ["dessert"],    backup: ["cafe"],    frac: 0.20 },
      { key: "coffee",   time: "قهوة بعد الأكل", cats: ["cafe"],       backup: ["dessert"], frac: 0.15 }
    ],
    night: [
      { key: "coffee",   time: "قهوة الغروب",    cats: ["cafe"],       backup: ["dessert"], frac: 0.15 },
      { key: "meal1",    time: "العشا",          cats: ["restaurant"], backup: [],          frac: 0.45 },
      { key: "dessert",  time: "الحلو بالليل",   cats: ["dessert"],    backup: ["cafe"],    frac: 0.20 },
      { key: "meal2",    time: "لقمة السهرة",    cats: ["restaurant"], backup: [],          frac: 0.20 }
    ]
  }
};


// ---------------------------------------------------------------------------
// إحداثيات حقيقية من رابط الخرائط (pin بس: !3d..!4d..). لو المكان ملوش pin
// مش بنحسبله مسافة ولا بنحطه على الخريطة. مفيش تخمين.
// ---------------------------------------------------------------------------
function placeCoords(p) {
  const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(p.maps_url || "");
  return m ? { lat: +m[1], lng: +m[2] } : null;
}
function distKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// مشي: أقصى مسافة خط مستقيم بين محطتين ورا بعض 0.8 كم، وبين أي محطتين في اليوم 1.2 كم
const WALK_STEP_KM = 0.8, WALK_SPAN_KM = 1.2;
function walkOk(p, prevPlaces) {
  const c = placeCoords(p);
  if (!c) return false;
  for (let i = 0; i < prevPlaces.length; i++) {
    const q = placeCoords(prevPlaces[i]);
    if (!q) return false;
    const d = distKm(c, q);
    if (d > WALK_SPAN_KM) return false;
    if (i === prevPlaces.length - 1 && d > WALK_STEP_KM) return false;
  }
  return true;
}
// تقدير دقايق المشي: سرعة 4.5 كم/س ومسار أطول من الخط المستقيم بـ30%
function walkMinutes(km) { return Math.max(1, Math.round(km * 1.3 / 4.5 * 60)); }

function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// يبني قائمة المرشحين لمحطة واحدة بترتيب الأولوية.
// القواعد:
// - خانة الوجبة (مطعم بس): مطاعم المنطقة -> مطاعم القريبة -> ولو فاضي تتشال خالص.
//   ممنوع كافيه أو حلو في خانة وجبة.
// - باقي الخانات: المنطقة -> الاحتياطي في المنطقة -> القريبة -> الاحتياطي في القريبة.
//   مفيش سحب من أي حتة في المدينة: لو مفيش مناسب قريب بنقلل المحطات،
//   أحسن ما نبعت المستخدم مشوار بعيد.
// - خانة الحلو: الاحتياطي كافيه بس لو فعلاً بيبيع حلو.
function slotCandidates(slot, area, places, used) {
  const isMeal = slot.cats.length === 1 && slot.cats[0] === "restaurant";
  const sellsDessert = (p) =>
    /حلو|مخبوز|وافل|كريب|آيس|براوني|بن بالزبدة/.test((p.tags || []).join(" ") + " " + (p.why || ""));
  // محطة فيها "sea" تسحب من كل أماكن الكورنيش/فيو بحر، مش صف الـ sea الواحد بس
  const match = (cats, p, forBackup) => {
    if (used.has(p.name_en)) return false;
    if (forBackup && slot.cats.includes("dessert") && cats.includes("cafe"))
      return p.category === "cafe" && sellsDessert(p);
    if (cats.includes("sea")) return isSeaSpot(p);
    return cats.includes(p.category);
  };
  const inAreas = (cats, areaIds, forBackup) =>
    places.filter((p) => areaIds.includes(p.area) && match(cats, p, forBackup));
  const cats = slot.cats;
  const backup = isMeal ? [] : (slot.backup || []);
  const allIds = (typeof AREAS !== "undefined" ? AREAS.map((a) => a.id) : Object.keys(NEARBY))
    .filter((id) => id !== "any");

  if (area === "any") {
    const tiers = [inAreas(cats, allIds, false)];
    if (backup.length) tiers.push(inAreas(backup, allIds, true));
    return preferSeaTiers(slot, tiers);
  }

  const near = NEARBY[area] || [];
  const tiers = [];
  if (slot.strict) {
    // strict: التصنيف الأساسي في المنطقة -> القريبة، وبعدين الاحتياطي
    tiers.push(inAreas(cats, [area], false));
    if (near.length) tiers.push(inAreas(cats, near, false));
    if (backup.length) tiers.push(inAreas(backup, [area], true));
    if (backup.length && near.length) tiers.push(inAreas(backup, near, true));
  } else {
    tiers.push(inAreas(cats, [area], false));
    if (backup.length) tiers.push(inAreas(backup, [area], true));
    if (near.length) tiers.push(inAreas(cats, near, false));
    if (backup.length && near.length) tiers.push(inAreas(backup, near, true));
  }
  return preferSeaTiers(slot, tiers);
}

// preferSea فلتر حقيقي: لما يكون فيه أماكن على البحر جوه النطاق، هي بس اللي تترشح للخانة.
// لو مفيش، بنرجع للطبقات العادية والخانة بتتسمى بصدق (timeAlt).
function preferSeaTiers(slot, tiers) {
  const clean = tiers.filter((t) => t.length > 0);
  if (!slot.preferSea) return clean;
  const sea = clean.map((t) => t.filter(isSeaSpot)).filter((t) => t.length > 0);
  return sea.length ? sea : clean;
}

// التكلفة التقديرية: نقطة وسطية بين أقل وأعلى سعر، مقيدة بالميزانية.
// دالة منفصلة عشان زرار "غيّرها" يعيد الحساب بنفس القاعدة بالظبط.
function estimateCost(pick, allocated) {
  if (pick.price_max === 0 || (pick.price_min === 0 && pick.price_max <= 50)) {
    return Math.max(0, Math.round(pick.price_max)); // أماكن شبه مجانية
  }
  const mid = (pick.price_min + pick.price_max) / 2;
  return Math.max(0, Math.round(Math.min(Math.max(mid, pick.price_min), allocated > 0 ? Math.max(allocated, pick.price_min) : pick.price_min)));
}

/**
 * يولّد خطة يوم من ملف الأماكن.
 * @param {object} opts { budget, area, type, mode ("morning"|"night"), seed }
 * @returns { stops: [...], total, budget }
 */
function generatePlan(opts, places) {
  const budget = Math.max(0, Number(opts.budget) || 0);
  const area = opts.area || "any";
  const type = SLOT_TEMPLATES[opts.type] ? opts.type : "mixed";
  const mode = opts.mode === "night" ? "night" : "morning";
  const rand = rng(opts.seed != null ? opts.seed : Date.now());

  let slots = SLOT_TEMPLATES[type][mode];
  // اختياري: نفس خانات القالب بس مقصورة على مفاتيح معينة (فسحة الساعتين، المناسبات)
  if (Array.isArray(opts.slotKeys)) slots = slots.filter((s) => opts.slotKeys.includes(s.key));
  const boost = typeof opts.boost === "function" ? opts.boost : null;
  const used = new Set();
  const stops = [];

  for (const slot of slots) {
    const allocated = budget * slot.frac;
    let tiers = slotCandidates(slot, area, places, used);
    if (typeof opts.exclude === "function") {
      // استبعاد "لين": لو مفيش ولا بديل غير المستبعد في المحطة دي، بنسيبها زي ما هي (مفيش محطة بتتشال)
      const kept = tiers.map((t) => t.filter((p) => !opts.exclude(p))).filter((t) => t.length > 0);
      if (kept.length > 0) tiers = kept;
    }
    if (opts.walk) {
      const prev = stops.map((st) => st.place);
      tiers = tiers.map((t) => t.filter((p) => walkOk(p, prev))).filter((t) => t.length > 0);
    }
    if (tiers.length === 0) continue;

    // فضّل اللي سعره داخل الميزانية المخصصة للمحطة، من أول طبقة مرشحين مش فاضية
    let pool = tiers[0];
    const fitting = pool.filter((p) => p.price_min <= allocated * 1.25);
    if (fitting.length > 0) pool = fitting;
    else if (budget > 0) {
      // مفيش حاجة جوه نصيب المحطة من الميزانية: اختار من أرخص المتاح مش أعلى تقييم
      const byCheap = [...pool].sort((a, b) => (a.price_min - b.price_min) || ((b.rating || 3.5) - (a.rating || 3.5)));
      pool = byCheap.slice(0, Math.min(3, byCheap.length));
    }

    // اختيار: أماكن البحر أولاً في فسحة البحر + تقييم أعلى + عشوائية
    const scored = pool
      .map((p) => ({
        p,
        score: (slot.preferSea && isSeaSpot(p) ? 40 : 0) +
               (slot.cats.includes("sea") ? ({ sea: 30, cafe: 20, activity: 10, restaurant: 0 }[p.category] || 0) : 0) +
               (boost ? boost(p) : 0) +
               (p.rating || 3.5) * 10 + rand() * 15
      }))
      .sort((a, b) => b.score - a.score);
    const pick = scored[0].p;
    used.add(pick.name_en);

    // لو خانة "بالبحر" مالقتش مكان على البحر فعلاً، سمّيها بصدق
    let label = slot.time;
    if (slot.preferSea && slot.timeAlt && !isSeaSpot(pick)) label = slot.timeAlt;

    stops.push({
      key: slot.key,
      time: label,
      slot,
      allocated,
      place: pick,
      est: estimateCost(pick, allocated)
    });
  }

  // الميزانية مدخل أساسي: لو الإجمالي عدّاها بأكتر من 10%، نشيل أقل المحطات
  // أهمية (حلو -> قهوة -> نشاط -> بحر/غروب -> وجبات) لحد ما ننزل تحتها.
  // نسيب على الأقل محطتين، ولو لسه زيادة الملاحظة بتظهر للمستخدم بصدق.
  const PRIO = { dessert: 1, coffee: 2, cafe1: 2, cafe2: 2, sahra: 3, activity: 3, sea2: 3, sea1: 4, sunset: 4, lunch: 5, dinner: 5, meal1: 5, meal2: 5 };
  let total = stops.reduce((s, st) => s + st.est, 0);
  if (budget > 0) {
    while (total > Math.round(budget * 1.1) && stops.length > 2) {
      let dropIdx = 0;
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i], b = stops[dropIdx];
        const pa = PRIO[a.key] != null ? PRIO[a.key] : 3;
        const pb = PRIO[b.key] != null ? PRIO[b.key] : 3;
        if (pa < pb || (pa === pb && a.est >= b.est)) dropIdx = i;
      }
      total -= stops[dropIdx].est;
      stops.splice(dropIdx, 1);
    }
  }
  return { stops, total, budget };
}


// ---------------------------------------------------------------------------
// المناسبات: بتغيّر ترتيب اليوم، وبتفضّل بس الأماكن اللي عليها تاج حقيقي في
// الداتا. مفيش مكان بيتوصف بمناسبة من غير تاج فعلي. (الداتا فيها تاجات قليلة،
// فالتفضيل بيظهر على كام مكان بس ومش بنخترع حاجة للباقي)
// ---------------------------------------------------------------------------
const OCCASIONS = {
  none:     { label: "عادي", keys: null, tags: [] },
  birthday: { label: "عيد ميلاد", keys: { morning: ["lunch", "dessert", "coffee"], night: ["dinner", "dessert", "sahra"] }, tags: [] },
  romantic: { label: "رومانسية", keys: { morning: ["coffee", "activity", "lunch"], night: ["sunset", "dinner", "dessert"] }, tags: ["روف توب", "فيو بحر", "كورنيش", "على البحر"] },
  family:   { label: "مع العيلة", keys: null, tags: ["عائلات", "مول", "هواء طلق", "سينما"] },
  first:    { label: "أول مرة", keys: null, tags: ["تاريخي", "كورنيش", "فيو بحر"] }
};

function occasionOpts(occ, mode) {
  const o = OCCASIONS[occ] || OCCASIONS.none;
  const keys = o.keys ? o.keys[mode === "night" ? "night" : "morning"] : null;
  const tags = o.tags;
  return {
    slotKeys: keys,
    boost: tags.length ? (p) => ((p.tags || []).some((t) => tags.includes(t)) ? 35 : 0) : null,
    tags
  };
}

// ---------------------------------------------------------------------------
// الجو: قواعد بسيطة على تاجات حقيقية في الداتا بس (مفيش تصنيف "مكيف" في الداتا،
// فالتفضيل "مغلق" بيعتمد على تاجات مول وسينما، وعددهم قليل).
// الحرارة اللي بنقيس عليها = "المحسوسة" من Open-Meteo.
// ---------------------------------------------------------------------------
const WEATHER_INDOOR_TAGS = ["مول", "سينما"];
const WEATHER_OUTDOOR_TAGS = ["كورنيش", "فيو بحر", "على البحر", "روف توب", "هواء طلق"];
const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
function weatherRule(w) {
  const rain = (w.rainProb != null && w.rainProb >= 50) || RAIN_CODES.includes(w.code);
  if (rain) return { kind: "rain", label: "مطر متوقع", tags: WEATHER_INDOOR_TAGS, avoidSea: true, text: "فيه مطر متوقع، فبنفضّل الأماكن المقفولة (مول أو سينما) ونبعد عن أماكن البحر." };
  if (w.feels >= 32) return { kind: "hot", label: "حر", tags: WEATHER_INDOOR_TAGS, avoidSea: false, text: "الجو حر، فبنفضّل الأماكن المقفولة (مول أو سينما) لو موجودة في خطتك." };
  if (w.feels <= 14) return { kind: "cold", label: "بارد", tags: WEATHER_INDOOR_TAGS, avoidSea: true, text: "الجو بارد، فبنفضّل الأماكن المقفولة ونبعد عن أماكن البحر." };
  return { kind: "nice", label: "جو حلو", tags: WEATHER_OUTDOOR_TAGS, avoidSea: false, text: "الجو حلو، فبنفضّل البحر والكورنيش والأماكن المفتوحة." };
}
function weatherBoost(rule) {
  return (p) => {
    let b = (p.tags || []).some((t) => rule.tags.includes(t)) ? 35 : 0;
    if (rule.avoidSea && isSeaSpot(p) && b === 0) b -= 25;
    return b;
  };
}

// "معايا كام؟": بنجرّب كل منطقة بأكتر من seed ونختار اللي يطلع أكمل يوم
// وأقرب للميزانية من غير ما يعدّيها. المناطق بتتحدد من نفس قواعد المولّد.
function bestAreaPlan(base, places, areaIds) {
  let best = null;
  const baseSeed = base.seed != null ? base.seed : Date.now();
  areaIds.forEach((area, ai) => {
    const K = base.walk ? 10 : 4;
    for (let k = 0; k < K; k++) {
      const plan = generatePlan(Object.assign({}, base, { area, seed: baseSeed + ai * 97 + k * 13 }), places);
      const over = plan.total > plan.budget ? (plan.total - plan.budget) : 0;
      const score = plan.stops.length * 1000 - over * 3 - (plan.budget - plan.total > 0 ? (plan.budget - plan.total) : 0);
      if (!best || score > best.score) best = { score, plan, area };
    }
  });
  return best;
}

// "مش المعتاد": مفيش في الداتا عدد تقييمات أو شهرة، فمقدرش أقول "مجهول". اللي بنقدر
// نقوله بصدق: الأماكن اللي بتظهر أقل في الخطط العادية. بنعد ظهور كل مكان في مصفوفة
// خطط (كل الأنواع والمناطق والميزانيات) وبنستبعد أكتر ٦٠ مكان ظهوراً.
let _popularCache = null;
function popularSet(places, topN) {
  if (_popularCache) return _popularCache;
  const cnt = new Map();
  const areaIds = (typeof AREAS !== "undefined" ? AREAS.map((a) => a.id) : []).filter((id) => id !== "any");
  ["mixed", "cafes", "sea", "food"].forEach((type) => ["morning", "night"].forEach((mode) => areaIds.forEach((area) => [200, 500, 1000].forEach((budget) => {
    for (let seed = 1; seed <= 3; seed++) {
      generatePlan({ budget, area, type, mode, seed }, places).stops.forEach((st) => cnt.set(st.place.name_en, (cnt.get(st.place.name_en) || 0) + 1));
    }
  }))));
  const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, topN || 60).map((e) => e[0]);
  _popularCache = new Set(top);
  return _popularCache;
}

// Export for Node testing (no-op in browser)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { generatePlan, SLOT_TEMPLATES, NEARBY, OCCASIONS, popularSet, weatherRule, weatherBoost, bestAreaPlan, placeCoords, distKm, walkOk, walkMinutes, WALK_STEP_KM, WALK_SPAN_KM };
}

// ---------------------------------------------------------------------------
// واجهة الموقع (browser only)
// ---------------------------------------------------------------------------
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    document.title = SITE_NAME;
    document.getElementById("site-title").textContent = SITE_NAME;

    // تعبئة المناطق
    const areaSel = document.getElementById("area");
    AREAS.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = a.label;
      areaSel.appendChild(opt);
    });

    // نوع الفسحة
    // صبح ولا ليل: الافتراضي على حسب الساعة، والسؤال ظاهر في أول الفورم
    let dayMode = (() => { const h = new Date().getHours(); return (h >= 6 && h < 16) ? "morning" : "night"; })();
    const modePills = document.querySelectorAll("#day-mode .pill");
    modePills.forEach((pill) => {
      if (pill.dataset.mode === dayMode) pill.classList.add("active");
      pill.addEventListener("click", () => {
        modePills.forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        dayMode = pill.dataset.mode;
        if (typeof weatherOn !== "undefined" && weatherOn && typeof fetchWeather === "function") fetchWeather();
      });
    });

    let outingType = "mixed";
    document.querySelectorAll("#outing-type .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#outing-type .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        outingType = pill.dataset.type;
      });
    });

    // طريقة التخطيط + المناسبة
    let flow = "full";
    let occasion = "none";
    const FLOW_HINTS = {
      full: "",
      budget: "اكتب الميزانية بس. هنختار لك أنسب منطقة ونظبط يوم على قدها.",
      two: "محطتين قريبين من بعض في نفس المنطقة. مفيش تحديد لموقعك، فاختار المنطقة اللي إنت فيها."
    };
    const OCC_HINTS = {
      none: "",
      birthday: "ترتيب يوم ميلاد: أكل وحلو وقعدة. الأماكن نفسها مش موصوفة بالمناسبة في بياناتنا.",
      romantic: "بنفضّل الأماكن اللي عليها تاج روف توب أو فيو بحر أو كورنيش بس، ومبنخترعش وصف لباقي الأماكن.",
      family: "بنفضّل الأماكن اللي عليها تاج عائلات أو مول أو هواء طلق أو سينما بس.",
      first: "بنفضّل الأماكن اللي عليها تاج تاريخي أو كورنيش أو فيو بحر."
    };
    // الجو (اختياري): بنجيب توقع الساعة المناسبة من Open-Meteo ونطبق weatherRule
    let weatherOn = false;
    let weatherInfo = null; // { rule, temp, feels, hourLabel, mode }
    let weatherPending = null;
    function hourLabelAr(h) { const ap = h >= 12 ? "م" : "ص"; return `${fmt(h % 12 || 12)} ${ap}`; }
    function fetchWeather() {
      const wantHour = dayMode === "night" ? 20 : 12;
      const wHint = document.getElementById("weather-hint");
      wHint.textContent = "بنجيب الجو...";
      const url = "https://api.open-meteo.com/v1/forecast?latitude=31.2&longitude=29.92&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code&timezone=Africa%2FCairo&forecast_days=2";
      weatherPending = fetch(url).then((r) => { if (!r.ok) throw new Error("http"); return r.json(); }).then((j) => {
        const nowStr = new Date().toLocaleString("sv-SE", { timeZone: "Africa/Cairo" }); // YYYY-MM-DD HH:MM:SS
        const day = nowStr.slice(0, 10), nowH = parseInt(nowStr.slice(11, 13), 10);
        const targetH = Math.max(nowH, wantHour);
        const key = `${day}T${String(targetH).padStart(2, "0")}:00`;
        const i = j.hourly.time.indexOf(key);
        if (i < 0) throw new Error("hour");
        const w = { temp: j.hourly.temperature_2m[i], feels: j.hourly.apparent_temperature[i], rainProb: j.hourly.precipitation_probability[i], code: j.hourly.weather_code[i] };
        const rule = weatherRule(w);
        weatherInfo = { rule, temp: Math.round(w.temp), feels: Math.round(w.feels), rainProb: w.rainProb, hourLabel: hourLabelAr(targetH), mode: dayMode };
        wHint.textContent = `الجو في إسكندرية الساعة ${weatherInfo.hourLabel}: ${fmt(weatherInfo.temp)}° (محسوسة ${fmt(weatherInfo.feels)}°)، ${rule.label}. ${rule.text}`;
      }).catch(() => {
        weatherInfo = null;
        wHint.textContent = "معرفناش نجيب الجو دلوقتي، هنكمل من غيره.";
      });
      return weatherPending;
    }
    document.querySelectorAll("#weather .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#weather .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        weatherOn = pill.dataset.w === "1";
        if (weatherOn) fetchWeather();
        else { weatherInfo = null; document.getElementById("weather-hint").textContent = ""; }
      });
    });
    let hiddenGems = false;
    document.querySelectorAll("#gems .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#gems .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        hiddenGems = pill.dataset.g === "1";
        document.getElementById("gems-hint").textContent = hiddenGems
          ? "بنفضّل الأماكن اللي بتظهر أقل في خططنا العادية (بنستبعد أكتر ٦٠ مكان ظهوراً، ولو محطة معندهاش بديل بنسيبها زي ما هي، وممكن اليوم يطلع أقصر شوية). مفيش عندنا بيانات شهرة، فده «أقل ظهوراً» مش «مجهول» بالتأكيد."
          : "";
      });
    });
    let walk = false;
    const walkable = PLACES.filter((p) => placeCoords(p)).length;
    document.getElementById("car-hint").textContent = "";
    document.querySelectorAll("#carmode .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#carmode .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        walk = pill.dataset.walk === "1";
        document.getElementById("car-hint").textContent = walk
          ? `كل محطة على بُعد مشي من اللي قبلها (لحد ${fmt(WALK_STEP_KM)} كم بخط مستقيم). بتشتغل على الأماكن اللي معانا موقعها بالظبط (${fmt(walkable)} من ${fmt(PLACES.length)}).`
          : "";
      });
    });
    function applyFlow() {
      document.getElementById("area-field").classList.toggle("hidden", flow === "budget");
      document.getElementById("type-field").classList.toggle("hidden", flow !== "full");
      document.getElementById("flow-hint").textContent = FLOW_HINTS[flow];
      document.getElementById("generate").textContent =
        flow === "budget" ? "رتّب على قد ميزانيتي" : flow === "two" ? "فسحة الساعتين" : "رتّب يومي";
    }
    document.querySelectorAll("#flow .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#flow .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        flow = pill.dataset.flow;
        applyFlow();
      });
    });
    document.querySelectorAll("#occasion .pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#occasion .pill").forEach((x) => x.classList.remove("active"));
        pill.classList.add("active");
        occasion = pill.dataset.occ;
        document.getElementById("occ-hint").textContent = OCC_HINTS[occasion];
      });
    });
    applyFlow();

    let lastPlan = null;
    let lastInputs = null;
    let lastPlanId = null;

    function fmtKm(km) {
      return km < 1 ? `${fmt(Math.round(km * 10) * 100)} م` : `${km.toLocaleString("ar-EG", { maximumFractionDigits: 1 })} كم`;
    }
    function minWord(n) {
      if (n === 1) return "دقيقة";
      if (n === 2) return "دقيقتين";
      return n <= 10 ? `${fmt(n)} دقايق` : `${fmt(n)} دقيقة`;
    }
    function legInfo(a, b) {
      const ca = placeCoords(a), cb = placeCoords(b);
      return ca && cb ? distKm(ca, cb) : null;
    }
    // أوقات مقترحة: بداية اليوم 10 ص (صبح) أو 6 م (ليل)، 90 دقيقة للمحطة (60 في فسحة الساعتين)
    // + دقايق المشي لو الوضع مشي. اقتراح بس.
    function stopClocks(plan) {
      let t = (lastInputs && lastInputs.mode === "night") ? 18 * 60 : 10 * 60;
      const dur = lastInputs && lastInputs.flow === "two" ? 60 : 90;
      return plan.stops.map((st, i) => {
        if (i > 0) {
          const leg = legInfo(plan.stops[i - 1].place, st.place);
          t += dur + (lastInputs && lastInputs.walk && leg ? walkMinutes(leg) : 15);
        }
        let h = Math.floor(t / 60) % 24; const m = t % 60;
        const ap = h >= 12 ? "م" : "ص"; h = h % 12 || 12;
        return `${fmt(h)}:${String(m).padStart(2, "0").replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d])} ${ap}`;
      });
    }

    function renderMap(plan) {
      const card = document.getElementById("map-card");
      const pts = plan.stops.map((st, i) => ({ i, st, c: placeCoords(st.place) })).filter((x) => x.c);
      if (pts.length < 2) { card.classList.add("hidden"); return; }
      const W = 320, H = 190, pad = 26;
      const kx = 95.1, ky = 111; // كم لكل درجة عند عرض إسكندرية
      const xs = pts.map((x) => x.c.lng * kx), ys = pts.map((x) => -x.c.lat * ky);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const dx = Math.max(maxX - minX, 0.3), dy = Math.max(maxY - minY, 0.3);
      const sc = Math.min((W - 2 * pad) / dx, (H - 2 * pad) / dy);
      const ox = (W - (maxX - minX) * sc) / 2 - minX * sc;
      const oy = (H - (maxY - minY) * sc) / 2 - minY * sc;
      const P = pts.map((x, k) => ({ x: xs[k] * sc + ox, y: ys[k] * sc + oy, n: x.i + 1 }));
      const line = P.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
      // مقياس: أقرب 100/200/500/1000 م لربع العرض
      const quarterKm = (W / 4) / sc;
      const opts = [0.1, 0.2, 0.5, 1, 2];
      const bar = opts.reduce((a, b) => Math.abs(b - quarterKm) < Math.abs(a - quarterKm) ? b : a);
      const barPx = bar * sc;
      const toAr = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
      const barLabel = bar < 1 ? `${toAr(bar * 1000)} م` : `${toAr(bar)} كم`;
      // لو محطتين فوق بعض تقريباً، نزحزح الدايرة بس عشان الاتنين يبانوا (المسار نفسه على الإحداثيات الحقيقية)
      const placed = [];
      P.forEach((q) => {
        q.dx = 0; q.dy = 0;
        let tries = 0;
        while (placed.some((r) => Math.hypot(q.x + q.dx - r.x, q.y + q.dy - r.y) < 20) && tries < 8) {
          const ang = tries * 0.9 + 0.5; q.dx = Math.cos(ang) * 17; q.dy = Math.sin(ang) * 17; tries++;
        }
        placed.push({ x: q.x + q.dx, y: q.y + q.dy });
      });
      const circles = P.map((q) => `<g><circle cx="${(q.x + q.dx).toFixed(1)}" cy="${(q.y + q.dy).toFixed(1)}" r="11" fill="#1a1a18" stroke="#efe9dc" stroke-width="2"/><text x="${(q.x + q.dx).toFixed(1)}" y="${(q.y + q.dy + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#f3ede2" font-family="Cairo, sans-serif">${toAr(q.n)}</text></g>`).join("");
      document.getElementById("route-map").innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="direction:ltr" role="img" aria-label="خريطة مبسطة لمسار اليوم">
        <polyline points="${line}" fill="none" stroke="#1f5a63" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round" stroke-linejoin="round"/>
        ${circles}
        <g transform="translate(18,${H - 16})"><line x1="0" y1="0" x2="${barPx.toFixed(1)}" y2="0" stroke="#96897a" stroke-width="2"/><text x="${(barPx + 6).toFixed(1)}" y="4" font-size="11" fill="#96897a" font-family="Cairo, sans-serif">${barLabel}</text></g>
        <g transform="translate(${W - 20},14)"><path d="M0,-2 L5,10 L0,7 L-5,10 Z" fill="#96897a"/><text x="0" y="24" text-anchor="middle" font-size="10" fill="#96897a" font-family="Cairo, sans-serif">شمال</text></g>
      </svg>`;
      document.getElementById("map-legend").innerHTML = pts.map((x) => `<span><b>${fmt(x.i + 1)}</b>${x.st.place.name_ar}</span>`).join("");
      const missing = plan.stops.length - pts.length;
      document.getElementById("map-note").textContent =
        (missing ? `${fmt(missing)} محطة معندناش موقعها بالظبط فمش على الخريطة. ` : "") +
        "الخريطة مبسطة بنقط الأماكن الحقيقية من غير شوارع. الشوارع في خرائط جوجل.";
      const ll = (x) => `${x.c.lat},${x.c.lng}`;
      const mid = pts.slice(1, -1).map(ll).join("|");
      const mode = lastInputs && lastInputs.walk ? "walking" : "driving";
      document.getElementById("gmaps-route").href =
        `https://www.google.com/maps/dir/?api=1&origin=${ll(pts[0])}&destination=${ll(pts[pts.length - 1])}${mid ? "&waypoints=" + encodeURIComponent(mid) : ""}&travelmode=${mode}`;
      card.classList.remove("hidden");
    }

    function occTagsFor(p) {
      const tags = (lastInputs && lastInputs.occTags) || [];
      return (p.tags || []).filter((t) => tags.includes(t));
    }

    function fmt(n) { return n.toLocaleString("ar-EG"); }

    function render(plan, name) {
      const section = document.getElementById("plan-section");
      const greeting = document.getElementById("plan-greeting");
      const timeline = document.getElementById("timeline");
      timeline.innerHTML = "";
      const noteEl = document.getElementById("plan-note");
      const notes = [];
      if (lastInputs && lastInputs.autoArea) {
        const al = AREAS.find((a) => a.id === lastInputs.area);
        if (al) notes.push(`اخترنالك منطقة ${al.label} لأنها طلعت أكمل يوم على ميزانيتك.`);
      }
      if (lastInputs && lastInputs.weather) notes.push(`الجو (${lastInputs.weather.hourLabel}): ${fmt(lastInputs.weather.temp)}° ${lastInputs.weather.rule.label}.`);
      if (lastInputs && lastInputs.flow === "two") notes.push("فسحة ساعتين: محطتين في نفس المنطقة.");
      if (lastInputs && lastInputs.occasion && lastInputs.occasion !== "none") notes.push(`المناسبة: ${OCCASIONS[lastInputs.occasion].label}`);
      noteEl.textContent = notes.join(" ");
      const saveBtn = document.getElementById("save-plan");
      saveBtn.textContent = "احفظ في فسحاتي";
      saveBtn.classList.remove("done");

      greeting.textContent = name
        ? `اتفضل يا ${name}، يومك مترتّب`
        : "يومك مترتّب";

      if (plan.stops.length === 0) {
        timeline.innerHTML = `<div class="card"><p>${lastInputs && lastInputs.walk ? "مفيش مسار مشي مظبوط في المنطقة دي دلوقتي جرّب منطقة تانية أو خلّيها «عادي».": "للأسف ملقيناش أماكن مناسبة للاختيارات دي دلوقتي جرّب منطقة تانية أو نوع فسحة مختلف."}</p></div>`;
      }

      const clocks = stopClocks(plan);
      plan.stops.forEach((st, i) => {
        const p = st.place;
        const isFree = st.est === 0;
        if (i > 0) {
          const leg = legInfo(plan.stops[i - 1].place, p);
          if (leg) {
            const lg = document.createElement("div");
            lg.className = "leg" + (lastInputs && lastInputs.walk ? " walk" : "");
            lg.textContent = (lastInputs && lastInputs.walk) || walkMinutes(leg) <= 30
              ? `مشي حوالي ${minWord(walkMinutes(leg))} · ${fmtKm(leg)} بخط مستقيم`
              : `حوالي ${fmtKm(leg)} من اللي قبلها (بخط مستقيم)`;
            timeline.appendChild(lg);
          }
        }
        const el = document.createElement("div");
        el.className = "stop";
        el.dataset.n = fmt(i + 1);
        el.innerHTML = `
          ${photoHtml(p) || `<div class="stop-thumb cat-${p.category}" aria-hidden="true">${CAT_ICON[p.category] || CAT_ICON.activity}</div>`}
          <div class="stop-time">${st.time}<span class="stop-clock">${clocks[i]}</span></div>
          <div class="stop-name">${p.name_ar}</div>
          <div><span class="stop-cat">${CATEGORY_LABELS[p.category] || p.category}</span></div>
          <div class="stop-why">${p.why || ""}</div>
          ${occTagsFor(p).length ? `<div class="stop-tags">${occTagsFor(p).map((t) => `<span class="stop-tag">${t}</span>`).join("")}</div>` : ""}
          ${p.try && p.try.length ? `<div class="stop-try">جرّب كذا: ${p.try.join(" أو ")}</div>` : ""}
          <div class="stop-footer">
            <span class="stop-price ${isFree ? "free" : ""}">${
              isFree ? "بلاش!" : `حوالي ${fmt(p.price_min)} - ${fmt(p.price_max)} جنيه`
            }</span>
            <a class="maps-link" href="${p.maps_url}" target="_blank" rel="noopener">الموقع</a>
            ${p.phone ? `<a class="call-link" href="tel:${p.phone}">اتصل</a>` : ""}
            <button type="button" class="swap-btn">غيّرها</button>
          </div>
          <div class="swap-list hidden"></div>`;
        el.querySelector(".swap-btn").addEventListener("click", () => toggleSwap(el, i));
        timeline.appendChild(el);
      });

      renderMap(plan);
      updateSplit();

      // الإجمالي مقابل الميزانية
      const totalEl = document.getElementById("total-cost");
      const fill = document.getElementById("budget-fill");
      const note = document.getElementById("budget-note");
      totalEl.textContent = `${fmt(plan.total)} جنيه`;
      if (plan.budget > 0) {
        const pct = Math.min(100, Math.round((plan.total / plan.budget) * 100));
        fill.style.width = pct + "%";
        const diff = plan.budget - plan.total;
        if (diff >= 0) {
          fill.classList.remove("over");
          note.textContent = diff > 0
            ? `كفاية وفاضل معاك حوالي ${fmt(diff)} جنيه`
            : `مظبوط على الميزانية بالظبط`;
        } else {
          fill.classList.add("over");
          note.textContent = `أعلى من ميزانيتك بحوالي ${fmt(-diff)} جنيه - دوس "دّور تاني" لو عايز أرخص`;
        }
      } else {
        fill.style.width = "0%";
        note.textContent = "";
      }

      section.classList.remove("hidden");
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // "غيّرها": بدائل لنفس المحطة بنفس قواعد المولّد بالظبط - نفس التصنيف
    // والخانة، نفس المنطقة أو القريبة منها بس (أبداً مش من بعيد)، ومن غير
    // أي مكان موجود في اليوم أصلاً (بما فيه المحطة الحالية نفسها).
    function alternativesFor(stop) {
      const used = new Set(lastPlan.stops.map((s) => s.place.name_en));
      const others = lastPlan.stops.filter((s) => s !== stop).map((s) => s.place);
      return slotCandidates(stop.slot, lastInputs.area, PLACES, used)
        .flat()
        .filter((p) => !(lastInputs.walk) || walkSwapOk(p, stop, others))
        .map((p) => ({ p, score: (p.rating || 3.5) * 10 + Math.random() * 15 }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => x.p);
    }

    // في وضع المشي: البديل لازم يفضل في مسافة مشي من المحطة اللي قبله واللي بعده
    // ومن باقي اليوم (نفس شروط المولّد بالظبط).
    function walkSwapOk(p, stop, others) {
      const idx = lastPlan.stops.indexOf(stop);
      const arr = lastPlan.stops.map((s) => s.place);
      arr[idx] = p;
      const c = (x) => placeCoords(x);
      for (let i = 0; i < arr.length; i++) {
        if (!c(arr[i])) return false;
        for (let j = i + 1; j < arr.length; j++) {
          const d = distKm(c(arr[i]), c(arr[j]));
          if (d > WALK_SPAN_KM) return false;
          if (j === i + 1 && d > WALK_STEP_KM) return false;
        }
      }
      return true;
    }

    function toggleSwap(cardEl, idx) {
      const list = cardEl.querySelector(".swap-list");
      if (!list.classList.contains("hidden")) {
        list.classList.add("hidden");
        list.innerHTML = "";
        return;
      }
      const st = lastPlan.stops[idx];
      const alts = alternativesFor(st);
      list.innerHTML = "";
      if (!alts.length) {
        list.innerHTML = `<div class="swap-empty">مفيش بدائل تانية قريبة من نفس النوع دلوقتي</div>`;
      } else {
        alts.forEach((alt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "swap-option";
          b.innerHTML = `<span class="swap-name">${alt.name_ar}</span><span class="swap-meta">${
            alt.price_max === 0 ? "بلاش" : `حوالي ${fmt(alt.price_min)} - ${fmt(alt.price_max)} جنيه`
          }${alt.rating ? ` · تقييم ${alt.rating}` : ""}</span>`;
          b.addEventListener("click", () => {
            st.place = alt;
            st.est = estimateCost(alt, st.allocated);
            // لو خانة "بالبحر" اتحلت ببديل مش على البحر، سمّيها بصدق تاني
            st.time = (st.slot.preferSea && st.slot.timeAlt && !isSeaSpot(alt)) ? st.slot.timeAlt : st.slot.time;
            lastPlan.total = lastPlan.stops.reduce((sum, x) => sum + x.est, 0);
            render(lastPlan, lastInputs.name);
          });
          list.appendChild(b);
        });
      }
      list.classList.remove("hidden");
    }

    function planText(plan, name, areaLabel, modeLabel) {
      const lines = [];
      lines.push(`${SITE_NAME} (${SITE_EN}) - خطة يوم في إسكندرية`);
      if (name) lines.push(`لـ ${name}`);
      lines.push(`المنطقة: ${areaLabel}`);
      if (modeLabel) lines.push(`الخروجة: ${modeLabel}`);
      if (lastInputs && lastInputs.flow === "two") lines.push("فسحة ساعتين");
      if (lastInputs && lastInputs.occasion && lastInputs.occasion !== "none") lines.push(`المناسبة: ${OCCASIONS[lastInputs.occasion].label}`);
      lines.push("");
      plan.stops.forEach((st, i) => {
        const p = st.place;
        const price = st.est === 0 ? "بلاش" : `${fmt(p.price_min)}-${fmt(p.price_max)} جنيه`;
        lines.push(`${i + 1}. ${st.time} - ${p.name_ar} (${price})`);
        lines.push(`   ${p.maps_url}`);
      });
      lines.push("");
      lines.push(`التكلفة التقريبية: ${fmt(plan.total)} جنيه${plan.budget ? ` من أصل ${fmt(plan.budget)}` : ""}`);
      lines.push(`الخطة هنا: ${location.href}`);
      return lines.join("\n");
    }

    function planFor(budget, area, seed) {
      const oo = occasionOpts(occasion, dayMode);
      const wRule = weatherOn && weatherInfo ? weatherInfo.rule : null;
      if (wRule) {
        const wb = weatherBoost(wRule), ob = oo.boost;
        oo.boost = ob ? (p) => ob(p) + wb(p) : wb;
        oo.tags = oo.tags.concat(wRule.tags.filter((t) => !oo.tags.includes(t)));
      }
      let keys = oo.slotKeys;
      if (flow === "two") keys = (keys || (dayMode === "night" ? ["dinner", "dessert"] : ["coffee", "dessert"])).slice(0, 2);
      // مطر/برد: نشيل محطات البحر الإجبارية (غروب/كورنيش) إلا لو المستخدم اختار فسحة بحر
      const typeNow = flow === "full" ? outingType : "mixed";
      if (wRule && wRule.avoidSea && typeNow !== "sea") {
        const all = SLOT_TEMPLATES[typeNow][dayMode];
        const keep = all.filter((sl) => !(sl.cats.includes("sea") && sl.strict)).map((sl) => sl.key);
        const next = (keys || all.map((sl) => sl.key)).filter((k) => keep.includes(k));
        if (next.length >= 2) keys = next;
      }
      const base = { budget, type: flow === "full" ? outingType : "mixed", mode: dayMode, seed, slotKeys: keys, boost: oo.boost, walk, exclude: hiddenGems ? ((p) => popularSet(PLACES, 60).has(p.name_en)) : null };
      const allIds = AREAS.map((a) => a.id).filter((id) => id !== "any" && id !== "agami");
      let autoArea = false;
      let plan;
      if (flow === "budget" || ((flow === "two" || walk) && area === "any")) {
        const best = bestAreaPlan(base, PLACES, allIds);
        plan = best.plan; area = best.area; autoArea = true;
      } else if (walk && area !== "any") {
        // مشي في منطقة محددة: نجرّب أكتر من seed ونختار أكمل مسار
        plan = bestAreaPlan(base, PLACES, [area]).plan;
      } else {
        plan = generatePlan(Object.assign({ area }, base), PLACES);
      }
      return { plan, area, autoArea, type: base.type, keys, occTags: oo.tags, weather: wRule ? weatherInfo : null };
    }

    function run(newSeed) {
      const budget = document.getElementById("budget").value;
      const err = document.getElementById("form-error");
      err.classList.add("hidden");
      if (flow === "budget" && !(Number(budget) > 0)) {
        err.textContent = "اكتب ميزانيتك الأول عشان نظبطلك اليوم على قدها";
        err.classList.remove("hidden");
        return;
      }
      const area0 = areaSel.value;
      const name = document.getElementById("username").value.trim();
      let seed = newSeed ? Math.floor(Math.random() * 1e9) : (lastInputs && lastInputs.seed);
      let r = planFor(budget, area0, seed);
      // "دّور تاني": لو الخطة طلعت نفس اللي قبلها بالظبط، جرّب seeds تانية (لحد 6).
      if (newSeed && lastPlan) {
        const sig = (pl) => pl.stops.map((s) => s.place.name_en).join("|");
        let tries = 0;
        while (sig(r.plan) === sig(lastPlan) && tries < 6) {
          seed = Math.floor(Math.random() * 1e9);
          r = planFor(budget, area0, seed);
          tries++;
        }
      }
      lastInputs = { budget, area: r.area, type: r.type, mode: dayMode, seed, name, flow, occasion, autoArea: r.autoArea, occTags: r.occTags, keys: r.keys, walk, weather: r.weather };
      lastPlan = r.plan;
      lastPlanId = null;
      render(r.plan, name);
    }

    // ---------------- فسحاتي (محفوظة على الجهاز بس) ----------------
    const SAVE_KEY = "fashtak.saved.v1";
    function loadSaved() {
      try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "[]"); } catch (e) { return []; }
    }
    function storeSaved(list) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
    }
    function updateSavedCount() {
      const n = loadSaved().length;
      document.getElementById("saved-count").textContent = n ? `(${fmt(n)})` : "";
    }
    updateSavedCount();

    document.getElementById("save-plan").addEventListener("click", () => {
      if (!lastPlan || !lastPlan.stops.length) return;
      const list = loadSaved();
      if (!lastPlanId) lastPlanId = "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
      const prev = list.find((x) => x.id === lastPlanId);
      const rec = {
        id: lastPlanId, ts: prev ? prev.ts : Date.now(),
        inputs: { budget: lastInputs.budget, area: lastInputs.area, type: lastInputs.type, mode: lastInputs.mode, name: lastInputs.name, flow: lastInputs.flow, occasion: lastInputs.occasion, autoArea: lastInputs.autoArea, occTags: lastInputs.occTags, keys: lastInputs.keys, walk: lastInputs.walk },
        stops: lastPlan.stops.map((st) => ({ key: st.key, name_en: st.place.name_en })),
        total: lastPlan.total, budget: lastPlan.budget,
        rating: prev ? prev.rating : 0, note: prev ? prev.note : ""
      };
      if (prev) list[list.indexOf(prev)] = rec; else list.unshift(rec);
      const wasTried = triedAreas().has(lastInputs.area);
      const isNew = !prev;
      const ok = storeSaved(list);
      if (ok && isNew) awardOnSave(lastInputs.area, wasTried);
      const btn = document.getElementById("save-plan");
      btn.textContent = ok ? "اتحفظت في فسحاتي" : "المتصفح مش مسمح بالحفظ";
      btn.classList.toggle("done", ok);
      updateSavedCount();
    });

    function openSaved(rec) {
      const inp = rec.inputs;
      const tpl = SLOT_TEMPLATES[inp.type] ? SLOT_TEMPLATES[inp.type][inp.mode] : null;
      if (!tpl) return;
      const stops = [];
      rec.stops.forEach((s) => {
        const slot = tpl.find((t) => t.key === s.key);
        const place = PLACES.find((p) => p.name_en === s.name_en);
        if (!slot || !place) return;
        const allocated = (Number(inp.budget) || 0) * slot.frac;
        const label = (slot.preferSea && slot.timeAlt && !isSeaSpot(place)) ? slot.timeAlt : slot.time;
        stops.push({ key: slot.key, time: label, slot, allocated, place, est: estimateCost(place, allocated) });
      });
      const total = stops.reduce((a, x) => a + x.est, 0);
      lastPlan = { stops, total, budget: Math.max(0, Number(inp.budget) || 0) };
      lastInputs = Object.assign({ seed: 1 }, inp);
      lastPlanId = rec.id;
      setTab("plan");
      render(lastPlan, inp.name);
    }

    function renderSaved() {
      const box = document.getElementById("saved-list");
      const list = loadSaved();
      box.innerHTML = "";
      if (!list.length) {
        box.innerHTML = `<div class="card saved-empty">لسه مفيش فسحات محفوظة. اعمل خطة ودوس «احفظ في فسحاتي»</div>`;
        return;
      }
      list.forEach((rec) => {
        const names = rec.stops.map((s) => { const p = PLACES.find((x) => x.name_en === s.name_en); return p ? p.name_ar : s.name_en; });
        const areaLabel = (AREAS.find((a) => a.id === rec.inputs.area) || {}).label || "";
        const d = new Date(rec.ts).toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
        const el = document.createElement("div");
        el.className = "card saved-card";
        el.innerHTML = `
          <div class="saved-head"><span class="saved-title">${areaLabel} · ${rec.inputs.mode === "night" ? "ليل" : "صبح"}</span><span class="saved-date">${d}</span></div>
          <div class="saved-stops">${names.join(" ← ")}</div>
          <div class="saved-total">حوالي ${fmt(rec.total)} جنيه${rec.budget ? ` من ${fmt(rec.budget)}` : ""}</div>
          <div class="stars" aria-label="تقييم الفسحة"></div>
          <input class="saved-note-input" type="text" maxlength="120" placeholder="ملاحظتك بعد الفسحة (اختياري)">
          <div class="saved-actions"><button type="button" class="open">افتحها</button><button type="button" class="del">امسحها</button></div>`;
        const stars = el.querySelector(".stars");
        for (let n = 1; n <= 5; n++) {
          const b = document.createElement("button");
          b.type = "button"; b.className = "star" + (n <= (rec.rating || 0) ? " on" : ""); b.textContent = "★";
          b.setAttribute("aria-label", n + " من 5");
          b.addEventListener("click", () => {
            const l = loadSaved(); const r = l.find((x) => x.id === rec.id);
            if (r) { r.rating = (r.rating === n ? 0 : n); storeSaved(l); renderSaved(); }
          });
          stars.appendChild(b);
        }
        const note = el.querySelector(".saved-note-input");
        note.value = rec.note || "";
        note.addEventListener("change", () => {
          const l = loadSaved(); const r = l.find((x) => x.id === rec.id);
          if (r) { r.note = note.value.trim(); storeSaved(l); }
        });
        el.querySelector(".open").addEventListener("click", () => openSaved(rec));
        el.querySelector(".del").addEventListener("click", () => {
          storeSaved(loadSaved().filter((x) => x.id !== rec.id)); updateSavedCount(); renderSaved();
        });
        box.appendChild(el);
      });
    }

    function setTab(t) {
      document.querySelectorAll("#tabs .tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === t));
      const isSaved = t === "saved";
      document.getElementById("form-section").classList.toggle("hidden", isSaved);
      document.getElementById("saved-section").classList.toggle("hidden", !isSaved);
      if (isSaved) { document.getElementById("plan-section").classList.add("hidden"); renderSaved(); renderGame(); }
    }
    document.querySelectorAll("#tabs .tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));



    // ---------------- تقسيم الحساب / عدد الأشخاص ----------------
    // الأسعار في الداتا لكل فرد، فإجمالي الشلة = التقدير × العدد. والحساب الفعلي بيتقسم ويتقرّب لفوق.
    let people = 1;
    function updateSplit() {
      document.getElementById("ppl-n").textContent = fmt(people);
      const gt = document.getElementById("group-total");
      gt.innerHTML = lastPlan && people > 1
        ? `التقدير للفرد حوالي <b>${fmt(lastPlan.total)}</b> جنيه، يعني للـ${fmt(people)} حوالي <b>${fmt(lastPlan.total * people)}</b> جنيه (الأسعار في بياناتنا لكل فرد).`
        : "";
      const bill = parseInt(document.getElementById("bill").value, 10);
      const be = document.getElementById("bill-each");
      be.innerHTML = bill > 0
        ? `الحساب ${fmt(bill)} جنيه على ${fmt(people)}: <b>${fmt(Math.ceil(bill / people))}</b> جنيه للواحد${people > 1 && bill % people ? " (مقرّبة لفوق، فالمجموع بيزيد جنيهات بسيطة)" : ""}.`
        : "";
    }
    document.getElementById("ppl-minus").addEventListener("click", () => { people = Math.max(1, people - 1); updateSplit(); });
    document.getElementById("ppl-plus").addEventListener("click", () => { people = Math.min(30, people + 1); updateSplit(); });
    document.getElementById("bill").addEventListener("input", updateSplit);

    // ---------------- فاجئني / النرد ----------------
    document.getElementById("surprise").addEventListener("click", () => {
      const line = document.getElementById("dice-line");
      const faces = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
      let n = 0;
      line.innerHTML = `<span class="dice">⚀</span> بنرمي النرد...`;
      const timer = setInterval(() => { line.innerHTML = `<span class="dice">${faces[n++ % 6]}</span> بنرمي النرد...`; }, 120);
      setTimeout(() => {
        clearInterval(timer);
        const pick = (a) => a[Math.floor(Math.random() * a.length)];
        const areaIds = AREAS.map((a) => a.id).filter((id) => id !== "any" && id !== "agami");
        const type = pick(["mixed", "cafes", "sea", "food"]);
        const occ = pick(["none", "none", "birthday", "romantic", "family", "first"]);
        const area = pick(areaIds);
        let budget = parseInt(document.getElementById("budget").value, 10);
        const budgetPicked = !(budget > 0);
        if (budgetPicked) budget = pick([300, 500, 800]);
        document.querySelector('#flow [data-flow="full"]').click();
        document.querySelector('#carmode [data-walk="0"]').click();
        document.querySelector(`#outing-type [data-type="${type}"]`).click();
        document.querySelector(`#occasion [data-occ="${occ}"]`).click();
        areaSel.value = area;
        document.getElementById("budget").value = budget;
        const typeLabel = document.querySelector(`#outing-type [data-type="${type}"]`).textContent.trim();
        const occLabel = OCCASIONS[occ].label;
        const areaLabel = AREAS.find((a) => a.id === area).label;
        line.textContent = `الدور وقع على: ${areaLabel} · ${typeLabel}${occ !== "none" ? " · " + occLabel : ""}${budgetPicked ? ` · ميزانية ${fmt(budget)} جنيه (إحنا اخترناها)` : ""}`;
        Promise.resolve(weatherOn ? weatherPending : null).then(() => run(true));
      }, 1100);
    });

    // ---------------- تحدي الأسبوع + لعبة المناطق (نقاط محلية على الجهاز) ----------------
    const GAME_KEY = "fashtak.game.v1";
    function loadGame() { try { return JSON.parse(localStorage.getItem(GAME_KEY) || "{}"); } catch (e) { return {}; } }
    function storeGame(g) { try { localStorage.setItem(GAME_KEY, JSON.stringify(g)); } catch (e) { /* مفيش حفظ */ } }
    function weekId() {
      const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
      const jan1 = new Date(d.getFullYear(), 0, 1);
      return `${d.getFullYear()}-W${Math.floor((d - jan1) / 604800000)}`;
    }
    const GAME_AREAS = AREAS.filter((a) => a.id !== "any" && a.id !== "agami");
    function triedAreas() {
      const set = new Set();
      loadSaved().forEach((r) => { if (r.inputs && r.inputs.area) set.add(r.inputs.area); });
      return set;
    }
    function challengeArea() {
      const g = loadGame();
      const w = weekId();
      g.weeks = g.weeks || {};
      if (g.weeks[w] && g.weeks[w].area) return { g, w, area: g.weeks[w].area };
      const tried = triedAreas();
      const fresh = GAME_AREAS.filter((a) => !tried.has(a.id));
      const pool = fresh.length ? fresh : GAME_AREAS;
      let h = 0; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const area = pool[h % pool.length].id;
      g.weeks[w] = { area, done: false };
      storeGame(g);
      return { g, w, area };
    }
    function renderChallenge() {
      const box = document.getElementById("challenge");
      const { g, w, area } = challengeArea();
      const label = AREAS.find((a) => a.id === area).label;
      const done = g.weeks[w].done;
      box.classList.remove("hidden");
      box.classList.toggle("done", done);
      box.innerHTML = done
        ? `<strong>تحدي الأسبوع اتعمل!</strong> جرّبت ${label}. نقاطك: <strong>${fmt(g.points || 0)}</strong>`
        : `<strong>تحدي الأسبوع:</strong> جرّب منطقة ${label} واحفظ فسحة فيها تاخد ١٠ نقط. نقاطك: <strong>${fmt(g.points || 0)}</strong>`;
      if (!done) {
        const b = document.createElement("button"); b.type = "button"; b.textContent = "اقبل التحدي";
        b.addEventListener("click", () => { areaSel.value = area; document.querySelector('#flow [data-flow="full"]').click(); document.getElementById("budget").focus(); });
        box.appendChild(b);
      }
    }
    function renderGame() {
      const tried = triedAreas();
      const g = loadGame();
      const box = document.getElementById("game");
      box.innerHTML = `<div class="game-title">مناطق جرّبتها: ${fmt(tried.size)} من ${fmt(GAME_AREAS.length)} · نقاط: ${fmt(g.points || 0)}</div>
        <div class="game-sub">بتتلوّن المنطقة لما تحفظ فسحة فيها (مش خريطة جغرافية، مجرد لوحة مناطق). حفظ فسحة في منطقة جديدة = ٥ نقط.</div>
        <div class="area-grid">${GAME_AREAS.map((a) => `<div class="area-chip${tried.has(a.id) ? " tried" : ""}">${a.label}</div>`).join("")}</div>`;
    }
    // بنحسب النقط عند الحفظ: منطقة جديدة +٥، وتحدي الأسبوع +١٠ (مرة واحدة في الأسبوع)
    function awardOnSave(area, wasTried) {
      if (!area) return;
      const { g, w, area: ch } = challengeArea();
      g.points = g.points || 0;
      if (!wasTried) g.points += 5;
      if (area === ch && !g.weeks[w].done) { g.weeks[w].done = true; g.points += 10; }
      storeGame(g);
      renderChallenge();
    }
    renderChallenge();

    // ---------------- فسحة الشلة (من غير سيرفر): الخطة جوه اللينك، والأصوات بترجع برسائل واتساب ----------------
    function b64enc(obj) {
      return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function b64dec(str) {
      const b = str.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4)))));
    }
    function findPlace(en) { return PLACES.find((p) => p.name_en === en); }

    document.getElementById("group-plan").addEventListener("click", () => {
      if (!lastPlan || !lastPlan.stops.length) return;
      const g = {
        v: 1, id: Math.random().toString(36).slice(2, 8),
        m: lastInputs.mode, t: lastInputs.type, b: lastPlan.budget, n: lastInputs.name || "",
        s: []
      };
      // نفس المكان ميتعرضش في محطتين: بنتتبع كل اللي اتعرض
      const offered = new Set(lastPlan.stops.map((st) => st.place.name_en));
      lastPlan.stops.forEach((st) => {
        const alts = alternativesFor(st).filter((p) => !offered.has(p.name_en)).slice(0, 2);
        alts.forEach((p) => offered.add(p.name_en));
        g.s.push([st.key, [st.place.name_en].concat(alts.map((p) => p.name_en))]);
      });
      const link = location.origin + location.pathname + "?g=" + b64enc(g);
      const lines = [];
      lines.push(`${SITE_NAME} - صوّتوا على فسحتنا`);
      if (g.n) lines.push(`من ${g.n}`);
      lines.push("افتح اللينك واختار اللي يعجبك من كل محطة وابعت صوتك:");
      lines.push(link);
      window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
    });

    // شاشة التصويت (بتظهر لما يفتح اللينك ?g=...)
    function initVote(code) {
      let g;
      try { g = b64dec(code); } catch (e) { g = null; }
      const tpl = g && SLOT_TEMPLATES[g.t] && SLOT_TEMPLATES[g.t][g.m === "night" ? "night" : "morning"];
      const valid = g && g.v === 1 && tpl && Array.isArray(g.s) && g.s.length &&
        g.s.every((x) => Array.isArray(x[1]) && x[1].length && x[1].every(findPlace) && tpl.find((sl) => sl.key === x[0]));
      ["tabs", "form-section", "plan-section", "saved-section"].forEach((id) => document.getElementById(id).classList.add("hidden"));
      const sec = document.getElementById("vote-section");
      sec.classList.remove("hidden");
      if (!valid) {
        document.getElementById("vote-title").textContent = "اللينك ده مش شغال";
        document.getElementById("vote-sub").textContent = "ممكن يكون اتقطع أو الأماكن اتحدثت. اطلب من صاحب الخطة يبعته تاني.";
        document.querySelectorAll("#vote-section .card").forEach((x) => x.classList.add("hidden"));
        return;
      }
      document.getElementById("vote-sub").textContent =
        (g.n ? `${g.n} عامل خطة ويسألك تختار.` : "اختار أحلى مكان لكل محطة.") + " أول اختيار هو اقتراح صاحب الخطة.";
      const slotOf = (key) => tpl.find((sl) => sl.key === key);
      const choice = g.s.map(() => 0);
      const box = document.getElementById("vote-stops");
      g.s.forEach((x, i) => {
        const sl = slotOf(x[0]);
        const card = document.createElement("div");
        card.className = "card vote-stop";
        card.innerHTML = `<div class="vote-stop-title">${i + 1}. ${sl.time}</div>`;
        x[1].forEach((en, k) => {
          const p = findPlace(en);
          const b = document.createElement("button");
          b.type = "button"; b.className = "vote-opt" + (k === 0 ? " on" : "");
          b.innerHTML = `<span class="vo-name">${p.name_ar}${k === 0 ? ' <span class="vo-tag">اقتراح صاحب الخطة</span>' : ""}</span><span class="vo-meta">${p.price_max === 0 ? "بلاش" : `حوالي ${fmt(p.price_min)} - ${fmt(p.price_max)} جنيه`}${p.rating ? ` · ${p.rating}` : ""}</span>`;
          b.addEventListener("click", () => {
            choice[i] = k;
            card.querySelectorAll(".vote-opt").forEach((o, j) => o.classList.toggle("on", j === k));
          });
          card.appendChild(b);
        });
        box.appendChild(card);
      });

      document.getElementById("vote-send").addEventListener("click", () => {
        const name = document.getElementById("voter-name").value.trim().replace(/[|\n]/g, " ") || "صاحبك";
        const bud = parseInt(document.getElementById("voter-budget").value, 10);
        const lines = [`صوّتّ في فسحة الشلة (${name})`];
        g.s.forEach((x, i) => lines.push(`${i + 1}. ${slotOf(x[0]).time}: ${findPlace(x[1][choice[i]]).name_ar}`));
        if (bud > 0) lines.push(`ميزانيتي: ${fmt(bud)} جنيه`);
        lines.push("");
        lines.push(`كود الصوت (متمسحوش): FF1|${g.id}|${name}|${choice.join(",")}${bud > 0 ? "|B" + bud : ""}`);
        window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
      });

      document.getElementById("tally-run").addEventListener("click", () => {
        const txt = document.getElementById("tally-input").value;
        const re = /FF1\|([a-z0-9]+)\|([^|\n]*)\|([0-9,]+)(?:\|B(\d+))?/g;
        const votes = new Map();
        let m, ignored = 0;
        while ((m = re.exec(txt))) {
          const ch = m[3].split(",").map(Number);
          if (m[1] !== g.id || ch.length !== g.s.length || ch.some((c, i) => !(c >= 0 && c < g.s[i][1].length))) { ignored++; continue; }
          votes.set(m[2].trim() || ("v" + votes.size), { ch, b: m[4] ? Number(m[4]) : null });
        }
        const out = document.getElementById("tally-out");
        if (!votes.size) { out.innerHTML = `<p class="tally-row">مفيش أصوات صالحة في الرسائل دي${ignored ? ` (اتجاهلنا ${fmt(ignored)} لأنها لفسحة تانية أو ناقصة)` : ""}.</p>`; return; }
        const arr = [...votes.values()];
        const winners = g.s.map((x, i) => {
          const cnt = x[1].map(() => 0);
          arr.forEach((v) => cnt[v.ch[i]]++);
          let w = 0; cnt.forEach((c, k) => { if (c > cnt[w]) w = k; }); // التعادل لصالح اقتراح صاحب الخطة
          return { w, cnt };
        });
        let html = `<p class="tally-row"><b>${fmt(arr.length)}</b> صوت${ignored ? ` (اتجاهلنا ${fmt(ignored)})` : ""}. التعادل بيروح لاقتراح صاحب الخطة.</p>`;
        let total = 0;
        g.s.forEach((x, i) => {
          const p = findPlace(x[1][winners[i].w]);
          const sl = slotOf(x[0]);
          total += estimateCost(p, (g.b || 0) * sl.frac);
          html += `<div class="tally-row">${i + 1}. ${sl.time}: <b>${p.name_ar}</b> (${fmt(winners[i].cnt[winners[i].w])} من ${fmt(arr.length)})</div>`;
        });
        html += `<div class="tally-final"><div class="tally-row">التكلفة التقريبية للفرد: <b>${fmt(total)} جنيه</b></div>`;
        const budgets = arr.map((v) => v.b).filter((b) => b);
        if (budgets.length) {
          const mn = Math.min(...budgets);
          html += `<div class="tally-row">أقل ميزانية وصلت: ${fmt(mn)} جنيه (${fmt(budgets.length)} من ${fmt(arr.length)} ذكروا ميزانية). ${total <= mn ? "الخطة داخلها" : "الخطة أعلى منها بحوالي " + fmt(total - mn) + " جنيه، فكّر تبدّل محطة."}</div>`;
        }
        html += `<button type="button" class="cta whatsapp" id="tally-share">ابعت الخطة النهائية للشلة</button></div>`;
        out.innerHTML = html;
        document.getElementById("tally-share").addEventListener("click", () => {
          const lines = [`${SITE_NAME} - الخطة النهائية بعد التصويت`];
          g.s.forEach((x, i) => { const p = findPlace(x[1][winners[i].w]); lines.push(`${i + 1}. ${slotOf(x[0]).time} - ${p.name_ar}`); lines.push(`   ${p.maps_url}`); });
          lines.push(`التكلفة التقريبية للفرد: ${fmt(total)} جنيه`);
          window.open("https://wa.me/?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
        });
      });
    }
    const gParam = new URLSearchParams(location.search).get("g");
    if (gParam) initVote(gParam);

    document.getElementById("generate").addEventListener("click", () => { Promise.resolve(weatherOn ? weatherPending : null).then(() => run(true)); });
    document.getElementById("reshuffle").addEventListener("click", () => { Promise.resolve(weatherOn ? weatherPending : null).then(() => run(true)); });

    document.getElementById("share").addEventListener("click", () => {
      if (!lastPlan) return;
      const areaLabel = AREAS.find((a) => a.id === (lastInputs.area || "any")).label;
      const modeLabel = lastInputs.mode === "night" ? "ليل" : "صبح";
      const text = planText(lastPlan, lastInputs.name, areaLabel, modeLabel);
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
    });

    // ---------------- كارت الخطة كصورة (canvas، من غير سيرفر) ----------------
    async function buildCard() {
      try { await Promise.all([document.fonts.load('700 40px "Noto Naskh Arabic"'), document.fonts.load('500 24px "Noto Kufi Arabic"')]); } catch (e) { /* خط النظام */ }
      const W = 1080, PAD = 72, ROW = 190;
      const stops = lastPlan.stops;
      const H = 330 + stops.length * ROW + 330;
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d");
      x.direction = "rtl"; x.textAlign = "right";
      const N = (w, px) => `${w} ${px}px "Noto Naskh Arabic", Cairo, serif`;
      const K = (w, px) => `${w} ${px}px "Noto Kufi Arabic", Cairo, sans-serif`;
      const INK = "#1a1a18", PAPER = "#efe9dc", TEAL = "#1f5a63", MUT = "#66625a", HAIR = "#cfc7b4";
      x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
      x.fillStyle = INK; x.font = N(700, 78); x.fillText(SITE_NAME, W - PAD, 130);
      x.save(); x.direction = "ltr"; x.textAlign = "left"; x.font = K(500, 22); x.fillStyle = TEAL;
      x.fillText(SITE_EN.toUpperCase().split("").join(" "), PAD, 124); x.restore();
      x.fillStyle = INK; x.fillRect(PAD, 160, W - PAD * 2, 6);
      const areaLabel = AREAS.find((a) => a.id === (lastInputs.area || "any")).label;
      const modeLabel = lastInputs.mode === "night" ? "ليل" : "صبح";
      x.fillStyle = TEAL; x.font = K(500, 30);
      x.fillText(`${lastInputs.name ? "خطة " + lastInputs.name + " · " : ""}${areaLabel} · ${modeLabel}`, W - PAD, 232);
      x.fillStyle = MUT; x.font = K(400, 26);
      x.fillText(`${fmt(stops.length)} محطات`, W - PAD, 282);
      let y = 330;
      stops.forEach((st, i) => {
        const p = st.place;
        x.fillStyle = HAIR; x.fillRect(PAD, y, W - PAD * 2, 2);
        x.fillStyle = INK; x.font = N(700, 88); x.textAlign = "right"; x.fillText(fmt(i + 1), W - PAD, y + 112);
        x.fillStyle = INK; x.font = N(700, 58); x.fillText(fit(x, p.name_ar, 720), W - PAD - 130, y + 82);
        x.fillStyle = TEAL; x.font = K(500, 28);
        const price = st.est === 0 ? "بلاش" : `${fmt(p.price_min)} إلى ${fmt(p.price_max)} جنيه`;
        x.fillText(`${st.time} · ${price}`, W - PAD - 130, y + 140);
        y += ROW;
      });
      x.fillStyle = INK; x.fillRect(PAD, y, W - PAD * 2, 6);
      y += 40;
      x.fillStyle = TEAL; x.font = N(700, 110); x.textAlign = "left"; x.fillText(fmt(lastPlan.total), PAD, y + 110);
      x.textAlign = "right"; x.fillStyle = INK; x.font = K(600, 32);
      x.fillText(`التكلفة التقريبية للفرد${lastPlan.budget ? ` من ${fmt(lastPlan.budget)}` : ""}`, W - PAD, y + 100);
      x.fillStyle = MUT; x.font = K(400, 26);
      x.fillText("الأسعار تقريبية، واتأكد من مواعيد الفتح قبل ما تروح", W - PAD, y + 190);
      x.fillStyle = TEAL; x.font = K(600, 28);
      x.fillText("omarelsaid328-cmd.github.io/fashtak-feen", W - PAD, y + 245);
      return c;
    }
    function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function fit(x, t, maxW) { if (x.measureText(t).width <= maxW) return t; while (t.length > 3 && x.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t + "…"; }
    window.__buildCard = buildCard;
    document.getElementById("share-img").addEventListener("click", async () => {
      if (!lastPlan || !lastPlan.stops.length) return;
      const btn = document.getElementById("share-img");
      const old = btn.textContent; btn.textContent = "بنجهّز الصورة..."; btn.disabled = true;
      try {
        const c = await buildCard();
        const blob = await new Promise((r) => c.toBlob(r, "image/png"));
        const file = new File([blob], "fasha-plan.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text: SITE_NAME }); }
          catch (e) { if (e && e.name !== "AbortError") throw e; }
        } else {
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "fasha-plan.png";
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        }
      } catch (e) { alert("معرفناش نجهّز الصورة على المتصفح ده، جرّب زرار واتساب."); }
      btn.textContent = old; btn.disabled = false;
    });
  });
}

// ---------------- وضع ليلي تلقائي بعد الغروب (حساب فلكي لإسكندرية، من غير إنترنت) + شاشة الترحيب ----------------
(function () {
  if (typeof document === "undefined" || typeof window === "undefined" || !window.addEventListener) return;
  const LAT = 31.2001, LON = 29.9187, ROOT = document.documentElement;
  function sunTimes(date) {
    // معادلة الشروق والغروب التقريبية (NOAA)، بالتوقيت العالمي بالدقايق
    const rad = Math.PI / 180;
    const N = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);
    const g = (357.5291 + 0.98560028 * N) * rad;
    const C = 1.9148 * Math.sin(g) + 0.02 * Math.sin(2 * g);
    const L = ((280.46 + 0.98564736 * N + C) % 360) * rad;
    const dec = Math.asin(Math.sin(L) * Math.sin(23.44 * rad));
    const cosH = (Math.cos(90.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec));
    const H = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad;
    const noon = 720 - 4 * LON - eot2(N);
    return { rise: noon - 4 * H, set: noon + 4 * H };
  }
  function eot2(N) { const B = (360 / 365) * (N - 81) * Math.PI / 180; return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); }
  window.__sunTimes = sunTimes;
  function isNight(now) {
    const t = sunTimes(now);
    const m = now.getUTCHours() * 60 + now.getUTCMinutes();
    return m < t.rise || m > t.set;
  }
  function pref() { try { return localStorage.getItem("fashtak.theme.v1") || "auto"; } catch (e) { return "auto"; } }
  const MOON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>';
  const SUN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg>';
  function apply() {
    const p = pref();
    const night = p === "night" || (p === "auto" && isNight(new Date()));
    if (night) ROOT.dataset.theme = "night"; else delete ROOT.dataset.theme;
    const b = document.getElementById("theme-btn");
    if (b) { b.innerHTML = night ? SUN : MOON; b.title = p === "auto" ? "تلقائي حسب الغروب. دوس عشان تغيّر" : "اختيارك محفوظ. دوس عشان تغيّر"; }
  }
  window.addEventListener("DOMContentLoaded", () => {
    apply();
    setInterval(apply, 60000);
    const b = document.getElementById("theme-btn");
    b.addEventListener("click", () => {
      const night = ROOT.dataset.theme === "night";
      try { localStorage.setItem("fashtak.theme.v1", night ? "day" : "night"); } catch (e) { /* مفيش حفظ */ }
      apply();
    });
    const w = document.getElementById("welcome");
    const LP_KEY = "fashtak.landing.v2"; // مفتاح جديد عشان اللي زار الموقع قبل كده يشوف الصفحة الأولى مرة
    const openW = () => { w.classList.remove("out"); w.hidden = false; w.scrollTop = 0; document.documentElement.classList.add("lp-open"); };
    const closeW = () => {
      try { localStorage.setItem(LP_KEY, "1"); } catch (e) { /* ok */ }
      document.documentElement.classList.remove("lp-open"); w.classList.add("out");
      setTimeout(() => { if (w.classList.contains("out")) w.hidden = true; }, 450);
    };
    w.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); closeW(); window.scrollTo(0, 0); }));
    const aboutBtn = document.getElementById("about-btn");
    if (aboutBtn) aboutBtn.addEventListener("click", openW);
    let seen = false; try { seen = !!localStorage.getItem(LP_KEY); } catch (e) { seen = true; }
    if (seen || new URLSearchParams(location.search).get("g")) { w.hidden = true; }
    else { openW(); }
  });
})();

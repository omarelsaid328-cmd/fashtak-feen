// ============================================================================
// fashtak-feen - منطق الموقع
// ============================================================================
const SITE_NAME = "فسحتك فين"; // ⚠️ اسم الموقع مؤقت - غيّره من هنا بس

const CATEGORY_LABELS = {
  cafe: "كافيه ☕",
  restaurant: "مطعم 🍽️",
  dessert: "حلويات 🍰",
  sea: "بحر / كورنيش 🌊",
  activity: "مكان / نشاط 📸"
};


// المناطق القريبة من بعضها (ترتيب من الأقرب للأبعد) - تُستخدم عند نقص منطقة معينة
const NEARBY = {
  "agami":         ["bahary", "miami-mandara", "san-stefano"],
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
      { key: "coffee",   time: "قهوة الصبح ☀️",    cats: ["cafe"],       backup: ["dessert"],   frac: 0.20 },
      { key: "activity", time: "نشاط الضهر 🌊",    cats: ["sea"],        backup: ["activity"], strict: true, frac: 0.10 },
      { key: "lunch",    time: "غدا الضهر 🍽️",     cats: ["restaurant"], backup: ["cafe"],      frac: 0.45 },
      { key: "dessert",  time: "حلو العصرية 🍰",   cats: ["dessert"],    backup: ["cafe"],      frac: 0.25 }
    ],
    night: [
      { key: "sunset",   time: "لفة الغروب 🌅",    cats: ["sea"],        backup: ["cafe"], strict: true, frac: 0.10 },
      { key: "dinner",   time: "العشا 🍽️",          cats: ["restaurant"], backup: ["cafe"], frac: 0.45 },
      { key: "dessert",  time: "الحلو 🍰",          cats: ["dessert"],    backup: ["cafe"], frac: 0.20 },
      { key: "sahra",    time: "السهرة 🌙",         cats: ["cafe", "activity"], backup: [], frac: 0.25 }
    ]
  },
  cafes: {
    morning: [
      { key: "cafe1",    time: "قعدة الصبح ☕",     cats: ["cafe"],    backup: ["dessert"], frac: 0.38 },
      { key: "cafe2",    time: "قعدة الضهر 🌤️",     cats: ["cafe"],    backup: ["dessert"], frac: 0.32 },
      { key: "dessert",  time: "الختام 🍰",         cats: ["dessert"], backup: ["cafe"],    frac: 0.30 }
    ],
    night: [
      { key: "cafe1",    time: "قعدة الغروب ☕",    cats: ["cafe"],    backup: ["dessert"], frac: 0.35 },
      { key: "cafe2",    time: "قعدة السهرة 🌙",    cats: ["cafe"],    backup: ["dessert"], frac: 0.35 },
      { key: "dessert",  time: "الحلو بالليل 🍰",   cats: ["dessert"], backup: ["cafe"],    frac: 0.30 }
    ]
  },
  sea: {
    morning: [
      { key: "sea1",     time: "الصبح على البحر 🌊",       cats: ["sea"],        strict: true, backup: ["activity"], frac: 0.15 },
      { key: "coffee",   time: "قهوة الضهرية ☕",          cats: ["cafe"],       preferSea: true, backup: [], frac: 0.25 },
      { key: "lunch",    time: "غدا بالبحر 🍽️",            cats: ["restaurant"], preferSea: true, backup: ["cafe"], frac: 0.45 },
      { key: "sea2",     time: "العصرية على الكورنيش 🌤️",  cats: ["sea"],        strict: true, backup: ["dessert", "cafe"], frac: 0.15 }
    ],
    night: [
      { key: "sea1",     time: "غروب الكورنيش 🌅",         cats: ["sea"],        strict: true, backup: ["activity"], frac: 0.10 },
      { key: "coffee",   time: "قهوة على الهوا ☕",        cats: ["cafe"],       preferSea: true, backup: [], frac: 0.25 },
      { key: "dinner",   time: "عشا بالبحر 🍽️",            cats: ["restaurant"], preferSea: true, backup: ["cafe"], frac: 0.50 },
      { key: "sea2",     time: "السهرة على البحر 🌙",      cats: ["sea"],        strict: true, backup: ["cafe"], frac: 0.15 }
    ]
  },
  food: {
    morning: [
      { key: "meal1",    time: "فطار الصبح 🍳",     cats: ["restaurant"], backup: [],          frac: 0.35 },
      { key: "meal2",    time: "غدا الضهر 🍽️",      cats: ["restaurant"], backup: [],          frac: 0.30 },
      { key: "dessert",  time: "حلو بالعصرية 🍰",   cats: ["dessert"],    backup: ["cafe"],    frac: 0.20 },
      { key: "coffee",   time: "قهوة بعد الأكل ☕", cats: ["cafe"],       backup: ["dessert"], frac: 0.15 }
    ],
    night: [
      { key: "coffee",   time: "قهوة الغروب ☕",    cats: ["cafe"],       backup: ["dessert"], frac: 0.15 },
      { key: "meal1",    time: "العشا 🍽️",          cats: ["restaurant"], backup: [],          frac: 0.45 },
      { key: "dessert",  time: "الحلو بالليل 🍰",   cats: ["dessert"],    backup: ["cafe"],    frac: 0.20 },
      { key: "meal2",    time: "لقمة السهرة 🌙",    cats: ["restaurant"], backup: ["cafe"],    frac: 0.20 }
    ]
  }
};

function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// يبني قائمة المرشحين لمحطة واحدة بترتيب الأولوية:
// - strict: التصنيف الأساسي في المنطقة -> القريبة -> كل إسكندرية، وبعدين الاحتياطي
// - غير strict: الأساسي في المنطقة -> الاحتياطي في المنطقة -> الأساسي في القريبة -> أي حتة
function slotCandidates(slot, area, places, used) {
  // محطة فيها "sea" تسحب من كل أماكن الكورنيش/فيو بحر، مش صف الـ sea الواحد بس
  const match = (cats, p) => {
    if (used.has(p.name_en)) return false;
    if (cats.includes("sea")) return isSeaSpot(p);
    return cats.includes(p.category);
  };
  const inAreas = (cats, areaIds) =>
    places.filter((p) => areaIds.includes(p.area) && match(cats, p));
  const cats = slot.cats;
  const backup = slot.backup || [];
  const allIds = (typeof AREAS !== "undefined" ? AREAS.map((a) => a.id) : Object.keys(NEARBY));

  if (area === "any") {
    const tiers = [inAreas(cats, allIds)];
    if (backup.length) tiers.push(inAreas(backup, allIds));
    return tiers.filter((t) => t.length > 0);
  }

  const near = NEARBY[area] || [];
  const rest = allIds.filter((id) => id !== area && !near.includes(id) && id !== "any");
  const tiers = [];
  if (slot.strict) {
    tiers.push(inAreas(cats, [area]));
    if (near.length) tiers.push(inAreas(cats, near));
    tiers.push(inAreas(cats, rest));
    if (backup.length) {
      tiers.push(inAreas(backup, [area]));
      if (near.length) tiers.push(inAreas(backup, near));
      tiers.push(inAreas(backup, rest));
    }
  } else {
    tiers.push(inAreas(cats, [area]));
    if (backup.length) tiers.push(inAreas(backup, [area]));
    if (near.length) tiers.push(inAreas(cats, near));
    if (backup.length && near.length) tiers.push(inAreas(backup, near));
    tiers.push(inAreas(cats, rest));
    if (backup.length) tiers.push(inAreas(backup, rest));
  }
  return tiers.filter((t) => t.length > 0);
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

  const slots = SLOT_TEMPLATES[type][mode];
  const used = new Set();
  const stops = [];

  for (const slot of slots) {
    const allocated = budget * slot.frac;
    const tiers = slotCandidates(slot, area, places, used);
    if (tiers.length === 0) continue;

    // فضّل اللي سعره داخل الميزانية المخصصة للمحطة، من أول طبقة مرشحين مش فاضية
    let pool = tiers[0];
    const fitting = pool.filter((p) => p.price_min <= allocated * 1.25);
    if (fitting.length > 0) pool = fitting;

    // اختيار: أماكن البحر أولاً في فسحة البحر + تقييم أعلى + عشوائية
    const scored = pool
      .map((p) => ({
        p,
        score: (slot.preferSea && isSeaSpot(p) ? 40 : 0) +
               (slot.cats.includes("sea") ? ({ sea: 30, cafe: 20, activity: 10, restaurant: 0 }[p.category] || 0) : 0) +
               (p.rating || 3.5) * 10 + rand() * 15
      }))
      .sort((a, b) => b.score - a.score);
    const pick = scored[0].p;
    used.add(pick.name_en);

    // التكلفة التقديرية: نقطة وسطية بين أقل وأعلى سعر، مقيدة بالميزانية
    let est;
    if (pick.price_max === 0 || (pick.price_min === 0 && pick.price_max <= 50)) {
      est = pick.price_max; // أماكن شبه مجانية
    } else {
      const mid = (pick.price_min + pick.price_max) / 2;
      est = Math.round(Math.min(Math.max(mid, pick.price_min), allocated > 0 ? Math.max(allocated, pick.price_min) : pick.price_min));
    }

    stops.push({
      time: slot.time,
      place: pick,
      est: Math.max(0, Math.round(est))
    });
  }

  const total = stops.reduce((s, st) => s + st.est, 0);
  return { stops, total, budget };
}

// Export for Node testing (no-op in browser)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { generatePlan, SLOT_TEMPLATES };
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

    let lastPlan = null;
    let lastInputs = null;

    function fmt(n) { return n.toLocaleString("ar-EG"); }

    function render(plan, name) {
      const section = document.getElementById("plan-section");
      const greeting = document.getElementById("plan-greeting");
      const timeline = document.getElementById("timeline");
      timeline.innerHTML = "";

      greeting.textContent = name
        ? `يومك جاهز يا ${name}! 🎉`
        : "يومك جاهز! 🎉";

      if (plan.stops.length === 0) {
        timeline.innerHTML = `<div class="card"><p>للأسف ملقيناش أماكن مناسبة للاختيارات دي دلوقتي 😅 جرّب منطقة تانية أو نوع فسحة مختلف.</p></div>`;
      }

      plan.stops.forEach((st, i) => {
        const p = st.place;
        const isFree = st.est === 0;
        const el = document.createElement("div");
        el.className = "stop";
        el.innerHTML = `
          <div class="stop-time">${i + 1}. ${st.time}</div>
          <div class="stop-name">${p.name_ar}</div>
          <div><span class="stop-cat">${CATEGORY_LABELS[p.category] || p.category}</span></div>
          <div class="stop-why">${p.why || ""}</div>
          <div class="stop-footer">
            <span class="stop-price ${isFree ? "free" : ""}">${
              isFree ? "بلاش! 🎁" : `حوالي ${fmt(p.price_min)} - ${fmt(p.price_max)} جنيه`
            }</span>
            <a class="maps-link" href="${p.maps_url}" target="_blank" rel="noopener">📍 الموقع</a>
          </div>`;
        timeline.appendChild(el);
      });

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
            ? `كفاية وفاضل معاك حوالي ${fmt(diff)} جنيه 👌`
            : `مظبوط على الميزانية بالظبط 👌`;
        } else {
          fill.classList.add("over");
          note.textContent = `أعلى من ميزانيتك بحوالي ${fmt(-diff)} جنيه - دوس "دّور تاني" لو عايز أرخص 🔄`;
        }
      } else {
        fill.style.width = "0%";
        note.textContent = "";
      }

      section.classList.remove("hidden");
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function planText(plan, name, areaLabel, modeLabel) {
      const lines = [];
      lines.push(`${SITE_NAME} 🌊 - خطة يوم في إسكندرية`);
      if (name) lines.push(`لـ ${name}`);
      lines.push(`المنطقة: ${areaLabel}`);
      if (modeLabel) lines.push(`الخروجة: ${modeLabel}`);
      lines.push("");
      plan.stops.forEach((st, i) => {
        const p = st.place;
        const price = st.est === 0 ? "بلاش" : `${fmt(p.price_min)}-${fmt(p.price_max)} جنيه`;
        lines.push(`${i + 1}. ${st.time} - ${p.name_ar} (${price})`);
        lines.push(`   📍 ${p.maps_url}`);
      });
      lines.push("");
      lines.push(`التكلفة التقريبية: ${fmt(plan.total)} جنيه${plan.budget ? ` من أصل ${fmt(plan.budget)}` : ""}`);
      lines.push(`خطط فسحتك من هنا: ${location.href}`);
      return lines.join("\n");
    }

    function run(newSeed) {
      const budget = document.getElementById("budget").value;
      const area = areaSel.value;
      const name = document.getElementById("username").value.trim();
      const seed = newSeed ? Math.floor(Math.random() * 1e9) : (lastInputs && lastInputs.seed);
      lastInputs = { budget, area, type: outingType, mode: dayMode, seed, name };
      const plan = generatePlan({ budget, area, type: outingType, mode: dayMode, seed }, PLACES);
      lastPlan = plan;
      render(plan, name);
    }

    document.getElementById("generate").addEventListener("click", () => run(true));
    document.getElementById("reshuffle").addEventListener("click", () => run(true));

    document.getElementById("share").addEventListener("click", () => {
      if (!lastPlan) return;
      const areaLabel = AREAS.find((a) => a.id === (lastInputs.area || "any")).label;
      const modeLabel = lastInputs.mode === "night" ? "ليل 🌙" : "صبح 🌅";
      const text = planText(lastPlan, lastInputs.name, areaLabel, modeLabel);
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
  });
}

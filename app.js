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
  "agami":         ["bahary"],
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
      { key: "lunch",    time: "غدا الضهر 🍽️",     cats: ["restaurant"], backup: [],            frac: 0.45 },
      { key: "dessert",  time: "حلو العصرية 🍰",   cats: ["dessert"],    backup: ["cafe"],      frac: 0.25 }
    ],
    night: [
      { key: "sunset",   time: "لفة الغروب 🌅",    cats: ["sea"],        backup: ["cafe"], strict: true, frac: 0.10 },
      { key: "dinner",   time: "العشا 🍽️",          cats: ["restaurant"], backup: [], frac: 0.45 },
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
      { key: "lunch",    time: "غدا بالبحر 🍽️",   timeAlt: "غدا الضهر 🍽️", cats: ["restaurant"], preferSea: true, backup: [], frac: 0.45 },
      { key: "sea2",     time: "العصرية على الكورنيش 🌤️",  cats: ["sea"],        strict: true, backup: ["dessert", "cafe"], frac: 0.15 }
    ],
    night: [
      { key: "sea1",     time: "غروب الكورنيش 🌅",         cats: ["sea"],        strict: true, backup: ["activity"], frac: 0.10 },
      { key: "coffee",   time: "قهوة على الهوا ☕",        cats: ["cafe"],       preferSea: true, backup: [], frac: 0.25 },
      { key: "dinner",   time: "عشا بالبحر 🍽️",   timeAlt: "العشا 🍽️",     cats: ["restaurant"], preferSea: true, backup: [], frac: 0.50 },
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
      { key: "meal2",    time: "لقمة السهرة 🌙",    cats: ["restaurant"], backup: [],          frac: 0.20 }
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

// Export for Node testing (no-op in browser)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { generatePlan, SLOT_TEMPLATES, NEARBY };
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
          ${p.try && p.try.length ? `<div class="stop-try">🍴 جرّب كذا: ${p.try.join(" أو ")}</div>` : ""}
          <div class="stop-footer">
            <span class="stop-price ${isFree ? "free" : ""}">${
              isFree ? "بلاش! 🎁" : `حوالي ${fmt(p.price_min)} - ${fmt(p.price_max)} جنيه`
            }</span>
            <a class="maps-link" href="${p.maps_url}" target="_blank" rel="noopener">📍 الموقع</a>
            ${p.phone ? `<a class="call-link" href="tel:${p.phone}">📞 اتصل</a>` : ""}
            <button type="button" class="swap-btn">غيّرها 🔄</button>
          </div>
          <div class="swap-list hidden"></div>`;
        el.querySelector(".swap-btn").addEventListener("click", () => toggleSwap(el, i));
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

    // "غيّرها": بدائل لنفس المحطة بنفس قواعد المولّد بالظبط - نفس التصنيف
    // والخانة، نفس المنطقة أو القريبة منها بس (أبداً مش من بعيد)، ومن غير
    // أي مكان موجود في اليوم أصلاً (بما فيه المحطة الحالية نفسها).
    function alternativesFor(stop) {
      const used = new Set(lastPlan.stops.map((s) => s.place.name_en));
      return slotCandidates(stop.slot, lastInputs.area, PLACES, used)
        .flat()
        .map((p) => ({ p, score: (p.rating || 3.5) * 10 + Math.random() * 15 }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => x.p);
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
        list.innerHTML = `<div class="swap-empty">مفيش بدائل تانية قريبة من نفس النوع دلوقتي 🙏</div>`;
      } else {
        alts.forEach((alt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "swap-option";
          b.innerHTML = `<span class="swap-name">${alt.name_ar}</span><span class="swap-meta">${
            alt.price_max === 0 ? "بلاش" : `حوالي ${fmt(alt.price_min)} - ${fmt(alt.price_max)} جنيه`
          }${alt.rating ? ` · ⭐ ${alt.rating}` : ""}</span>`;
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
      let seed = newSeed ? Math.floor(Math.random() * 1e9) : (lastInputs && lastInputs.seed);
      let plan = generatePlan({ budget, area, type: outingType, mode: dayMode, seed }, PLACES);
      // "دّور تاني": لو الخطة طلعت نفس اللي قبلها بالظبط، جرّب seeds تانية (لحد 6).
      // لو الأماكن المتاحة قليلة أوي هتفضل زي ما هي، وده طبيعي.
      if (newSeed && lastPlan) {
        const sig = (pl) => pl.stops.map((s) => s.place.name_en).join("|");
        let tries = 0;
        while (sig(plan) === sig(lastPlan) && tries < 6) {
          seed = Math.floor(Math.random() * 1e9);
          plan = generatePlan({ budget, area, type: outingType, mode: dayMode, seed }, PLACES);
          tries++;
        }
      }
      lastInputs = { budget, area, type: outingType, mode: dayMode, seed, name };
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

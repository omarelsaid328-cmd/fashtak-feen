// شمّة هوا v26: طبقة الواجهة الجديدة (جملة الفورم، شرائح المناطق، خطط جاهزة).
// بتتحكم في نفس عناصر الفورم الأصلية، فمفيش منطق جديد للخطط.
(function () {
  function init() {
    var form = document.getElementById("form-section");
    var gen = document.getElementById("generate");
    var areaSel = document.getElementById("area");
    var budget = document.getElementById("budget");
    if (!form || !gen || !areaSel || typeof AREAS === "undefined") return;

    var TYPE_WORD = { mixed: "يوم كامل", cafes: "قهوة", sea: "بحر وكورنيش", food: "أكل" };
    var MODE_WORD = { morning: "الصبح", night: "بالليل" };
    var sentence = document.createElement("div");
    sentence.className = "sentence"; sentence.id = "sentence";
    form.insertBefore(sentence, form.firstChild);

    // شرائح المناطق
    var chipField = document.createElement("div");
    chipField.className = "field"; chipField.id = "area-chips-field";
    chipField.innerHTML = '<span class="field-label">عايز تخرج فين؟</span><div class="chips" id="area-chips"></div>';
    var areaField = document.getElementById("area-field");
    areaField.parentNode.insertBefore(chipField, areaField);
    var chips = chipField.querySelector("#area-chips");
    AREAS.forEach(function (a) {
      var b = document.createElement("button");
      b.type = "button"; b.dataset.area = a.id;
      b.textContent = a.id === "any" ? "أي حتة" : a.label;
      b.addEventListener("click", function () {
        areaSel.value = a.id;
        areaSel.dispatchEvent(new Event("change", { bubbles: true }));
        refresh();
      });
      chips.appendChild(b);
    });

    function activeOf(sel, attr) {
      var el = document.querySelector(sel + " .pill.active");
      return el ? el.dataset[attr] : null;
    }
    function areaLabel() {
      var a = AREAS.filter(function (x) { return x.id === areaSel.value; })[0] || AREAS[0];
      return a.id === "any" ? "أي حتة في إسكندرية" : a.label;
    }
    function tok(id, text) { return '<button type="button" data-t="' + id + '">' + text + "</button>"; }
    function refresh() {
      var b = parseInt(budget.value, 10);
      var mode = activeOf("#day-mode", "mode") || "morning";
      var type = activeOf("#outing-type", "type") || "mixed";
      sentence.innerHTML = "أنا في " + tok("area", areaLabel()) + "، معايا " +
        tok("budget", b > 0 ? b.toLocaleString("ar-EG") + " جنيه" : "كام جنيه؟") +
        "، وعايز " + tok("type", TYPE_WORD[type] || "يوم كامل") + " " + tok("mode", MODE_WORD[mode] || "الصبح") + ".";
      Array.prototype.forEach.call(chips.children, function (c) { c.classList.toggle("on", c.dataset.area === areaSel.value); });
    }
    sentence.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      var k = t.dataset.t;
      if (k === "area") chipField.scrollIntoView({ behavior: "smooth", block: "center" });
      if (k === "budget") { budget.scrollIntoView({ behavior: "smooth", block: "center" }); budget.focus(); }
      if (k === "type") {
        var ps = document.querySelectorAll("#outing-type .pill"), cur = -1;
        ps.forEach(function (p, i) { if (p.classList.contains("active")) cur = i; });
        ps[(cur + 1) % ps.length].click();
      }
      if (k === "mode") {
        var ms = document.querySelectorAll("#day-mode .pill");
        ms.forEach(function (p) { if (!p.classList.contains("active")) { p.click(); } });
      }
      setTimeout(refresh, 0);
    });
    form.addEventListener("click", function () { setTimeout(refresh, 0); });
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);

    // خطط جاهزة (إعدادات بس، والأماكن بتتختار من بياناتنا زي أي خطة)
    var PRESETS = [
      { t: "كورنيش ستانلي", s: "بحر ومشي · ٢٠٠ جنيه · الصبح", area: "stanley", type: "sea", mode: "morning", budget: 200 },
      { t: "قهوة في سبورتنج", s: "قهاوي · ٣٠٠ جنيه · بالليل", area: "sporting", type: "cafes", mode: "night", budget: 300 },
      { t: "أكلة في سيدي جابر", s: "أكل · ٥٠٠ جنيه · بالليل", area: "sidi-gaber", type: "food", mode: "night", budget: 500 }
    ];
    var ready = document.createElement("div");
    ready.className = "ready"; ready.id = "ready";
    ready.innerHTML = '<div class="eyebrow" style="margin-top:12px">من غير ما تدوّر</div>';
    PRESETS.forEach(function (p, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = "<b>" + (i + 1).toLocaleString("ar-EG") + "</b><div><span>" + p.t + "</span><i>" + p.s + "</i></div>";
      b.addEventListener("click", function () {
        areaSel.value = p.area; areaSel.dispatchEvent(new Event("change", { bubbles: true }));
        var tp = document.querySelector('#outing-type .pill[data-type="' + p.type + '"]'); if (tp) tp.click();
        var md = document.querySelector('#day-mode .pill[data-mode="' + p.mode + '"]'); if (md) md.click();
        budget.value = p.budget; budget.dispatchEvent(new Event("input", { bubbles: true }));
        refresh(); gen.click();
      });
      ready.appendChild(b);
    });
    gen.parentNode.insertBefore(ready, gen.nextSibling);
    // ترتيب الحقول: المهم الأول، والباقي في "خيارات أكتر"
    function fld(sel) { var e = document.querySelector(sel); return e ? e.closest(".field") : null; }
    var order = [chipField, document.getElementById("type-field"), fld("#day-mode"), fld("#budget"), fld("#flow")];
    var anchor = sentence;
    order.forEach(function (f) { if (f) { anchor.parentNode.insertBefore(f, anchor.nextSibling); anchor = f; } });
    var more = document.createElement("details"); more.className = "more";
    more.innerHTML = "<summary>خيارات أكتر</summary>";
    ["#gems-field", "#weather-field", "#car-field"].forEach(function (q) { var e = document.querySelector(q); if (e) more.appendChild(e); });
    anchor.parentNode.insertBefore(more, anchor.nextSibling);
    var sur = document.getElementById("surprise"), dl = document.getElementById("dice-line");
    if (sur) { sentence.parentNode.insertBefore(sur, sentence.nextSibling); if (dl) sur.parentNode.insertBefore(dl, sur.nextSibling); }
    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

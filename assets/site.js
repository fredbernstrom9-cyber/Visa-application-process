/* ClearEntry site chrome: home page preview, hero form, mobile menu, page titles. */
(function () {
  "use strict";
  var C = window.CE_CORE, A = window.CE_APP;
  if (!C || !A) return;
  var $ = C.$, esc = C.esc;

  /* ---------- hero form ---------- */
  var form = $("#hero-form");
  if (form) form.addEventListener("submit", function (e) { e.preventDefault(); C.go("tool"); });

  /* ---------- the example plan beside the hero: real steps and dates from the rulebook ---------- */
  function today0() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function days(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  function preview() {
    var host = $("#hero-preview");
    if (!host) return;
    var sum = A.summarize("IND", "DEU", "study");
    if (!sum) { host.hidden = true; return; }
    var t = today0(), start = C.addDays(t, 272), steps = sum.steps.slice(0, 4), n = sum.steps.length;
    var rows = steps.map(function (s, i) {
      var w = C.dueWindow(s.when, start), st, cls;
      if (i === 0) { st = "Done"; cls = "st-done"; }
      else if (w && w.from && w.from <= t && (!w.to || w.to >= t)) { st = "Open now"; cls = "st-now"; }
      else { st = "Upcoming"; cls = "st-up"; }
      var when = w ? (w.from && w.to ? C.dmyRange(w.from, w.to) : w.to ? "by " + C.dmy(w.to) : "from " + C.dmy(w.from)) : s.when;
      return '<li class="' + (i === 0 ? "done" : "") + '"><span class="mk" aria-hidden="true">' + (i === 0 ? "✓" : i + 1) + '</span><div><b>' + esc(s.title) + '</b><span class="small muted">' + esc(when) + '</span></div><span class="st ' + cls + '">' + st + "</span></li>";
    }).join("");
    var pct = Math.round(1 / n * 100), c = 2 * Math.PI * 34;
    var ring = '<svg viewBox="0 0 80 80" class="ring" aria-hidden="true"><circle class="ring-bg" cx="40" cy="40" r="34"></circle><circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="' + (c * pct / 100).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 40 40)"></circle><text x="40" y="45.5" text-anchor="middle" class="ring-t">' + pct + "%</text></svg>";
    host.innerHTML = '<div class="mock"><div class="mock-bar"><span class="badge">Example plan</span><span class="small muted">India passport to Germany · study</span></div>' +
      '<div class="mock-tiles"><div class="mock-ring">' + ring + '<span class="small muted">1 of ' + n + " steps</span></div>" +
      '<div><p class="tile-k">Course starts</p><p class="tile-v">in ' + days(t, start) + ' days</p><p class="small muted">' + C.dmy(start) + "</p></div></div>" +
      '<ol class="mock-steps">' + rows + "</ol>" +
      '<p class="mock-foot small muted">+ documents, costs, calendar and print in your plan</p></div>';
  }
  preview();

  /* ---------- mobile menu ---------- */
  var btn = $("#menu-btn"), nav = $("#nav");
  function setMenu(open) { if (!btn) return; btn.setAttribute("aria-expanded", String(open)); nav.classList.toggle("open", open); btn.textContent = open ? "Close" : "Menu"; }
  if (btn) {
    btn.addEventListener("click", function () { setMenu(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  /* ---------- page titles ---------- */
  var TITLES = { home: "ClearEntry: visa and entry planning for the EU", tool: "Check your route · ClearEntry", checklist: "My plan · ClearEntry", pricing: "Pricing · ClearEntry", assistant: "AI Assistant · ClearEntry", compare: "Compare countries · ClearEntry", destinations: "Destinations · ClearEntry", passports: "Passports · ClearEntry", guides: "Guides · ClearEntry", changes: "What changed · ClearEntry", sources: "Sources · ClearEntry" };
  C.onView(function (v) { document.title = TITLES[v] || "ClearEntry"; setMenu(false); });
})();

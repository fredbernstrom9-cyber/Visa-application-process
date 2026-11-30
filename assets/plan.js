/* ClearEntry plan: the checklist page. A dated timeline with statuses, an "up next" card, document and cost trackers,
   a month calendar, calendar files, print and backup. Works on the route the user picked; saved in this browser only. */
(function () {
  "use strict";
  var C = window.CE_CORE;
  if (!C || !document.getElementById("pl-root")) return;
  var D = C.D, $ = C.$, $all = C.$all, esc = C.esc, S = C.store, parseISO = C.parseISO, addDays = C.addDays, dmy = C.dmy;

  var cur = null;                       // the result being planned
  var ui = { filter: "all", q: "", open: {}, calMonth: null, calKey: "", docNote: {} };
  var TABS = ["plan", "docs", "costs", "calendar", "share"];

  /* ---------- small helpers ---------- */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function isoDate(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function today0() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function daysBetween(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  function same(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function inDays(n) { return n === 0 ? "today" : n > 0 ? "in " + n + (n === 1 ? " day" : " days") : Math.abs(n) + (n === -1 ? " day" : " days") + " ago"; }
  function money(n) { return C.eur(Math.round(n * 100) / 100); }
  var MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function K(r) { return C.routeKey(r) + "-steps"; }
  function M(r) {
    var k = C.routeKey(r), m = S.meta[k] || (S.meta[k] = {});
    ["d", "n", "s", "ds", "dn", "cp", "ca"].forEach(function (f) { m[f] = m[f] || {}; });
    m.ex = m.ex || [];
    var legacy = S.checks[K(r) + "-docs"];          // older versions stored ticked documents here
    if (legacy) { legacy.forEach(function (i) { if (!m.ds[i]) m.ds[i] = 2; }); delete S.checks[K(r) + "-docs"]; }
    return m;
  }
  function save() { C.persist(); }
  var toastTimer = null;
  function say(text) {
    var el = $("#cl-msg"); el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 6000);
  }
  function remindDays() { return S.prefs.remind == null ? 7 : +S.prefs.remind; }
  function purposeLabel(r) { return r.purpose === "study" ? "Study, over 90 days" : "Short stay, up to 90 days"; }
  function numVal(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; }

  /* ---------- phases: steps keep their order; each step joins the earliest phase that fits ---------- */
  var PHASES = [
    { id: "prepare", name: "Prepare", hint: "Get admitted and gather what you need" },
    { id: "apply", name: "Apply", hint: "Submit your application and wait" },
    { id: "travel", name: "Travel", hint: "Before you leave and at the border" },
    { id: "arrive", name: "After you arrive", hint: "Register and settle in" }
  ];
  function phaseOf(when) {
    if (/arrival|^First weeks$|^After arrival$|^Within 90 days$|^Every year$|visa expires$/i.test(when)) return 3;
    if (/^(Before you travel|Within 3 months of approval|At the border)$/i.test(when)) return 2;
    if (/^(3–4 months before|3 months before(, at the latest)?|6 months to 15 days before|Up to 3 months before|Decide where to apply|At the appointment|After applying|About 15 days|Right after paying)$/i.test(when)) return 1;
    if (/^(9–12|6–9|4–6) months before$|^(Before applying|Before booking|Planning|Before enrolling|Before the course|After admission|At least 2 months before)$|^(Spring|Summer|October|By 30 Nov)/i.test(when)) return 0;
    return null;
  }

  /* ---------- the model: every step with its dates and status ---------- */
  function model(r) {
    var m = M(r), done = S.checks[K(r)] || [], t = today0(), startStr = S.starts[r.purpose] || "", start = parseISO(startStr), prev = 0;
    var steps = r.steps.map(function (s, i) {
      var ph = phaseOf(s.when);
      if (ph == null || ph < prev) ph = prev;
      prev = ph;
      var w = null, custom = parseISO(m.d[i] || "");
      if (custom) w = { from: custom, to: custom, custom: true };
      else if (start) { var x = C.dueWindow(s.when, start); if (x) w = { from: x.from || null, to: x.to || null }; }
      var isDone = done.indexOf(i) > -1;
      var late = !isDone && !!(w && w.to && w.to < t);
      var left = w && w.to ? daysBetween(t, w.to) : null;
      return {
        i: i, s: s, w: w, phase: ph, done: isDone, doing: !isDone && !!m.s[i], late: late, left: left,
        soon: !isDone && !late && left != null && left <= 14,
        now: !isDone && !late && !!(w && (!w.from || w.from <= t) && (!w.to || w.to >= t))
      };
    });
    var open = steps.filter(function (x) { return !x.done; });
    var next = null;
    if (open.length) {
      var lates = open.filter(function (x) { return x.late; }).sort(function (a, b) { return a.w.to - b.w.to; });
      next = lates[0] || open.filter(function (x) { return x.doing; })[0] || open[0];
    }
    var deadline = open.filter(function (x) { return x.w && x.w.to && x.w.to >= t; }).sort(function (a, b) { return a.w.to - b.w.to; })[0] || null;
    return { r: r, m: m, t: t, start: start, startStr: startStr, steps: steps, open: open, next: next, deadline: deadline,
      doneN: steps.length - open.length, lateN: steps.filter(function (x) { return x.late; }).length };
  }
  function dateText(w) {
    if (!w) return "";
    if (w.custom) return "your date " + dmy(w.from);
    if (w.from && w.to) return C.dmyRange(w.from, w.to);
    return w.to ? "by " + dmy(w.to) : "from " + dmy(w.from);
  }

  /* ---------- costs ---------- */
  function costs(mod) {
    var r = mod.r, m = mod.m, rows = (r.money || []).map(function (x, i) {
      var funds = /^Funds to show/i.test(x.label), child = /child/i.test(x.label);
      var amt = m.ca[i] != null ? m.ca[i] : x.eur;
      return { i: i, x: x, funds: funds, child: child, amt: amt, fee: !funds && !child, paid: !!m.cp[i] };
    });
    var total = 0, paid = 0;
    rows.forEach(function (c) { if (c.fee && c.amt != null) { total += c.amt; if (c.paid) paid += c.amt; } });
    m.ex.forEach(function (e) { var a = e.a || 0; total += a; if (e.p) paid += a; });
    return { rows: rows, total: total, paid: paid, left: total - paid };
  }

  /* ---------- calendar files ---------- */
  function stepEvent(mod, st) {
    if (!st.w) return null;
    var r = mod.r, s = st.s, from = st.w.from || st.w.to, to = st.w.to || st.w.from;
    var desc = s.body + "\n\n" + (st.w.custom ? "Your date: " + dmy(from) + "." : "Do this " + dateText(st.w) + ".");
    if (mod.m.n[st.i]) desc += "\n\nMy note: " + mod.m.n[st.i];
    var urls = C.uniq([].concat(s.src || [])).filter(function (k) { return D.SOURCES[k]; }).slice(0, 2).map(function (k) { return D.SOURCES[k].url; });
    if (urls.length) desc += "\n\nOfficial sources:\n" + urls.join("\n");
    desc += "\n\nFrom your ClearEntry plan: " + r.o.name + " passport to " + r.name + ".";
    return { uid: C.routeKey(r) + "-" + st.i + "@clearentry", title: r.name + ": " + s.title, desc: desc, from: from, to: to };
  }
  function googleUrl(e) { return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(e.title) + "&dates=" + ymd(e.from) + "/" + ymd(addDays(e.to, 1)) + "&details=" + encodeURIComponent(e.desc); }
  function outlookUrl(e) { return "https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&allday=true&subject=" + encodeURIComponent(e.title) + "&startdt=" + isoDate(e.from) + "&enddt=" + isoDate(addDays(e.to, 1)) + "&body=" + encodeURIComponent(e.desc); }
  function icsEscape(t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function icsFold(line) {
    var out = [], i = 0;
    while (line.length - i > 60) { out.push(line.slice(i, i + 60)); i += 60; }
    out.push(line.slice(i));
    return out.join("\r\n ");
  }
  function buildICS(events, remind) {
    var n = new Date();
    var stamp = n.getUTCFullYear() + pad2(n.getUTCMonth() + 1) + pad2(n.getUTCDate()) + "T" + pad2(n.getUTCHours()) + pad2(n.getUTCMinutes()) + pad2(n.getUTCSeconds()) + "Z";
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClearEntry//Plan//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    events.forEach(function (e) {
      L.push("BEGIN:VEVENT", "UID:" + e.uid, "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + ymd(e.from), "DTEND;VALUE=DATE:" + ymd(addDays(e.to, 1)),
        "SUMMARY:" + icsEscape(e.title), "DESCRIPTION:" + icsEscape(e.desc));
      if (remind > 0) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEscape(e.title), "TRIGGER:-P" + remind + "D", "END:VALARM");
      L.push("END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.map(icsFold).join("\r\n") + "\r\n";
  }
  function anchorDownload(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  /* Inside claude.ai the page asks the viewer to save through the "downloads" capability; elsewhere it is a normal download. */
  function saveFile(name, text, type, okMsg, hint) {
    function plain() { try { anchorDownload(name, text, type); say(okMsg + (hint ? " " + hint : "")); } catch (e) { say("This browser blocked the download." + (hint ? " " + hint : "")); } }
    var cl = window.claude;
    if (cl && typeof cl.use === "function" && /\.(json|txt|html|csv|md)$/.test(name)) {
      cl.use("downloads").then(function (dl) {
        if (!dl) return plain();
        dl.save({ filename: name, data: text }).then(function () { say(okMsg); }, function (e) { if (e && e.code === "declined") say("Download cancelled."); else plain(); });
      }, plain);
    } else plain();
  }
  function copyText(text, okMsg) {
    function fallback() { var ta = $("#cl-copy-fallback"); ta.hidden = false; ta.value = text; ta.focus(); ta.select(); say("Select the text below and copy it."); }
    try { navigator.clipboard.writeText(text).then(function () { say(okMsg); }, fallback); } catch (e) { fallback(); }
  }
  function openEvents(mod) {
    var out = [];
    mod.steps.forEach(function (st) { if (!st.done) { var e = stepEvent(mod, st); if (e) out.push(e); } });
    return out;
  }

  /* ---------- rendering ---------- */
  function ring(pct) {
    var c = 2 * Math.PI * 34;
    return '<svg viewBox="0 0 80 80" class="ring" role="img" aria-label="' + pct + ' percent of steps done"><circle class="ring-bg" cx="40" cy="40" r="34"></circle><circle class="ring-fg" cx="40" cy="40" r="34" stroke-dasharray="' +
      (c * pct / 100).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 40 40)"></circle><text x="40" y="45.5" text-anchor="middle" class="ring-t">' + pct + "%</text></svg>";
  }
  function chips(st) {
    var out = [];
    if (st.done) out.push('<span class="st st-done">Done</span>');
    else {
      if (st.late) out.push('<span class="st st-late">Overdue</span>');
      if (st.doing) out.push('<span class="st st-doing">In progress</span>');
      if (!st.late && st.soon) out.push('<span class="st st-soon">Due ' + esc(inDays(st.left)) + "</span>");
      else if (!st.late && st.now) out.push('<span class="st st-now">Open now</span>');
      else if (!st.late && !st.doing && st.w) out.push('<span class="st st-up">Upcoming</span>');
    }
    return out.join("");
  }

  function renderHeader(mod) {
    var r = mod.r, study = r.purpose === "study", start = mod.start, t = mod.t;
    $("#pl-route").textContent = r.o.name + " passport to " + r.name;
    $("#pl-purpose").textContent = purposeLabel(r) + " · rules checked " + C.fmtDate(D.VERIFIED);
    var pct = mod.steps.length ? Math.round(mod.doneN / mod.steps.length * 100) : 0;
    $("#t-progress").innerHTML = ring(pct);
    $("#t-progress-sub").textContent = mod.doneN + " of " + mod.steps.length + " steps done";

    $("#t-start-label").textContent = study ? "Course starts" : "You travel";
    $("#start-label").textContent = study ? "Course start date" : "Travel date";
    $("#start-date").value = mod.startStr;
    if (!start) { $("#t-start-value").textContent = "Add a date"; $("#t-start-sub").textContent = "to get dates and deadlines"; $("#start-help").textContent = "Dates are counted back from this day."; }
    else {
      var n = daysBetween(t, start);
      $("#t-start-value").textContent = n >= 0 ? (n === 0 ? "Today" : n + (n === 1 ? " day" : " days")) : "Passed";
      $("#t-start-sub").textContent = dmy(start) + (n > 0 ? " · to go" : "");
      $("#start-help").textContent = n < 0 ? "This date has passed. Pick a new one." : "Dates are estimates counted from this day.";
    }
    $("#pl-nodate").hidden = !!start || Object.keys(mod.m.d).length > 0;

    var dl = mod.deadline;
    if (mod.steps.length && mod.doneN === mod.steps.length) { $("#t-next-title").textContent = "All done"; $("#t-next-sub").textContent = "Every step is ticked."; }
    else if (dl) { $("#t-next-title").textContent = dmy(dl.w.to); $("#t-next-sub").textContent = dl.s.title + " · " + inDays(dl.left); }
    else { $("#t-next-title").textContent = start ? "No dated step left" : "No dates yet"; $("#t-next-sub").textContent = start ? "Open steps have no fixed date." : "Add a start date above."; }
    $("#t-late").hidden = !mod.lateN;
    $("#t-late").textContent = mod.lateN + " overdue";
  }

  function renderNext(mod) {
    var host = $("#pl-next"), st = mod.next;
    if (!st) {
      host.className = "next-card all-done";
      host.innerHTML = "<div><p class=\"eyebrow\">All steps done</p><h2>Your plan is complete.</h2><p class=\"muted\">Keep your documents and notes. Check the official site for any rule that changes before you travel.</p></div>";
      return;
    }
    host.className = "next-card" + (st.late ? " late" : "");
    var first = mod.doneN === 0 && !st.late;
    host.innerHTML = '<div class="next-body"><p class="eyebrow">' + (st.late ? "Overdue, do this first" : first ? "Start here" : "Up next") + "</p><h2>" + esc(st.s.title) + "</h2>" +
      '<p class="due">' + esc(st.s.when) + (st.w ? " · " + esc(dateText(st.w)) + (st.left != null ? " · " + esc(inDays(st.left)) : "") : "") + "</p>" +
      "<p>" + esc(st.s.body) + "</p></div>" +
      '<div class="next-actions"><button type="button" class="btn" data-act="next-done" data-i="' + st.i + '">Mark done</button>' +
      (st.doing ? "" : '<button type="button" class="btn light" data-act="next-start" data-i="' + st.i + '">Start this step</button>') +
      '<button type="button" class="linklike" data-act="goto" data-i="' + st.i + '">See in the plan</button></div>';
  }

  function renderRoadmap(mod) {
    var groups = PHASES.map(function (p, pi) { return { p: p, steps: mod.steps.filter(function (x) { return x.phase === pi; }) }; }).filter(function (g) { return g.steps.length; });
    $("#pl-roadmap").innerHTML = groups.map(function (g, gi) {
      var n = g.steps.filter(function (x) { return x.done; }).length, pct = Math.round(n / g.steps.length * 100);
      var cls = n === g.steps.length ? " is-done" : g.steps.some(function (x) { return x.late; }) ? " is-late" : "";
      return '<li class="road' + cls + '"><a href="#phase-' + g.p.id + '" data-act="phase" data-p="' + g.p.id + '"><span class="road-n">' + (gi + 1) + '</span><span class="road-t"><b>' + esc(g.p.name) + "</b><small>" + n + " of " + g.steps.length + " done</small></span></a><span class=\"road-bar\" aria-hidden=\"true\"><span style=\"width:" + pct + '%"></span></span></li>';
    }).join("");
  }

  function stepTools(mod, st) {
    var m = mod.m, i = st.i, open = ui.open[i] || "", ev = stepEvent(mod, st);
    var calHTML = ev
      ? '<a class="chip-link" href="' + esc(googleUrl(ev)) + '" target="_blank" rel="noopener">Google Calendar</a><a class="chip-link" href="' + esc(outlookUrl(ev)) + '" target="_blank" rel="noopener">Outlook.com</a><button type="button" class="chip-link" data-act="ics" data-i="' + i + '">Download .ics</button>'
      : '<span class="small muted">Add a start date or your own date to schedule this step.</span>';
    return '<div class="tool-panel" data-panel="cal"' + (open === "cal" ? "" : " hidden") + ">" + calHTML + "</div>" +
      '<div class="tool-panel" data-panel="date"' + (open === "date" ? "" : " hidden") + '><label class="mini" for="sd-' + i + '">Your own date <input type="date" id="sd-' + i + '" data-sd="' + i + '" value="' + esc(m.d[i] || "") + '"></label>' +
      (m.d[i] ? '<button type="button" class="linklike" data-act="date-reset" data-i="' + i + '">Use the calculated dates</button>' : "") + "</div>" +
      '<div class="tool-panel" data-panel="note"' + (open === "note" ? "" : " hidden") + '><label class="sr-only" for="note-' + i + '">Note for step ' + (i + 1) + '</label><textarea id="note-' + i + '" data-n="' + i + '" rows="3" maxlength="500" placeholder="Your note: reference numbers, appointment times, who you spoke to">' + esc(m.n[i] || "") + "</textarea></div>";
  }
  function stepHTML(mod, st) {
    var m = mod.m, i = st.i, open = ui.open[i] || "";
    var cls = "step" + (st.done ? " done" : "") + (st.late ? " late" : "") + (st.doing ? " doing" : "") + (mod.next && mod.next.i === i ? " next" : "");
    function tool(name, label, on) { return '<button type="button" class="act' + (on ? " has" : "") + '" data-act="tool" data-tool="' + name + '" data-i="' + i + '" aria-expanded="' + (open === name) + '">' + label + "</button>"; }
    return '<li class="' + cls + '" id="pl-step-' + i + '" data-i="' + i + '" data-late="' + (st.late ? "1" : "") + '">' +
      '<input type="checkbox" class="tick" id="step-' + i + '" data-s="' + i + '"' + (st.done ? " checked" : "") + ' aria-label="Mark step ' + (i + 1) + " done: " + esc(st.s.title) + '">' +
      '<div class="step-main"><div class="step-top"><span class="step-num">Step ' + (i + 1) + "</span>" + chips(st) + "</div>" +
      "<h4>" + esc(st.s.title) + "</h4>" +
      '<p class="due"><span class="when">' + esc(st.s.when) + "</span>" + (st.w ? '<span class="dates">' + esc(dateText(st.w)) + "</span>" + (st.left != null && !st.done ? "<span class=\"rel\">" + esc(inDays(st.left)) + "</span>" : "") : "") + "</p>" +
      '<p class="body">' + esc(st.s.body) + C.cite(st.s.src, "cl-ref-") + "</p>" +
      '<div class="step-actions">' +
      '<button type="button" class="act' + (st.doing ? " has" : "") + '" data-act="doing" data-i="' + i + '" aria-pressed="' + st.doing + '"' + (st.done ? " disabled" : "") + ">" + (st.doing ? "In progress" : "Start") + "</button>" +
      tool("cal", "Add to calendar", false) + tool("date", m.d[i] ? "Your date" : "Set a date", !!m.d[i]) + tool("note", m.n[i] ? "Note" : "Add note", !!m.n[i]) +
      '<button type="button" class="act act-ai" data-act="ask" data-i="' + i + '">Ask AI</button>' +
      "</div>" + stepTools(mod, st) + "</div></li>";
  }

  function visible(st, q) {
    var f = ui.filter;
    if (f === "todo" && st.done) return false;
    if (f === "doing" && !st.doing) return false;
    if (f === "done" && !st.done) return false;
    if (f === "late" && !st.late) return false;
    if (q && (st.s.title + " " + st.s.body + " " + st.s.when).toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function renderList(mod) {
    var q = ui.q.trim().toLowerCase();
    var counts = { all: mod.steps.length, todo: mod.open.length, doing: mod.steps.filter(function (x) { return x.doing; }).length, done: mod.doneN, late: mod.lateN };
    $all("#pl-filters button").forEach(function (b) {
      var f = b.getAttribute("data-f");
      b.setAttribute("aria-pressed", String(ui.filter === f));
      $(".n", b).textContent = counts[f];
      b.hidden = f === "late" && !counts.late && ui.filter !== "late";
    });
    var html = "", shown = 0;
    PHASES.forEach(function (p, pi) {
      var all = mod.steps.filter(function (x) { return x.phase === pi; });
      if (!all.length) return;
      var list = all.filter(function (x) { return visible(x, q); });
      if (!list.length) return;
      shown += list.length;
      var n = all.filter(function (x) { return x.done; }).length;
      html += '<section class="phase" id="phase-' + p.id + '" aria-labelledby="ph-' + p.id + '"><header class="phase-head"><div><h3 id="ph-' + p.id + '">' + esc(p.name) + "</h3><p class=\"small muted\">" + esc(p.hint) + '</p></div><span class="phase-count">' + n + " of " + all.length + ' done</span></header><ol class="tl">' +
        list.map(function (st) { return stepHTML(mod, st); }).join("") + "</ol></section>";
    });
    $("#pl-list").innerHTML = html || '<p class="empty">No steps match. Clear the search or choose "All".</p>';
  }

  function renderDocs(mod) {
    var r = mod.r, m = mod.m, ready = 0, working = 0;
    $("#cl-docs-cite").innerHTML = C.cite(r.docsSrc, "cl-ref-");
    $("#cl-docs").innerHTML = r.docs.map(function (label, i) {
      var s = m.ds[i] || 0;
      if (s === 2) ready++; else if (s === 1) working++;
      function seg(v, t) { return '<button type="button" data-doc="' + i + '" data-state="' + v + '" aria-pressed="' + (s === v) + '" class="seg-' + v + '">' + t + "</button>"; }
      var noteOpen = ui.docNote[i] || !!m.dn[i];
      return '<li class="doc s' + s + '" data-i="' + i + '"><div class="doc-row"><span class="doc-name" id="doc-name-' + i + '">' + esc(label) + '</span>' +
        '<div class="seg3" role="group" aria-labelledby="doc-name-' + i + '">' + seg(0, "To do") + seg(1, "In progress") + seg(2, "Ready") + "</div>" +
        '<button type="button" class="act' + (m.dn[i] ? " has" : "") + '" data-act="dnote" data-i="' + i + '" aria-expanded="' + noteOpen + '">' + (m.dn[i] ? "Note" : "Add note") + "</button></div>" +
        '<div class="doc-note"' + (noteOpen ? "" : " hidden") + '><label class="sr-only" for="dn-' + i + '">Note for ' + esc(label) + '</label><textarea id="dn-' + i + '" data-dn="' + i + '" rows="2" maxlength="300" placeholder="Where it is, what is still missing">' + esc(m.dn[i] || "") + "</textarea></div></li>";
    }).join("");
    var total = r.docs.length, pct = total ? Math.round(ready / total * 100) : 0;
    $("#pl-docs-bar").style.width = pct + "%";
    $("#pl-docs-summary").textContent = ready + " of " + total + " ready" + (working ? " · " + working + " in progress" : "");
    $("#tabn-docs").textContent = ready + "/" + total;
  }

  function costRow(c, mod) {
    var x = c.x, amtCell;
    if (c.child) amtCell = '<span class="amt">' + (c.amt != null ? money(c.amt) : "–") + "</span>";
    else if (x.eur != null && mod.m.ca[c.i] == null) amtCell = '<span class="amt">' + money(c.amt) + '</span> <button type="button" class="linklike small" data-act="cost-edit" data-i="' + c.i + '">Edit</button>';
    else amtCell = '<label class="sr-only" for="ca-' + c.i + '">Amount in euros for ' + esc(x.label) + '</label><span class="eurin">€<input type="text" inputmode="decimal" id="ca-' + c.i + '" data-ca="' + c.i + '" value="' + (c.amt != null ? c.amt : "") + '" placeholder="Amount"></span>' +
      (x.eur != null ? ' <button type="button" class="linklike small" data-act="cost-reset" data-i="' + c.i + '">Reset</button>' : "");
    var tick = c.child ? '<span class="tick-spacer"></span>' : '<input type="checkbox" class="tick sm" id="cp-' + c.i + '" data-cp="' + c.i + '"' + (c.paid ? " checked" : "") + ' aria-label="' + (c.funds ? "Arranged: " : "Paid: ") + esc(x.label) + '">';
    return '<li class="cost' + (c.paid ? " paid" : "") + '" data-i="' + c.i + '">' + tick + '<div class="cost-main"><span class="cost-name">' + esc(x.label) + C.cite(x.src, "cl-ref-") + "</span>" +
      (x.note || c.child ? '<span class="small muted">' + esc((c.child ? "Only if a child travels with you, not counted. " : "") + (x.note || "")) + "</span>" : "") + '</div><div class="cost-amt">' + amtCell + "</div></li>";
  }
  function renderCosts(mod) {
    var c = costs(mod), r = mod.r, m = mod.m;
    var fees = c.rows.filter(function (x) { return !x.funds; }), hold = c.rows.filter(function (x) { return x.funds; });
    $("#pl-costs-fees").innerHTML = fees.map(function (x) { return costRow(x, mod); }).join("");
    $("#pl-costs-fees-h").hidden = !fees.length;
    $("#pl-costs-hold").innerHTML = hold.map(function (x) { return costRow(x, mod); }).join("");
    $("#pl-costs-hold-wrap").hidden = !hold.length;
    $("#pl-costs-note").textContent = r.moneyNote || (r.money ? "" : "This destination has no itemised fees yet. Use the official page under Sources, and add your own costs below.");
    $("#pl-costs-extra").innerHTML = m.ex.map(function (e, j) {
      return '<li class="cost' + (e.p ? " paid" : "") + '" data-j="' + j + '"><input type="checkbox" class="tick sm" data-xp="' + j + '"' + (e.p ? " checked" : "") + ' aria-label="Paid: ' + esc(e.l || "cost " + (j + 1)) + '">' +
        '<div class="cost-main"><label class="sr-only" for="xl-' + j + '">Cost name</label><input type="text" class="plain-in" id="xl-' + j + '" data-xl="' + j + '" value="' + esc(e.l || "") + '" maxlength="60" placeholder="What is it for"></div>' +
        '<div class="cost-amt"><label class="sr-only" for="xa-' + j + '">Amount in euros</label><span class="eurin">€<input type="text" inputmode="decimal" id="xa-' + j + '" data-xa="' + j + '" value="' + (e.a != null ? e.a : "") + '" placeholder="0"></span> <button type="button" class="linklike small" data-act="cost-del" data-j="' + j + '" aria-label="Remove ' + esc(e.l || "cost") + '">Remove</button></div></li>';
    }).join("");
    updateCostTotals(mod);
  }
  function updateCostTotals(mod) {
    var c = costs(mod);
    $("#pl-cost-total").textContent = money(c.total);
    $("#pl-cost-paid").textContent = money(c.paid);
    $("#pl-cost-left").textContent = money(c.left);
    $("#t-money-value").textContent = c.total || (mod.r.money && mod.r.money.length) ? money(c.left) : "–";
    $("#t-money-sub").textContent = c.total ? "of " + money(c.total) + " in total" : mod.r.money ? "No fee has a price yet" : "No itemised fees yet";
  }

  /* calendar */
  function calEvents(mod) {
    return mod.steps.filter(function (st) { return st.w; });
  }
  function renderCal(mod) {
    var key = C.routeKey(mod.r) + "|" + mod.startStr;
    if (!ui.calMonth || ui.calKey !== key) {
      var base = mod.deadline ? mod.deadline.w.to : mod.start || mod.t;
      ui.calMonth = new Date(base.getFullYear(), base.getMonth(), 1); ui.calKey = key;
    }
    var first = ui.calMonth, offset = (first.getDay() + 6) % 7, gridStart = addDays(first, -offset), evs = calEvents(mod), t = mod.t;
    $("#cal-title").textContent = MONTHS_LONG[first.getMonth()] + " " + first.getFullYear();
    var cells = "";
    for (var n = 0; n < 42; n++) {
      var day = addDays(gridStart, n), inWin = false, marks = [];
      evs.forEach(function (st) {
        var w = st.w, a = w.from || w.to, b = w.to || w.from;
        if (w.from && w.to && day >= w.from && day <= w.to && !same(w.from, w.to)) inWin = true;
        if (same(day, b)) marks.push(st);
      });
      var label = day.getDate() + " " + MONTHS_LONG[day.getMonth()] + (marks.length ? ". " + marks.map(function (st) { return "Step " + (st.i + 1) + " " + st.s.title; }).join("; ") : "");
      cells += '<div class="cal-cell' + (day.getMonth() !== first.getMonth() ? " out" : "") + (same(day, t) ? " today" : "") + (inWin ? " inwin" : "") + (marks.length ? " has" : "") + '" role="gridcell" aria-label="' + esc(label) + '"><span class="d">' + day.getDate() + "</span>" +
        marks.slice(0, 3).map(function (st) { return '<button type="button" class="mk' + (st.done ? " done" : st.late ? " late" : "") + '" data-act="goto" data-i="' + st.i + '" title="Step ' + (st.i + 1) + ": " + esc(st.s.title) + '">' + (st.i + 1) + "</button>"; }).join("") +
        (marks.length > 3 ? '<span class="more">+' + (marks.length - 3) + "</span>" : "") + "</div>";
    }
    var heads = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (d) { return '<div class="cal-dow" role="columnheader">' + d + "</div>"; }).join("");
    $("#cal-grid").innerHTML = heads + cells;

    var dated = evs.slice().sort(function (a, b) { return (a.w.to || a.w.from) - (b.w.to || b.w.from); });
    var undated = mod.steps.filter(function (st) { return !st.w; }), out = "", lastM = "";
    dated.forEach(function (st) {
      var d = st.w.to || st.w.from, mk = MONTHS_LONG[d.getMonth()] + " " + d.getFullYear();
      if (mk !== lastM) { out += (lastM ? "</ol>" : "") + '<h4 class="ag-month">' + mk + '</h4><ol class="ag-list">'; lastM = mk; }
      out += '<li class="' + (st.done ? "done" : st.late ? "late" : "") + '"><button type="button" class="ag-n" data-act="goto" data-i="' + st.i + '">' + (st.i + 1) + '</button><div><b>' + esc(st.s.title) + '</b><span class="small muted">' + esc(dateText(st.w)) + (st.left != null && !st.done ? " · " + esc(inDays(st.left)) : "") + "</span></div>" + chips(st) + "</li>";
    });
    if (lastM) out += "</ol>";
    if (!dated.length) out = '<p class="empty">No dates yet. Add your ' + (mod.r.purpose === "study" ? "course start" : "travel") + " date on the Plan tab.</p>";
    if (undated.length && dated.length) out += '<h4 class="ag-month">No fixed date</h4><ol class="ag-list">' + undated.map(function (st) { return '<li class="' + (st.done ? "done" : "") + '"><button type="button" class="ag-n" data-act="goto" data-i="' + st.i + '">' + (st.i + 1) + "</button><div><b>" + esc(st.s.title) + '</b><span class="small muted">' + esc(st.s.when) + "</span></div></li>"; }).join("") + "</ol>";
    $("#cal-agenda").innerHTML = out;
  }

  /* share, print, backup */
  function citeNums(ids) {
    var all = C.refs();
    return C.uniq([].concat(ids || [])).filter(function (k) { return D.SOURCES[k]; }).map(function (k) { return all.indexOf(k) + 1; }).filter(Boolean);
  }
  function planText(mod) {
    var r = mod.r, m = mod.m, c = costs(mod);
    var L = ["ClearEntry plan: " + r.o.name + " passport to " + r.name + " (" + purposeLabel(r).toLowerCase() + ")", "Rules checked " + C.fmtDate(D.VERIFIED) + (mod.start ? ". " + (r.purpose === "study" ? "Course starts " : "Travel date ") + dmy(mod.start) : ""), "", "STEPS"];
    mod.steps.forEach(function (st) {
      L.push("[" + (st.done ? "x" : st.doing ? "~" : " ") + "] " + (st.i + 1) + ". " + st.s.title + " (" + st.s.when + (st.w ? ", " + dateText(st.w) : "") + ")" + (st.late ? " OVERDUE" : ""));
      if (m.n[st.i]) L.push("      Note: " + m.n[st.i]);
    });
    L.push("", "DOCUMENTS");
    r.docs.forEach(function (d, i) { var s = m.ds[i] || 0; L.push("[" + (s === 2 ? "x" : s === 1 ? "~" : " ") + "] " + d + (m.dn[i] ? " (" + m.dn[i] + ")" : "")); });
    if (c.rows.length || m.ex.length) {
      L.push("", "COSTS");
      c.rows.forEach(function (x) { if (x.fee) L.push("[" + (x.paid ? "x" : " ") + "] " + x.x.label + ": " + (x.amt != null ? money(x.amt) : "varies")); });
      m.ex.forEach(function (e) { L.push("[" + (e.p ? "x" : " ") + "] " + (e.l || "Other") + ": " + (e.a != null ? money(e.a) : "–")); });
      L.push("Total " + money(c.total) + ", paid " + money(c.paid) + ", left " + money(c.left));
    }
    L.push("", "WHERE TO APPLY");
    C.embassyLinks(r).items.forEach(function (l) { L.push("- " + l.label + ": " + l.url); });
    L.push("", "SOURCES");
    C.refs().forEach(function (k, i) { var s = D.SOURCES[k]; L.push("[" + (i + 1) + "] " + s.pub + " (" + s.date + "). " + s.title + ". " + s.url); });
    L.push("", "Prepared with ClearEntry. General information, not legal advice. Check the official page before you apply.");
    return L.join("\n");
  }
  function docHTML(mod) {
    var r = mod.r, m = mod.m, c = costs(mod);
    var h = "<h1>ClearEntry plan</h1><p class=\"sub\">" + esc(r.o.name + " passport to " + r.name + " · " + purposeLabel(r)) + "</p>" +
      "<p>Rules checked " + esc(C.fmtDate(D.VERIFIED)) + (mod.start ? " · " + (r.purpose === "study" ? "Course starts " : "Travel date ") + esc(dmy(mod.start)) : "") + " · " + mod.doneN + " of " + mod.steps.length + " steps done</p><h2>Steps</h2><table><tbody>";
    mod.steps.forEach(function (st) {
      var n = citeNums(st.s.src);
      h += "<tr><td class=\"bx\">" + (st.done ? "☑" : "☐") + "</td><td><b>" + (st.i + 1) + ". " + esc(st.s.title) + "</b>" + (st.late ? " <span class=\"late\">overdue</span>" : "") + "<br><span class=\"muted\">" + esc(st.s.when + (st.w ? " · " + dateText(st.w) : "")) + "</span><br>" + esc(st.s.body) + (n.length ? " [" + n.join(", ") + "]" : "") + (m.n[st.i] ? "<br><i>Note: " + esc(m.n[st.i]) + "</i>" : "") + "</td></tr>";
    });
    h += "</tbody></table><h2>Documents</h2><table><tbody>" + r.docs.map(function (d, i) { var s = m.ds[i] || 0; return "<tr><td class=\"bx\">" + (s === 2 ? "☑" : "☐") + "</td><td>" + esc(d) + (s === 1 ? " <span class=\"muted\">(in progress)</span>" : "") + (m.dn[i] ? "<br><i>" + esc(m.dn[i]) + "</i>" : "") + "</td></tr>"; }).join("") + "</tbody></table>";
    if (c.rows.length || m.ex.length) {
      h += "<h2>Costs</h2><table><tbody>";
      c.rows.forEach(function (x) { h += "<tr><td class=\"bx\">" + (x.funds || x.fee ? (x.paid ? "☑" : "☐") : "") + "</td><td>" + esc(x.x.label) + "</td><td class=\"r\">" + (x.amt != null ? esc(money(x.amt)) : "varies") + "</td></tr>"; });
      m.ex.forEach(function (e) { h += "<tr><td class=\"bx\">" + (e.p ? "☑" : "☐") + "</td><td>" + esc(e.l || "Other") + "</td><td class=\"r\">" + (e.a != null ? esc(money(e.a)) : "–") + "</td></tr>"; });
      h += "<tr><td></td><td><b>Fees total / paid / left</b></td><td class=\"r\"><b>" + esc(money(c.total) + " / " + money(c.paid) + " / " + money(c.left)) + "</b></td></tr></tbody></table>";
    }
    h += "<h2>Where to apply</h2><ul>" + C.embassyLinks(r).items.map(function (l) { return "<li>" + esc(l.label) + ": " + esc(l.url) + "</li>"; }).join("") + "</ul><h2>Sources</h2><ol class=\"src\">" +
      C.refs().map(function (k) { var s = D.SOURCES[k]; return "<li>" + esc(s.pub + " (" + s.date + "). " + s.title + ". " + s.url) + "</li>"; }).join("") + "</ol><p class=\"muted\">General information, not legal advice. Check the official page before you apply.</p>";
    return h;
  }
  var DOC_CSS = "body{font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;max-width:780px;margin:24px auto;padding:0 16px}h1{font-size:24px;margin:0}h2{font-size:16px;margin:22px 0 6px;border-bottom:1px solid #ccc;padding-bottom:4px}.sub{color:#444;margin:2px 0 8px}table{border-collapse:collapse;width:100%}td{vertical-align:top;padding:6px 8px 6px 0;border-bottom:1px solid #e5e5e5}td.bx{width:22px;font-size:18px}td.r{text-align:right;white-space:nowrap}.muted{color:#555}.late{color:#b3261e;font-weight:700}ol.src{padding-left:22px;font-size:12px;overflow-wrap:anywhere}";
  function buildPrint() {
    if (!cur) return;
    var host = document.getElementById("pl-print");
    if (!host) { host = document.createElement("div"); host.id = "pl-print"; document.body.appendChild(host); }
    host.innerHTML = docHTML(model(cur));
  }
  function backupJSON() {
    var data = { app: "ClearEntry", version: 1, savedAt: new Date().toISOString(), origin: C.state.origin, dest: C.state.dest, purpose: C.state.purpose, checks: S.checks, starts: S.starts, meta: S.meta, prefs: S.prefs };
    return JSON.stringify(data, null, 2);
  }
  function restore(text) {
    var d;
    try { d = JSON.parse(text); } catch (e) { say("That file is not a ClearEntry backup."); return; }
    if (!d || d.app !== "ClearEntry" || typeof d.checks !== "object" || typeof d.meta !== "object") { say("That file is not a ClearEntry backup."); return; }
    [["checks", S.checks], ["starts", S.starts], ["meta", S.meta], ["prefs", S.prefs]].forEach(function (p) {
      Object.keys(p[1]).forEach(function (k) { delete p[1][k]; });
      var src = d[p[0]] && typeof d[p[0]] === "object" ? d[p[0]] : {};
      Object.keys(src).forEach(function (k) { p[1][k] = src[k]; });
    });
    save(); say("Backup restored."); C.rerender();
  }

  /* saved plans: every route with ticks, dates or notes */
  function savedPlans() {
    var keys = {};
    Object.keys(S.checks).forEach(function (k) { var x = /^([A-Z]{3})-([A-Z]{3})-(study|short)-steps$/.exec(k); if (x && (S.checks[k] || []).length) keys[x[1] + "-" + x[2] + "-" + x[3]] = 1; });
    Object.keys(S.meta).forEach(function (k) { var m = S.meta[k]; if (m && /^[A-Z]{3}-[A-Z]{3}-(study|short)$/.test(k) && (Object.keys(m.n || {}).length || Object.keys(m.d || {}).length || Object.keys(m.s || {}).length || Object.keys(m.ds || {}).length)) keys[k] = 1; });
    var here = C.routeKey(cur);
    return Object.keys(keys).filter(function (k) { return k !== here; }).slice(0, 8).map(function (k) {
      var p = k.split("-"), sum = window.CE_APP && window.CE_APP.summarize(p[0], p[1], p[2]);
      if (!sum) return null;
      var done = (S.checks[k + "-steps"] || []).length;
      return { o: p[0], d: p[1], p: p[2], label: C.originName(p[0]) + " → " + C.destName(p[1]) + " · " + (p[2] === "study" ? "study" : "short stay"), progress: done + " of " + sum.steps.length + " steps" };
    }).filter(Boolean);
  }
  function renderSaved() {
    var list = savedPlans(), host = $("#pl-saved");
    host.hidden = !list.length;
    $("#pl-saved-list").innerHTML = list.map(function (x) { return '<li><button type="button" class="linklike" data-act="switch" data-o="' + x.o + '" data-d="' + x.d + '" data-p="' + x.p + '">' + esc(x.label) + '</button> <span class="small muted">' + esc(x.progress) + "</span></li>"; }).join("");
  }

  function setTab(name, focus) {
    if (TABS.indexOf(name) < 0) name = "plan";
    S.prefs.tab = name; save();
    $all("#pl-tabs [role=tab]").forEach(function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    TABS.forEach(function (t) { $("#tab-" + t).hidden = t !== name; });
    if (name === "calendar" && cur) renderCal(model(cur));
  }

  function renderPlan(r) {
    cur = r;
    var mod = model(r);
    renderHeader(mod); renderNext(mod); renderRoadmap(mod); renderList(mod); renderDocs(mod); renderCosts(mod); renderCal(mod); renderSaved();
    $("#cl-remind").value = String(remindDays());
    $("#tabn-plan").textContent = mod.doneN + "/" + mod.steps.length;
    var cc = costs(mod); $("#tabn-costs").textContent = cc.total ? money(cc.total) : "";
    $("#pl-docs-wrap").hidden = !r.docs.length;
  }
  function refresh(focusSel) {
    if (!cur) return;
    var y = window.pageYOffset;
    renderPlan(cur);
    window.scrollTo(0, y);
    if (focusSel) { var el = $(focusSel); if (el) el.focus(); }
  }
  function gotoStep(i) {
    setTab("plan");
    if (ui.filter !== "all" || ui.q) { ui.filter = "all"; ui.q = ""; $("#pl-search").value = ""; refresh(); }
    var el = $("#pl-step-" + i);
    if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("flash"); setTimeout(function () { el.classList.remove("flash"); }, 1600); var cb = $("input.tick", el); if (cb) cb.focus({ preventScroll: true }); }
  }

  /* ---------- events (set up once) ---------- */
  function bind() {
    var root = $("#pl-root");

    // tabs
    var tabs = $("#pl-tabs");
    tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) setTab(b.getAttribute("data-tab")); });
    tabs.addEventListener("keydown", function (e) {
      var i = TABS.indexOf(S.prefs.tab || "plan"), n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
      if (n == null) return;
      e.preventDefault(); setTab(TABS[(n + TABS.length) % TABS.length], true);
    });

    // start date, reminder, filters, search
    $("#start-date").addEventListener("change", function () { S.starts[cur.purpose] = this.value && parseISO(this.value) ? this.value : ""; save(); refresh(); });
    $("#cl-remind").addEventListener("change", function () { S.prefs.remind = +this.value; save(); });
    $("#pl-filters").addEventListener("click", function (e) { var b = e.target.closest("button[data-f]"); if (!b) return; ui.filter = b.getAttribute("data-f"); refresh(); });
    $("#pl-search").addEventListener("input", function () { ui.q = this.value; var mod = model(cur); renderList(mod); });

    // clicks anywhere on the page
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-act]");
      if (!t) {
        var d = e.target.closest("button[data-doc]");
        if (d) { var i = +d.getAttribute("data-doc"), v = +d.getAttribute("data-state"), m = M(cur); if (v) m.ds[i] = v; else delete m.ds[i]; save(); refresh('button[data-doc="' + i + '"][data-state="' + v + '"]'); }
        return;
      }
      var act = t.getAttribute("data-act"), i2 = +t.getAttribute("data-i"), mm = M(cur);
      if (act === "doing") { if (mm.s[i2]) delete mm.s[i2]; else mm.s[i2] = 1; save(); refresh('button[data-act="doing"][data-i="' + i2 + '"]'); }
      else if (act === "next-done") { var done = S.checks[K(cur)] || []; if (done.indexOf(i2) < 0) done.push(i2); S.checks[K(cur)] = done; delete mm.s[i2]; save(); refresh(); say("Step " + (i2 + 1) + " done."); }
      else if (act === "next-start") { mm.s[i2] = 1; save(); refresh(); }
      else if (act === "goto") { e.preventDefault(); gotoStep(i2); }
      else if (act === "phase") { e.preventDefault(); setTab("plan"); var ph = document.getElementById("phase-" + t.getAttribute("data-p")); if (ph) ph.scrollIntoView({ block: "start" }); }
      else if (act === "tool") {
        var name = t.getAttribute("data-tool");
        ui.open[i2] = ui.open[i2] === name ? "" : name;
        var li = $("#pl-step-" + i2);
        $all(".tool-panel", li).forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== ui.open[i2]; });
        $all(".act[data-tool]", li).forEach(function (b) { b.setAttribute("aria-expanded", String(b.getAttribute("data-tool") === ui.open[i2])); });
        var first = $('.tool-panel:not([hidden]) textarea, .tool-panel:not([hidden]) input', li); if (first) first.focus();
      }
      else if (act === "date-reset") { delete mm.d[i2]; save(); refresh(); }
      else if (act === "ask") { var stp = model(cur).steps[i2]; if (window.CE_ASK) window.CE_ASK("Explain step " + (i2 + 1) + ": " + stp.s.title); }
      else if (act === "ics") {
        var st = model(cur).steps[i2], ev = stepEvent(model(cur), st);
        if (ev) saveFile("clearentry-step-" + (i2 + 1) + ".ics", buildICS([ev], remindDays()), "text/calendar;charset=utf-8", "Calendar file created for step " + (i2 + 1) + ".", "If nothing downloads, use the Google Calendar or Outlook.com link.");
      }
      else if (act === "dnote") { ui.docNote[i2] = !($("#cl-docs li[data-i=\"" + i2 + "\"] .doc-note").hidden === false); $("#cl-docs li[data-i=\"" + i2 + "\"] .doc-note").hidden = !ui.docNote[i2]; t.setAttribute("aria-expanded", String(ui.docNote[i2])); if (ui.docNote[i2]) $("#dn-" + i2).focus(); }
      else if (act === "cost-edit") { mm.ca[i2] = costs(model(cur)).rows[i2].amt; save(); refresh("#ca-" + i2); }
      else if (act === "cost-reset") { delete mm.ca[i2]; save(); refresh(); }
      else if (act === "cost-del") { var j = +t.getAttribute("data-j"); mm.ex.splice(j, 1); save(); refresh("#cx-label"); }
      else if (act === "switch") { C.state.origin = t.getAttribute("data-o"); C.state.dest = t.getAttribute("data-d"); C.state.purpose = t.getAttribute("data-p"); save(); C.rerender(); window.scrollTo(0, 0); }
    });

    // ticks, paid boxes
    root.addEventListener("change", function (e) {
      var el = e.target, m = M(cur);
      if (el.hasAttribute("data-s")) {
        var i = +el.getAttribute("data-s"), list = S.checks[K(cur)] || [];
        if (el.checked) { if (list.indexOf(i) < 0) list.push(i); delete m.s[i]; } else list = list.filter(function (x) { return x !== i; });
        S.checks[K(cur)] = list; save(); refresh("#step-" + i);
      } else if (el.hasAttribute("data-cp")) {
        var c = +el.getAttribute("data-cp"); if (el.checked) m.cp[c] = 1; else delete m.cp[c];
        save(); el.closest(".cost").classList.toggle("paid", el.checked); updateCostTotals(model(cur));
      } else if (el.hasAttribute("data-xp")) {
        m.ex[+el.getAttribute("data-xp")].p = el.checked; save(); el.closest(".cost").classList.toggle("paid", el.checked); updateCostTotals(model(cur));
      } else if (el.hasAttribute("data-sd")) {
        var s = el.getAttribute("data-sd"); if (el.value && parseISO(el.value)) m.d[s] = el.value; else delete m.d[s]; save(); refresh();
      } else if (el.hasAttribute("data-ca")) {
        var k = el.getAttribute("data-ca"), n = numVal(el.value); if (n == null) { delete m.ca[k]; } else m.ca[k] = n; save(); refresh();
      } else if (el.hasAttribute("data-xa")) {
        var x = m.ex[+el.getAttribute("data-xa")]; x.a = numVal(el.value); save(); updateCostTotals(model(cur));
      }
    });
    root.addEventListener("input", function (e) {
      var el = e.target, m = M(cur);
      if (el.hasAttribute("data-n")) { var i = el.getAttribute("data-n"); if (el.value.trim()) m.n[i] = el.value; else delete m.n[i]; save(); }
      else if (el.hasAttribute("data-dn")) { var j = el.getAttribute("data-dn"); if (el.value.trim()) m.dn[j] = el.value; else delete m.dn[j]; save(); }
      else if (el.hasAttribute("data-xl")) { m.ex[+el.getAttribute("data-xl")].l = el.value; save(); }
      else if (el.hasAttribute("data-xa")) { var xx = m.ex[+el.getAttribute("data-xa")]; xx.a = numVal(el.value); save(); updateCostTotals(model(cur)); }
      else if (el.hasAttribute("data-ca")) { var n = numVal(el.value); if (n != null) { m.ca[el.getAttribute("data-ca")] = n; save(); updateCostTotals(model(cur)); } }
    });

    // add a cost
    $("#pl-cost-add").addEventListener("submit", function (e) {
      e.preventDefault();
      var l = $("#cx-label").value.trim(), a = numVal($("#cx-amount").value);
      if (!l && a == null) { say("Enter what it is for or an amount."); return; }
      M(cur).ex.push({ l: l, a: a, p: false }); save();
      $("#cx-label").value = ""; $("#cx-amount").value = "";
      refresh("#cx-label");
    });

    // calendar
    $("#cal-prev").addEventListener("click", function () { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() - 1, 1); renderCal(model(cur)); });
    $("#cal-next").addEventListener("click", function () { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() + 1, 1); renderCal(model(cur)); });
    $("#cal-today").addEventListener("click", function () { var t = today0(); ui.calMonth = new Date(t.getFullYear(), t.getMonth(), 1); renderCal(model(cur)); });

    // share
    $("#cl-ics-all").addEventListener("click", function () {
      var ev = openEvents(model(cur));
      if (!ev.length) { say("No dated steps yet. Add a start date or your own dates."); return; }
      saveFile("clearentry-" + C.routeKey(cur).toLowerCase() + ".ics", buildICS(ev, remindDays()), "text/calendar;charset=utf-8", "Calendar file created with " + ev.length + (ev.length === 1 ? " step." : " steps."), "If nothing downloads, use Copy calendar text and save it as a file ending in .ics.");
    });
    $("#cl-ics-copy").addEventListener("click", function () {
      var ev = openEvents(model(cur));
      if (!ev.length) { say("No dated steps yet. Add a start date or your own dates."); return; }
      copyText(buildICS(ev, remindDays()), "Calendar text copied. Paste it into a file ending in .ics.");
    });
    $("#cl-copy").addEventListener("click", function () { copyText(planText(model(cur)), "Plan copied."); });
    $("#pl-txt-btn").addEventListener("click", function () { saveFile("clearentry-plan.txt", planText(model(cur)), "text/plain;charset=utf-8", "Plan saved as text."); });
    $("#pl-html-btn").addEventListener("click", function () {
      saveFile("clearentry-plan.html", "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>ClearEntry plan</title><style>" + DOC_CSS + "</style></head><body>" + docHTML(model(cur)) + "</body></html>", "text/html;charset=utf-8", "Printable plan saved. Open it and print to PDF.");
    });
    $("#pl-print-btn").addEventListener("click", function () {
      buildPrint(); document.body.classList.add("printing-plan");
      var off = function () { document.body.classList.remove("printing-plan"); window.removeEventListener("afterprint", off); };
      window.addEventListener("afterprint", off);
      try { window.print(); } catch (e) { off(); say("Printing is blocked here. Use Download printable plan instead."); }
      setTimeout(function () { if (document.body.classList.contains("printing-plan") && !document.hidden) { /* some browsers never fire afterprint */ document.body.classList.remove("printing-plan"); } }, 1500);
    });
    $("#pl-backup").addEventListener("click", function () { saveFile("clearentry-backup.json", backupJSON(), "application/json", "Backup saved."); });
    $("#pl-restore").addEventListener("change", function () {
      var f = this.files && this.files[0], inp = this;
      if (!f) return;
      if (f.size > 2000000) { say("That file is too large to be a backup."); return; }
      var rd = new FileReader();
      rd.onload = function () { restore(String(rd.result)); inp.value = ""; };
      rd.readAsText(f);
    });
    var armed = null;
    $("#cl-clear").addEventListener("click", function () {
      var b = this;
      if (!b.getAttribute("data-armed")) {
        b.setAttribute("data-armed", "1"); b.textContent = "Click again to reset this plan";
        armed = setTimeout(function () { b.removeAttribute("data-armed"); b.textContent = "Reset this plan"; }, 3500);
        return;
      }
      clearTimeout(armed); b.removeAttribute("data-armed"); b.textContent = "Reset this plan";
      var k = C.routeKey(cur); delete S.checks[K(cur)]; delete S.meta[k]; save(); refresh(); say("This plan was reset.");
    });
    window.addEventListener("beforeprint", function () { if (document.body.classList.contains("printing-plan")) buildPrint(); });
  }

  /* A plain-data view of the user's plan, for the AI Assistant. */
  function stepInfo(mod, st) {
    return {
      n: st.i + 1, title: st.s.title, when: st.s.when, dates: st.w ? dateText(st.w) : null,
      status: st.done ? "done" : st.late ? "overdue" : st.doing ? "in progress" : st.soon ? "due soon" : st.now ? "open now" : "upcoming",
      daysLeft: st.left, note: mod.m.n[st.i] || null, detail: st.s.body
    };
  }
  window.CE_PLAN = {
    summary: function () {
      if (!cur) return null;
      var mod = model(cur), c = costs(mod), r = cur, ds = mod.m.ds;
      var ready = 0, working = 0, missing = [];
      r.docs.forEach(function (d, i) { var v = ds[i] || 0; if (v === 2) ready++; else { if (v === 1) working++; missing.push(d); } });
      return {
        route: r.o.name + " passport to " + r.name + ", " + purposeLabel(r).toLowerCase(),
        startDate: mod.start ? isoDate(mod.start) : null,
        daysToStart: mod.start ? daysBetween(mod.t, mod.start) : null,
        progress: { done: mod.doneN, total: mod.steps.length },
        next: mod.next ? stepInfo(mod, mod.next) : null,
        nextDeadline: mod.deadline ? stepInfo(mod, mod.deadline) : null,
        overdue: mod.steps.filter(function (x) { return x.late; }).map(function (x) { return stepInfo(mod, x); }),
        steps: mod.steps.map(function (x) { return stepInfo(mod, x); }),
        documents: { ready: ready, inProgress: working, total: r.docs.length, notReady: missing },
        costs: { feesTotalEUR: Math.round(c.total * 100) / 100, paidEUR: Math.round(c.paid * 100) / 100, leftEUR: Math.round(c.left * 100) / 100 }
      };
    }
  };

  C.onResult(renderPlan);
  bind();
  setTab(S.prefs.tab || "plan");
  C.onView(function (v) { if (v === "checklist" && cur) { renderPlan(cur); } });
})();

/* ClearEntry AI Assistant.
   Inside Claude (the "sample" capability) it answers with Claude, using page tools that read the site's rulebook and the user's plan.
   Everywhere else it answers from the same rulebook with an intent-based engine and says so. Chats stay in this browser. */
(function () {
  "use strict";
  var A = window.CE_APP, C = window.CE_CORE;
  if (!A || !C || !document.getElementById("as-log")) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var log = $("#as-log"), input = $("#as-input"), form = $("#as-form"), sendBtn = $("#as-send"), stopBtn = $("#as-stop"), modeEl = $("#as-mode"), chipsEl = $("#as-chips");
  var sample = null, useTools = false, busy = false, ctl = null, aiBlocked = false;
  var turns = [];            // what Claude sees
  var store = [];            // what is shown and kept in this browser
  var convo = {};            // passport, destination or purpose the user named in the chat
  var CHAT_KEY = "clearentry:chat:v1";
  var AVATAR = '<span class="avatar" aria-hidden="true"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 16.5l4.5 4.5L23 11.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  var EXT = '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3H3.5v9.5H13V10M9 3h4v4M13 3L7.5 8.5"/></svg>';

  function plan() { return window.CE_PLAN ? window.CE_PLAN.summary() : null; }

  /* ---------- the route being discussed: the page's route unless the user names another in the chat ---------- */
  function eff() { var s = A.state(); return { o: convo.o || s.origin, d: convo.d || s.dest, p: convo.p || s.purpose }; }
  function routeText() { var r = eff(); return A.originName(r.o) + " passport to " + A.destName(r.d) + " · " + (r.p === "study" ? "study over 90 days" : "short stay up to 90 days"); }
  function updateRoute() {
    var pg = A.state(), r = eff(), differs = r.o !== pg.origin || r.d !== pg.dest || r.p !== pg.purpose;
    $("#as-route").textContent = routeText() + (differs ? " (named in chat)" : "");
    refreshTopics(); refreshPlanCard();
  }
  A.onRoute(function () { convo = {}; updateRoute(); });

  /* ---------- text to HTML: links (https only), bold, lists, paragraphs ---------- */
  function rich(text) {
    var t = esc(text);
    t = t.replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s)]+)\)/g, function (m, label, url) { return '<a href="' + url + '" target="_blank" rel="noopener">' + label + "</a>"; });
    t = t.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/^#{1,4}\s+(.+)$/gm, "<strong>$1</strong>");
    return t.split(/\n{2,}/).map(function (b) {
      var lines = b.split("\n");
      if (lines.every(function (l) { return /^\s*[-*] /.test(l); })) return "<ul>" + lines.map(function (l) { return "<li>" + l.replace(/^\s*[-*] /, "") + "</li>"; }).join("") + "</ul>";
      if (lines.every(function (l) { return /^\s*\d+[.)] /.test(l); })) return "<ol>" + lines.map(function (l) { return "<li>" + l.replace(/^\s*\d+[.)] /, "") + "</li>"; }).join("") + "</ol>";
      return "<p>" + lines.join("<br>") + "</p>";
    }).join("");
  }
  function linksIn(text) {
    var out = [], seen = {}, re = /\[([^\]\n]{1,200})\]\((https:\/\/[^\s)]+)\)/g, m;
    while ((m = re.exec(text))) { if (!seen[m[2]]) { seen[m[2]] = 1; out.push({ label: m[1], url: m[2] }); } }
    return out;
  }

  /* ---------- messages ---------- */
  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function hideWelcome() { var w = $("#as-welcome"); if (w) w.remove(); }
  function addMsg(role, text, plain) {
    hideWelcome();
    var d = document.createElement("div");
    d.className = "msg " + role;
    d.innerHTML = (role === "bot" ? AVATAR : "") + '<div class="msg-main"><div class="bubble"></div><div class="msg-extra"></div></div>';
    var bubble = $(".bubble", d);
    if (plain) bubble.textContent = text; else bubble.innerHTML = rich(text);
    log.appendChild(d); scrollDown();
    return { el: d, bubble: bubble, extra: $(".msg-extra", d) };
  }
  function typing(msg) { msg.bubble.innerHTML = '<span class="typing" aria-label="The assistant is typing"><i></i><i></i><i></i></span>'; }
  function tableHTML(t) {
    return '<div class="table-wrap"><table class="ai-table"><thead><tr>' + t.head.map(function (h) { return "<th scope=\"col\">" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      t.rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return (i === 0 ? "<th scope=\"row\">" : "<td>") + esc(c) + (i === 0 ? "</th>" : "</td>"); }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  /* sources as chips, actions as buttons, and a copy button under every answer */
  function decorate(msg, out) {
    var x = msg.extra; x.innerHTML = "";
    if (out.table) { var t = document.createElement("div"); t.innerHTML = tableHTML(out.table); x.appendChild(t.firstChild); }
    var src = (out.sources || []).filter(function (s) { return s && /^https:\/\//.test(s.url); });
    if (src.length) {
      var s = document.createElement("div"); s.className = "src-chips";
      s.innerHTML = '<span class="src-label">Sources</span>' + src.slice(0, 6).map(function (c) { return '<a class="src-chip" href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.label) + EXT + "</a>"; }).join("");
      x.appendChild(s);
    }
    var bar = document.createElement("div"); bar.className = "msg-actions";
    (out.actions || []).forEach(function (a) { var l = document.createElement("a"); l.className = "chip-link"; l.href = a.href; l.textContent = a.label; bar.appendChild(l); });
    var cp = document.createElement("button"); cp.type = "button"; cp.className = "linklike small"; cp.textContent = "Copy";
    cp.addEventListener("click", function () {
      var txt = msg.bubble.innerText;
      function done() { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy"; }, 1500); }
      try { navigator.clipboard.writeText(txt).then(done, function () { cp.textContent = "Select and copy"; }); } catch (e) { cp.textContent = "Select and copy"; }
    });
    bar.appendChild(cp);
    x.appendChild(bar);
    scrollDown();
  }
  function remember(role, text, out) {
    store.push({ r: role, t: text, s: out && out.sources || [], a: out && out.actions || [], tb: out && out.table || null });
    if (store.length > 40) store = store.slice(-40);
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(store)); } catch (e) { /* storage unavailable */ }
  }
  function restore() {
    try { store = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]"); } catch (e) { store = []; }
    if (!Array.isArray(store)) store = [];
    store.forEach(function (m) {
      if (!m || typeof m.t !== "string") return;
      if (m.r === "user") addMsg("user", m.t, true);
      else { var msg = addMsg("bot", m.t); decorate(msg, { sources: m.s, actions: m.a, table: m.tb }); }
      turns.push({ role: m.r === "user" ? "user" : "assistant", content: m.t });
    });
  }

  /* ---------- starters, follow-ups, topics, plan card ---------- */
  function starters() {
    var r = eff(), d = A.destName(r.d), study = r.p === "study", pl = plan(), list = [];
    if (pl && pl.progress && pl.progress.total) list.push(["My plan", "What is my next step?"]);
    list.push(["Do I need a visa?", "Do I need a visa for " + d + "?"]);
    list.push([study ? "Money" : "Visa fee", study ? "How much money do I need for " + d + "?" : "How much does the visa cost for " + d + "?"]);
    list.push(["Documents", "What documents do I need for " + d + "?"]);
    list.push(["Steps and deadlines", "What are the steps and deadlines for " + d + "?"]);
    list.push(study ? ["Work rights", "Can I work while studying in " + d + "?"] : ["Length of stay", "How long can I stay in " + d + "?"]);
    list.push(["Compare", "Which country is cheapest for me?"]);
    return list.slice(0, 6);
  }
  function showWelcome() {
    if ($("#as-welcome") || log.children.length) return;
    var w = document.createElement("div"); w.id = "as-welcome"; w.className = "ai-welcome";
    w.innerHTML = '<div class="ai-welcome-mark">' + AVATAR + '</div><h2>How can I help with your route?</h2><p class="muted">I read ClearEntry\'s rules and your plan, and link the official page behind every answer.</p><div class="ai-cards">' +
      starters().map(function (c) { return '<button type="button" class="ai-card" data-q="' + esc(c[1]) + '"><b>' + esc(c[0]) + "</b><span>" + esc(c[1]) + "</span></button>"; }).join("") + "</div>";
    log.appendChild(w);
  }
  function refreshWelcome() { var w = $("#as-welcome"); if (w) { w.remove(); showWelcome(); } }
  function topicList() {
    var r = eff(), d = A.destName(r.d), study = r.p === "study";
    var l = ["Do I need a visa for " + d + "?", study ? "How much money do I need for " + d + "?" : "How much does the visa cost for " + d + "?", "What documents do I need?", "What are the steps and deadlines?",
      study ? "Can I work while studying?" : "How long can I stay?", study ? "What can I do after I graduate?" : "Do I need ETIAS?", "Where do I apply?", "How do I get an apostille or police certificate?", "Which country is cheapest for me?", "What changed recently?"];
    return l;
  }
  function refreshTopics() {
    $("#as-topics").innerHTML = topicList().map(function (q) { return '<li><button type="button" class="topic" data-q="' + esc(q) + '">' + esc(q) + "</button></li>"; }).join("");
    refreshWelcome();
  }
  function refreshPlanCard() {
    var ps = plan(), host = $("#as-plan-body");
    if (!ps || !ps.progress.total) { host.innerHTML = '<p class="small muted">Build your dated plan, then ask about your next step, deadlines, documents and costs here.</p><a class="btn light small-btn" href="#checklist">Open my plan</a>'; return; }
    var pct = Math.round(ps.progress.done / ps.progress.total * 100);
    host.innerHTML = '<p class="ai-plan-prog"><b>' + ps.progress.done + " of " + ps.progress.total + '</b> steps done</p><div class="progress" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
      (ps.next ? '<p class="small"><span class="muted">Next</span><br><b>' + esc(ps.next.title) + "</b>" + (ps.next.dates ? '<br><span class="muted">' + esc(ps.next.dates) + "</span>" : "") + "</p>" : '<p class="small"><b>All steps done.</b></p>') +
      (ps.overdue.length ? '<p class="small ai-overdue">' + ps.overdue.length + " overdue</p>" : "") +
      '<div class="btn-row"><button type="button" class="btn light small-btn" data-q="What is my next step?">Ask about my plan</button><a class="linklike small" href="#checklist">Open my plan</a></div>';
  }
  var FOLLOW = {
    visa: ["How much money do I need?", "What documents do I need?", "What are the steps and deadlines?"],
    funds: ["What are the fees?", "What documents do I need?", "Can I work while studying?"],
    fees: ["How much money do I need?", "What are the steps and deadlines?"],
    work: ["What can I do after I graduate?", "How much money do I need?"],
    post: ["Can I work while studying?", "Which country is cheapest for me?"],
    docs: ["How do I get an apostille or police certificate?", "What are the steps and deadlines?", "Where do I apply?"],
    steps: ["What is my next step?", "What documents do I need?", "How long does it take?"],
    insurance: ["How much money do I need?", "What documents do I need?"],
    processing: ["What are the steps and deadlines?", "Where do I apply?"],
    where: ["What documents do I need?", "How long does it take?"],
    pages: ["What documents do I need?", "What are the steps and deadlines?"],
    compare: ["How much money do I need?", "Can I work while studying?"],
    changes: ["Do I need a visa?", "What are the steps and deadlines?"],
    guide: ["Do I need a visa?", "What are the steps and deadlines?"],
    plan: ["What is overdue?", "Which documents am I missing?", "How much have I paid?"],
    help: ["Do I need a visa?", "What is my next step?"]
  };
  var lastQ = "", hintShown = false;
  function setChips(topic) {
    var list = (FOLLOW[topic] || FOLLOW.help).filter(function (q) { return q.toLowerCase() !== lastQ.toLowerCase(); });
    if (list.length < 2) list = list.concat(FOLLOW.help.filter(function (q) { return q.toLowerCase() !== lastQ.toLowerCase() && list.indexOf(q) < 0; }));
    chipsEl.innerHTML = list.map(function (q) { return '<button type="button" class="chip-q" data-q="' + esc(q) + '">' + esc(q) + "</button>"; }).join("");
  }

  /* ---------- status ---------- */
  function setMode() {
    var live = !!(sample && !aiBlocked);
    var st = $("#as-status");
    st.className = "ai-status " + (live ? "live" : "off");
    $("#as-status-text").textContent = live ? "Live AI" : "Offline mode";
    modeEl.textContent = live
      ? "Live AI answers can make mistakes. Check the official page before you pay or apply. Chats stay in this browser."
      : "Live AI is not on in this view, so answers come from ClearEntry's rulebook of official rules, with the same sources. Open the site inside Claude for live AI answers. Chats stay in this browser.";
    stopBtn.hidden = true;
  }

  /* ---------- AI mode: Claude with page tools ---------- */
  function limitSize(obj, max) {
    var t = JSON.stringify(obj);
    if (t.length <= max) return t;
    var c = JSON.parse(t);
    if (c.moreOfficialPages) delete c.moreOfficialPages;
    if (c.steps) c.steps.forEach(function (s) { if (s.detail && s.detail.length > 140) s.detail = s.detail.slice(0, 140) + "..."; });
    t = JSON.stringify(c);
    return t.length <= max ? t : t.slice(0, max);
  }
  var current = null;
  function tools() {
    return [
      {
        name: "get_route_rules",
        description: "Get the rules for one passport and one EU destination: a one-sentence answer, key figures, watch-outs, ordered steps with timing, documents, money, key rules, where to apply and numbered official sources with URLs. Use it for any question about visas, funds, fees, work rights, deadlines or documents. Returns JSON.",
        inputSchema: { type: "object", properties: { passport: { type: "string", description: "Passport country, for example India or United States." }, destination: { type: "string", description: "EU country, for example Germany." }, purpose: { type: "string", enum: ["study", "short"], description: "study means more than 90 days. short means up to 90 days. Default study." } }, required: ["passport", "destination"] },
        execute: function (inp) {
          var oc = A.findOrigin(inp.passport), dc = A.findDest(inp.destination);
          if (!oc) throw new Error('Unknown passport "' + inp.passport + '". Use a country name such as India.');
          if (!dc) throw new Error('Unknown destination "' + inp.destination + '". Use an EU country name such as Germany.');
          if (current) typingText(current, "Looking up " + A.destName(dc) + " for a " + A.originName(oc) + " passport...");
          return limitSize(A.summarize(oc, dc, inp.purpose === "short" ? "short" : "study"), 30000);
        }
      },
      {
        name: "get_my_plan",
        description: "Get the user's own plan for the route they have open: progress, start date, the next step, overdue steps, every step with dates and status, documents not yet ready, and fees paid and left. Use it for questions about 'my plan', 'my next step', 'what is overdue', 'my documents' or 'my costs'. Returns JSON, or says there is no plan yet.",
        execute: function () {
          var p = plan();
          if (!p) return JSON.stringify({ note: "The user has not opened a plan yet." });
          p = JSON.parse(JSON.stringify(p));
          p.steps.forEach(function (s) { if (s.detail && s.detail.length > 160) s.detail = s.detail.slice(0, 160) + "..."; });
          return JSON.stringify(p);
        }
      },
      {
        name: "find_official_pages",
        description: "Search the site's library of official pages (over 500) by topic words, such as housing, health insurance, tax, apostille, police certificate, recognition of degrees, scholarships or language. Optionally name a passport and a destination to include their pages first. Returns JSON with title, publisher and URL.",
        inputSchema: { type: "object", properties: { topic: { type: "string", description: "Words to search for, for example: housing accommodation." }, passport: { type: "string" }, destination: { type: "string" } }, required: ["topic"] },
        execute: function (inp) {
          var r = eff(), oc = A.findOrigin(inp.passport || "") || r.o, dc = A.findDest(inp.destination || "") || r.d;
          var words = String(inp.topic || "").toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
          var hits = A.pages(dc, oc).filter(function (p) { var h = (p.title + " " + p.publisher).toLowerCase(); return words.some(function (w) { return h.indexOf(w) > -1; }); });
          var extra = A.searchSources(inp.topic, 8);
          var seen = {}, out = [];
          hits.concat(extra).forEach(function (p) { if (!seen[p.url]) { seen[p.url] = 1; out.push({ title: p.title, publisher: p.publisher, url: p.url }); } });
          return JSON.stringify(out.slice(0, 10));
        }
      },
      {
        name: "compare_study_destinations",
        description: "Compare study options in the eight full-guide countries for one passport: entry route, monthly funds in euros, known official fees, work rights while studying and time after graduating. Returns JSON.",
        inputSchema: { type: "object", properties: { passport: { type: "string", description: "Passport country, for example India." } }, required: ["passport"] },
        execute: function (inp) {
          var oc = A.findOrigin(inp.passport);
          if (!oc) throw new Error('Unknown passport "' + inp.passport + '".');
          return limitSize(A.compare(oc), 30000);
        }
      },
      {
        name: "get_eu_basics",
        description: "Get short explanations of the 90/180 rule, type C and type D visas, the Entry/Exit System (EES), ETIAS, proof of funds and scams. Returns JSON.",
        execute: function () { return JSON.stringify(A.guides()); }
      },
      {
        name: "recent_changes",
        description: "Get the most recent dated rule changes logged on this site, with source URLs. Returns JSON.",
        execute: function () { return JSON.stringify(A.changes(12)); }
      }
    ];
  }
  function typingText(msg, text) { msg.bubble.innerHTML = '<span class="typing"><i></i><i></i><i></i></span> <span class="small muted">' + esc(text) + "</span>"; }
  function instructions() {
    var t = "You are the ClearEntry AI Assistant. ClearEntry is a website with visa and entry rules for students and travellers going to the 27 EU countries, and a dated plan the user can follow.\n" +
      "Rules:\n" +
      "- For any question about visas, fees, funds, deadlines, work rights, documents or steps, use the tools first and answer only from what they return. Never answer rule questions from memory.\n" +
      "- For questions about the user's own plan, progress, next step, overdue steps, documents or costs, call get_my_plan. For housing, insurance, tax, apostilles, police certificates, recognition of degrees or scholarships, call find_official_pages.\n" +
      "- If the tools do not answer it, say so and point to the official pages the tools return. Do not guess.\n" +
      "- Keep answers short: usually two to six sentences or a short bullet list. Plain language. No headings.\n" +
      "- Cite sources inline as markdown links, [Publisher](https://...), using only URLs from tool results. Cite the page behind each key figure.\n" +
      "- Use the euro figures the tools give. Do not convert currencies yourself.\n" +
      "- When you give figures or deadlines, say once that the rules were checked on " + A.verified + " and that the user should confirm on the official page before paying or applying.\n" +
      "- You only help with entry, study and travel rules for the EU and the user's plan. For anything else, say you can only help with that here.\n" +
      "- You are not a lawyer. Do not promise a visa outcome.\n" +
      "The user is currently asking about: " + routeText() + ". Use this route when the question does not name another passport or destination.\n" +
      "Passports covered: " + A.originNames().join(", ") + ".\nDestinations covered: " + A.destNames().join(", ") + ".\nToday's date: " + new Date().toISOString().slice(0, 10) + ".";
    if (!useTools) {
      var r = eff();
      t += "\nTools are not available in this view, so here are the rules for the current route as JSON. Answer only from them, and tell the user to change the route above for other countries.\n" + limitSize(A.summarize(r.o, r.d, r.p), 20000);
      var p = plan(); if (p) t += "\nThe user's plan as JSON: " + limitSize(p, 8000);
    }
    return t;
  }
  function errorText(e) {
    switch (e && e.code) {
      case "rate_limited": return "Too many questions right now. Wait a moment, then ask again.";
      case "session_expired": return "Please sign in to Claude again, then ask again.";
      case "refused": return "I can't help with that question.";
      case "empty_completion": return "No answer came back. Try asking it another way.";
      case "prompt_too_large": return "This chat got too long. Start a new chat.";
      default: return "Something went wrong. Try again.";
    }
  }
  function setBusy(on) {
    busy = on;
    sendBtn.disabled = on;
    stopBtn.hidden = !(on && sample && !aiBlocked);
    form.classList.toggle("busy", on);
  }
  async function askAI(q) {
    turns.push({ role: "user", content: q });
    var msg = addMsg("bot", "", true);
    typing(msg);
    current = msg;
    ctl = new AbortController();
    setBusy(true);
    var got = false;
    var opts = { cache: false, modelTier: "quick", signal: ctl.signal, onText: function (u) { if (u.text) { got = true; msg.bubble.innerHTML = rich(u.text); scrollDown(); } } };
    if (useTools) opts.tools = tools();
    try {
      var res = await sample([{ role: "user", content: instructions() }].concat(turns.slice(-12)), opts);
      turns.push({ role: "assistant", content: res.text });
      msg.bubble.innerHTML = rich(res.text);
      var out = { sources: linksIn(res.text), actions: [] };
      if (res.truncated) { var n = document.createElement("p"); n.className = "small muted"; n.textContent = "The answer was cut short. Ask for less at a time."; msg.bubble.appendChild(n); }
      decorate(msg, out); remember("bot", res.text, out);
      setChips(topicOf(q));
    } catch (e) {
      var hard = e && ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed", "tools_unavailable"].indexOf(e.code) > -1;
      if (e && e.code === "cancelled") {
        if (e.text) { msg.bubble.innerHTML = rich(e.text); turns.push({ role: "assistant", content: e.text }); decorate(msg, { sources: linksIn(e.text) }); remember("bot", e.text, { sources: linksIn(e.text) }); }
        else { turns.pop(); msg.el.remove(); }
      } else if (hard) {
        turns.pop(); msg.el.remove();
        aiBlocked = true; setMode();
        var note = addMsg("bot", "Live AI needs permission to use Claude, and it was not given. I will answer from ClearEntry's rulebook instead.", true);
        decorate(note, {});
        await answerLocal(q);
      } else {
        turns.pop();
        if (e && e.text) { msg.bubble.innerHTML = rich(e.text); var m = document.createElement("p"); m.className = "small muted"; m.textContent = errorText(e); msg.bubble.appendChild(m); }
        else msg.bubble.textContent = errorText(e);
        decorate(msg, {});
      }
    } finally {
      current = null; ctl = null; setBusy(false);
    }
  }

  /* ---------- offline mode: an intent-based engine over the rulebook ---------- */
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function eur(n) { return typeof n === "number" ? "€" + n.toLocaleString("en-GB") : String(n); }
  function srcOf(res, ids, n) {
    return (ids || []).slice(0, n || 3).map(function (id) { var s = res.sources[id]; return s ? { label: s.publisher, url: s.url } : null; }).filter(Boolean);
  }
  function uniqSrc(list) { var seen = {}; return list.filter(function (x) { if (!x || seen[x.url]) return false; seen[x.url] = 1; return true; }); }
  function kr(res, re) { return res.keyRules.filter(function (x) { return re.test(x.topic); })[0]; }
  function fig(res, re) { return res.figures.filter(function (x) { return re.test(x.label); })[0]; }
  function pageSources(list, n) { return list.slice(0, n || 4).map(function (p) { return { label: p.title.length > 46 ? p.title.slice(0, 44).trim() + "…" : p.title, url: p.url }; }); }
  function stamp(res) { return "\n\nRules checked " + res.rulesChecked + ". Check the official page before you apply."; }

  /* what is this question about? Used for follow-up suggestions in both modes. */
  var TOPICS = [
    ["plan", /\b(my (plan|next|progress|documents?|costs?|budget|deadlines?)|next step|what('s| is) next|overdue|how am i doing|left to pay|have i paid|am i missing|step\s*\d+)/],
    ["compare", /\b(compare|cheapest|cheaper|lowest|most affordable|which country|best country|where should i|rank)/],
    ["changes", /\b(what changed|changes|news|recent(ly)?|latest|new rules?|updates?|what('s| is) new)/],
    ["guide", /\b(etias|entry.?exit|ees\b|90.?\/?.?180|type c|type d|schengen visa|scam|fake|proof of funds)/],
    ["pages", /\b(apostille|legali[sz]|attest|police (certificate|clearance|report)|criminal record|background check|housing|accommodation|dorm|rent|tax|scholarship|erasmus|recogni|naric|enic|equivalen|language|ielts|toefl)/],
    ["insurance", /\b(insurance|health|medical|doctor)/],
    ["processing", /\b(how long (does|will|do|is|would|until)|processing|waiting time|how many (weeks|days) (does|will|until)|takes?)/],
    ["where", /\b(where (do|can|should) i (apply|submit|go)|which (embassy|consulate)|embassy|consulate|visa cent(er|re)|vfs|apply at)/],
    ["post", /\b(after (i )?(graduat|finish|study|my (studies|degree))|graduat|post.?study|stay on|job.?search|look for work)/],
    ["work", /\b(work|job|jobs|part.?time|hours|employ|earn)/],
    ["docs", /\b(documents?|papers|paperwork|bring|submit|checklist|requirements?)/],
    ["steps", /\b(steps?|process|procedure|timeline|deadlines?|order|how do i apply|how to apply|apply)/],
    ["fees", /\b(fees?|price|payment|charge|cost of (the )?visa|visa cost)/],
    ["funds", /\b(fund|funds|money|cost|costs|afford|bank|cash|how much|blocked|budget|savings)/],
    ["visa", /\b(visa|permit|entry|enter|rules?|schengen|travel|stay|residence|allowed|can i)\b/]
  ];
  function topicOf(q) {
    var ql = norm(q);
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i][1].test(ql)) return TOPICS[i][0];
    return "help";
  }

  function planAnswer(ql) {
    var ps = plan(), out = { text: "", sources: [], actions: [{ label: "Open my plan", href: "#checklist" }], chips: "plan" };
    if (!ps || !ps.progress.total) { out.text = "You have not opened a plan for this route yet. Open My plan, add your start date, and I can tell you what to do next, what is overdue and what you still owe."; return out; }
    function line(s) { return "**Step " + s.n + ": " + s.title + "** (" + s.status + ")" + (s.dates ? "\n" + s.dates + (typeof s.daysLeft === "number" && s.status !== "done" ? ", " + (s.daysLeft === 0 ? "due today" : s.daysLeft > 0 ? "in " + s.daysLeft + " days" : Math.abs(s.daysLeft) + " days ago") : "") : "\nNo date yet. Add your start date on My plan."); }
    if (/\b(overdue|late|behind|urgent|missed)\b/.test(ql)) {
      if (ps.overdue.length) out.text = "**" + ps.overdue.length + (ps.overdue.length === 1 ? " step is" : " steps are") + " overdue:**\n\n" + ps.overdue.map(function (s) { return "- Step " + s.n + ": " + s.title + (s.dates ? " (" + s.dates + ")" : ""); }).join("\n") + "\n\nDo the first one as soon as you can.";
      else out.text = "Nothing is overdue." + (ps.nextDeadline ? " Your next deadline is step " + ps.nextDeadline.n + ", " + ps.nextDeadline.title + ", " + (ps.nextDeadline.dates || "") + "." : (ps.startDate ? "" : " Add your start date on My plan to see deadlines."));
      return out;
    }
    if (/\b(paid|left to pay|owe|costs?|budget|fees)\b/.test(ql)) {
      out.text = "**Fees in your plan:** " + eur(ps.costs.feesTotalEUR) + " in total, " + eur(ps.costs.paidEUR) + " paid, **" + eur(ps.costs.leftEUR) + " left to pay.**" + (ps.costs.feesTotalEUR ? "" : " No fee has an amount yet. Open the Costs tab to add yours.");
      out.actions = [{ label: "Open the Costs tab", href: "#checklist" }]; return out;
    }
    if (/\b(documents?|papers|missing)\b/.test(ql)) {
      var d = ps.documents;
      out.text = "**" + d.ready + " of " + d.total + " documents are ready**" + (d.inProgress ? ", " + d.inProgress + " in progress" : "") + "." + (d.notReady.length ? "\n\nStill to finish:\n\n" + d.notReady.slice(0, 8).map(function (x) { return "- " + x; }).join("\n") : "\n\nEverything is ready.");
      return out;
    }
    if (/\b(progress|how am i doing|how far|status|how many)\b/.test(ql)) {
      out.text = "**" + ps.progress.done + " of " + ps.progress.total + " steps are done.**" + (ps.daysToStart != null && ps.daysToStart >= 0 ? " Your " + (eff().p === "study" ? "course starts" : "trip starts") + " in " + ps.daysToStart + " days." : "") +
        "\n\nDocuments: " + ps.documents.ready + " of " + ps.documents.total + " ready. Fees left to pay: " + eur(ps.costs.leftEUR) + "." + (ps.overdue.length ? "\n\n" + ps.overdue.length + " overdue." : "") + (ps.next ? "\n\nNext: " + ps.next.title + "." : "");
      return out;
    }
    out.text = ps.next ? "**Your next step**\n\n" + line(ps.next) + "\n\n" + ps.next.detail : "All " + ps.progress.total + " steps are done. Keep your documents together and check the official site for any rule change before you travel.";
    return out;
  }
  function matchStep(q) {
    var ps = plan(), m = /\bstep\s*#?\s*(\d+)\b/i.exec(q);
    if (m && ps && ps.steps[+m[1] - 1]) return ps.steps[+m[1] - 1];
    if (!ps) return null;
    var words = norm(q).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3; }), best = null, bestN = 1;
    ps.steps.forEach(function (s) { var t = norm(s.title); var n = words.filter(function (w) { return t.indexOf(w) > -1; }).length; if (n > bestN) { best = s; bestN = n; } });
    return best;
  }
  function stepAnswer(s, r) {
    var res = A.summarize(r.o, r.d, r.p), raw = res && res.steps[s.n - 1];
    var txt = "**Step " + s.n + ": " + s.title + "**\n\n" + s.detail + "\n\nTiming: " + s.when + (s.dates ? " (" + s.dates + ")" : "") + ". Status: " + s.status + "." + (s.note ? "\n\nYour note: " + s.note : "");
    return { text: txt, sources: res && raw ? srcOf(res, raw.sources, 3) : [], actions: [{ label: "Open my plan", href: "#checklist" }], chips: "steps" };
  }
  function compareAnswer(q, o) {
    var cmp = A.compare(o), ql = norm(q), byFees = /\bfees?\b/.test(ql);
    var rows = cmp.rows.slice().sort(function (a, b) { return byFees ? a.officialFeesEUR - b.officialFeesEUR : a.fundsPerMonthEUR - b.fundsPerMonthEUR; });
    return {
      text: "**Study options for " + cmp.passport + " passport holders**, lowest " + (byFees ? "official fees" : "monthly funds") + " first. Amounts are official minimums and tuition is not included.",
      table: { head: ["Country", "Funds / month", "Fees", "Work", "After graduating"], rows: rows.map(function (r) { return [r.destination, eur(r.fundsPerMonthEUR), eur(r.officialFeesEUR) + (r.moreFeesApply ? " +" : ""), r.workWhileStudying, r.afterGraduating]; }) },
      actions: [{ label: "Open the comparison", href: "#compare" }], sources: [], chips: "compare"
    };
  }
  function guideAnswer(ql) {
    var gs = A.guides(), keys = Object.keys(gs), pat = /etias/.test(ql) ? /etias/ : /\b(ees|entry.?exit)\b/.test(ql) ? /entry|ees/ : /90.?\/?.?180/.test(ql) ? /90/ : /type c|type d|schengen visa/.test(ql) ? /type c|visa/ : /scam|fake/.test(ql) ? /scam/ : /fund/.test(ql) ? /fund/ : null;
    var key = pat && keys.filter(function (k) { return pat.test(k.toLowerCase()); })[0];
    if (!key) return null;
    return { text: "**" + key + "**\n\n" + gs[key], sources: [], actions: [{ label: "Read the guides", href: "#guides" }], chips: "guide" };
  }
  /* topic pages: search the destination, passport and EU pages by keywords in their titles */
  var PAGE_TOPICS = [
    [/apostille|legali[sz]|attest|police|criminal|background|translation|certified/, ["apostille", "police", "criminal", "legalis", "legaliz", "authentic", "attest", "certificate"], "Apostille and police certificate", "documents"],
    [/housing|accommodation|dorm|rent|flat|apartment|where to live|live in/, ["housing", "accommodation", "live", "rent", "student"], "Housing", "destination"],
    [/tax|bsn|nie\b|tin\b/, ["tax", "revenue", "bsn", "number"], "Tax and registration", "destination"],
    [/scholarship|erasmus|grant|funding|financial aid/, ["scholarship", "erasmus", "funding", "financial", "grant", "fees"], "Scholarships and funding", "any"],
    [/recogni|naric|enic|equivalen|degree valid|diploma/, ["recognition", "recogni", "diploma", "qualification", "naric", "enic", "anabin", "cimea"], "Recognition of qualifications", "any"],
    [/language|ielts|toefl|english test/, ["language", "english", "ielts", "toefl"], "Language requirements", "any"]
  ];
  function pagesAnswer(ql, r) {
    var topic = null;
    for (var i = 0; i < PAGE_TOPICS.length; i++) if (PAGE_TOPICS[i][0].test(ql)) { topic = PAGE_TOPICS[i]; break; }
    if (!topic) return null;
    var all = A.pages(r.d, r.o), words = topic[1];
    var hits = all.filter(function (p) { var h = norm(p.title + " " + p.publisher); return words.some(function (w) { return h.indexOf(w) > -1; }); });
    if (topic[3] === "documents") hits = hits.filter(function (p) { return p.group === "documents"; }).concat(hits.filter(function (p) { return p.group !== "documents"; }));
    var extra = A.searchSources(words.slice(0, 3).join(" ") + " " + A.destName(r.d), 6);
    var seen = {}, list = [];
    hits.concat(extra.map(function (e) { return { title: e.title, publisher: e.publisher, url: e.url }; })).forEach(function (p) { if (!seen[p.url]) { seen[p.url] = 1; list.push(p); } });
    list = list.slice(0, 6);
    var intro = topic[2] + " for " + A.originName(r.o) + " passport holders going to " + A.destName(r.d) + ".";
    var extraText = topic[3] === "documents" ? "\n\nAn apostille is a certificate that lets a public document from one Hague Apostille Convention country be used in another. It applies only if both the country that issued the document and the country that will receive it are parties, so check both. Police certificates usually have to be recent. Your university or consulate says what it needs." : "";
    if (!list.length) return { text: "I do not have a specific official page for that. Try the Sources page, which you can search by country.", sources: [], actions: [{ label: "Browse the Sources", href: "#sources" }], chips: "pages" };
    return { text: "**" + intro + "**" + extraText + "\n\nOfficial pages that cover it:\n\n" + list.map(function (p) { return "- [" + p.title + "](" + p.url + ") (" + p.publisher + ")"; }).join("\n"), sources: [], actions: [{ label: "Browse all sources", href: "#sources" }], chips: "pages" };
  }

  function answerRoute(q, ql, r, assumed) {
    var res = A.summarize(r.o, r.d, r.p);
    if (!res) return { text: "I could not find that route. Pick a passport and a destination above.", sources: [], actions: [{ label: "Open the Checker", href: "#tool" }], chips: "help" };
    var head = "**" + res.destination + ", " + res.passport + " passport** (" + res.purpose + ")\n\n";
    var body = "", src = [], actions = [], chips = "visa", t = topicOf(q);
    if (t === "insurance") {
      var h = kr(res, /health|insurance/i);
      body = h ? h.text : "I do not have a separate insurance rule for this route. See the steps and documents."; if (h) src = srcOf(res, h.sources, 2); chips = "insurance";
      var ip = A.pages(r.d, r.o).filter(function (p) { return /insurance|health|medical|social security/i.test(p.title); }).slice(0, 3);
      if (ip.length) body += "\n\nOfficial pages:\n\n" + ip.map(function (p) { return "- [" + p.title + "](" + p.url + ") (" + p.publisher + ")"; }).join("\n");
    } else if (t === "processing") {
      var pr = kr(res, /processing/i) || fig(res, /decision/i);
      body = pr ? (pr.text || pr.value + (pr.detail ? " (" + pr.detail + ")" : "")) : "I do not have a processing time for this route. The consulate or authority page shows current times."; if (pr) src = srcOf(res, pr.sources, 2); chips = "processing";
    } else if (t === "where") {
      body = "**Where to apply**\n\n" + (res.whereToApply.length ? res.whereToApply.map(function (w) { return "- [" + w.label + "](" + w.url + ")"; }).join("\n") : "Use the official portal of the destination country.") + "\n\nApply only on official sites and pay fees only on official portals.";
      chips = "where";
    } else if (t === "post") {
      var g = kr(res, /after|graduat/i) || fig(res, /after|graduat/i);
      body = g ? (g.text || g.value + " " + g.detail) : "I do not have post-study rules for this route."; if (g) src = srcOf(res, g.sources, 2); chips = "post";
    } else if (t === "work") {
      var w = kr(res, /work/i) || fig(res, /work/i);
      body = w ? (w.text || w.value + " " + w.detail) : "I do not have work rules for this route."; if (w) src = srcOf(res, w.sources, 2); chips = "work";
    } else if (t === "docs") {
      body = "**Documents to collect**\n\n" + res.documents.map(function (d) { return "- " + d; }).join("\n"); src = srcOf(res, res.steps[0] ? res.steps[0].sources : [], 2); actions.push({ label: "Track them in my plan", href: "#checklist" }); chips = "docs";
    } else if (t === "steps") {
      body = "**Steps in order**\n\n" + res.steps.map(function (st, i) { return (i + 1) + ". " + st.title + " (" + st.when + ")"; }).join("\n"); src = srcOf(res, res.steps[0] ? res.steps[0].sources : [], 2); actions.push({ label: "Open my dated plan", href: "#checklist" }); chips = "steps";
    } else if (t === "fees") {
      var ff = fig(res, /fee/i);
      body = res.money.length ? "**Fees and amounts**\n\n" + res.money.map(function (m) { return "- " + m.item + ": " + eur(m.euro) + (m.note ? " (" + m.note + ")" : ""); }).join("\n")
        : ff ? "**" + ff.label + ":** " + ff.value + (ff.detail ? " (" + ff.detail + ")" : "") + "." : "I do not have itemised fees for this route. Check the national authority's page.";
      chips = "fees"; if (ff) src = srcOf(res, ff.sources, 2);
    } else if (t === "funds") {
      var f = kr(res, /fund/i), fg = fig(res, /fund|fee/i);
      if (f) { body = f.text; src = srcOf(res, f.sources, 3); } else if (fg) { body = fg.label + ": " + fg.value + (fg.detail ? " (" + fg.detail + ")" : "") + "."; src = srcOf(res, fg.sources, 2); }
      if (res.money.length) body += "\n\n**To line up**\n\n" + res.money.map(function (m) { return "- " + m.item + ": " + eur(m.euro); }).join("\n");
      chips = "funds";
    } else {
      body = res.answer + (res.figures.length ? "\n\n" + res.figures.slice(0, 4).map(function (x) { return "- " + x.label + ": **" + x.value + "**" + (x.detail ? " (" + x.detail + ")" : ""); }).join("\n") : ""); src = srcOf(res, res.answerSources, 3);
      var w2 = res.watchOut[0]; if (w2) { body += "\n\n**Watch out:** " + w2.text; src = src.concat(srcOf(res, w2.sources, 1)); }
      chips = "visa";
    }
    if (!actions.length) actions.push({ label: "Open my plan", href: "#checklist" });
    var assume = assumed && !hintShown ? "\n\nI used the route above. Name another passport or country to change it." : "";
    if (assumed) hintShown = true;
    return { text: head + body + stamp(res) + assume, sources: uniqSrc(src), actions: actions, chips: chips };
  }

  function localEngine(q) {
    var ql = norm(q).replace(/[’]/g, "'"), s = A.state();
    var oc = A.findOrigin(q), dc = A.findDest(q), named = !!(oc || dc);
    if (/^(hi|hello|hey|hej|hola|hallo|good (morning|afternoon|evening))[\s!.,?]*$/.test(ql)) return { text: "Hello. Ask me about visas, funds, work rights, documents, deadlines or your plan. I use the route on this page unless you name another passport or country.", chips: "help" };
    if (/^(thanks|thank you|thx|cheers|ok|okay|cool|great|perfect)[\s!.,?]*$/.test(ql)) return { text: "You are welcome. Ask another question any time.", chips: "help" };
    if (/\b(what can you (do|help)|how do you work|who are you|help me|what do you know)\b/.test(ql) || ql === "help") return { text: "I can answer from ClearEntry's rules and your plan:\n\n- Do you need a visa, and what it costs\n- Funds, work rights and time after graduating\n- Documents, steps and deadlines, with sources\n- Your next step, overdue steps, documents and fees left\n- Apostilles, housing, health insurance and other official pages\n- Comparing countries for your passport", chips: "help" };
    if (oc) convo.o = oc;
    if (dc) convo.d = dc;
    if (/\b(short|tourist|tourism|holiday|vacation|visit(ing)?|trip|travel(l)?ing)\b/.test(ql)) convo.p = "short"; else if (/\b(study|studying|student|university|degree|course|masters?|bachelors?|phd)\b/.test(ql)) convo.p = "study";
    var r = { o: convo.o || s.origin, d: convo.d || s.dest, p: convo.p || s.purpose };
    updateRoute();
    var t = topicOf(q);
    if (t === "plan") {
      var st = matchStep(q);
      if (/\bstep\s*#?\s*\d+\b/.test(ql) && st) return stepAnswer(st, r);
      return planAnswer(ql);
    }
    if (/\b(explain|tell me more|more about|details? (on|about)|what does .* mean)\b/.test(ql)) { var st2 = matchStep(q); if (st2) return stepAnswer(st2, r); }
    if (t === "compare") return compareAnswer(q, r.o);
    if (t === "changes" && !/\b(how|steps?)\b/.test(ql)) {
      var ch = A.changes(6);
      return { text: "**Recent rule changes**\n\n" + ch.map(function (c) { return "- " + c.date + " (" + c.where + "): " + c.what; }).join("\n"), sources: uniqSrc(ch.filter(function (c) { return c.sourceUrl; }).map(function (c) { return { label: c.sourcePublisher, url: c.sourceUrl }; })), actions: [{ label: "See the full list", href: "#changes" }], chips: "changes" };
    }
    if (t === "guide") { var ga = guideAnswer(ql); if (ga) return ga; }
    var pa = pagesAnswer(ql, r);
    if (pa) return pa;
    var rel = t !== "help" || /\b(visa|permit|entry|enter|requirement|rule|passport|schengen|travel|trip|stay|residence|need|allowed|apply|study|student|fund|money|cost|fee|work|document|step|deadline|insurance|insured|graduat|processing|embassy|consulate)\w*\b/.test(ql);
    if (!rel && !named) return { text: "I can help with entry, study and travel rules for the EU, and with your plan. Try one of the questions below.", chips: "help" };
    return answerRoute(q, ql, r, !named);
  }
  async function answerLocal(q) {
    var msg = addMsg("bot", "", true);
    typing(msg);
    await new Promise(function (res) { setTimeout(res, 320); });
    var out;
    try { out = localEngine(q); } catch (e) { out = { text: "Something went wrong while reading the rules. Try asking it another way.", chips: "help" }; if (window.console) console.error(e); }
    msg.bubble.innerHTML = rich(out.text);
    decorate(msg, out); remember("bot", out.text, out);
    setChips(out.chips || topicOf(q));
  }

  /* ---------- the form ---------- */
  async function send(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    lastQ = q; addMsg("user", q, true); remember("user", q);
    input.value = ""; grow();
    chipsEl.innerHTML = "";
    setBusy(true);
    try {
      if (sample && !aiBlocked) await askAI(q); else await answerLocal(q);
    } finally { setBusy(false); }
  }
  function grow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 140) + "px"; }
  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
  input.addEventListener("input", grow);
  stopBtn.addEventListener("click", function () { if (ctl) ctl.abort(); });
  $("#as-clear").addEventListener("click", function () {
    if (ctl) ctl.abort();
    turns = []; store = []; convo = {}; hintShown = false; log.innerHTML = ""; chipsEl.innerHTML = "";
    try { localStorage.removeItem(CHAT_KEY); } catch (e) { /* storage unavailable */ }
    updateRoute(); showWelcome(); setChips("help");
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-q]") : null;
    if (!b || !document.getElementById("assistant").contains(b)) return;
    send(b.getAttribute("data-q"));
  });
  window.CE_ASK = function (q) { C.go("assistant"); setTimeout(function () { send(q); input.focus({ preventScroll: true }); }, 80); };
  C.onView(function (v) { if (v === "assistant") { refreshPlanCard(); refreshWelcome(); } });

  /* ---------- start ---------- */
  setMode();
  restore();
  updateRoute();
  if (!store.length) { showWelcome(); setChips("help"); } else setChips("help");

  /* turn on AI mode when this view can run it */
  (async function () {
    if (!window.claude || typeof window.claude.use !== "function") return;
    var smp = null;
    try { smp = await window.claude.use("sample"); } catch (e) { smp = null; }
    if (!smp) return;
    sample = smp;
    try { var lim = await sample.limits(); useTools = !!(lim && lim.tools); } catch (e) { useTools = false; }
    setMode();
  })();
})();

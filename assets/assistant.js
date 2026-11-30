/* ClearEntry assistant. Answers questions from the rules on this site.
   Inside claude.ai it uses Claude (the "sample" capability) with page tools that read the rulebook.
   Everywhere else it answers from the same rulebook with simple keyword rules, and says so. */
(function () {
  "use strict";
  var A = window.CE_APP;
  if (!A || !document.getElementById("as-log")) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var log = $("#as-log"), input = $("#as-input"), form = $("#as-form"), sendBtn = $("#as-send"), stopBtn = $("#as-stop"), modeEl = $("#as-mode");
  var sample = null, useTools = false, busy = false, ctl = null, aiBlocked = false, turns = [], greeted = false;

  /* ---------- text to HTML: links (https only), bold, bullet lists, paragraphs ---------- */
  function rich(text) {
    var t = esc(text);
    t = t.replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s)]+)\)/g, function (m, label, url) { return '<a href="' + url + '" target="_blank" rel="noopener">' + label + "</a>"; });
    t = t.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    return t.split(/\n{2,}/).map(function (b) {
      var lines = b.split("\n");
      if (lines.every(function (l) { return /^\s*[-*] /.test(l); })) return "<ul>" + lines.map(function (l) { return "<li>" + l.replace(/^\s*[-*] /, "") + "</li>"; }).join("") + "</ul>";
      return "<p>" + lines.join("<br>") + "</p>";
    }).join("");
  }
  function addMsg(role, text, plain) {
    var d = document.createElement("div");
    d.className = "msg " + role;
    var who = document.createElement("strong"); who.className = "who"; who.textContent = role === "user" ? "You" : "Assistant";
    var body = document.createElement("div"); body.className = "body";
    if (plain) body.textContent = text; else body.innerHTML = rich(text);
    d.appendChild(who); d.appendChild(body); log.appendChild(d);
    d.scrollIntoView({ block: "nearest" });
    return body;
  }
  function setBody(body, text) { body.innerHTML = rich(text); }
  function addActions(body, actions) {
    if (!actions || !actions.length) return;
    var p = document.createElement("p"); p.className = "actions";
    actions.forEach(function (a, i) {
      var l = document.createElement("a"); l.href = a.href; l.textContent = a.label; p.appendChild(l);
      if (i < actions.length - 1) p.appendChild(document.createTextNode(" · "));
    });
    body.appendChild(p);
  }

  /* ---------- the route the user has picked ---------- */
  function routeText() {
    var s = A.state();
    return A.originName(s.origin) + " passport to " + A.destName(s.dest) + ", " + (s.purpose === "study" ? "study over 90 days" : "short stay up to 90 days");
  }
  function updateRoute() { $("#as-route").textContent = routeText(); }
  A.onRoute(updateRoute);
  updateRoute();

  function setMode() {
    modeEl.textContent = sample && !aiBlocked
      ? "Ask in your own words. This is an AI assistant. It reads the rules on this site and links the official pages. It can make mistakes, so check the official page before you pay or apply."
      : "AI answers are not available here, so this assistant answers from the rules on this site with simple keyword matching. Ask short questions such as \"How much money for Germany?\"";
    stopBtn.hidden = true;
  }
  setMode();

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
          if (current) setBody(current, "Looking up " + A.destName(dc) + " for a " + A.originName(oc) + " passport...");
          return limitSize(A.summarize(oc, dc, inp.purpose === "short" ? "short" : "study"), 30000);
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
  function instructions(s) {
    var t = "You are the ClearEntry assistant. ClearEntry is a website with visa and entry rules for students and travellers going to the 27 EU countries.\n" +
      "Rules:\n" +
      "- For any question about visas, fees, funds, deadlines, work rights, documents or steps, use the tools first and answer only from what they return. Never answer rule questions from memory.\n" +
      "- If the tools do not answer it, say so and point to the official pages the tools return. Do not guess.\n" +
      "- Keep answers short: usually two to six sentences or a short bullet list. Plain language. No headings.\n" +
      "- Cite sources inline as markdown links, [Publisher](https://...), using only URLs from tool results. Cite the page behind each key figure.\n" +
      "- Use the euro figures the tools give. Do not convert currencies yourself.\n" +
      "- When you give figures or deadlines, say once that the rules were checked on " + A.verified + " and that the user should confirm on the official page before paying or applying.\n" +
      "- You only help with entry, study and travel rules for the EU. For anything else, say you can only help with that here.\n" +
      "- You are not a lawyer. Do not promise a visa outcome.\n" +
      "The user is currently looking at: " + routeText() + ". Use this route when the question does not name another passport or destination.\n" +
      "Passports covered: " + A.originNames().join(", ") + ".\nDestinations covered: " + A.destNames().join(", ") + ".\nToday's date: " + new Date().toISOString().slice(0, 10) + ".";
    if (!useTools) {
      var cur = A.summarize(s.origin, s.dest, s.purpose);
      t += "\nTools are not available in this view, so here are the rules for the current route as JSON. Answer only from them, and tell the user to change the route on the Checker page for other countries.\n" + limitSize(cur, 20000);
    }
    return t;
  }
  var current = null;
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
  }
  async function askAI(q) {
    var s = A.state();
    turns.push({ role: "user", content: q });
    var body = addMsg("bot", "Thinking...", true);
    current = body;
    ctl = new AbortController();
    setBusy(true);
    var opts = { cache: false, modelTier: "quick", signal: ctl.signal, onText: function (u) { setBody(body, u.text); } };
    if (useTools) opts.tools = tools();
    try {
      var res = await sample([{ role: "user", content: instructions(s) }].concat(turns.slice(-12)), opts);
      turns.push({ role: "assistant", content: res.text });
      setBody(body, res.text);
      if (res.truncated) { var n = document.createElement("p"); n.className = "small muted"; n.textContent = "The answer was cut short. Ask for less at a time."; body.appendChild(n); }
    } catch (e) {
      var hard = e && ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed", "tools_unavailable"].indexOf(e.code) > -1;
      if (e && e.code === "cancelled") {
        if (e.text) { setBody(body, e.text); turns.push({ role: "assistant", content: e.text }); } else { turns.pop(); body.parentNode.remove(); }
      } else if (hard) {
        turns.pop(); body.parentNode.remove();
        aiBlocked = true; setMode();
        addMsg("bot", "The AI assistant needs permission to use Claude, and that was not given. Using quick answers from the site's rules instead.", true);
        localAnswer(q);
      } else {
        turns.pop();
        if (e && e.text) { setBody(body, e.text); var m = document.createElement("p"); m.className = "small muted"; m.textContent = errorText(e); body.appendChild(m); }
        else body.textContent = errorText(e);
      }
    } finally {
      current = null; ctl = null; setBusy(false);
    }
  }

  /* ---------- fallback mode: answer from the rulebook with keyword rules ---------- */
  function links(res, ids, n) {
    return (ids || []).slice(0, n || 2).map(function (id) { var s = res.sources[id]; return s ? "[" + s.publisher + "](" + s.url + ")" : ""; }).filter(Boolean).join(", ");
  }
  function pick(list, re) { return list.filter(function (x) { return re.test(x.label || x.topic || x.item || ""); }); }
  function localAnswer(q) {
    var s = A.state();
    var oc = A.findOrigin(q), dc = A.findDest(q);
    var assumed = !oc || !dc;
    oc = oc || s.origin; dc = dc || s.dest;
    var purpose = /\b(short|tourist|tourism|holiday|vacation|visit|visiting|trip|travel|travelling|traveling)\b/i.test(q) ? "short" : /\b(study|studying|student|university|degree|course|masters?|bachelors?)\b/i.test(q) ? "study" : s.purpose;
    var out = { text: "", actions: [] };
    var ql = q.toLowerCase();
    var res;
    if (/\b(compare|cheapest|cheaper|lowest|which country|best country|where should)\b/.test(ql)) {
      var cmp = A.compare(oc);
      var rows = cmp.rows.slice().sort(function (a, b) { return a.fundsPerMonthEUR - b.fundsPerMonthEUR; });
      out.text = "**Study options for " + cmp.passport + " passport holders**, lowest funds first:\n\n" + rows.map(function (r) { return "- " + r.destination + ": funds €" + r.fundsPerMonthEUR.toLocaleString("en-GB") + " a month, work " + r.workWhileStudying + ", after graduating " + r.afterGraduating; }).join("\n") + "\n\nAmounts are the official minimums. Tuition is not included.";
      out.actions.push({ label: "Open the comparison", href: "#compare" });
      return reply(out);
    }
    if (/\b(changes?|changed|news|recent|latest|new rules?|updates?)\b/.test(ql) && !/\bhow do\b/.test(ql)) {
      out.text = "**Recent rule changes**\n\n" + A.changes(6).map(function (c) { return "- " + c.date + " (" + c.where + "): " + c.what + (c.sourceUrl ? " [" + c.sourcePublisher + "](" + c.sourceUrl + ")" : ""); }).join("\n");
      out.actions.push({ label: "See the full list", href: "#changes" });
      return reply(out);
    }
    var gs = A.guides(), gkey = null;
    if (/\betias\b/.test(ql)) gkey = "ETIAS";
    else if (/\b(ees|entry.?exit)\b/.test(ql)) gkey = "Entry/Exit System (EES)";
    else if (/90.?\/?.?180|90 days in|how long can i stay/.test(ql)) gkey = "The 90/180 rule";
    else if (/\b(type c|type d|schengen visa|c visa|d visa)\b/.test(ql)) gkey = "Type C and type D visas";
    else if (/\bscam|fake|agent\b/.test(ql)) gkey = "Scams";
    if (gkey && gs[gkey]) {
      out.text = "**" + gkey + "**\n\n" + gs[gkey];
      out.actions.push({ label: "Read the guides", href: "#guides" });
      return reply(out);
    }
    res = A.summarize(oc, dc, purpose);
    if (!res) { out.text = "I could not find that route. Pick a passport and a destination on the Checker page."; out.actions.push({ label: "Open the Checker", href: "#tool" }); return reply(out); }
    var head = "**" + res.destination + ", " + res.passport + " passport (" + res.purpose + ")**\n\n";
    var body = "", src = [];
    if (/\b(fund|money|cost|costs|afford|bank|cash|how much|fee|fees|price|pay|blocked|euro|budget)\b/.test(ql)) {
      var f = pick(res.keyRules, /fund/i)[0], fig = pick(res.figures, /fund|fee/i);
      if (f) { body += f.text; src = src.concat(f.sources); }
      else if (fig.length) { body += fig.map(function (x) { return x.label + ": " + x.value + (x.detail ? " (" + x.detail + ")" : ""); }).join(". ") + "."; src = src.concat(fig[0].sources); }
      if (res.money.length) body += "\n\nFees and amounts to line up:\n\n" + res.money.map(function (m) { return "- " + m.item + ": " + (typeof m.euro === "number" ? "€" + m.euro.toLocaleString("en-GB") : m.euro); }).join("\n");
    } else if (/\b(work|job|jobs|part.?time|hours|employ|earn)\b/.test(ql) && !/\bafter\b/.test(ql)) {
      var w = pick(res.keyRules, /work/i)[0] || pick(res.figures, /work/i)[0];
      body = w ? (w.text || w.value + " " + w.detail) : "I do not have work rules for this route."; if (w) src = src.concat(w.sources);
    } else if (/\b(after|graduat|post.?study|stay on|job.?search|look for work|finish my)\b/.test(ql)) {
      var g = pick(res.keyRules, /after|graduat/i)[0] || pick(res.figures, /after|graduat/i)[0];
      body = g ? (g.text || g.value + " " + g.detail) : "I do not have post-study rules for this route."; if (g) src = src.concat(g.sources);
    } else if (/\b(document|documents|papers|paperwork|bring|submit|checklist)\b/.test(ql)) {
      body = "Documents to collect:\n\n" + res.documents.map(function (d) { return "- " + d; }).join("\n");
      out.actions.push({ label: "Tick them off on your checklist", href: "#checklist" });
    } else if (/\b(step|steps|how do i|how to|process|procedure|apply|application|timeline|when|deadline|deadlines|order)\b/.test(ql)) {
      body = res.steps.map(function (st, i) { return (i + 1) + ". " + st.title + " (" + st.when + ")"; }).join("\n");
      src = src.concat(res.steps[0] ? res.steps[0].sources : []);
      out.actions.push({ label: "Open your checklist with dates", href: "#checklist" });
    } else if (/\b(insurance|health|medical)\b/.test(ql)) {
      var h = pick(res.keyRules, /insurance|health/i)[0];
      body = h ? h.text : "I do not have a separate insurance rule for this route. See the steps and documents."; if (h) src = src.concat(h.sources);
    } else if (!/\b(visa|permit|entry|enter|requirement|requirements|rule|rules|passport|schengen|travel|trip|stay|residence|need|allowed|can i|apply|study|student)\b/.test(ql) && !(A.findOrigin(q) || A.findDest(q))) {
      out.text = "I can help with entry, study and travel rules for the EU. Try a question like \"How much money do I need for Germany?\" or \"What are the steps for the Netherlands?\"";
      return reply(out);
    } else {
      body = res.answer; src = src.concat(res.answerSources);
      var w2 = res.watchOut[0]; if (w2) { body += "\n\nWatch out: " + w2.text; src = src.concat(w2.sources); }
    }
    var sl = links(res, src, 2);
    out.text = head + body + (sl ? "\n\nSources: " + sl : "") + "\n\nRules checked " + res.rulesChecked + ". Check the official page before you apply." + (assumed ? "\n\nI used the route you picked above. Name another passport or country to change it." : "");
    if (!out.actions.length) out.actions.push({ label: "Open your checklist", href: "#checklist" });
    reply(out);
  }
  function reply(out) {
    var body = addMsg("bot", out.text);
    addActions(body, out.actions);
  }

  /* ---------- the form ---------- */
  function send(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    addMsg("user", q, true);
    input.value = "";
    if (sample && !aiBlocked) askAI(q); else localAnswer(q);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  stopBtn.addEventListener("click", function () { if (ctl) ctl.abort(); });
  $("#as-clear").addEventListener("click", function () { if (ctl) ctl.abort(); turns = []; log.innerHTML = ""; greet(); });
  $all("[data-q]").forEach(function (b) { b.addEventListener("click", function () { send(b.getAttribute("data-q")); }); });

  function greet() {
    addMsg("bot", "Hello. Ask about visas, funds, work rights, documents or deadlines. I use the route above unless you name another passport or country.", true);
  }
  greet();

  /* ---------- turn on AI mode when this view can run it ---------- */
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

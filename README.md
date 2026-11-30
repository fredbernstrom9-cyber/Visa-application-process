# ClearEntry: EU study & travel entry checker

Business Organisation group project. Pick a **passport**, an **EU destination** and a **purpose** (study > 90 days or short stay ≤ 90 days) to get a free answer and a dated step-by-step plan with the documents, official fees, work rights and deadlines (priced in the prototype at €29 per route). Every fact carries a numbered citation, and each result ends with its own source list plus the embassy pages for that passport and destination.

The site is a set of pages, switched by the address hash:

| Page | What it contains |
|---|---|
| **Home** (`#home`) | The product page: promise, route picker, an example plan built from the real rulebook, how it works, what is in the plan, price, questions |
| **Check your route** (`#tool`) | Pick a passport, destination and purpose. The free result has the answer, the first three steps, money, key rules, and a **Sources** section with the embassy pages, your own government, every cited source and more official pages for the destination |
| **My plan** (`#checklist`) | The paid product. A dashboard (progress ring, days to the start, next deadline, fees left), an "up next" card, and four phases of dated step cards with status (to do, in progress, done, overdue, due soon, open now), your own dates, notes and calendar links. Tabs for **Documents** (to do / in progress / ready, with notes), **Costs** (official fees, funds to show, your own costs, paid ticks, totals), **Calendar** (month view and agenda) and **Share and save** (.ics with reminders, print or save as PDF, printable file, copy as text, backup and restore, reset). Several plans can be kept at once |
| **Pricing** (`#pricing`) | One plan at €29 per route (passport, destination and purpose), free check versus plan, questions. The prototype takes no payment and leaves the plan open |
| **AI Assistant** (`#assistant`) | A chat page with the route picker, a plan card, popular questions, source chips under every answer, follow-up questions, a copy button, a kept chat history and "Ask AI" on each plan step. It knows your plan (next step, overdue steps, documents, fees left). Inside claude.ai it answers with Claude (the `sample` capability) using page tools that read the rules, your plan and the library of official pages. Everywhere else it answers from the same rulebook with an intent-based engine and a status label says "Offline mode" |
| **Compare** (`#compare`) | Study options in all eight full-guide countries for the chosen passport, with a funds chart |
| **Destinations** (`#destinations`) | All 27 EU countries; select one to open its plan |
| **Passports** (`#passports`) | All 43 passports by region; select one to open the checker |
| **Guides** (`#guides`) | Short explainers: 90/180 rule, type C and D visas, EES, ETIAS, proof of funds, scams |
| **What changed** (`#changes`) | Dated log of 21 rule changes (May 2025 to Nov 2026) |
| **Sources** (`#sources`) | How the rules were checked, corrections, the full APA 7 reference list with browse-by and search, disclaimer |

## Coverage

- **43 passports**
  - Most requested: India, China, United States, Canada.
  - Gulf states: UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman.
  - Africa: Algeria, Cameroon, Egypt, Ghana, Kenya, Morocco, Nigeria, Senegal, South Africa, Tunisia.
  - Asia: Bangladesh, Indonesia, Iran, Japan, Malaysia, Nepal, Pakistan, Philippines, South Korea, Sri Lanka, Vietnam.
  - Europe & Central Asia: Kazakhstan, Russia, Türkiye, Ukraine, United Kingdom, Uzbekistan.
  - Americas & Oceania: Argentina, Australia, Brazil, Chile, Colombia, Mexico.
- **27 EU destinations.** Full guides for France, Germany, Netherlands, Spain, Italy, Ireland, Poland and Sweden; basic guides for the other 19, each linked to that country's official study-permit page. Schengen short-stay rules (visa or visa-free, EES, ETIAS status, 90/180) apply to all.
- **Sources:** 512 sources, 507 of them official: EU law and portals, each destination's immigration authority, study portal and ministries, the embassy and consulate pages, the foreign ministry of each passport country, and the Hague Apostille pages. Every destination has a list of more official pages (6 to 21 each, the first eight shown) in its result, and each passport has a list of pages for getting documents ready in its own country (apostille and police certificate). The Sources page lets you browse all of them by destination, EU-wide pages or documents, and search.
- **No tuition estimates.** Tuition is set by each institution, so the checker shows only official government fees.
- **Rules checked:** first on 24 September 2026, with the key figures (funds, ETIAS and EES status, the EU visa-exempt list, exchange rates) checked again on 30 November 2026. Key figures carry a confidence label: *Official source*, *2+ sources* or *Verify*.
- **Exchange rates:** Polish zloty and Swedish krona amounts use the ECB reference rates of 27 November 2026 (`FX` in `assets/data.js`).
- **Design:** a white product design with system fonts, one brand blue, soft cards and a single dark call-to-action band. No dark mode and no web fonts.
- **Pricing is a design choice for the business plan.** The €29 price, the "per route" scope and the "updates until your start date" promise are assumptions the group must confirm. No payment is taken and no card details are collected anywhere on the site.

## Run it

It is a static site with no build step and no dependencies.

```bash
# any static server works, for example:
npx serve .
# then open http://localhost:3000
```

Opening `index.html` directly in a browser also works.

### Publish on GitHub Pages

1. Merge this branch into `main`.
2. In the repository go to **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**.
3. The site appears at `https://<your-user>.github.io/<repo>/`.

## Update a rule

All rules live in [`assets/data.js`](assets/data.js):

1. Edit the figure in `DEST.<CODE>` (e.g. `DEST.FRA.funds`), and set `conf` to `official`, `multi` or `check`.
2. Point its `src` at one or more ids in `SOURCES` (add a new entry there if needed: type, publisher, date, title, URL). The checker numbers citations automatically.
3. Add a line to `CHANGES` with the date and the source id.
4. Update `VERIFIED` and, for Polish and Swedish figures, `FX` at the top of the file.

Embassy pages are in [`assets/embassies.js`](assets/embassies.js), keyed by passport code and then destination code. The more official pages for each destination are in `MORE` in `assets/data.js` (ids into `SOURCES`).

## Files

```
index.html                 all pages
assets/style.css           the stylesheet: tokens, layout, components, plan app, print rules
assets/data.js             the rulebook: passports, destinations, change log, sources
assets/embassies.js        embassy and consulate pages per passport and destination (shown in each result)
assets/assistant.js        the AI Assistant page: Claude mode (claude.ai) and the offline engine
assets/app.js              checker logic, citations, comparison chart, routing, shared API for the other scripts (CE_CORE)
assets/plan.js             the plan page: timeline, statuses, documents, costs, calendar, export, backup
assets/site.js             home page example plan, mobile menu, page titles
docs/PESTEL.md             completed and revised PESTEL for the report (not shown on the site)
docs/AI_USE_STATEMENT.md   AI disclosure for the report (not shown on the website)
```

## Before you submit

- Complete the group section of `docs/AI_USE_STATEMENT.md` and put it in the report. The website itself has no AI statement.
- Open every item labelled **Verify** on its official site.
- The government websites could not be opened directly from the AI's research environment, so facts were checked through searches restricted to official domains. Spot-check the embassy links for your own group's passports.
- The Economic row of `docs/PESTEL.md` still has two unsourced figures from the first draft (0.9% growth, 3% inflation). Add a source or remove them.

## Disclaimer

General information, not legal advice. Always confirm with the official source before you apply.

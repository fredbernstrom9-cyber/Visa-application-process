# ClearEntry: EU study & travel entry checker

Business Organisation group project. Pick a **passport**, an **EU destination** and a **purpose** (study > 90 days or short stay ≤ 90 days) to get a step-by-step checklist with the documents, official fees, work rights and deadlines. Every fact carries a numbered citation, and each result ends with its own source list plus the embassy pages for that passport and destination.

The site is a set of pages, switched by the address hash:

| Page | What it contains |
|---|---|
| **Checker** (`#tool`) | Pick a passport, destination and purpose. The result has the answer, a preview of the steps, money, key rules, and a **Sources** section with the embassy pages, your own government, every cited source and more official pages for the destination |
| **Checklist** (`#checklist`) | The step-by-step checklist for the chosen route, with its own passport, destination and purpose controls. Tick steps and documents; add a start date to get a date window for each step with a set timing; set your own date and a note per step; add a step or all steps to a calendar (Google Calendar, Outlook.com or an .ics file with reminders); filter to do / done; see days to the start and the next deadline; copy the checklist as text |
| **Assistant** (`#assistant`) | Ask questions in plain words. Inside claude.ai it uses Claude with page tools that read the rulebook and cite official pages (the `sample` capability). Everywhere else it answers from the same rulebook with simple keyword matching and says so |
| **Compare** (`#compare`) | Study options in all eight full-guide countries for the chosen passport, with a funds chart |
| **Destinations** (`#destinations`) | All 27 EU countries; select one to open its checklist |
| **Passports** (`#passports`) | All 43 passports by region; select one to open the checker |
| **Guides** (`#guides`) | Short explainers: 90/180 rule, type C and D visas, EES, ETIAS, proof of funds, scams |
| **What changed** (`#changes`) | Dated log of 19 rule changes (May 2025 to Aug 2026) |
| **Sources** (`#sources`) | How the rules were checked, corrections, the full APA 7 reference list, disclaimer |

## Coverage

- **43 passports**
  - Most requested: India, China, United States, Canada.
  - Gulf states: UAE, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman.
  - Africa: Algeria, Cameroon, Egypt, Ghana, Kenya, Morocco, Nigeria, Senegal, South Africa, Tunisia.
  - Asia: Bangladesh, Indonesia, Iran, Japan, Malaysia, Nepal, Pakistan, Philippines, South Korea, Sri Lanka, Vietnam.
  - Europe & Central Asia: Kazakhstan, Russia, Türkiye, Ukraine, United Kingdom, Uzbekistan.
  - Americas & Oceania: Argentina, Australia, Brazil, Chile, Colombia, Mexico.
- **27 EU destinations.** Full guides for France, Germany, Netherlands, Spain, Italy, Ireland, Poland and Sweden; basic guides for the other 19, each linked to that country's official study-permit page. Schengen short-stay rules (visa or visa-free, EES, ETIAS status, 90/180) apply to all.
- **Sources:** 355 sources, 350 of them official: EU law and portals, each destination's immigration authority, study portal and ministries, the embassy and consulate pages, and the foreign ministry of each passport country. Every destination also has a list of more official pages (about 8 to 14 each) shown in the result.
- **No tuition estimates.** Tuition is set by each institution, so the checker shows only official government fees.
- **Rules checked:** first on 24 September 2026, with the key figures (funds, ETIAS and EES status, the EU visa-exempt list, exchange rates) checked again on 30 November 2026. Key figures carry a confidence label: *Official source*, *2+ sources* or *Verify*.
- **Exchange rates:** Polish zloty and Swedish krona amounts use the ECB reference rates of 27 November 2026 (`FX` in `assets/data.js`).
- **Design:** plain white page, system fonts and a single blue, with no dark mode, web fonts or decorative effects.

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
assets/style.css           plain white stylesheet: colours, layout, components
assets/data.js             the rulebook: passports, destinations, change log, sources
assets/embassies.js        embassy and consulate pages per passport and destination (shown in each result)
assets/assistant.js        the Assistant page: AI mode (claude.ai) and keyword fallback
assets/app.js              checker logic, citations, comparison chart, routing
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

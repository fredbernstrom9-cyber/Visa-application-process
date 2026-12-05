/*
 * ClearEntry rulebook (rules checked 24 September 2026)
 * ------------------------------------------------------------------
 * Every rule the checker shows lives here and cites its sources by id (see SOURCES at the bottom).
 *   conf: "official" = confirmed on an official government or EU source
 *         "multi"    = confirmed by two or more independent sources
 *         "check"    = one source only, or sources disagree: verify before acting
 *   src:  ids from SOURCES, rendered as numbered citations [1], [2] ... under each result.
 * Embassy links per passport country live in assets/embassies.js.
 * When a rule changes: edit it, update its src, add a CHANGES entry and bump VERIFIED.
 */
window.CE_DATA = (function () {
  "use strict";

  var VERIFIED = "2026-11-30";

  // Approximate rates used only to show SEK / PLN amounts in euros.
  var FX = { SEK: 11.208, PLN: 4.4678, asOf: "27 November 2026 (ECB reference rates)" };

  /* ----------------------------------------------------------------
   * PASSPORTS. Codes are ICAO 3-letter codes (as in a passport's machine-readable zone).
   *   schengenVisa  needs a Schengen short-stay visa      [etias-who, reg-visa-list]
   *   irelandVisa   needs an Irish visa                    [ie-visa-list]
   *   eef           uses Campus France "Études en France"  [fr-cf-eef]
   *   aps           Germany requires an APS certificate    [de-aps-*]
   *   de41          may enter Germany visa-free and apply for a study permit there [de-uk-41, de-bamf-entry]
   *   mvvExempt     exempt from the Dutch MVV entry visa   [nl-ind-mvv]
   * ---------------------------------------------------------------- */
  function O(code, name, adj, group, f) {
    var o = { code: code, name: name, adj: adj, group: group,
      schengenVisa: true, irelandVisa: true, eef: false, aps: null, de41: false, mvvExempt: false, cta: false,
      irlOffice: null, gov: null, advice: null, notes: [] };
    for (var k in f) o[k] = f[k];
    return o;
  }

  var ORIGINS = [
    // Most requested
    O("IND", "India", "Indian", "Most requested", { eef: true, aps: "IND", irlOffice: "New Delhi",
      gov: ["Ministry of External Affairs: Indian embassies and consulates", "https://eoi.gov.in/"],
      notes: [
        { scope: "short", text: "Visa \"cascade\": after two Schengen visas used lawfully in the last 3 years, Indian residents can get a 2-year multiple-entry visa, then up to 5 years.", src: ["eeas-india"] }
      ] }),
    O("CHN", "China", "Chinese", "Most requested", { eef: true, aps: "CHN", irlOffice: "Beijing",
      gov: ["Ministry of Foreign Affairs of China: overseas missions", "https://www.fmprc.gov.cn/eng/zwjg/"] }),
    O("USA", "United States", "US", "Most requested", { schengenVisa: false, irelandVisa: false, eef: true, de41: true, mvvExempt: true, advice: "us",
      gov: ["U.S. Department of State: country information", "https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html"] }),
    O("CAN", "Canada", "Canadian", "Most requested", { schengenVisa: false, irelandVisa: false, eef: true, de41: true, mvvExempt: true, advice: "ca",
      gov: ["Government of Canada: travel advice and advisories", "https://travel.gc.ca/travelling/advisories"] }),

    // Gulf states
    O("ARE", "United Arab Emirates", "Emirati", "Gulf states", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["UAE Ministry of Foreign Affairs: UAE missions abroad", "https://www.mofa.gov.ae/en/missions/uae-missions-abroad"] }),
    O("SAU", "Saudi Arabia", "Saudi", "Gulf states", { eef: true, irlOffice: "Ankara or Abu Dhabi (see the Visa Offices page)",
      gov: ["Saudi Ministry of Foreign Affairs", "https://www.mofa.gov.sa/sites/mofaen/pages/default.aspx"],
      notes: [{ scope: "short", text: "Since April 2024, first-time applicants who live in and apply from Saudi Arabia can be given a 5-year multiple-entry Schengen visa, at the consulate's discretion.", src: ["ec-gcc-2024", "ey-gcc"] }] }),
    O("QAT", "Qatar", "Qatari", "Gulf states", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Qatar Ministry of Foreign Affairs: embassy services", "https://mofa.gov.qa/en/consular-services/consular-services/embassy-services"],
      notes: [{ scope: "short", text: "The EU proposed visa-free travel for Qatari citizens in 2022, but it is not in force. Do not assume visa-free access.", src: ["ec-qatar-kuwait"] }] }),
    O("KWT", "Kuwait", "Kuwaiti", "Gulf states", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Kuwait Ministry of Foreign Affairs: Kuwaiti missions abroad", "https://www.mofa.gov.kw/en/kuwaiti-diplomatic-missions-abroad/"],
      notes: [
        { scope: "short", text: "Kuwait has its own Schengen visa cascade (longer multiple-entry visas after good travel history).", src: ["ec-legal-docs"] },
        { scope: "short", text: "The EU proposed visa-free travel for Kuwaiti citizens in 2022, but it is not in force.", src: ["ec-qatar-kuwait"] }
      ] }),
    O("BHR", "Bahrain", "Bahraini", "Gulf states", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Bahrain Ministry of Foreign Affairs", "https://www.mofa.gov.bh/"],
      notes: [{ scope: "short", text: "Since April 2024, first-time applicants who live in and apply from Bahrain can be given a 5-year multiple-entry Schengen visa, at the consulate's discretion.", src: ["ec-gcc-2024", "ey-gcc"] }] }),
    O("OMN", "Oman", "Omani", "Gulf states", { irlOffice: "Abu Dhabi",
      gov: ["Oman Ministry of Foreign Affairs: embassies and consulates abroad", "https://www.fm.gov.om/en/ministry/embassies/embassies-and-consulates-abroad/"],
      notes: [{ scope: "short", text: "Since April 2024, first-time applicants who live in and apply from Oman can be given a 5-year multiple-entry Schengen visa, at the consulate's discretion.", src: ["ec-gcc-2024", "ey-gcc"] }] }),

    // Africa
    O("DZA", "Algeria", "Algerian", "Africa", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Algeria Ministry of Foreign Affairs: Algerian representations abroad", "https://www.mfa.gov.dz/embassys-locations-list"],
      notes: [{ scope: "short", text: "In 2025, about 31% of Schengen short-stay applications in Algeria were refused, against a 14.6% global average.", src: ["ec-stats-2025"] }] }),
    O("CMR", "Cameroon", "Cameroonian", "Africa", { eef: true,
      gov: ["Cameroon Ministry of External Relations (MINREX)", "https://diplocam.cm/index.php/en/"] }),
    O("EGY", "Egypt", "Egyptian", "Africa", { eef: true,
      gov: ["Egypt Ministry of Foreign Affairs: consular services", "https://cs.mfa.gov.eg/en"] }),
    O("GHA", "Ghana", "Ghanaian", "Africa", { eef: true, irlOffice: "Abuja",
      gov: ["Ghana Ministry of Foreign Affairs", "https://mfa.gov.gh/"],
      notes: [{ scope: "short", text: "In 2025, about 46.5% of Schengen short-stay applications in Ghana were refused, against a 14.6% global average.", src: ["ec-stats-2025"] }] }),
    O("KEN", "Kenya", "Kenyan", "Africa", { eef: true,
      gov: ["Kenya Ministry of Foreign and Diaspora Affairs", "https://www.mfa.go.ke/"] }),
    O("MAR", "Morocco", "Moroccan", "Africa", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Morocco Ministry of Foreign Affairs: directory of missions", "https://diplomatie.ma/en/directory"] }),
    O("NGA", "Nigeria", "Nigerian", "Africa", { eef: true, irlOffice: "Abuja",
      gov: ["Nigeria Ministry of Foreign Affairs: diplomatic missions", "https://www.foreignaffairs.gov.ng/diplomatic-missions/"],
      notes: [{ scope: "short", text: "In 2025, close to 48% of Schengen short-stay applications in Nigeria were refused, against a 14.6% global average.", src: ["ec-stats-2025"] }] }),
    O("SEN", "Senegal", "Senegalese", "Africa", { eef: true, irlOffice: "Abuja",
      gov: ["Senegal Ministry of Foreign Affairs: embassies and consulates", "https://www.diplomatie.gouv.sn/services/les-consulats-du-senegal"],
      notes: [{ scope: "short", text: "In 2025, about 51.9% of Schengen short-stay applications in Senegal were refused, against a 14.6% global average.", src: ["ec-stats-2025"] }] }),
    O("ZAF", "South Africa", "South African", "Africa", { eef: true, irlOffice: "Dublin (South Africa desk)",
      gov: ["DIRCO: South African representation abroad", "https://dirco.gov.za/south-african-representation-abroad/"],
      notes: [{ scope: "all", dest: "IRL", text: "Ireland has required visas from South African citizens since 10 July 2024.", src: ["ie-za"] }] }),
    O("TUN", "Tunisia", "Tunisian", "Africa", { eef: true, irlOffice: "Abu Dhabi",
      gov: ["Tunisia Ministry of Foreign Affairs", "https://www.diplomatie.gov.tn"] }),

    // Asia
    O("BGD", "Bangladesh", "Bangladeshi", "Asia", { eef: true, irlOffice: "New Delhi",
      gov: ["Bangladesh Ministry of Foreign Affairs: missions abroad", "https://mofa.gov.bd/site/view/service_box_items/BANGLADESH%20MISSIONS%20ABROAD"],
      notes: [{ scope: "study", dest: "DEU", text: "The German Embassy in Dhaka reports very long waiting times for student visa appointments because of demand. Read its student visa FAQ before planning an intake.", src: ["de-dhaka-faq"] }] }),
    O("IDN", "Indonesia", "Indonesian", "Asia", { eef: true,
      gov: ["Indonesia Ministry of Foreign Affairs: Indonesian missions", "https://kemlu.go.id/perwakilan"],
      notes: [{ scope: "short", text: "Since July 2025, Indonesian residents can be given a 5-year multiple-entry Schengen visa after one visa used lawfully in the previous 3 years.", src: ["eeas-indonesia"] }] }),
    O("IRN", "Iran", "Iranian", "Asia", { eef: true,
      gov: ["Iran Ministry of Foreign Affairs: embassies and consulates", "https://en.mfa.gov.ir/portal/viewpage/15154"],
      notes: [{ scope: "all", text: "Some European embassies in Tehran have reduced or moved their visa services in 2026 (Italy's visa applications, for example, are being taken at other Italian embassies). Check the embassy site before booking.", src: ["it-iran-2026"] }] }),
    O("JPN", "Japan", "Japanese", "Asia", { schengenVisa: false, irelandVisa: false, eef: true, de41: true, mvvExempt: true,
      gov: ["Ministry of Foreign Affairs of Japan", "https://www.mofa.go.jp/"] }),
    O("MYS", "Malaysia", "Malaysian", "Asia", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["Ministry of Foreign Affairs Malaysia", "https://www.kln.gov.my/"] }),
    O("NPL", "Nepal", "Nepali", "Asia", { eef: true, irlOffice: "New Delhi",
      gov: ["Nepal Ministry of Foreign Affairs", "https://mofa.gov.np/pages/introduction-10/"] }),
    O("PAK", "Pakistan", "Pakistani", "Asia", { eef: true,
      gov: ["Pakistan Ministry of Foreign Affairs: overseas missions", "https://www.mofa.gov.pk/overseas-missions"] }),
    O("PHL", "Philippines", "Filipino", "Asia", {
      gov: ["Philippine Department of Foreign Affairs: embassies and consulates", "https://dfa.gov.ph/index.php/2013-03-21-05-48-17"] }),
    O("KOR", "South Korea", "South Korean", "Asia", { schengenVisa: false, irelandVisa: false, eef: true, de41: true, mvvExempt: true,
      gov: ["Ministry of Foreign Affairs of Korea", "https://www.mofa.go.kr/eng/index.do"] }),
    O("LKA", "Sri Lanka", "Sri Lankan", "Asia", { irlOffice: "New Delhi",
      gov: ["Sri Lanka Ministry of Foreign Affairs: missions abroad", "https://mfa.gov.lk/en/sri-lanka-missions/"] }),
    O("VNM", "Vietnam", "Vietnamese", "Asia", { eef: true, aps: "VNM",
      gov: ["Vietnam Ministry of Foreign Affairs: overseas missions", "https://mofa.gov.vn/web/ministry-of-foreign-affairs/overseas-missions"] }),

    // Europe & Central Asia
    O("KAZ", "Kazakhstan", "Kazakh", "Europe & Central Asia", { irlOffice: "Moscow",
      gov: ["Kazakhstan Ministry of Foreign Affairs", "http://mfa.gov.kz/en/"] }),
    O("RUS", "Russia", "Russian", "Europe & Central Asia", { eef: true, irlOffice: "Moscow",
      gov: ["Russian Ministry of Foreign Affairs", "https://www.mid.ru/en/"],
      notes: [{ scope: "short", text: "Since November 2025, Schengen consulates generally issue Russian citizens single-entry visas only, with a few exceptions.", src: ["ec-russia"] }] }),
    O("TUR", "Türkiye", "Turkish", "Europe & Central Asia", { eef: true, irlOffice: "Ankara",
      gov: ["Türkiye Ministry of Foreign Affairs: Turkish representations", "https://www.mfa.gov.tr/turkish-representations.en.mfa"],
      notes: [{ scope: "short", text: "Since July 2025, Turkish residents can move up from 1-year to 3-year and 5-year multiple-entry Schengen visas after good travel history.", src: ["ec-turkiye"] }] }),
    O("UKR", "Ukraine", "Ukrainian", "Europe & Central Asia", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["Ministry of Foreign Affairs of Ukraine: diplomatic missions", "https://mfa.gov.ua/en/diplomatic-missions"],
      notes: [
        { scope: "short", text: "Visa-free Schengen travel requires a biometric passport.", src: ["etias-who"] },
        { scope: "all", dest: "IRL", text: "Ireland has waived its visa requirement for Ukrainian citizens (stays up to 90 days) as an emergency measure.", src: ["ie-ukr"] },
        { scope: "all", text: "Several embassies in Kyiv offer limited visa services; the German embassy's visa section, for example, is not open to the public. Check before you plan.", src: ["de-kyiv"] }
      ] }),
    O("GBR", "United Kingdom", "British", "Europe & Central Asia", { schengenVisa: false, irelandVisa: false, cta: true, eef: true, de41: true, mvvExempt: true, advice: "uk",
      gov: ["GOV.UK: foreign travel advice", "https://www.gov.uk/foreign-travel-advice"],
      notes: [{ scope: "study", text: "Since Brexit, British citizens need a national visa or residence permit to study in every EU country except Ireland.", src: ["uk-travel-eu"] }] }),
    O("UZB", "Uzbekistan", "Uzbek", "Europe & Central Asia", { irlOffice: "Moscow",
      gov: ["Uzbekistan Ministry of Foreign Affairs: embassies abroad", "https://gov.uz/en/mfa/sections/o-zbekiston-respublikasining-xorijdagi-diplomatik-vakolatxonalari-va-konsullik-muassasalari"] }),

    // Americas & Oceania
    O("ARG", "Argentina", "Argentine", "Americas & Oceania", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["Argentina Foreign Ministry: embassies and consulates", "https://www.cancilleria.gob.ar/es/representaciones"] }),
    O("AUS", "Australia", "Australian", "Americas & Oceania", { schengenVisa: false, irelandVisa: false, de41: true, mvvExempt: true, advice: "au",
      gov: ["Smartraveller (Australian Government): Europe", "https://www.smartraveller.gov.au/destinations/Europe"] }),
    O("BRA", "Brazil", "Brazilian", "Americas & Oceania", { schengenVisa: false, irelandVisa: false, eef: true, de41: true,
      gov: ["Brazil Foreign Ministry: consular offices", "https://www.gov.br/mre/pt-br/assuntos/portal-consular/reparticoes-consulares-do-brasil"] }),
    O("CHL", "Chile", "Chilean", "Americas & Oceania", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["Chile Foreign Ministry: Chile abroad", "https://www.minrel.gob.cl/embajadas-y-consulados"] }),
    O("COL", "Colombia", "Colombian", "Americas & Oceania", { schengenVisa: false, eef: true,
      gov: ["Colombia Foreign Ministry: embassies and consulates", "https://www.cancilleria.gov.co/en/node/20645"] }),
    O("MEX", "Mexico", "Mexican", "Americas & Oceania", { schengenVisa: false, irelandVisa: false, eef: true,
      gov: ["Mexico Foreign Ministry: embassies of Mexico", "https://directorio.sre.gob.mx/index.php/embajadas-de-mexico-en-el-exterior"] })
  ];

  var APS = {
    IND: { label: "APS India (Academic Evaluation Centre)", url: "https://aps-india.de/faqs/", src: "de-aps-india" },
    CHN: { label: "APS China", url: "https://www.aps.org.cn/", src: "de-aps-china" },
    VNM: { label: "APS Vietnam (German Embassy Hanoi)", url: "https://vietnam.diplo.de/vn-de/willkommen/aktuelles/aps/1236800", src: "de-aps-vietnam" }
  };

  /* Your own country's embassy in the destination (verified pairs only). */
  var ORIGIN_EMB = {
    IND: { FRA: ["Embassy of India, Paris", "https://www.eoiparis.gov.in/"], DEU: ["Embassy of India, Berlin", "https://indianembassyberlin.gov.in/"] }
  };

  /* Official travel advice by your own government, per destination (URL patterns verified on each site). */
  var ADVICE = {
    us: function (d) { return d.us ? "https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/" + d.us + ".html" : null; },
    uk: function (d) { return "https://www.gov.uk/foreign-travel-advice/" + d.slug + "/entry-requirements"; },
    ca: function (d) { return "https://travel.gc.ca/destinations/" + (d.ca || d.slug); },
    au: function (d) { return d.slug === "czech-republic" ? null : "https://www.smartraveller.gov.au/destinations/europe/" + d.slug; }
  };
  var ADVICE_LABEL = { us: "U.S. State Department: {d} country information", uk: "GOV.UK: {d} entry requirements", ca: "Travel.gc.ca: travel advice for {d}", au: "Smartraveller: {d}" };

  /* ----------------------------------------------------------------
   * FULL GUIDES: eight destinations (study > 90 days). Text may be a function of the passport `o`.
   * ---------------------------------------------------------------- */
  var DEST = {};

  DEST.FRA = {
    code: "FRA", name: "France", slug: "france", us: "France", schengen: true, full: true,
    permit: "VLS-TS \"étudiant\" (long-stay visa that works as a residence permit)",
    visaBefore: function () { return true; },
    headline: function () { return "Get a long-stay student visa (VLS-TS) before you travel, then validate it online within 3 months."; },
    headSrc: ["fr-sp-f2231", "fr-fv-student"],
    fundsEURmonth: 877.5, fundsYearEUR: 10530,
    funds: { short: "€877.50/month", text: "€877.50 a month (€10,530 a year)", note: "For applications from 1 August 2026 (was €615). Set at 47% of the gross minimum wage, so it rises with the minimum wage.", conf: "official", src: ["fr-decree-2026-526", "fr-cf-funds-2026"] },
    fees: [
      { label: "Long-stay student visa", eur: 50, conf: "official", src: ["fr-fv-fees"] },
      { label: "VLS-TS validation (online, after arrival)", eur: 150, note: "Since 1 May 2026 (was €75)", conf: "official", src: ["fr-sp-r52684", "fr-sp-a18881"] },
      { label: "Campus France / Études en France fee", eur: null, note: "Set per country", conf: "official", src: ["fr-cf-eef-proc"], when: function (o) { return o.eef; } },
      { label: "CVEC student life contribution (2026/27)", eur: 105, conf: "official", src: ["fr-cvec"] }
    ],
    work: { short: "964 h/year", text: "Up to 964 hours a year (60% of full-time), with no separate permit.", conf: "official", src: ["fr-sp-f2713"] },
    post: { short: "12 months", text: "Graduates of eligible diplomas (such as a master's) can get a 12-month residence card to look for work or start a business.", conf: "official", src: ["fr-sp-f17319"] },
    processing: { text: "Apply at least 3 months before departure. The Études en France stage adds several weeks, so start 6–9 months ahead.", src: ["fr-cf-eef-proc"] },
    insurance: { text: "Register with French social security after arrival (free basic cover for students).", src: ["fr-sp-f2231"] },
    steps: [
      { when: "6–9 months before", title: function (o) { return o.eef ? "Apply through Études en France (Campus France)" : "Apply to your programme"; },
        body: function (o) { return o.eef
          ? o.name + " is on Campus France's list of Études en France countries. You apply to most programmes through the platform, pay the fee for your country and usually have an interview. Once admitted, you complete the pre-consular step on the same platform."
          : o.name + " is not on Campus France's Études en France list, so you apply directly to the institution (or through the preliminary admission request for a first-year bachelor's) and go straight to the visa once admitted. Confirm with Campus France, as its country list changes."; },
        src: function (o) { return o.eef ? ["fr-cf-eef", "fr-cf-eef-proc"] : ["fr-cf-eef", "fr-cf-noneef"]; } },
      { when: "3 months before, at the latest", title: "Apply for the long-stay student visa",
        body: "Create the application on France-Visas and book an appointment at the visa centre for your area to give fingerprints and a photo. Bring the admission letter, proof of funds (€877.50 a month) and proof of accommodation.",
        src: ["fr-fv-student", "fr-decree-2026-526"] },
      { when: "Within 3 months of arrival", title: "Validate your visa online",
        body: "The VLS-TS only works as a residence permit once you validate it on the ANEF website and pay the tax online (€150 for students since 1 May 2026). Without it you must apply for a new visa.",
        src: ["fr-sp-r52684", "fr-cf-validate"] },
      { when: "Before enrolling", title: "Pay the CVEC and register for health cover",
        body: "Pay the student life contribution (CVEC, €105 for 2026/27) before you enrol, then register with French social security.",
        src: ["fr-cvec", "fr-sp-f2231"] },
      { when: "2–4 months before the visa expires", title: "Renew online",
        body: "Apply on ANEF for a multi-year student residence card before your VLS-TS expires. At renewal you must meet the funds threshold in force at that time.",
        src: ["fr-sp-f2231", "fr-cf-funds-2026"] }
    ],
    docs: [
      { label: "Passport valid for your whole stay, plus copies" },
      { label: "Admission letter from the French institution" },
      { label: "Études en France / Campus France confirmation", when: function (o) { return o.eef; } },
      { label: "Proof of funds: €877.50 a month (bank statements, scholarship or sponsor letter)" },
      { label: "Proof of accommodation for the first months" },
      { label: "Passport photos" },
      { label: "France-Visas application receipt" }
    ],
    docsSrc: ["fr-fv-student", "fr-sp-f2231"],
    watch: [
      { text: "The funds threshold rose from €615 to €877.50 a month on 1 August 2026. Older guides and some agents still quote €615.", src: ["fr-decree-2026-526", "fr-cf-funds-2026"] },
      { text: "The VLS-TS validation fee for students rose to €150 on 1 May 2026.", src: ["fr-sp-a18881"] }
    ],
    links: [
      { label: "France-Visas: check your visa need", url: "https://france-visas.gouv.fr/en/assistant-visa" },
      { label: "France-Visas: student visa", url: "https://france-visas.gouv.fr/en/etudiant" },
      { label: "Campus France: Études en France procedure", url: "https://www.campusfrance.org/en/application-etudes-en-france-procedure" },
      { label: "ANEF: validate or renew your permit", url: "https://administration-etrangers-en-france.interieur.gouv.fr" },
      { label: "CVEC payment", url: "https://cvec.etudiant.gouv.fr/" }
    ],
    portal: [
      { label: "France-Visas (official visa portal for all countries)", url: "https://france-visas.gouv.fr/en/" },
      { label: "Campus France offices around the world", url: "https://www.campusfrance.org/en/Campus-France-offices-world" }
    ]
  };

  DEST.DEU = {
    code: "DEU", name: "Germany", slug: "germany", us: "Germany", schengen: true, full: true,
    permit: "National (D) visa for study, then a residence permit under §16b Residence Act",
    visaBefore: function (o) { return !o.de41; },
    headline: function (o) { return o.de41
      ? "You may enter visa-free and apply for your student residence permit in Germany within 90 days, or get a visa first."
      : "Get a national (D) study visa before you travel, then a residence permit from the local foreigners office."; },
    headSrc: function (o) { return o.de41 ? ["de-uk-41", "de-bamf-entry"] : ["de-ffo-visa", "de-csp-study"]; },
    fundsEURmonth: 992, fundsYearEUR: 11904,
    funds: { short: "€992/month", text: "€992 a month (€11,904 a year), usually in a blocked account", note: "A recognised scholarship or a formal obligation letter (Verpflichtungserklärung) can replace the blocked account.", conf: "official", src: ["de-ffo-sperrkonto", "de-daad-costs"] },
    fees: [
      { label: "National (D) visa", eur: 75, conf: "official", src: ["de-ffo-visa"], when: function (o) { return !o.de41; } },
      { label: "Residence permit (foreigners office)", eur: 100, conf: "official", src: ["de-berlin-permit"] }
    ],
    work: { short: "140 days/yr", text: "140 full days or 280 half days a year without approval from the Federal Employment Agency, or up to 20 hours a week during lectures and without limit in semester breaks.", conf: "official", src: ["de-mig-students"] },
    post: { short: "18 months", text: "Up to 18 months residence permit to look for a job after graduating; you may take any job meanwhile.", conf: "official", src: ["de-mig-after"] },
    processing: { text: "Processing usually takes several weeks after the appointment; in high-demand countries the wait for an appointment can be far longer.", src: ["de-ffo-visa"] },
    insurance: { text: "Health insurance from entry: incoming/travel insurance until you enrol, then statutory or approved private student insurance.", src: ["de-ffo-visa"] },
    steps: [
      { when: "9–12 months before", title: "Get your APS certificate", if: function (o) { return !!o.aps; },
        body: function (o) { return "Germany requires applicants with " + o.adj + " academic records to have them checked by the Academic Evaluation Centre (APS) before university admission and the visa. Do this first."; },
        src: function (o) { return [APS[o.aps].src]; } },
      { when: "6–9 months before", title: "Get admitted",
        body: "Apply to the university (directly or through uni-assist) and keep the admission letter (Zulassungsbescheid).", src: ["de-csp-study"] },
      { when: "3–4 months before", title: "Open a blocked account (or other funds proof)",
        body: "Deposit €11,904 with an approved provider; you can then withdraw €992 a month in Germany. Only the official opening confirmation is accepted.", src: ["de-ffo-sperrkonto"] },
      { when: "3–4 months before", title: "Apply for the national (D) study visa", if: function (o) { return !o.de41; },
        body: "Apply through the Federal Foreign Office's Consular Services Portal and book an appointment at the German mission or its visa centre. The fee is €75.", src: ["de-csp-study", "de-ffo-visa"] },
      { when: "Before you travel", title: "Choose: visa first, or apply in Germany", if: function (o) { return o.de41; },
        body: function (o) { return o.name + " citizens may enter Germany visa-free and apply for the student residence permit at the local foreigners office (Ausländerbehörde) within 90 days. You may not work until a permit allowing it is issued."; },
        src: ["de-uk-41", "de-bamf-entry"] },
      { when: "After arrival", title: "Register your address and apply for the residence permit",
        body: "Register your address at the local citizens' office, then apply at the foreigners office with your enrolment certificate, insurance and funds proof. The fee is €100.",
        src: ["de-berlin-permit"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Admission letter (Zulassungsbescheid)" },
      { label: "APS certificate", when: function (o) { return !!o.aps; } },
      { label: "Blocked account confirmation (€11,904) or scholarship / obligation letter" },
      { label: "Health insurance confirmation" },
      { label: "Certificates, transcripts and language certificate" },
      { label: "Visa application from the Consular Services Portal", when: function (o) { return !o.de41; } }
    ],
    docsSrc: ["de-csp-study", "de-ffo-sperrkonto"],
    watch: [
      { text: "Keep within the work limit (140 full / 280 half days a year). Working more without approval can cost you your permit.", src: ["de-mig-students"] }
    ],
    links: [
      { label: "Consular Services Portal: visa for study", url: "https://digital.diplo.de/studium" },
      { label: "Visa Navigator (Federal Foreign Office)", url: "https://digital.diplo.de/navigator/en/visa" },
      { label: "Federal Foreign Office: blocked account", url: "https://www.auswaertiges-amt.de/en/sperrkonto-388600" },
      { label: "Make it in Germany: students from abroad", url: "https://www.make-it-in-germany.com/en/looking-for-foreign-professionals/entering/admission-labour-market/students" }
    ],
    portal: [
      { label: "Consular Services Portal (apply online)", url: "https://digital.diplo.de/studium" },
      { label: "Visa Navigator: find your requirements", url: "https://digital.diplo.de/navigator/en/visa" }
    ]
  };

  DEST.NLD = {
    code: "NLD", name: "Netherlands", slug: "netherlands", us: "Netherlands", schengen: true, full: true,
    permit: "Residence permit for study; your university applies to the IND for you",
    visaBefore: function (o) { return !o.mvvExempt; },
    headline: function (o) { return o.mvvExempt
      ? "Your university applies to the IND for you. You need no entry visa (MVV); you collect your residence card after arrival."
      : "Your university applies to the IND for you. After approval you collect an MVV entry visa before you travel."; },
    headSrc: ["nl-ind-student", "nl-ind-mvv"],
    fundsEURmonth: 1130.77, fundsYearEUR: 13569.24,
    funds: { short: "€1,130.77/month", text: "€1,130.77 a month (≈ €13,569 a year)", note: "2026 amount for university and HBO students, valid until 31 December 2026. The IND sets new amounts every 1 January, so check the income requirements page if you apply in 2027.", conf: "multi", src: ["nl-ind-income", "nl-ind-2026", "nl-studypath"] },
    fees: [
      { label: "IND application fee (study)", eur: 254, note: "2026 (was €243)", conf: "official", src: ["nl-rug-fee", "nl-ind-fees"] }
    ],
    work: { short: "16 h/week", text: "Up to 16 hours a week in term, or full-time in June, July and August. Your employer must get a work permit (TWV).", conf: "official", src: ["nl-ind-intl-students", "nl-business-twv"] },
    post: { short: "12 months", text: "Orientation year: up to 1 year to look for work, without needing a work permit.", conf: "official", src: ["nl-ind-orientation"] },
    processing: { text: "After the IND approves, you have 3 months to collect the MVV sticker; collection can take up to 10 working days.", src: ["nl-nw-mvv"] },
    insurance: { text: "Health insurance is required during your studies.", src: ["nl-ind-student"] },
    steps: [
      { when: "6–9 months before", title: "Get admitted by a recognised sponsor",
        body: "Only institutions on the IND's public register of recognised sponsors can bring non-EU students. Check yours is listed.", src: ["nl-ind-student"] },
      { when: "3–4 months before", title: "Let the university apply to the IND",
        body: "Your university submits the application for entry and residence. You pay the fee to the university and prove funds of €1,130.77 a month.", src: ["nl-ind-student", "nl-ind-income"] },
      { when: "Within 3 months of approval", title: "Collect your MVV entry visa", if: function (o) { return !o.mvvExempt; },
        body: "Book an appointment at the Dutch embassy or consulate named in the IND letter; the MVV sticker goes in your passport.", src: ["nl-nw-mvv"] },
      { when: "Before you travel", title: "Travel without an MVV", if: function (o) { return o.mvvExempt; },
        body: function (o) { return o.name + " citizens are exempt from the MVV entry visa. Travel on your passport and collect the residence card after arrival."; }, src: ["nl-ind-mvv"] },
      { when: "First weeks", title: "Register and collect your residence card",
        body: "Register your address with the municipality, then pick up your residence permit at an IND desk. Keep up your study progress: universities report students who fall behind.", src: ["nl-ind-student"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Admission from a recognised-sponsor institution" },
      { label: "Proof of funds: €1,130.77 a month (or a deposit with the university)" },
      { label: "Signed antecedents certificate (IND form)" },
      { label: "Health insurance" }
    ],
    docsSrc: ["nl-ind-student"],
    watch: [
      { text: "The IND amounts shown are valid until 31 December 2026 and are reset each 1 January. If you apply in 2027, check the income requirements page first.", src: ["nl-ind-income", "nl-ind-2026"] }
    ],
    links: [
      { label: "IND: student residence permit", url: "https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education" },
      { label: "IND: who is exempt from the MVV", url: "https://ind.nl/en/mvv-exemptions" },
      { label: "IND: income requirements for study", url: "https://ind.nl/en/income-requirements-study" },
      { label: "IND: orientation year", url: "https://ind.nl/en/residence-permits/work/residence-permit-for-orientation-year" }
    ],
    portal: [
      { label: "NetherlandsWorldwide: apply for an MVV sticker (choose your country)", url: "https://www.netherlandsworldwide.nl/visa-the-netherlands/mvv-long-stay" }
    ]
  };

  DEST.ESP = {
    code: "ESP", name: "Spain", slug: "spain", us: "Spain", schengen: true, full: true,
    permit: "Student visa (stay authorisation for studies), then a TIE card for stays over 180 days",
    visaBefore: function () { return true; },
    headline: function (o) { return o.schengenVisa
      ? "Get a student visa from the Spanish consulate before you travel, then a TIE card within a month of arrival."
      : "Get a student visa from the Spanish consulate, or enter visa-free and apply in Spain within 60 days. Then get a TIE card."; },
    headSrc: function (o) { return o.schengenVisa ? ["es-sheet1", "es-consulate-req"] : ["es-sheet1", "es-santiago"]; },
    fundsEURmonth: 600, fundsYearEUR: 7200,
    funds: { short: "€600/month", text: "€600 a month (100% of the 2026 IPREM index)", note: "Unless your accommodation for the whole stay is already paid.", conf: "official", src: ["es-sheet1", "es-iprem-2026"] },
    fees: [
      { label: "Student visa", eur: null, note: "Set per nationality: see your consulate's fee list", conf: "official", src: ["es-chile-fees"] },
      { label: "TIE card", eur: null, note: "Paid with form 790-012", conf: "check", src: ["es-guide"] }
    ],
    work: { short: "30 h/week", text: "Up to 30 hours a week, compatible with studies, included in the student authorisation.", conf: "official", src: ["es-sheet4bis", "es-rd"] },
    post: { short: "See sheet 20", text: "Graduates (bachelor level or higher) can apply for a residence permit to look for work or start a business. We could not confirm its current length from official pages; check the Ministry's information sheet 20.", conf: "check", src: ["es-sheet20"] },
    processing: { text: "Apply at least 2 months before your course starts. Once the stay authorisation is approved, the consulate has up to one month to issue the visa.", src: ["es-ankara"] },
    insurance: { text: "Public or private health insurance from an insurer authorised in Spain, covering the whole study period.", src: ["es-consulate-req"] },
    steps: [
      { when: "4–6 months before", title: "Get your admission letter",
        body: "The programme must be full-time and lead to a qualification; you also show that enrolment fees are paid.", src: ["es-sheet1"] },
      { when: "3–4 months before", title: "Get your criminal record certificates",
        body: "For stays over 180 days (applicants over 16): a recent criminal record certificate from every country you lived in during the last 5 years, legalised or apostilled, with translations.", src: ["es-consulate-req"] },
      { when: "At least 2 months before", title: "Apply for the student visa",
        body: "Apply at the Spanish consulate (or its visa centre) for your place of residence with the admission letter, funds (€600 a month) and health insurance.", src: ["es-sheet1", "es-ankara"] },
      { when: "Alternative", title: "Enter visa-free and apply in Spain", if: function (o) { return !o.schengenVisa; },
        body: "Spain's consulate in Santiago de Chile says nationals who don't need a Schengen visa can instead apply for the study authorisation at the immigration office in Spain within 60 days of arrival.", src: ["es-santiago"] },
      { when: "Within 1 month of arrival", title: "Apply for your TIE card",
        body: "For stays over 180 days, apply at the police station in the province where your authorisation was processed.", src: ["es-consulate-req"] }
    ],
    docs: [
      { label: "Passport valid for your stay (consulates often ask for at least 1 year)" },
      { label: "National visa application form and photo" },
      { label: "Admission letter and proof that fees are paid" },
      { label: "Proof of funds: €600 a month" },
      { label: "Health insurance (authorised in Spain)" },
      { label: "Criminal record certificate, apostilled and translated (stays > 180 days)" }
    ],
    docsSrc: ["es-sheet1", "es-consulate-req"],
    watch: [
      { text: "Work is capped at 30 hours a week; exceeding it ends your stay authorisation.", src: ["es-sheet4bis"] }
    ],
    links: [
      { label: "Ministry of Inclusion: sheet 1 (stay for studies)", url: "https://www.inclusion.gob.es/en/web/migraciones/w/estancia-por-estudios" },
      { label: "Ministry of Inclusion: sheet 4 bis (work while studying)", url: "https://www.inclusion.gob.es/en/web/migraciones/w/hoja-4-bis-acceso-al-empleo-de-las-personas-titulares-de-una-autorizacion-de-estancia-de-larga-duracion-por-estudios-movilidad-de-alumnos-servicios-de-voluntariado-o-actividades-formativas" },
      { label: "Ministry of Inclusion: sheet 20 (job search after studies)", url: "https://www.inclusion.gob.es/en/web/migraciones/w/20.-autorizacion-de-residencia-para-busqueda-de-empleo-o-inicio-de-proyecto-empresarial" }
    ],
    portal: [
      { label: "Spanish embassies and consulates worldwide", url: "https://www.exteriores.gob.es/en/EmbajadasConsulados/Paginas/index.aspx" }
    ]
  };

  DEST.ITA = {
    code: "ITA", name: "Italy", slug: "italy", us: "Italy", schengen: true, full: true,
    permit: "Study visa (type D), then a permesso di soggiorno per studio",
    visaBefore: function () { return true; },
    headline: function () { return "Pre-enrol on Universitaly, get a type D study visa, then request your residence permit within 8 working days of arrival."; },
    headSrc: ["it-universitaly", "it-interno-visa"],
    fundsEURmonth: 848.32, fundsYearEUR: 10179.85,
    funds: { short: "€10,180/year", text: "€10,179.85 per academic year (≈ €848 a month)", note: "For 2026/27 and 2027/28. Return travel and any unpaid tuition must be added on top.", conf: "official", src: ["it-cons-ba-2026", "it-tunis-2026"] },
    fees: [
      { label: "Study visa", eur: 50, conf: "official", src: ["it-hanoi-visa", "it-brasilia-visa"] },
      { label: "Residence permit (card €30.46 + €40 contribution + €30 postal fee)", eur: 100.46, note: "Plus a revenue stamp", conf: "official", src: ["it-polizia-costs", "it-portale-costs"] }
    ],
    work: { short: "20 h/week", text: "Up to 20 hours a week, capped at 1,040 hours a year.", conf: "official", src: ["it-work"] },
    post: { short: "9–12 months", text: "After graduating in Italy you can convert to a job-search permit lasting between 9 and 12 months; the 20-hour limit then no longer applies.", conf: "official", src: ["it-study-norm", "it-prefettura-conv"] },
    processing: { text: "For 2026/27 bachelor's and master's programmes, submit your visa application by 30 November 2026.", src: ["it-cons-ba-2026"] },
    insurance: { text: "Private insurance, or voluntary registration with the national health service for a flat €700 a year.", src: ["it-ssn-700", "it-salute"] },
    steps: [
      { when: "Spring (usually from March)", title: "Pre-enrol on Universitaly",
        body: "Pre-enrolment for visa purposes goes exclusively through the Universitaly portal; the university checks it and forwards it to the consulate.", src: ["it-universitaly", "it-cons-ba-2026"] },
      { when: "Summer", title: "Gather funds and documents",
        body: "Show €10,179.85 for the academic year from lawful, traceable sources, plus accommodation and health insurance.", src: ["it-cons-ba-2026"] },
      { when: "By 30 Nov 2026 (2026/27 intake)", title: "Apply for the type D study visa",
        body: "Apply at the Italian embassy, consulate or its visa centre. The Foreign Ministry's Visa for Italy tool lists requirements for your nationality.", src: ["it-cons-ba-2026", "it-visto"] },
      { when: "Within 8 working days of arrival", title: "Request your residence permit",
        body: "Send the residence-permit kit from a post office, then attend the police (Questura) appointment for fingerprints.", src: ["it-interno-visa", "it-portale-costs"] },
      { when: "First weeks", title: "Arrange health cover",
        body: "Keep private insurance, or register voluntarily with the national health service (€700 a year).", src: ["it-ssn-700"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Universitaly pre-enrolment summary" },
      { label: "Proof of funds: €10,179.85 for the year (lawful, traceable)" },
      { label: "Proof of accommodation" },
      { label: "Health insurance" },
      { label: "National (D) visa application form and photo" }
    ],
    docsSrc: ["it-cons-ba-2026", "it-universitaly"],
    watch: [
      { text: "The study-visa deadline for the 2026/27 intake is 30 November 2026. The same procedures cover 2027/28, so check Universitaly and your consulate for that year's dates.", src: ["m-ita-1", "m-ita-5"] },
      { text: "The funds requirement rose 46.5% for 2026/27 (from €6,947.33). Older guides still quote the old figure.", src: ["it-cons-ba-2026", "it-connectsaqib"] },
      { text: "Visa deadline for 2026/27 bachelor's and master's programmes: 30 November 2026.", src: ["it-cons-ba-2026"] }
    ],
    links: [
      { label: "Universitaly: international students", url: "https://www.universitaly.it/it/studenti-stranieri" },
      { label: "Visa for Italy (Foreign Ministry tool)", url: "https://vistoperitalia.esteri.it/" },
      { label: "Ministry of the Interior: visa and residence permit", url: "https://www.interno.gov.it/it/temi/immigrazione-e-asilo/modalita-dingresso/visto-e-permesso-soggiorno" }
    ],
    portal: [
      { label: "Visa for Italy: requirements by nationality and residence", url: "https://vistoperitalia.esteri.it/" }
    ]
  };

  DEST.IRL = {
    code: "IRL", name: "Ireland", slug: "ireland", us: "Ireland", schengen: false, full: true,
    permit: "Study visa (for visa-required nationals), then Stamp 2 permission and an IRP card",
    visaBefore: function (o) { return !!o.irelandVisa; },
    headline: function (o) {
      if (o.cta) return "No visa, permit or registration needed: British citizens can live, study and work in Ireland under the Common Travel Area.";
      return o.irelandVisa
        ? "Apply online for an Irish long-term (D) study visa before you travel, then register for an IRP card."
        : "No visa needed to travel. Show your study documents at the border, then register for an IRP card.";
    },
    headSrc: function (o) { return o.cta ? ["ie-cta", "uk-cta"] : ["ie-visa-list", "ie-longterm-visa"]; },
    fundsEURmonth: 833.33, fundsYearEUR: 10000,
    funds: { short: "€10,000", text: "Immediate access to at least €10,000 for one academic year (≈ €833 a month)", note: "Degree students may use an education bond of at least €10,000 instead (pilot).", conf: "official", src: ["ie-finances", "ie-finance-2025"] },
    fees: [
      { label: "Visa (single entry)", eur: 60, conf: "official", src: ["ie-fees"], when: function (o) { return o.irelandVisa; } },
      { label: "IRP registration", eur: 300, conf: "official", src: ["ie-register"], when: function (o) { return !o.cta; } }
    ],
    work: { short: "20 h/week", text: "Up to 20 hours a week in term; up to 40 hours in June–September and 15 December–15 January.", conf: "official", src: ["ie-student-perm"] },
    post: { short: "12–24 months", text: "Stamp 1G: 12 months after a level 8 degree, up to 24 months after level 9 or above; you may work 40 hours a week.", conf: "official", src: ["ie-1g"] },
    processing: { text: "Each Irish visa office publishes its current processing times.", src: ["ie-visa-offices"] },
    insurance: { text: "Private medical insurance is required for all non-EEA students.", src: ["ie-insurance"] },
    steps: [
      { when: "6–9 months before", title: "Get accepted on an eligible course",
        body: "The course must be full-time and on the Interim List of Eligible Programmes (ILEP), or offered by a provider with TrustEd Ireland authorisation. Part-time or online courses don't qualify.", src: ["ie-ilep", "ie-trusted"] },
      { when: "3–4 months before", title: "Pay fees and buy insurance",
        body: "Pay the tuition the rules require and buy private medical insurance; keep the receipts.", src: ["ie-insurance"] },
      { when: "3 months before", title: "Apply online for a long-term (D) study visa", if: function (o) { return o.irelandVisa; },
        body: function (o) { return "Fill in the AVATS form online and send your documents to the visa office that handles your country" + (o.irlOffice ? " (" + o.irlOffice + ")" : "") + ". Show immediate access to €10,000."; }, src: ["ie-longterm-visa", "ie-visa-offices"] },
      { when: "At the border", title: "Show your documents at immigration", if: function (o) { return !o.irelandVisa && !o.cta; },
        body: function (o) { return o.name + " citizens don't need a visa. At immigration control, show the acceptance letter, fee receipt, proof of €10,000 and insurance."; }, src: ["ie-visa-list", "ie-finances"] },
      { when: "Within 90 days", title: "Register for your IRP card", if: function (o) { return !o.cta; },
        body: "Book a first-time registration appointment online; all first-time registrations take place at the Burgh Quay office in Dublin. You get Stamp 2 permission and an IRP card.", src: ["ie-register", "ie-bq"] }
    ],
    ctaSteps: [
      { when: "Before you travel", title: "Get admitted",
        body: "Apply to the course. Under the Common Travel Area you need no visa, residence permit or employment permit to live, study and work in Ireland.", src: ["ie-cta", "uk-cta"] },
      { when: "Before the course", title: "Check fees and student support",
        body: "British citizens have access to education in Ireland on terms no less favourable than Irish citizens. Ask the institution which fee rate applies to you.", src: ["uk-cta", "uk-living-ie"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Acceptance letter for an eligible (ILEP / TrustEd) course", when: function (o) { return !o.cta; } },
      { label: "Tuition fee receipt", when: function (o) { return !o.cta; } },
      { label: "Proof of immediate access to €10,000", when: function (o) { return !o.cta; } },
      { label: "Private medical insurance", when: function (o) { return !o.cta; } },
      { label: "AVATS application summary and photos", when: function (o) { return o.irelandVisa; } },
      { label: "Admission letter", when: function (o) { return !!o.cta; } }
    ],
    docsSrc: ["ie-longterm-visa", "ie-register"],
    watch: [
      { text: "Ireland is not in Schengen. A Schengen visa does not let you enter Ireland, and Irish permission does not cover Schengen countries.", src: ["ie-visa-list"] }
    ],
    links: [
      { label: "Irish Immigration: long-term study visa", url: "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-visa-options/how-to-apply-for-long-term-study-visa/" },
      { label: "Irish Immigration: visa offices", url: "https://www.irishimmigration.ie/visa-offices/" },
      { label: "Irish Immigration: register your permission", url: "https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/information-on-registering-your-immigration-permission-for-the-first-time/" },
      { label: "Third Level Graduate Programme (Stamp 1G)", url: "https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/third-level-graduate-programme/" }
    ],
    portal: [
      { label: "Irish Immigration: which visa office handles your country", url: "https://www.irishimmigration.ie/visa-offices/" }
    ]
  };

  DEST.POL = {
    code: "POL", name: "Poland", slug: "poland", us: "Poland", schengen: true, full: true,
    permit: "National (D) visa for study, then a temporary residence permit (karta pobytu)",
    visaBefore: function () { return true; },
    headline: function () { return "Get a national (D) study visa before you travel, then apply online (MOS) for a temporary residence permit."; },
    headSrc: ["pl-study-gov", "pl-mos-studies"],
    fundsEURmonth: 1010 / FX.PLN, fundsYearEUR: 1010 * 12 / FX.PLN, fundsCurrency: "PLN",
    funds: { short: "PLN 1,010/month", text: "At least PLN 1,010 a month (≈ €226), plus return travel, tuition and housing", note: "Legal minimum for a single person since 1 January 2025. A return ticket replaces the travel amount.", conf: "official", src: ["pl-funds", "pl-uw-funds"] },
    fees: [
      { label: "National (D) visa", eur: 200, note: "From 1 January 2026 (was €135)", conf: "official", src: ["pl-visa-fee-2026", "pl-visa-fee-2024"] },
      { label: "Temporary residence permit (PLN 340) + card (PLN 100)", eur: Math.round(440 / FX.PLN), conf: "official", src: ["pl-udsc-fees"] }
    ],
    work: { short: "No limit", text: "Full-time students with a student visa or temporary residence permit can work without a work permit.", conf: "official", src: ["pl-work"] },
    post: { short: "9 months", text: "A one-time 9-month temporary residence permit after graduating, to look for work or start a business. Graduates of full-time studies in Poland don't need a work permit.", conf: "official", src: ["pl-graduate"] },
    processing: { text: "Consulates decide national visas within 15 calendar days of the fee payment, extendable to 30 days.", src: ["pl-iran-visa"] },
    insurance: { text: "Health insurance for the visa, then public or private cover in Poland.", src: ["pl-study-gov"] },
    steps: [
      { when: "6–9 months before", title: "Get admitted to an accredited full-time programme",
        body: "Since 1 August 2025 universities must check you have at least B2 in the language of instruction, using a recognised certificate.", src: ["pl-b2", "pl-notes"] },
      { when: "3–4 months before", title: "Apply for the national (D) study visa",
        body: "Register in the e-Konsulat system and attend the consulate appointment with the admission letter, funds proof, insurance and accommodation. The fee is €200.", src: ["pl-study-gov", "pl-visa-fee-2026"] },
      { when: "Before your visa expires", title: "Apply for a temporary residence permit",
        body: "Submit the application online through the MOS system (paper applications are no longer accepted), then give fingerprints at the voivodeship office.", src: ["pl-mos-studies", "pl-mos-only"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Admission letter for an accredited full-time programme" },
      { label: "Language certificate, B2 or higher" },
      { label: "Proof of funds: PLN 1,010 a month plus return travel" },
      { label: "Health insurance" },
      { label: "Proof of accommodation" }
    ],
    docsSrc: ["pl-study-gov", "pl-b2"],
    watch: [
      { text: "The national visa fee rose to €200 on 1 January 2026.", src: ["pl-visa-fee-2026"] },
      { text: "Poland tightened student admissions in 2025: B2 language proof and stricter checks on universities.", src: ["pl-b2", "pl-notes"] },
      { text: "Some Polish consulate pages still list older funds figures (PLN 776 a month for the visa). The figure above is the legal minimum; follow the checklist of the consulate you apply to.", src: ["pl-dtype-visa", "pl-funds"] }
    ],
    links: [
      { label: "Study in Poland: visa and application", url: "https://study.gov.pl/visa-application" },
      { label: "MOS: residence permit for studies", url: "https://mos.cudzoziemcy.gov.pl/en/informacje/na-studia_EN" },
      { label: "Office for Foreigners: work as a student", url: "https://www.gov.pl/web/udsc-en/work-student" },
      { label: "e-Konsulat (visa registration)", url: "https://secure.e-konsulat.gov.pl" }
    ],
    portal: [
      { label: "e-Konsulat: register for a Polish visa appointment", url: "https://secure.e-konsulat.gov.pl" }
    ]
  };

  DEST.SWE = {
    code: "SWE", name: "Sweden", slug: "sweden", us: "Sweden", schengen: true, full: true,
    permit: "Residence permit for studies, granted before you travel",
    visaBefore: function () { return true; },
    headline: function () { return "Apply online for a residence permit for studies and get it before you travel."; },
    headSrc: ["se-mv-apply"],
    fundsEURmonth: 10656 / FX.SEK, fundsYearEUR: 10656 * 10 / FX.SEK, fundsCurrency: "SEK", fundsMonths: 10,
    funds: { short: "SEK 10,656/month", text: "SEK 10,656 a month (≈ €951), for 10 months of each study year", note: "Amount for applications made in 2026. Reduced if housing or food is provided free. Check the Migration Agency page if you apply in 2027.", conf: "multi", src: ["se-mdu", "se-kau", "se-mv-apply"] },
    fees: [
      { label: "University Admissions application", eur: Math.round(900 / FX.SEK), note: "SEK 900", conf: "official", src: ["se-ua-fee"] },
      { label: "Residence permit", eur: Math.round(1500 / FX.SEK), note: "SEK 1,500", conf: "official", src: ["se-mv-apply"] }
    ],
    work: { short: "15 h/week", text: "For permits decided from 11 June 2026: at most 15 hours a week in term, no limit in June–August. Working more can cost you your permit.", conf: "official", src: ["se-mv-rules", "se-sis-rules"] },
    post: { short: "12 months", text: "Up to 12 months residence permit to look for work after completing your studies.", conf: "official", src: ["se-mv-jobseek"] },
    processing: { text: "Apply as soon as you have paid the first tuition instalment; the first-round admission deadline for the autumn semester is mid-January.", src: ["se-ua-dates"] },
    insurance: { text: "Comprehensive health insurance is required if your permit is shorter than one year.", src: ["se-mv-apply"] },
    steps: [
      { when: "October – mid-January (autumn start)", title: "Apply on University Admissions",
        body: "Apply through universityadmissions.se and pay the SEK 900 application fee.", src: ["se-ua-fee", "se-ua-dates"] },
      { when: "After admission", title: "Pay the first tuition instalment", body: "Your residence-permit application needs proof of this payment.", src: ["se-mv-apply"] },
      { when: "Right after paying", title: "Apply online for a residence permit",
        body: "Apply on the Migration Agency website, pay SEK 1,500 and show SEK 10,656 a month.", src: ["se-mv-apply", "se-mdu"] },
      { when: "Within 30 days of arrival", title: "Report your address",
        body: "New since 11 June 2026: notify the Migration Agency of your address within 30 days, and whenever you move.", src: ["se-mv-rules"] },
      { when: "Every year", title: "Meet the study-results rule",
        body: "New since 11 June 2026: complete at least 37.5 credits in year 1 and 45 credits a year after that.", src: ["se-mv-rules", "se-sis-rules"] }
    ],
    docs: [
      { label: "Passport, plus copies" },
      { label: "Notification of selection (admission)" },
      { label: "Receipt for the first tuition instalment" },
      { label: "Proof of funds: SEK 10,656 a month" },
      { label: "Comprehensive health insurance (if permit < 12 months)" }
    ],
    docsSrc: ["se-mv-apply"],
    watch: [
      { text: "New rules since 11 June 2026: 15-hour weekly work cap in term, minimum study results and address reporting. They don't apply to permits granted before that date.", src: ["se-mv-rules"] }
    ],
    links: [
      { label: "Migration Agency: studies at higher education", url: "https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html" },
      { label: "Migration Agency: new rules (May 2026)", url: "https://www.migrationsverket.se/nyheter/news-archive/2026-05-25-new-rules-for-residence-permits-for-studies-in-higher-education.html" },
      { label: "University Admissions: key dates", url: "https://www.universityadmissions.se/en/key-dates-and-deadlines/" }
    ],
    portal: [
      { label: "Migration Agency: apply online", url: "https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html" },
      { label: "Sweden Abroad: find a Swedish embassy", url: "https://www.swedenabroad.se/en/embassies/" }
    ]
  };

  /* ----------------------------------------------------------------
   * BASIC GUIDES: the other 19 EU countries (official study-permit page verified for each).
   * ---------------------------------------------------------------- */
  var BASIC = [
    { code: "AUT", name: "Austria", slug: "austria", us: "Austria", schengen: true, url: "https://www.migration.gv.at/en/living-and-working-in-austria/study-in-austria/", auth: "Austrian migration portal: study in Austria", src: "b-aut" },
    { code: "BEL", name: "Belgium", slug: "belgium", us: "Belgium", schengen: true, url: "https://dofi.ibz.be/en", auth: "Immigration Office (IBZ)", src: "b-bel" },
    { code: "BGR", name: "Bulgaria", slug: "bulgaria", us: "Bulgaria", schengen: true, url: "https://www.mfa.bg/en/155", auth: "Ministry of Foreign Affairs: studying in Bulgaria", src: "b-bgr", note: "Full Schengen member since 1 January 2025." },
    { code: "HRV", name: "Croatia", slug: "croatia", us: "Croatia", schengen: true, url: "https://mup.gov.hr/aliens-281621/stay-and-work/biometric-residence-permit/281683", auth: "Ministry of the Interior: residence permits", src: "b-hrv" },
    { code: "CYP", name: "Cyprus", slug: "cyprus", us: "Cyprus", schengen: false, url: "https://www.gov.cy/mip-md/en/documents/students/", auth: "Migration Department: students", src: "b-cyp", note: "Not in Schengen. Your university applies for your entry permit; days in Cyprus don't count toward the Schengen 90/180 limit." },
    { code: "CZE", name: "Czechia", slug: "czech-republic", ca: "czechia", schengen: true, url: "https://www.mvcr.cz/mvcren/article/information-for-schools-and-students.aspx", auth: "Ministry of the Interior: schools and students", src: "b-cze" },
    { code: "DNK", name: "Denmark", slug: "denmark", us: "Denmark", schengen: true, url: "https://www.nyidanmark.dk/en-GB/You-want-to-apply/Study/Higher-Education", auth: "New to Denmark (SIRI): higher education", src: "b-dnk", note: "Denmark is not bound by the EU students directive (2016/801), so its national rules apply." },
    { code: "EST", name: "Estonia", slug: "estonia", us: "Estonia", schengen: true, url: "https://www.politsei.ee/en/instructions/residence-permit-for-study", auth: "Police and Border Guard Board: residence permit for study", src: "b-est" },
    { code: "FIN", name: "Finland", slug: "finland", us: "Finland", schengen: true, url: "https://migri.fi/en/studying-in-finland", auth: "Finnish Immigration Service (Migri)", src: "b-fin", funds: "At least €800 a month for your studies." },
    { code: "GRC", name: "Greece", slug: "greece", us: "Greece", schengen: true, url: "https://migration.gov.gr/en/migration-policy/metanasteusi-stin-ellada/katigories-adeion-diamonis-politon-triton-choron-dikaiologitika%E2%80%8B/", auth: "Ministry of Migration and Asylum: residence permit categories", src: "b-grc" },
    { code: "HUN", name: "Hungary", slug: "hungary", us: "Hungary", schengen: true, url: "https://oif.gov.hu/factsheets/residence-of-the-student-pupil", auth: "Directorate-General for Aliens Policing: students", src: "b-hun" },
    { code: "LVA", name: "Latvia", slug: "latvia", us: "Latvia", schengen: true, url: "https://www.pmlp.gov.lv/en/studies", auth: "Office of Citizenship and Migration Affairs: studies", src: "b-lva", funds: "€620 a month for studies at an accredited higher education institution." },
    { code: "LTU", name: "Lithuania", slug: "lithuania", us: "Lithuania", schengen: true, url: "https://www.migracija.lt/en/esu-studentas1", auth: "Migration Department (MIGRIS): students", src: "b-ltu", funds: "Half the Lithuanian minimum monthly wage for each month of the permit." },
    { code: "LUX", name: "Luxembourg", slug: "luxembourg", us: "Luxembourg", schengen: true, url: "https://guichet.public.lu/en/citoyens/immigration/plus-3-mois/ressortissant-tiers/etudiant/etudiant-pays-tiers.html", auth: "Guichet.lu: students from third countries", src: "b-lux", note: "The authorisation to stay must be approved before you enter Luxembourg." },
    { code: "MLT", name: "Malta", slug: "malta", us: "Malta", schengen: true, url: "https://identita.gov.mt/expatriates-unit-main-page/noneu-nationals/non-employment-permits/study-research-trainees-volunteers-interns/", auth: "Identità: study permits", src: "b-mlt" },
    { code: "PRT", name: "Portugal", slug: "portugal", us: "Portugal", schengen: true, url: "https://vistos.mne.gov.pt/en/national-visas/general-information/type-of-visa", auth: "Portuguese visa portal (then AIMA for residence)", src: "b-prt", note: "Holders of a residence visa must apply for a residence permit with AIMA during the visa's 4-month validity." },
    { code: "ROU", name: "Romania", slug: "romania", us: "Romania", schengen: true, url: "https://igi.mai.gov.ro/en/studies/", auth: "General Inspectorate for Immigration: studies", src: "b-rou", note: "Full Schengen member since 1 January 2025. Residence can be extended 9 months after graduation to look for work." },
    { code: "SVK", name: "Slovakia", slug: "slovakia", us: "Slovakia", schengen: true, url: "https://www.minv.sk/?residence-of-an-foreigner=", auth: "Ministry of the Interior: residence of foreigners", src: "b-svk" },
    { code: "SVN", name: "Slovenia", slug: "slovenia", us: "Slovenia", schengen: true, url: "https://infotujci.si/en/third-country-nationals/temporary-residence-permit/", auth: "InfoTujci: temporary residence permit", src: "b-svn" }
  ];

  /* ----------------------------------------------------------------
   * SCHENGEN SHORT STAYS (≤ 90 days in any 180)
   * ---------------------------------------------------------------- */
  var SHORT = {
    feeAdult: 90, feeChild: 45,
    visaSteps: [
      { when: "Decide where to apply", title: "Apply to the right country",
        body: "Apply to the consulate of the country where you will spend the most days; if the days are equal, the country of first entry.", src: ["eu-apply-schengen", "reg-visa-code"] },
      { when: "6 months to 15 days before", title: "Book the appointment",
        body: "Apply no earlier than 6 months and no later than 15 days before the trip. Many consulates use a visa centre.", src: ["eu-apply-schengen"] },
      { when: "At the appointment", title: "Give fingerprints and pay the fee",
        body: "The fee is €90 (children aged 6–12: €45). Pupils and students travelling for study or training are exempt from the fee.", src: ["eu-fee-2024", "de-ffo-visa"] },
      { when: "About 15 days", title: "Wait for the decision",
        body: "The standard decision time is 15 calendar days; it can be extended in individual cases.", src: ["reg-visa-code"] },
      { when: "At the border", title: "Register in the Entry/Exit System (EES)",
        body: "Your fingerprints and a face photo are recorded on first entry; passport stamping has ended. Stay no longer than 90 days in any 180-day period.", src: ["ees-full", "ees-faq"] }
    ],
    freeSteps: [
      { when: "Before booking", title: "Check your passport",
        body: "It must have been issued within the last 10 years and be valid at least 3 months after the day you leave.", src: ["youreurope-docs"] },
      { when: "Planning", title: "Count your days",
        body: "Up to 90 days in any 180-day period across all Schengen countries combined. You may not work.", src: ["reg-visa-list", "youreurope-docs"] },
      { when: "At the border", title: "Register in the Entry/Exit System (EES)",
        body: "Your fingerprints and a face photo are recorded on first entry. EES has been fully operational since 10 April 2026.", src: ["ees-full"] },
      { when: "Not yet", title: "No ETIAS needed yet",
        body: "ETIAS (€20 once it starts) is not in operation, and on 30 November 2026 the EU had still announced no start date. It says it will announce one several months in advance. Ignore websites that charge for it today.", src: ["etias-home", "etias-fee", "fragomen-etias"] }
    ],
    visaDocs: [
      "Schengen visa application form, signed",
      "Passport issued within 10 years, valid 3+ months after departure, with 2 blank pages",
      "Passport photo",
      "Travel medical insurance (emergency care, hospitalisation, repatriation), at least €30,000",
      "Return or onward ticket reservation",
      "Proof of accommodation",
      "Proof of means: bank statements, payslips or sponsor letter",
      "Proof of purpose: invitation, conference or course enrolment, employer letter"
    ],
    visaDocsSrc: ["eu-apply-schengen", "reg-visa-code", "youreurope-docs"],
    freeDocs: ["Passport issued within 10 years, valid 3+ months after departure", "Return or onward ticket", "Proof of accommodation", "Proof you can pay for the trip"],
    freeDocsSrc: ["youreurope-docs"]
  };

  /* ----------------------------------------------------------------
   * CHANGE LOG
   * ---------------------------------------------------------------- */
  var CHANGES = [
    { date: "2025-05-20", where: "ESP", what: "Royal Decree 1155/2024 in force: students may work up to 30 hours a week.", src: "es-sheet4bis" },
    { date: "2025-07-17", where: "EU", what: "Commission sets the future ETIAS fee at €20 (was €7).", src: "etias-fee" },
    { date: "2025-07-23", where: "IDN", what: "New Schengen visa cascade for Indonesia: 5-year multiple-entry visas after one visa.", src: "eeas-indonesia" },
    { date: "2025-07-29", where: "TUR", what: "New Schengen visa cascade for Türkiye.", src: "ec-turkiye" },
    { date: "2025-08-01", where: "POL", what: "New regulation: students must prove B2 in the language of instruction.", src: "pl-b2" },
    { date: "2025-10-12", where: "EU", what: "Entry/Exit System (EES) starts its phased roll-out at Schengen borders.", src: "ees-full" },
    { date: "2025-11", where: "RUS", what: "Russian citizens generally limited to single-entry Schengen visas.", src: "ec-russia" },
    { date: "2025-12-30", where: "EU", what: "Revised visa suspension mechanism in force (Regulation 2025/2441).", src: "reg-2025-2441" },
    { date: "2026-01-01", where: "POL", what: "National (D) visa fee rises from €135 to €200.", src: "pl-visa-fee-2026" },
    { date: "2026-01-01", where: "NLD", what: "IND study permit fee rises from €243 to €254.", src: "nl-ind-2026" },
    { date: "2026-01-29", where: "EU", what: "Commission adopts the first EU Visa Strategy, including measures for students.", src: "ec-strategy" },
    { date: "2026-02", where: "IRL", what: "ILEP closed to new courses; providers now need TrustEd Ireland authorisation to recruit non-EEA students.", src: "ie-trusted" },
    { date: "2026-04-10", where: "EU", what: "EES fully operational at all external border crossings.", src: "ees-full" },
    { date: "2026-05-01", where: "FRA", what: "Residence-permit taxes raised; student VLS-TS validation now €150 (was €75).", src: "fr-sp-a18881" },
    { date: "2026-05-28", where: "EU", what: "2025 Schengen statistics: over 12 million short-stay applications, 14.6% refused.", src: "ec-stats-2025" },
    { date: "2026-06", where: "ITA", what: "Funds requirement for 2026/27 raised to €10,179.85 a year (from €6,947.33).", src: "it-cons-ba-2026" },
    { date: "2026-06-11", where: "SWE", what: "Work cap of 15 hours a week in term, minimum study results, address reporting.", src: "se-mv-rules" },
    { date: "2026-07", where: "EU", what: "ETIAS late-2026 target removed; no launch date yet.", src: "fragomen-etias" },
    { date: "2026-08-01", where: "FRA", what: "Student funds threshold rises from €615 to €877.50 a month (Decree 2026-526).", src: "fr-decree-2026-526" },
    { date: "2026-10-01", where: "DNK", what: "Students: the job-seeking permit after graduation is cut from 3 years to 1 year, and new student applications no longer bring a family residence permit.", src: "m-dnk-1" },
    { date: "2026-11-26", where: "ESP", what: "Royal Decree 1074/2026 sets a new procedure to recognise foreign university degrees. Check when it takes effect.", src: "m-esp-13" }
  ];

  /* ----------------------------------------------------------------
   * SOURCES. [type, publisher, date, title, url]   type: o = official, s = secondary
   * ---------------------------------------------------------------- */
  var S = {
    // EU law and EU institutions
    "reg-visa-code": ["o", "European Parliament & Council", "2009", "Regulation (EC) No 810/2009 establishing a Community Code on Visas (Visa Code)", "https://eur-lex.europa.eu/eli/reg/2009/810/oj"],
    "reg-visa-list": ["o", "European Parliament & Council", "2025", "Regulation (EU) 2018/1806 listing the third countries whose nationals must be in possession of visas (consolidated text of 30 December 2025)", "https://eur-lex.europa.eu/eli/reg/2018/1806/2025-12-30/eng"],
    "reg-2025-2441": ["o", "European Parliament & Council", "2025", "Regulation (EU) 2025/2441 revising the visa suspension mechanism", "https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX:32025R2441"],
    "dir-2016-801": ["o", "European Parliament & Council", "2016", "Directive (EU) 2016/801 on the entry and residence of third-country nationals for research, studies and training", "https://eur-lex.europa.eu/eli/dir/2016/801/oj"],
    "eu-apply-schengen": ["o", "European Commission", "n.d.", "Applying for a Schengen visa", "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en"],
    "eu-fee-2024": ["o", "European Commission", "2024, June 13", "Schengen visa fee increased as of 11 June 2024", "https://home-affairs.ec.europa.eu/news/schengen-visa-fee-increased-11-june-2024-2024-06-13_en"],
    "ec-legal-docs": ["o", "European Commission", "n.d.", "Legal documents related to Schengen visas (country-specific multiple-entry visa decisions)", "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/legal-documents-related-schengen-visas_en"],
    "ec-gcc-2024": ["o", "European Commission", "2024, April 22", "Commission Implementing Decision C(2024) 2689 on multiple-entry visas for nationals of Bahrain, Oman and Saudi Arabia", "https://home-affairs.ec.europa.eu/document/download/d22b298f-18db-48b1-bb53-cc4114bc40b3_en"],
    "ec-qatar-kuwait": ["o", "European Commission", "2022, April 27", "Questions and answers: Proposal for visa exemption for nationals of Qatar and Kuwait", "https://ec.europa.eu/commission/presscorner/detail/cs/qanda_22_2507"],
    "ec-russia": ["o", "European Commission", "2025, November", "Implementing decision establishing rules on the issuing of multiple-entry visas to Russian nationals", "https://home-affairs.ec.europa.eu/commission-implementing-decision-establishing-rules-issuing-multiple-entry-visas-russian-nationals_en"],
    "ec-turkiye": ["o", "European Commission", "2025, July 29", "New rules for Turkish citizens applying for Schengen visas", "https://home-affairs.ec.europa.eu/news/new-rules-turkish-citizens-applying-schengen-visas-2025-07-29_en"],
    "eeas-india": ["o", "European External Action Service", "2024, April 18", "European Union adopts more favourable Schengen visa rules for Indians", "https://www.eeas.europa.eu/delegations/india/european-union-adopts-more-favourable-schengen-visa-rules-indians_en"],
    "eeas-indonesia": ["o", "European External Action Service", "2025, July", "European Union adopts more favourable Schengen visa rules for Indonesia", "https://www.eeas.europa.eu/delegations/indonesia/european-union-adopts-more-favourable-schengen-visa-rules-indonesia_en"],
    "ec-stats-2025": ["o", "European Commission", "2026, May 28", "Schengen short-stay visa applications rise in 2025 but remain below pre-pandemic levels", "https://home-affairs.ec.europa.eu/news/schengen-short-stay-visa-applications-rise-2025-remain-below-pre-pandemic-levels-2026-05-28_en"],
    "ec-strategy": ["o", "European Commission", "2026, January 29", "EU visa strategy", "https://home-affairs.ec.europa.eu/eu-visa-strategy_en"],
    "ees-full": ["o", "European Commission", "2026, April 10", "Entry/Exit System (EES) is fully operational", "https://home-affairs.ec.europa.eu/news/entryexit-system-ees-fully-operational-2026-04-10_en"],
    "ees-faq": ["o", "European Union", "n.d.", "FAQs about EES (Travel to Europe)", "https://travel-europe.europa.eu/en/ees/faq"],
    "etias-who": ["o", "European Union", "n.d.", "ETIAS: Who should apply (list of visa-exempt countries)", "https://travel-europe.europa.eu/en/etias/about-etias/who-should-apply"],
    "etias-home": ["o", "European Union", "n.d.", "European Travel Information and Authorisation System (ETIAS)", "https://travel-europe.europa.eu/en/etias"],
    "etias-fee": ["o", "European Commission", "2025, July 17", "The European travel authorisation ETIAS will cost EUR 20", "https://home-affairs.ec.europa.eu/news/european-travel-authorisation-etias-will-cost-eur-20-2025-07-17_en"],
    "youreurope-docs": ["o", "European Union (Your Europe)", "n.d.", "Travel documents for non-EU nationals", "https://europa.eu/youreurope/citizens/travel/entry-exit/non-eu-nationals/index_en.htm"],
    "ec-portal": ["o", "European Commission", "n.d.", "EU Immigration Portal", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal_en"],
    "fragomen-etias": ["s", "Fragomen", "2026", "European Union: ETIAS and EES launch status", "https://www.fragomen.com/insights/european-union-european-travel-information-and-authorisation-system-etias-launch-delayed.html"],
    "ey-gcc": ["s", "EY", "2024", "EU announces five-year multiple-entry Schengen visas for first-time applicants from Bahrain, Oman and Saudi Arabia", "https://www.ey.com/en_gl/technical/tax-alerts/european-union-announces-five-year-multiple-entry-schengen-visas-for-first-time-applicants-from-bahrain-oman-and-saudi-arabia"],
    "uk-cta": ["o", "UK Government (GOV.UK)", "n.d.", "Common Travel Area guidance", "https://www.gov.uk/government/publications/common-travel-area-guidance/common-travel-area-guidance"],
    "uk-living-ie": ["o", "UK Government (GOV.UK)", "n.d.", "Living in Ireland", "https://www.gov.uk/guidance/living-in-ireland"],
    "uk-travel-eu": ["o", "UK Government (GOV.UK)", "n.d.", "Travelling to the EU and Schengen area", "https://www.gov.uk/travel-to-eu-schengen-area"],

    // France
    "fr-decree-2026-526": ["o", "Légifrance", "2026, June 22", "Décret n° 2026-526 portant actualisation et indexation du niveau de ressources ... pour un motif d'études", "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054300340"],
    "fr-cf-funds-2026": ["o", "Campus France Japon", "2026", "Modification du montant des ressources exigées pour les demandes de visa étudiant à compter du 1er août 2026", "https://www.japon.campusfrance.org/fr/modification-du-montant-des-ressources-exigees-pour-les-demandes-de-visa-etudiant-a-compter-du-1er"],
    "fr-sp-f2231": ["o", "Service-Public.fr", "2026", "Foreign student in France: long-stay visa or residence permit", "https://www.service-public.gouv.fr/particuliers/vosdroits/F2231?lang=en"],
    "fr-sp-r52684": ["o", "Service-Public.fr", "2026", "Validate a long-stay visa as a residence permit (VLS-TS) and pay the fee", "https://www.service-public.gouv.fr/particuliers/vosdroits/R52684?lang=en"],
    "fr-sp-a18881": ["o", "Service-Public.fr", "2026", "Titres de séjour : augmentation du montant des taxes au 1er mai 2026", "https://www.service-public.gouv.fr/particuliers/actualites/A18881?lang=en"],
    "fr-sp-f2713": ["o", "Service-Public.fr", "2026", "Can a non-European student work in France?", "https://www.service-public.gouv.fr/particuliers/vosdroits/F2713?lang=en"],
    "fr-sp-f17319": ["o", "Service-Public.fr", "2026", "Residence card or VLS-TS: job search / company creation", "https://www.service-public.gouv.fr/particuliers/vosdroits/F17319?lang=en"],
    "fr-cvec": ["o", "Étudiant.gouv", "2026", "Do you have to pay the CVEC contribution?", "https://www.etudiant.gouv.fr/en/do-you-have-pay-cvec-contribution-955"],
    "fr-cf-validate": ["o", "Campus France", "n.d.", "How to validate your long-stay visa upon your arrival in France", "https://www.campusfrance.org/en/how-to-validate-your-long-stay-visa-visa-long-sejour-upon-your-arrival-in-france"],
    "fr-fv-student": ["o", "France-Visas", "n.d.", "Student", "https://france-visas.gouv.fr/en/etudiant"],
    "fr-fv-fees": ["o", "France-Visas", "n.d.", "Frais de visa (visa fee table)", "https://france-visas.gouv.fr/documents/d/france-visas/frais-de-visa-francais"],
    "fr-cf-eef": ["o", "Campus France", "n.d.", "Which countries are affected by the \"Etudes en France\" procedure?", "https://www.campusfrance.org/en/faq/which-countries-are-affected-by-the-etudes-en-france-studying-in-france-procedure"],
    "fr-cf-eef-proc": ["o", "Campus France", "n.d.", "\"Studying in France\" procedure", "https://www.campusfrance.org/en/application-etudes-en-france-procedure"],
    "fr-cf-noneef": ["o", "Campus France", "n.d.", "Enrolment without the \"Studying in France\" procedure", "https://www.campusfrance.org/en/application-non-EU-student-living-outside-EU-without-etudes-en-France-procedure"],

    // Germany
    "de-ffo-sperrkonto": ["o", "Federal Foreign Office", "n.d.", "Opening and closing a blocked bank account (Sperrkonto)", "https://www.auswaertiges-amt.de/en/sperrkonto-388600"],
    "de-daad-costs": ["o", "DAAD", "n.d.", "Costs of education and living", "https://www.daad.de/en/studying-in-germany/living-in-germany/finances/"],
    "de-ffo-visa": ["o", "Federal Foreign Office", "n.d.", "Applying for a visa: general information (fees)", "https://www.auswaertiges-amt.de/en/visa-service/-/215870"],
    "de-csp-study": ["o", "Federal Foreign Office (Consular Services Portal)", "n.d.", "Visa for study purposes and seeking a university place", "https://digital.diplo.de/studium"],
    "de-mig-students": ["o", "Make it in Germany (Federal Government)", "n.d.", "Students from abroad: access to the labour market", "https://www.make-it-in-germany.com/en/looking-for-foreign-professionals/entering/admission-labour-market/students"],
    "de-mig-after": ["o", "Make it in Germany (Federal Government)", "n.d.", "Prospects after graduation: seeking employment", "https://www.make-it-in-germany.com/en/study-training/study/prospects/seeking-employment"],
    "de-berlin-permit": ["o", "Service Berlin", "n.d.", "Residence permit for the purpose of full-time studies", "https://service.berlin.de/dienstleistung/305244/en/"],
    "de-uk-41": ["o", "German Embassy London", "n.d.", "D-Visa: University studies (visa-free privilege for certain nationals)", "https://uk.diplo.de/uk-en/02/university-studies-2449178"],
    "de-bamf-entry": ["o", "Federal Office for Migration and Refugees", "n.d.", "Entry regulations for Germany", "https://www.bamf.de/EN/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Migrathek/Einreisebestimmungen/einreisebestimmungen-node.html"],
    "de-aps-india": ["o", "APS India (German Embassy New Delhi)", "n.d.", "FAQs: Academic Evaluation Centre", "https://aps-india.de/faqs/"],
    "de-aps-china": ["o", "APS China (German Embassy Beijing)", "n.d.", "Akademische Prüfstelle", "https://www.aps.org.cn/"],
    "de-aps-vietnam": ["o", "German Embassy Hanoi", "n.d.", "Akademische Prüfstelle (APS) in Vietnam", "https://vietnam.diplo.de/vn-de/willkommen/aktuelles/aps/1236800"],
    "de-dhaka-faq": ["o", "German Embassy Dhaka", "2026", "FAQ: Student visa", "https://dhaka.diplo.de/bd-en/service/2689586-2689586"],
    "de-kyiv": ["o", "German Embassy Kyiv", "n.d.", "Visa information in English", "https://ukraine.diplo.de/ua-de/service/05-visaeinreise/2305172-2305172"],

    // Netherlands
    "nl-ind-student": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Student residence permit for university or higher professional education", "https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education"],
    "nl-ind-mvv": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "MVV exemptions", "https://ind.nl/en/mvv-exemptions"],
    "nl-ind-income": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Income requirements study", "https://ind.nl/en/income-requirements-study"],
    "nl-ind-2026": ["o", "Immigration and Naturalisation Service (IND)", "2025", "Fees and required amounts for 2026 known", "https://ind.nl/en/news/fees-and-required-amounts-for-2026-known"],
    "nl-ind-fees": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Fees: costs of an application", "https://ind.nl/en/fees-costs-of-an-application"],
    "nl-ind-orientation": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Residence permit for orientation year", "https://ind.nl/en/residence-permits/work/residence-permit-for-orientation-year"],
    "nl-ind-intl-students": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "International students and the IND", "https://ind.nl/en/about-us/background-articles/international-students-and-the-ind"],
    "nl-business-twv": ["o", "Business.gov.nl", "n.d.", "Work permit (TWV)", "https://business.gov.nl/regulations/work-permit-employees/"],
    "nl-nw-mvv": ["o", "NetherlandsWorldwide", "n.d.", "Applying for an MVV visa sticker for the Netherlands: choose your country", "https://www.netherlandsworldwide.nl/visa-the-netherlands/mvv-long-stay"],
    "nl-rug-fee": ["o", "University of Groningen", "2026", "Application procedure: MVV and residence permit", "https://www.rug.nl/education/application-enrolment-tuition-fees/admission/procedures/application-informatie/visa-immigration/application-procedure-mvv-and-residence-permit?lang=en"],
    "nl-studypath": ["s", "StudyPath", "2026", "Dutch MVV visa guide 2026", "https://studypath.nl/guides/mvv-visa"],

    // Spain
    "es-sheet1": ["o", "Ministerio de Inclusión, Seguridad Social y Migraciones", "n.d.", "Hoja 1: Autorización de estancia de larga duración para estudios superiores", "https://www.inclusion.gob.es/en/web/migraciones/w/estancia-por-estudios"],
    "es-sheet4bis": ["o", "Ministerio de Inclusión, Seguridad Social y Migraciones", "n.d.", "Hoja 4 bis: Acceso al empleo de titulares de una autorización de estancia por estudios", "https://www.inclusion.gob.es/en/web/migraciones/w/hoja-4-bis-acceso-al-empleo-de-las-personas-titulares-de-una-autorizacion-de-estancia-de-larga-duracion-por-estudios-movilidad-de-alumnos-servicios-de-voluntariado-o-actividades-formativas"],
    "es-sheet20": ["o", "Ministerio de Inclusión, Seguridad Social y Migraciones", "n.d.", "Hoja 20: Autorización de residencia para búsqueda de empleo o inicio de proyecto empresarial", "https://www.inclusion.gob.es/en/web/migraciones/w/20.-autorizacion-de-residencia-para-busqueda-de-empleo-o-inicio-de-proyecto-empresarial"],
    "es-guide": ["o", "Ministerio de Inclusión, Seguridad Social y Migraciones", "2025", "Guía de visado y autorización de estancia de larga duración (estudiantes)", "https://www.inclusion.gob.es/documents/410169/6828741/Gu%C3%ADa+Estudiantes.pdf/b6a0c88d-c689-6ce4-9888-6f198b32f513?t=1752143214552"],
    "es-rd": ["o", "Boletín Oficial del Estado", "2024", "Real Decreto 1155/2024 (Reglamento de Extranjería)", "https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099"],
    "es-iprem-2026": ["o", "Consulado General de España en Los Ángeles", "2026", "IPREM 2026: 600,00 € al mes", "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Documents/IPREM.pdf"],
    "es-consulate-req": ["o", "Consulado General de España en Casablanca", "n.d.", "Requisitos visado de estudios", "https://www.exteriores.gob.es/Consulados/casablanca/es/Consulado/PublishingImages/Paginas/Visados/REQUISITOS%20VISADO%20ESTUDIOS.pdf"],
    "es-santiago": ["o", "Consulado General de España en Santiago de Chile", "n.d.", "Visados nacionales: visado de estudios", "https://www.exteriores.gob.es/Consulados/santiagodechile/es/ServiciosConsulares/Paginas/index.aspx?scca=Visados&scco=Chile&scd=260&scs=Visados+Nacionales+-+Visado+de+estudios"],
    "es-chile-fees": ["o", "Consulado General de España en Santiago de Chile", "2026", "Listado de tasas consulares (a partir del 1 de enero de 2026)", "https://www.exteriores.gob.es/DocumentosAuxiliaresSC/Chile/SANTIAGO%20DE%20CHILE%20(C)/TASAS%20CONSULARES.pdf"],
    "es-ankara": ["o", "Embajada de España en Ankara", "n.d.", "Visados nacionales: visado de estudios", "https://www.exteriores.gob.es/Embajadas/ankara/es/ServiciosConsulares/Paginas/index.aspx?scca=Visados&scco=Turqu%C3%ADa&scd=12&scs=Visados+Nacionales+-+Visado+de+estudios"],

    // Italy
    "it-cons-ba-2026": ["o", "Consolato Generale d'Italia a Buenos Aires", "2026", "Studenti internazionali: nuove indicazioni su visto e immatricolazione per gli anni accademici 2026/2027 e 2027/2028", "https://consbuenosaires.esteri.it/it/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/studenti-internazionali-nuove-indicazioni-su-visto-e-immatricolazione-per-gli-anni-accademici-2026-2027-e-2027-2028/"],
    "it-tunis-2026": ["o", "Ambasciata d'Italia a Tunisi", "2026, June", "Iscriversi alle università italiane a.a. 2026/2027: condizioni per la concessione del visto per studio", "https://ambtunisi.esteri.it/it/news/dall_ambasciata/2026/06/iscriversi-alle-universita-italiane-a-a-2026-2027-condizioni-per-la-concessione-del-visto-per-studio-immatricolazione-universitaria/"],
    "it-universitaly": ["o", "Universitaly (Ministry of University and Research)", "n.d.", "Studenti stranieri", "https://www.universitaly.it/it/studenti-stranieri"],
    "it-work": ["o", "Integrazione Migranti (Ministry of Labour)", "n.d.", "È possibile lavorare con un permesso per motivi di studio?", "https://integrazionemigranti.gov.it/it-it/Ricerca-news/Dettaglio-news/id/3085/-possibile-lavorare-con-un-permesso-per-motivi-di-studio-E-svolgere-un-tirocinio"],
    "it-study-norm": ["o", "Integrazione Migranti (Ministry of Labour)", "n.d.", "Studio (norme)", "https://www.integrazionemigranti.gov.it/it-it/Ricerca-norme/Dettaglio-norma/id/14/Studio"],
    "it-prefettura-conv": ["o", "Prefettura (Ministry of the Interior)", "2024", "Vademecum: conversioni dei permessi di soggiorno", "https://prefettura.interno.gov.it/sites/default/files/31/2024-01/vademecum_conversioni_dei_permessi_di_soggiorno.pdf"],
    "it-polizia-costs": ["o", "Polizia di Stato", "n.d.", "Come, dove e quanto costa (permesso di soggiorno)", "https://www.poliziadistato.it/articolo/come-dove-e-quanto-costa"],
    "it-portale-costs": ["o", "Portale Immigrazione", "n.d.", "Tabelle costi", "https://www.portaleimmigrazione.it/ITA/tabelleCosti.html"],
    "it-interno-visa": ["o", "Ministero dell'Interno", "n.d.", "Visto e permesso di soggiorno", "https://www.interno.gov.it/it/temi/immigrazione-e-asilo/modalita-dingresso/visto-e-permesso-soggiorno"],
    "it-ssn-700": ["o", "Integrazione Migranti (Ministry of Labour)", "n.d.", "DDL Bilancio: aumenta il contributo per l'iscrizione volontaria al SSN", "https://integrazionemigranti.gov.it/it-it/Ricerca-news/Dettaglio-news/id/3457/DDl-Bilancio-aumenta-il-contributo-per-liscrizione-volontaria-al-SSN"],
    "it-salute": ["o", "Ministero della Salute", "n.d.", "Assistenza ai cittadini dei Paesi extra UE in Italia", "https://www.salute.gov.it/new/it/tema/assistenza-sanitaria-paesi-extra-ue/assistenza-ai-cittadini-dei-paesi-extra-ue-italia/"],
    "it-visto": ["o", "Ministero degli Affari Esteri", "n.d.", "Visa for Italy", "https://vistoperitalia.esteri.it/"],
    "it-hanoi-visa": ["o", "Ambasciata d'Italia ad Hanoi", "n.d.", "Pre-enrollments and student visas", "https://ambhanoi.esteri.it/en/italia-e-vietnam/diplomazia-culturale/studiare-in-italia/pre-enrollments-and-student-visas/"],
    "it-brasilia-visa": ["o", "Ambasciata d'Italia a Brasilia", "n.d.", "Tipos de vistos de longa duração (tipo D)", "https://ambbrasilia.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/visto-di-lunga-durata-tipo-d/tipi-di-visto-di-lunga-durata-tipo-d/"],
    "it-iran-2026": ["o", "Ambasciata d'Italia a Mascate", "2026, May", "Visa application for Iranian citizens", "https://ambmascate.esteri.it/en/news/dall_ambasciata/2026/05/visa-application-for-iranian-citizens/"],
    "it-connectsaqib": ["s", "ConnectSaqib", "2026, June 2", "Italy increases student visa financial requirement to €10,179.85", "https://connectsaqib.com/2026/06/02/italy-increases-student-visa-financial-requirement-to-e10179-85-what-international-students-need-to-know-in-2026/"],

    // Ireland
    "ie-visa-list": ["o", "Immigration Service Delivery", "n.d.", "Visa & non-visa required nationalities", "https://www.irishimmigration.ie/visa-non-visa-required-nationalities/"],
    "ie-visa-offices": ["o", "Immigration Service Delivery", "n.d.", "Visa offices", "https://www.irishimmigration.ie/visa-offices/"],
    "ie-longterm-visa": ["o", "Immigration Service Delivery", "n.d.", "How to apply for a long-term study visa", "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-visa-options/how-to-apply-for-long-term-study-visa/"],
    "ie-finances": ["o", "Immigration Service Delivery", "n.d.", "Information on student finances", "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-options/a-fee-paying-private-primary-or-secondary-school/information-on-student-finances/"],
    "ie-finance-2025": ["o", "Immigration Service Delivery", "2025", "Reminder on student finance requirements from 30 June 2025", "https://www.irishimmigration.ie/reminder-on-student-finance-requirements-from-30-june-2025/"],
    "ie-insurance": ["o", "Immigration Service Delivery", "n.d.", "Private medical insurance", "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-options/a-fee-paying-private-primary-or-secondary-school/private-medical-insurance/"],
    "ie-student-perm": ["o", "Immigration Service Delivery", "n.d.", "Student permission", "https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/student-permission/"],
    "ie-ilep": ["o", "Immigration Service Delivery", "n.d.", "Interim List of Eligible Programmes (ILEP)", "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-options/interim-list-of-eligible-programmes-ilep/"],
    "ie-trusted": ["o", "Immigration Service Delivery", "2026, February", "Policy statement: TrustEd Ireland and immigration requirements", "https://www.irishimmigration.ie/wp-content/uploads/2026/02/Policy-Statement-TrustEd-Ireland-and-Immigration-Requirements.pdf"],
    "ie-1g": ["o", "Immigration Service Delivery", "n.d.", "Third level graduate programme", "https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/third-level-graduate-programme/"],
    "ie-fees": ["o", "Immigration Service Delivery", "n.d.", "Preclearance and entry visa fees", "https://www.irishimmigration.ie/preclearance-and-entry-visas-fees/"],
    "ie-register": ["o", "Immigration Service Delivery", "n.d.", "Registering your immigration permission for the first time", "https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/information-on-registering-your-immigration-permission-for-the-first-time/"],
    "ie-bq": ["o", "Immigration Service Delivery", "n.d.", "Burgh Quay appointments", "https://www.irishimmigration.ie/burgh-quay-appointments/"],
    "ie-za": ["o", "Immigration Service Delivery", "2024", "Visa requirement for nationals of Botswana and South Africa", "https://www.irishimmigration.ie/visa-requirement-for-nationals-of-botswana-and-south-africa/"],
    "ie-ukr": ["o", "Immigration Service Delivery", "n.d.", "FAQs for Ukraine nationals and residents of Ukraine", "https://www.irishimmigration.ie/faqs-for-ukraine-nationals-and-residents-of-ukraine/"],
    "ie-cta": ["o", "Department of Foreign Affairs (gov.ie)", "n.d.", "The Common Travel Area", "https://www.gov.ie/en/department-of-foreign-affairs/publications/the-common-travel-area/"],
    "cy-visa": ["o", "Ministry of Foreign Affairs of Cyprus (Gov.cy)", "n.d.", "Categories of persons and countries whose nationals do not require a visa", "https://www.gov.cy/mfa/en/documents/categories-of-persons-and-countries-whose-nationals-do-not-require-a-visa/"],
    "ie-ssvwp": ["o", "Immigration Service Delivery", "n.d.", "Short stay visa waiver programme", "https://www.irishimmigration.ie/coming-to-visit-ireland/short-stay-visa-waiver-programme/"],

    // Poland
    "pl-funds": ["o", "Wielkopolski Urząd Wojewódzki (Department for Foreigners)", "n.d.", "Sufficient financial resources for a student", "https://migrant.poznan.uw.gov.pl/en/slownik-pojec/sufficient-financial-resources-student"],
    "pl-uw-funds": ["o", "University of Warsaw", "n.d.", "Step 2: Proof of sufficient financial resources", "https://welcome.uw.edu.pl/4-steps-to-legalise-your-stay-step-2-proof-of-sufficient-financial-resources/"],
    "pl-visa-fee-2026": ["o", "Embassy of Poland in Israel (Gov.pl)", "2025", "New consular fees from January 1, 2026: what is changing?", "https://www.gov.pl/web/israel/new-consular-fees-from-january-1-2026--what-is-changing"],
    "pl-visa-fee-2024": ["o", "Ministry of Foreign Affairs of Poland", "2024", "Increase in national visa fees", "https://www.gov.pl/web/diplomacy/increase-in-national-visa-fees"],
    "pl-udsc-fees": ["o", "Office for Foreigners (UdSC)", "n.d.", "Information on stamp duty and residence card issuance fees", "https://www.gov.pl/web/udsc-en/information-on-stamp-duty-and-residence-card-issuance-fees"],
    "pl-mos-studies": ["o", "MOS (Office for Foreigners)", "n.d.", "Temporary residence permit for the purpose of studies", "https://mos.cudzoziemcy.gov.pl/en/informacje/na-studia_EN"],
    "pl-mos-only": ["o", "Mazowiecki Urząd Wojewódzki (Migrant WSC)", "n.d.", "Applications for temporary residence only via MOS", "https://en.migrant.wsc.mazowieckie.pl/pl/messages/change-in-the-method-of-submitting-applications-for-temporary-permanent-residence-and-long-term-residence"],
    "pl-work": ["o", "Office for Foreigners (UdSC)", "n.d.", "Work: student", "https://www.gov.pl/web/udsc-en/work-student"],
    "pl-graduate": ["o", "Office for Foreigners (UdSC)", "n.d.", "Permit for temporary residence: graduate", "https://www.gov.pl/web/udsc-en/permit-for-temporary-residence--graduate"],
    "pl-b2": ["o", "Ministry of Science and Higher Education", "2025, July 31", "Regulation of 30 July 2025 on documents certifying knowledge of the language of instruction", "https://www.gov.pl/web/nauka/rozporzadzenie-ministra-nauki-i-szkolnictwa-wyzszego-z-dnia-30-lipca-2025-r-w-sprawie-rodzajow-dokumentow-poswiadczajacych-znajomosc-jezyka-w-ktorym-odbywa-sie-ksztalcenie-na-studiach-zostalo-ogloszone-w-dniu-31-lipca-2025-r-w-dzienniku-ustaw-rzeczypospolitej-polskiej-pod-poz-1045"],
    "pl-study-gov": ["o", "Study in Poland (NAWA)", "n.d.", "Visa and application", "https://study.gov.pl/visa-application"],
    "pl-iran-visa": ["o", "Embassy of Poland in Iran (Gov.pl)", "n.d.", "D-type national visa", "https://www.gov.pl/web/iran-en/d-type-national-visa"],
    "pl-dtype-visa": ["o", "Polish embassies and consulates (Gov.pl)", "n.d.", "D-Type national visa", "https://www.gov.pl/web/usa-en/d-type-national-visa"],
    "ecb-fx": ["o", "European Central Bank", "2026, November 27", "Euro foreign exchange reference rates", "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"],
    "pl-notes": ["s", "Notes from Poland", "2025, June 2", "Poland introduces tougher new rules for foreign students and economic migrants", "https://notesfrompoland.com/2025/06/02/poland-introduces-tougher-new-rules-for-foreign-students-and-economic-migrants/"],

    // Sweden
    "se-mv-apply": ["o", "Swedish Migration Agency", "2026", "Apply for a residence permit for studies at higher education", "https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html"],
    "se-mv-rules": ["o", "Swedish Migration Agency", "2026, May 25", "New rules for residence permits for studies in higher education", "https://www.migrationsverket.se/nyheter/news-archive/2026-05-25-new-rules-for-residence-permits-for-studies-in-higher-education.html"],
    "se-sis-rules": ["o", "Study in Sweden (Swedish Institute)", "2026", "New rules for residence permits for studies", "https://studyinsweden.se/news/new-rules-for-residence-permits-for-studies/"],
    "se-mv-jobseek": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permit to seek employment after completing your studies in Sweden", "https://www.migrationsverket.se/en/you-want-to-extend/study/look-for-work-after-completing-your-studies-in-sweden.html"],
    "se-ua-fee": ["o", "University Admissions in Sweden", "n.d.", "Pay your application fee", "https://www.universityadmissions.se/en/fees-scholarships-residence-permit/pay-your-application-fee/"],
    "se-ua-dates": ["o", "University Admissions in Sweden", "n.d.", "Key dates and deadlines", "https://www.universityadmissions.se/en/key-dates-and-deadlines/"],
    "se-mdu": ["o", "Mälardalen University", "2026", "Useful information for new students (maintenance requirement)", "https://www.mdu.se/en/malardalen-university/student/new-student/new-in-sweden/useful-information"],
    "se-kau": ["o", "Karlstad University", "2026", "Living costs", "https://www.kau.se/en/education/study-us/living-sweden/living-costs"],

    // Basic guides (national authorities)
    "b-aut": ["o", "Austrian Federal Government (migration.gv.at)", "n.d.", "Study in Austria", "https://www.migration.gv.at/en/living-and-working-in-austria/study-in-austria/"],
    "b-bel": ["o", "Immigration Office (IBZ)", "n.d.", "Immigration Office", "https://dofi.ibz.be/en"],
    "b-bgr": ["o", "Ministry of Foreign Affairs of Bulgaria", "n.d.", "Studying in Bulgaria", "https://www.mfa.bg/en/155"],
    "b-hrv": ["o", "Ministry of the Interior of Croatia", "n.d.", "Biometric residence permit", "https://mup.gov.hr/aliens-281621/stay-and-work/biometric-residence-permit/281683"],
    "b-cyp": ["o", "Migration Department (Gov.cy)", "n.d.", "Students", "https://www.gov.cy/mip-md/en/documents/students/"],
    "b-cze": ["o", "Ministry of the Interior of the Czech Republic", "n.d.", "Information for schools and students", "https://www.mvcr.cz/mvcren/article/information-for-schools-and-students.aspx"],
    "b-dnk": ["o", "New to Denmark (SIRI)", "n.d.", "Higher education", "https://www.nyidanmark.dk/en-GB/You-want-to-apply/Study/Higher-Education"],
    "b-est": ["o", "Police and Border Guard Board", "n.d.", "Residence permit for study", "https://www.politsei.ee/en/instructions/residence-permit-for-study"],
    "b-fin": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Studying in Finland", "https://migri.fi/en/studying-in-finland"],
    "b-grc": ["o", "Ministry of Migration and Asylum", "n.d.", "Categories of residence permits for third-country nationals", "https://migration.gov.gr/en/migration-policy/metanasteusi-stin-ellada/katigories-adeion-diamonis-politon-triton-choron-dikaiologitika%E2%80%8B/"],
    "b-hun": ["o", "National Directorate-General for Aliens Policing", "n.d.", "Residence of the student, pupil", "https://oif.gov.hu/factsheets/residence-of-the-student-pupil"],
    "b-lva": ["o", "Office of Citizenship and Migration Affairs", "n.d.", "Studies", "https://www.pmlp.gov.lv/en/studies"],
    "b-ltu": ["o", "Migration Department of Lithuania", "n.d.", "I'm a student", "https://www.migracija.lt/en/esu-studentas1"],
    "b-lux": ["o", "Guichet.lu", "n.d.", "Conditions for residence in Luxembourg for students from third countries", "https://guichet.public.lu/en/citoyens/immigration/plus-3-mois/ressortissant-tiers/etudiant/etudiant-pays-tiers.html"],
    "b-mlt": ["o", "Identità", "n.d.", "Non-employment permits: study, research, trainees, volunteers & interns", "https://identita.gov.mt/expatriates-unit-main-page/noneu-nationals/non-employment-permits/study-research-trainees-volunteers-interns/"],
    "b-prt": ["o", "Ministério dos Negócios Estrangeiros (Portugal)", "n.d.", "National visas: type of visa", "https://vistos.mne.gov.pt/en/national-visas/general-information/type-of-visa"],
    "b-rou": ["o", "General Inspectorate for Immigration", "n.d.", "Studies", "https://igi.mai.gov.ro/en/studies/"],
    "b-svk": ["o", "Ministry of the Interior of the Slovak Republic", "n.d.", "Residence of a foreigner", "https://www.minv.sk/?residence-of-an-foreigner="],
    "b-svn": ["o", "InfoTujci (Government of Slovenia)", "n.d.", "Temporary residence permit", "https://infotujci.si/en/third-country-nationals/temporary-residence-permit/"],
    // More official pages by destination (shown under "More official pages" in each result)
    "m-eup-1": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Austria", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-austria_en"],
    "m-eup-2": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Belgium", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-belgium_en"],
    "m-eup-3": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Bulgaria", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-bulgaria_en"],
    "m-eup-4": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Croatia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-croatia_en"],
    "m-eup-5": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Cyprus", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-cyprus_en"],
    "m-eup-6": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Czechia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-czechia_en"],
    "m-eup-7": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Estonia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-estonia_en"],
    "m-eup-8": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Finland", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-finland_en"],
    "m-eup-9": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in France", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-france_en"],
    "m-eup-10": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Germany", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-germany_en"],
    "m-eup-11": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Greece", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-greece_en"],
    "m-eup-12": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Hungary", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-hungary_en"],
    "m-eup-13": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Ireland", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-ireland_en"],
    "m-eup-14": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Italy", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-italy_en"],
    "m-eup-15": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Latvia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-latvia_en"],
    "m-eup-16": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Lithuania", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-lithuania_en"],
    "m-eup-17": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Luxembourg", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-luxembourg_en"],
    "m-eup-18": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Malta", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-malta_en"],
    "m-eup-19": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in the Netherlands", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-netherlands_en"],
    "m-eup-20": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Poland", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-poland_en"],
    "m-eup-21": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Portugal", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-portugal_en"],
    "m-eup-22": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Romania", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-romania_en"],
    "m-eup-23": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Slovakia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-slovakia_en"],
    "m-eup-24": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Slovenia", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-slovenia_en"],
    "m-eup-25": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Spain", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-spain_en"],
    "m-eup-26": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Student in Sweden", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-sweden_en"],
    "m-fra-1": ["o", "Campus France", "n.d.", "Where to live during your stay", "https://www.campusfrance.org/en/student-housing-france"],
    "m-fra-2": ["o", "Campus France", "n.d.", "Checklist: Prepare your arrival in France", "https://www.campusfrance.org/en/organise-arrival-France"],
    "m-fra-3": ["o", "Campus France", "n.d.", "Temporary resident permit (APS)", "https://www.campusfrance.org/en/temporary-resident-permit-aps"],
    "m-fra-4": ["o", "Campus France", "n.d.", "Working while studying in France", "https://www.campusfrance.org/en/working-student"],
    "m-fra-5": ["o", "Campus France", "n.d.", "Practical information and daily life of migrant students in France", "https://www.campusfrance.org/en/practical-information-daily-life-migrant-students"],
    "m-fra-6": ["o", "Campus France", "n.d.", "10 things you need to know about the Student and Campus Life Contribution (CVEC)", "https://www.campusfrance.org/en/10-things-you-need-to-know-about-the-student-and-campus-life-contribution-cvec"],
    "m-fra-7": ["o", "Campus France", "n.d.", "Healthcare, student social security and complementary insurance", "https://www.campusfrance.org/en/healthcare-student-social-security"],
    "m-fra-8": ["o", "Ameli (French health insurance)", "n.d.", "Étudier en France : vos droits et démarches", "https://www.ameli.fr/essonne/assure/droits-demarches/europe-international/protection-sociale-france/vous-venez-etudier-en-france"],
    "m-deu-1": ["o", "DAAD", "n.d.", "Healthcare and health insurance", "https://www.daad.de/en/study-and-research-in-germany/plan-your-studies/health-insurance/"],
    "m-deu-2": ["o", "DAAD", "n.d.", "Destination Germany [Arriving in Germany]", "https://www.daad.de/ziel-deutschland/pages/en/ankommen.html"],
    "m-deu-3": ["o", "DAAD", "n.d.", "Destination Germany [Daily life]", "https://www.daad.de/ziel-deutschland/pages/en/alltag.html"],
    "m-deu-4": ["o", "DAAD", "n.d.", "Requirements overview", "https://www.daad.de/en/studying-in-germany/requirements/overview/"],
    "m-deu-5": ["o", "DAAD", "n.d.", "Studienkollegs (preparatory courses) in Germany", "https://www.daad.de/en/studying-in-germany/requirements/studienkollegs/"],
    "m-deu-6": ["o", "Service Berlin (Berlin.de)", "n.d.", "Residence permit to seek a job following a stay in Germany", "https://service.berlin.de/dienstleistung/324661/en/"],
    "m-deu-7": ["o", "Service Berlin (Berlin.de)", "n.d.", "Residence permit for attending a language course", "https://service.berlin.de/dienstleistung/324289/en/"],
    "m-deu-8": ["o", "Federal Office for Migration and Refugees (BAMF)", "n.d.", "Studying and working in Germany", "https://www.bamf.de/SharedDocs/Anlagen/EN/Integration/bildung-und-beruf-in-deutschland.pdf?__blob=publicationFile&v=12"],
    "m-deu-9": ["o", "Deutsches Studierendenwerk", "n.d.", "Accommodation and studies", "https://www.studierendenwerke.de/en/topics/accomodation/accommodation-and-studies"],
    "m-deu-10": ["o", "Deutsches Studierendenwerk", "n.d.", "Job regulations for international students in Germany", "https://www.studierendenwerke.de/fileadmin/user_upload/Jobs_internationale_Studierende_eng_bf.pdf"],
    "m-nld-1": ["o", "Study in NL (Nuffic)", "n.d.", "Information package", "https://www.studyinnl.org/information-package"],
    "m-nld-2": ["o", "Study in NL (Nuffic)", "n.d.", "Healthcare insurance", "https://www.studyinnl.org/plan-your-stay/healthcare-insurance"],
    "m-nld-3": ["o", "Study in NL (Nuffic)", "n.d.", "How to apply", "https://www.studyinnl.org/plan-your-stay/how-to-apply"],
    "m-nld-4": ["o", "Study in NL (Nuffic)", "n.d.", "To do after arrival", "https://www.studyinnl.org/life-in-nl/to-do-after-arrival"],
    "m-nld-5": ["o", "Study in NL (Nuffic)", "n.d.", "Financing your studies", "https://www.studyinnl.org/finances/financing-your-studies"],
    "m-nld-6": ["o", "Study in NL (Nuffic)", "n.d.", "Working after your studies", "https://www.studyinnl.org/after-your-studies/working-after-your-studies"],
    "m-nld-7": ["o", "Study in NL (Nuffic)", "n.d.", "Tuition fees", "https://www.studyinnl.org/finances/tuition-fees"],
    "m-nld-8": ["o", "Government of the Netherlands", "n.d.", "Residence permit for the orientation year as a highly educated migrant seeking employment", "https://www.government.nl/themes/migration-and-travel/immigration-to-the-netherlands/options-for-entrepreneurs-and-employees-from-abroad/orientation-year-highly-educated-persons"],
    "m-nld-9": ["o", "Nuffic", "2026", "International students in the Netherlands 2026", "https://www.nuffic.nl/en/research-facts-and-figures/research/international-students-in-the-netherlands-2026"],
    "m-nld-10": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Frequently asked questions", "https://ind.nl/en/service-contact/frequently-asked-questions"],
    "m-nld-11": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Coming to study in the Netherlands", "https://ind.nl/en/forms/3087.pdf"],
    "m-nld-12": ["o", "DUO (Dutch Education Executive Agency)", "n.d.", "Tuition fees", "https://duo.nl/particulier/tuition-fees.jsp"],
    "m-nld-13": ["o", "DUO (Dutch Education Executive Agency)", "n.d.", "Paying course fees", "https://duo.nl/particulier/course-fees"],
    "m-esp-1": ["o", "Consulate General of Spain in Los Angeles", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-2": ["o", "Consulate General of Spain in Manchester", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/Manchester/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-3": ["o", "Consulate General of Spain in London", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/londres/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-4": ["o", "Consulate General of Spain in Chicago", "n.d.", "Student visa", "https://www.exteriores.gob.es/Consulados/chicago/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-5": ["o", "Consulate General of Spain in Houston", "n.d.", "Student visa", "https://www.exteriores.gob.es/Consulados/houston/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-6": ["o", "Consulate General of Spain in San Francisco", "n.d.", "Student visa", "https://www.exteriores.gob.es/Consulados/sanfrancisco/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-7": ["o", "Consulate General of Spain in Hamburg", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/hamburgo/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-8": ["o", "Embassy of Spain in New Delhi", "n.d.", "Study visa", "https://www.exteriores.gob.es/Embajadas/nuevadelhi/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-9": ["o", "Embassy of Spain in Dhaka", "n.d.", "Study visa", "https://www.exteriores.gob.es/Embajadas/dhaka/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-10": ["o", "Consulate General of Spain in Mumbai", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/mumbai/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-11": ["o", "Embassy of Spain in Canberra", "n.d.", "Study visa", "https://www.exteriores.gob.es/Embajadas/canberra/en/ServiciosConsulares/Paginas/Consular/Visado-de-estudios.aspx"],
    "m-esp-12": ["o", "Boletín Oficial del Estado", "2022, October 18", "Real Decreto 889/2022 on the homologation, equivalence and validation of university studies from foreign education systems", "https://www.boe.es/buscar/doc.php?id=BOE-A-2022-17045"],
    "m-esp-13": ["o", "Boletín Oficial del Estado", "2026, November 26", "Real Decreto 1074/2026 on the academic and professional recognition of official university degrees obtained in foreign university systems", "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-25029"],
    "m-ita-1": ["o", "Universitaly", "n.d.", "Foreign students", "https://www.universitaly.it/en/studenti-stranieri"],
    "m-ita-2": ["o", "Ministry of Foreign Affairs and International Cooperation", "2026, March", "Scholarships for foreign students and Italian citizens living abroad (IRE) 2026/27", "https://www.esteri.it/wp-content/uploads/2026/03/Bando-26-27-ENG.pdf"],
    "m-ita-3": ["o", "Ministry of Universities and Research", "2024", "Circular 2024-2025: entry, stay and enrolment of international students", "https://ambmaputo.esteri.it/wp-content/uploads/2024/05/Circolare-2024-2025-Ingresso-soggiorno-immatricolazione-studenti-internazionali-EN.pdf"],
    "m-ita-4": ["o", "Embassy of Italy in Islamabad", "2026, May", "New procedures for enrolment in higher education courses in Italy for international students, academic year 2026-2027", "https://ambislamabad.esteri.it/en/news/dall_ambasciata/2026/05/new-procedures-for-enrolment-in-higher-education-courses-in-italy-for-international-students-academic-year-2026-2027-documentary-requirements-and-opening-of-applications/"],
    "m-ita-5": ["o", "Consulate General of Italy in Melbourne", "2026, June", "Notice for the new procedures for enrollment in higher education courses in Italy for international students, academic year 2026/2027", "https://consmelbourne.esteri.it/en/news/dal_consolato/2026/06/notice-for-the-new-procedures-for-enrollment-in-higher-education-courses-in-italy-for-international-students-for-the-academic-year-2026-2027/"],
    "m-ita-6": ["o", "Consulate General of Italy in Melbourne", "2026, June", "Visa procedures for international students", "https://consmelbourne.esteri.it/en/news/dal_consolato/2026/06/visa-procedures-for-international-students/"],
    "m-ita-7": ["o", "Embassy of Italy in Dar es Salaam", "n.d.", "University pre-enrolment procedures", "https://ambdaressalaam.esteri.it/en/italia-e-tanzania/diplomazia-culturale/studiare-in-italia/preiscrizione-universitaria/"],
    "m-ita-8": ["o", "Consulate General of Italy in Mumbai", "n.d.", "Study in Italy", "https://consmumbai.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/study-in-italy/"],
    "m-ita-9": ["o", "Embassy of Italy in Beijing", "n.d.", "Study in Italy", "https://ambpechino.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/studiare-in-italia/"],
    "m-ita-10": ["o", "Consulate General of Italy in Chongqing", "n.d.", "Studying in Italy", "https://conschongqing.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/studying-in-italy/"],
    "m-ita-11": ["o", "Consulate General of Italy in Canton", "n.d.", "Study in Italy", "https://conscanton.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/studiare-in-italia/"],
    "m-ita-12": ["o", "Embassy of Italy in Kuala Lumpur", "n.d.", "Studiare in Italia", "https://ambkualalumpur.esteri.it/en/italia-e-malesia/diplomazia-culturale/studiare-in-italia/"],
    "m-ita-13": ["o", "Consulate General of Italy in Houston", "n.d.", "Fiscal code (for foreign nationals)", "https://conshouston.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/fiscal-code-for-foreign-nationals/"],
    "m-ita-14": ["o", "Polizia di Stato (Questure)", "2023", "Linee guida: studenti, ricercatori, tirocinanti (permesso di soggiorno)", "https://questure.poliziadistato.it/statics/35/9_linee-guida---studenti_ricercatori_tirocinanti.pdf?lang=it"],
    "m-irl-1": ["o", "Immigration Service Delivery (Ireland)", "n.d.", "Frequently asked questions for students", "https://www.irishimmigration.ie/coming-to-study-in-ireland/frequently-asked-questions-for-students/"],
    "m-irl-2": ["o", "Immigration Service Delivery (Ireland)", "n.d.", "Immigration permission/stamps", "https://www.irishimmigration.ie/registering-your-immigration-permission/information-on-registering/immigration-permission-stamps/"],
    "m-irl-3": ["o", "Immigration Service Delivery (Ireland)", "n.d.", "Planning to study in Ireland?", "https://www.irishimmigration.ie/coming-to-study-in-ireland/what-are-my-study-options/planning-to-study-in-ireland/"],
    "m-irl-4": ["o", "Citizens Information", "n.d.", "Immigration rules for full-time non-EEA students", "https://www.citizensinformation.ie/en/moving-country/moving-to-ireland/studying-in-ireland/immigration-nonEEA-students/"],
    "m-irl-5": ["o", "Citizens Information", "n.d.", "Student visas to study in Ireland", "https://www.citizensinformation.ie/en/moving-country/visas-for-ireland/student-visas/"],
    "m-irl-6": ["o", "Citizens Information", "n.d.", "Residence rights of non-EEA nationals", "https://www.citizensinformation.ie/en/moving-country/moving-to-ireland/rights-of-residence-in-ireland/residence-rights-of-non-eea-nationals-in-ireland/"],
    "m-irl-7": ["o", "Department of Social Protection (gov.ie)", "n.d.", "Get a Personal Public Service (PPS) number", "https://www.gov.ie/en/department-of-social-protection/services/get-a-personal-public-service-pps-number/"],
    "m-irl-8": ["o", "Revenue (Irish Tax and Customs)", "n.d.", "Personal Public Service Number (PPSN)", "https://www.revenue.ie/en/jobs-and-pensions/personal-public-service-number/index.aspx"],
    "m-irl-9": ["o", "Quality and Qualifications Ireland (QQI)", "2023", "Code of practice for the provision of programmes of higher education to international learners", "https://www.qqi.ie/sites/default/files/2024-01/code-of-practice-for-provision-of-programmes-of-higher-education-to-international-learners.pdf"],
    "m-pol-1": ["o", "Study in Poland", "n.d.", "Requirements for foreign applicants", "https://studyinpoland.pl/en/how-to-apply/124-requirements-for-foreign-applicants"],
    "m-pol-2": ["o", "Study in Poland", "n.d.", "Guide for international students", "https://www.studyinpoland.pl/en/how-to-apply/125-guide-for-international-students"],
    "m-pol-3": ["o", "Study in Poland (Gov.pl)", "n.d.", "A step-by-step guide on how to start your studies in Poland", "https://study.gov.pl/how-to-apply"],
    "m-pol-4": ["o", "Study in Poland (Gov.pl)", "n.d.", "Health insurance", "https://study.gov.pl/health-insurance"],
    "m-pol-5": ["o", "National Agency for Academic Exchange (NAWA)", "n.d.", "FAQ: recognition for academic purposes", "https://nawa.gov.pl/en/recognition/recognition-for-academic-purposes/faq-frequently-asked-questions"],
    "m-pol-6": ["o", "MOS (Office for Foreigners)", "n.d.", "Temporary residence and work permit", "https://mos.cudzoziemcy.gov.pl/en/informacje/czasowy-praca_ar/postepowanie_EN"],
    "m-pol-7": ["o", "Greater Poland Voivodeship Office (Poznań)", "n.d.", "Full-time studies", "https://migrant.poznan.uw.gov.pl/en/procedury/full-time-studies"],
    "m-pol-8": ["o", "Greater Poland Voivodeship Office (Poznań)", "n.d.", "University graduates", "https://migrant.poznan.uw.gov.pl/en/procedury/university-graduates"],
    "m-pol-9": ["o", "Polish embassies and consulates (Gov.pl)", "n.d.", "Checklist for Polish national visa: study", "https://www.gov.pl/attachment/c3032696-9952-4fe0-b7b4-2e4a434f711d"],
    "m-swe-1": ["o", "Swedish Institute", "n.d.", "Apply online: Swedish Institute scholarships", "https://apply-scholarships.si.se/"],
    "m-swe-2": ["o", "University Admissions Sweden", "n.d.", "Fees and scholarships", "https://www.universityadmissions.se/en/support-centre/fees-and-scholarships/"],
    "m-swe-3": ["o", "University Admissions Sweden", "n.d.", "Who is required to pay fees?", "https://www.universityadmissions.se/en/fees-scholarships-residence-permit/who-is-required-to-pay-fees/"],
    "m-swe-4": ["o", "University Admissions Sweden", "n.d.", "Fees, scholarships, residence permit", "https://www.universityadmissions.se/en/fees-scholarships-residence-permit/"],
    "m-swe-5": ["o", "University Admissions Sweden", "n.d.", "Instructions regarding the application fee", "https://www.universityadmissions.se/en/fees-scholarships-residence-permit/instructions-regarding-the-application-fee/"],
    "m-swe-6": ["o", "Study in Sweden (Swedish Institute)", "n.d.", "How to apply", "https://studyinsweden.se/plan-your-studies/how-to-apply/"],
    "m-swe-7": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permit for doctoral studies", "https://www.migrationsverket.se/en/you-want-to-apply/study/doctoral-studies.html"],
    "m-swe-8": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permits for family members of someone studying in Sweden", "https://www.migrationsverket.se/en/you-want-to-apply/study/family-who-want-to-apply-afterwards.html"],
    "m-swe-9": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permit in Sweden as a trainee or intern within the context of higher education", "https://www.migrationsverket.se/en/you-want-to-apply/work/temporary-work-in-sweden/traineeships-internships/traineeships-internships-within-the-context-of-higher-education.html"],
    "m-swe-10": ["o", "Swedish Migration Agency", "2026, October 1", "New rules on immigration due to family ties and young adults from 1 October", "https://www.migrationsverket.se/nyheter/news-archive/2026-10-01-new-rules-on-immigration-due-to-family-ties-and-young-adults-from-1-october.html"],
    "m-swe-11": ["o", "Swedish Migration Agency", "2026, September 17", "New rules for family members accompanying students", "https://www.migrationsverket.se/nyheter/news-archive/2026-09-17-new-rules-for-family-members-accompanying-students.html"],
    "m-aut-1": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "Residence permit (student, mobility programme)", "https://oead.at/en/to-austria/entry-and-residence/residence-permit-student-mobility-programme"],
    "m-aut-2": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "Residence permit (student, no mobility programme)", "https://oead.at/en/to-austria/entry-and-residence/residence-permit-student-no-mobility-programme"],
    "m-aut-3": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "FAQs on entry and residence for third-country students", "https://oead.at/en/to-austria/entry-and-residence/translate-to-english-faq-zu-einreise-und-aufenthalt-fuer-drittstaatsangehoerige-studierende"],
    "m-aut-4": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "Visa-free entry for students", "https://oead.at/en/to-austria/entry-and-residence/visa-free-entry-for-students"],
    "m-aut-5": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "Registration certificate for students", "https://oead.at/en/to-austria/entry-and-residence/confirmation-of-registration"],
    "m-aut-6": ["o", "OeAD (Austria's Agency for Education and Internationalisation)", "n.d.", "Visa C or visa D", "https://oead.at/en/to-austria/entry-and-residence/visa-c-or-visa-d"],
    "m-bel-1": ["o", "Study in Flanders", "n.d.", "Visa requirements", "https://www.studyinflanders.be/practical-information/visa-requirements"],
    "m-bel-2": ["o", "Study in Flanders", "n.d.", "Requirements and application procedure for the orientation year", "https://www.studyinflanders.be/after-your-studies/work-after-your-studies"],
    "m-bel-3": ["o", "Embassy of Belgium in Seoul", "n.d.", "Student visa", "https://republiquedecoree.diplomatie.belgium.be/en/travel-belgium/visa-belgium/visa-long-stays-over-90-days/student-visa"],
    "m-bel-4": ["o", "Flemish Government", "n.d.", "Education: your future in Flanders", "https://www.vlaanderen.be/en/your-future-in-flanders/education"],
    "m-bgr-1": ["o", "Ministry of Foreign Affairs of Bulgaria", "n.d.", "Visa for Bulgaria", "https://www.mfa.bg/en/services-travel/consular-services/travel-bulgaria/visa-bulgaria"],
    "m-bgr-2": ["o", "Ministry of Foreign Affairs of Bulgaria", "n.d.", "Visa D (long term)", "https://www.mfa.bg/upload/99380/2_Visa_D.pdf"],
    "m-bgr-3": ["o", "Study in Bulgaria", "n.d.", "Application procedure", "https://studyinbulgaria.bg/application-procedure.html"],
    "m-bgr-4": ["o", "Study in Bulgaria", "n.d.", "Fees and costs", "https://studyinbulgaria.bg/fees-and-costs.html"],
    "m-bgr-5": ["o", "Migration Directorate (Bulgaria)", "n.d.", "Residence of students in Bulgaria", "https://migration.bg/en/residence-of-students-in-bulgaria-cr-in-bulgaria/"],
    "m-bgr-6": ["o", "Migration Directorate (Bulgaria)", "n.d.", "Bulgarian residence permits to third-country nationals", "https://migration.bg/en/bulgarian-residence-permits-to-third-country-nationals/"],
    "m-hrv-1": ["o", "Study in Croatia", "n.d.", "Visa and residence permit", "https://www.studyincroatia.hr/live-and-work-in-croatia/visa-and-residence-permit/"],
    "m-hrv-2": ["o", "Study in Croatia", "n.d.", "Prolongation of stay for international students", "https://www.studyincroatia.hr/news/prolongation-of-stay-for-international-students/"],
    "m-hrv-3": ["o", "Ministry of Foreign and European Affairs of Croatia", "n.d.", "Temporary residence", "https://mvep.gov.hr/consular-information-116326/temporary-residence-116328/116328"],
    "m-hrv-4": ["o", "Ministry of the Interior of Croatia", "2020", "Aliens Act (Official Gazette 133/2020)", "https://mup.gov.hr/UserDocsImages/zakoni/ALIENS%20ACT%20(Official%20Gazette%20No%20133_2020).pdf"],
    "m-cyp-1": ["o", "Government of Cyprus (Gov.cy)", "n.d.", "Visas", "https://www.gov.cy/en/information/visas/"],
    "m-cze-1": ["o", "Ministry of the Interior of the Czech Republic", "n.d.", "Long-term visa for the purpose of studies", "https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-visa/long-term-visa-for-the-purpose-of-studies/"],
    "m-cze-2": ["o", "Ministry of the Interior of the Czech Republic", "n.d.", "Long-term residence permit in the Czech Republic for the purpose of studies", "https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/long-term-residence-permit-in-the-czech-republic-for-the-purpose-of-studies/"],
    "m-cze-3": ["o", "Ministry of Foreign Affairs of the Czech Republic", "n.d.", "Study (long-term visa)", "https://mzv.gov.cz/jnp/en/information_for_aliens/long_stay_visa/study_long_term.html"],
    "m-cze-4": ["o", "Ministry of Foreign Affairs of the Czech Republic", "n.d.", "Long-term visa", "https://mzv.gov.cz/jnp/en/information_for_aliens/long_stay_visa/long_stay_visa.html"],
    "m-dnk-1": ["o", "New to Denmark (SIRI)", "2026, September", "SIRI: New rules for third-country students in state-approved higher educational programmes", "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/09/SIRI---Nye-regler-for-studerende"],
    "m-dnk-2": ["o", "New to Denmark (SIRI)", "n.d.", "Higher educational programmes: extension", "https://www.nyidanmark.dk/de-DE/You-want-to-extend/Study---extension/Higher-education"],
    "m-dnk-3": ["o", "New to Denmark (SIRI)", "n.d.", "Job seeking residence permit for 1 or 3 years after a completed educational programme", "https://www.nyidanmark.dk/de-DE/You-want-to-apply/Study/Study---job-seeking/Study---3-years-job-seeking"],
    "m-dnk-4": ["o", "New to Denmark (SIRI)", "n.d.", "Work permits for students in higher educational programmes", "https://www.nyidanmark.dk/de-DE/Words-and-concepts/SIRI/Work-permits-for-students-in-higher-educational-programmes"],
    "m-dnk-5": ["o", "Study in Denmark", "n.d.", "Residence permits (non-EU/EEA citizens)", "https://studyindenmark.dk/live-in-denmark/permits-visas-red-tape/residence-permits-non-eu-eea-citizens"],
    "m-dnk-6": ["o", "Life in Denmark (Danish Agency for Digital Government)", "n.d.", "When you arrive", "https://lifeindenmark.borger.dk/theme/when-you-arrive"],
    "m-est-1": ["o", "Study in Estonia", "n.d.", "Visa and residence permit", "https://www.studyinestonia.ee/visa-and-residence-permit"],
    "m-est-2": ["o", "Study in Estonia", "n.d.", "Studying in Estonia: frequently asked questions", "https://studyinestonia.ee/blog/studying-estonia-frequently-asked-questions"],
    "m-est-3": ["o", "Study in Estonia", "n.d.", "Applying for a temporary residence permit in Estonia", "https://www.studyinestonia.ee/index.php/blog/applying-TRP-estonia"],
    "m-est-4": ["o", "Police and Border Guard Board (Estonia)", "n.d.", "Residence permit for study: for educational institutions", "https://www.politsei.ee/en/instructions/residence-permit-for-study/for-educational-institutions"],
    "m-est-5": ["o", "Ministry of the Interior of Estonia", "n.d.", "The rules of foreigners staying, studying and working in Estonia are being rearranged", "https://siseministeerium.ee/en/news/rules-foreigners-staying-studying-and-working-estonia-are-being-rearranged"],
    "m-fin-1": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Residence permit application for studies", "https://migri.fi/en/residence-permit-application-for-studies"],
    "m-fin-2": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Frequently asked questions: students", "https://migri.fi/en/faq-students"],
    "m-fin-3": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Income requirement for students", "https://migri.fi/en/income-requirement-for-students"],
    "m-fin-4": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Degree completed in Finland", "https://migri.fi/en/degree-completed-in-finland"],
    "m-fin-5": ["o", "Study in Finland", "n.d.", "Student residence permit", "https://www.studyinfinland.fi/admissions/student-residence-permit"],
    "m-fin-6": ["o", "Enter Finland (Finnish Immigration Service)", "n.d.", "Residence permits, EU registrations, citizenship", "https://enterfinland.fi/eservices/info/studypermit"],
    "m-grc-1": ["o", "Study in Greece", "n.d.", "Before arrival", "https://studyingreece.edu.gr/before-arrival/"],
    "m-grc-2": ["o", "Ministry of Foreign Affairs of Greece (Greece in Finland)", "n.d.", "National visas", "https://www.mfa.gr/finland/en/services/visas/national-visas/"],
    "m-grc-3": ["o", "Ministry of Foreign Affairs of Greece (Greece in the USA)", "n.d.", "Entry and residence of third-country nationals in Greece: national legislation", "https://www.mfa.gr/usa/en/services/visas/national-visas/entry-and-residence-of-third-country-nationals-in-greece-national-legislation/"],
    "m-hun-1": ["o", "Consulate General of Hungary in Istanbul", "n.d.", "Stipendium Hungaricum", "https://istanbul.mfa.gov.hu/en/stipendium-hungaricum"],
    "m-hun-2": ["o", "Consulate General of Hungary in Istanbul", "n.d.", "Study", "https://istanbul.mfa.gov.hu/en/tanulmanyi"],
    "m-hun-3": ["o", "Embassy of Hungary in Tbilisi", "n.d.", "Application for long-term (type D) visa for the purpose of study", "https://tbilisi.mfa.gov.hu/en/application-for-long-term-type-d-visa-for-the-purpose-of-study"],
    "m-hun-4": ["o", "Embassy of Hungary in Nairobi", "n.d.", "For students", "https://nairobi.mfa.gov.hu/en/stipendium-hungaricum"],
    "m-hun-5": ["o", "Tempus Public Foundation (Stipendium Hungaricum)", "2025", "Call for applications for bachelor's, master's, one-tier master's and non-degree programmes 2026/27", "https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf"],
    "m-hun-6": ["o", "Tempus Public Foundation (Stipendium Hungaricum)", "2025", "Application guide for the Stipendium Hungaricum programme 2026/27", "https://stipendiumhungaricum.hu/wp-content/uploads/2025/11/Application_Guide_for_the_Stipendium_Hungaricum_Programme_2026_27_final.pdf"],
    "m-lva-1": ["o", "Office of Citizenship and Migration Affairs (Latvia)", "n.d.", "Are you planning to obtain a residence permit to study? Find out how to do it!", "https://www.pmlp.gov.lv/en/article/are-you-planning-obtain-residence-permit-study-find-out-how-do-it"],
    "m-lva-2": ["o", "Office of Citizenship and Migration Affairs (Latvia)", "n.d.", "Procedure of registration of the residence permit", "https://www.pmlp.gov.lv/en/procedure-registration-residence-permit"],
    "m-lva-3": ["o", "Study in Latvia", "n.d.", "Visa and residence permit (FAQ)", "https://www.studyinlatvia.lv/faq/visa-and-residence-permit"],
    "m-ltu-1": ["o", "Ministry of Foreign Affairs of Lithuania", "n.d.", "Visas", "https://www.urm.lt/in/en/travel-and-residence/coming-to-lithuania/visas"],
    "m-ltu-2": ["o", "Migration Department (Lithuania)", "n.d.", "The procedure for issuing national visas is being changed", "https://migracija.lrv.lt/en/news/the-procedure-for-issuing-national-visas-is-being-changed-this-will-be-taken-care-of-by-the-migration-department/"],
    "m-ltu-3": ["o", "Migration Department (Lithuania)", "n.d.", "The new description of the national visa issuance procedure came into force", "https://migracija.lrv.lt/en/news/the-new-description-of-the-national-visa-issuance-procedure-came-into-force/"],
    "m-ltu-4": ["o", "Migration Department (Lithuania)", "n.d.", "Residence permits since 2020", "https://migracija.lrv.lt/en/activities/identity-documents/residence-permits-documents/residence-permits-since-2020/"],
    "m-ltu-5": ["o", "Ministry of Foreign Affairs of Lithuania", "n.d.", "As of 1 November, the geography for submitting applications for temporary residence permits and national (D) visas will change", "https://www.urm.lt/en/news/928/as-of-1-november-the-geography-for-submitting-applications-for-temporary-residence-permits-and-national-d-visas-will-change-while-the-acceptance-of-schengen-visa-applications-will-remain-unaffected:46580"],
    "m-ltu-6": ["o", "Keliauk (Ministry of Foreign Affairs of Lithuania)", "n.d.", "Residence permits in the Republic of Lithuania", "https://keliauk.urm.lt/en/residence-in-lithuania/residence-permits-in-the-republic-of-lithuania"],
    "m-ltu-7": ["o", "Keliauk (Ministry of Foreign Affairs of Lithuania)", "n.d.", "Types of visa", "https://keliauk.urm.lt/en/entry-to-lithuania/visas/types-of-visa"],
    "m-lux-1": ["o", "University of Luxembourg", "n.d.", "Authorisation to stay and residence permit", "https://www.uni.lu/life-en/moving-to-luxembourg/residence-permit/"],
    "m-mlt-1": ["o", "Identità Malta", "n.d.", "Expatriates: non-EU, non-employment: study (FAQ)", "https://identita.gov.mt/frequently-asked-questions/expatriates/non-eu-non-employment/study/"],
    "m-mlt-2": ["o", "Identity Malta", "n.d.", "Students", "https://www.identitymalta.com/students/"],
    "m-mlt-3": ["o", "Servizz.gov.mt", "n.d.", "Residence permit for non-EU or EEA citizens", "https://www.servizz.gov.mt/en/services/web-00080"],
    "m-mlt-4": ["o", "University of Malta", "n.d.", "Visa and e-residence permit", "https://www.um.edu.mt/international/students/visas/"],
    "m-prt-1": ["o", "AIMA (Agency for Integration, Migration and Asylum)", "n.d.", "Autorização de residência para estudantes (Art. 92.º)", "https://aima.gov.pt/pt/estudar/autorizacao-de-residencia-para-estudantes-art-92-o"],
    "m-prt-2": ["o", "AIMA (Agency for Integration, Migration and Asylum)", "n.d.", "Autorização de residência emitida a estudantes do ensino superior (Art. 91.º)", "https://aima.gov.pt/pt/estudar/autorizacao-de-residencia-emitida-a-estudantes-do-ensino-superior-art-o-91"],
    "m-prt-3": ["o", "AIMA (Agency for Integration, Migration and Asylum)", "2026, March", "Frequently asked questions: information services", "https://aima.gov.pt/media/pages/documents/aa494e9c8e-1775043965/respostas-perguntas-frequentes-informacoes-032026-en.pdf"],
    "m-rou-1": ["o", "General Inspectorate for Immigration (Romania)", "n.d.", "How can I obtain a long-stay visa for studies?", "https://igi.mai.gov.ro/en/how-can-i-obtain-a-long-stay-visa-for-studies/"],
    "m-rou-2": ["o", "General Inspectorate for Immigration (Romania)", "n.d.", "Frequent questions", "https://igi.mai.gov.ro/en/category/frequent-questions/"],
    "m-rou-3": ["o", "Study in Romania", "n.d.", "Residence permit in Romania", "https://studyinromania.gov.ro/residence-procedures"],
    "m-rou-4": ["o", "Study in Romania", "n.d.", "Romania study visa", "https://studyinromania.gov.ro/visa"],
    "m-rou-5": ["o", "Study in Romania", "n.d.", "Student residence in Romania", "https://studyinromania.gov.ro/residence"],
    "m-rou-6": ["o", "eVisa Romania (Ministry of Foreign Affairs)", "n.d.", "Types of visas", "https://eviza.mae.ro/TypeOfVisa"],
    "m-svk-1": ["o", "Ministry of Foreign and European Affairs of the Slovak Republic", "n.d.", "Foreign students in Slovakia", "https://www.mzv.sk/en/web/en/visa-and-services/foreign-students-in-slovakia"],
    "m-svk-2": ["o", "Ministry of Foreign and European Affairs of the Slovak Republic", "n.d.", "Residence of foreigners in Slovakia", "https://www.mzv.sk/en/web/ottawa-en/visa-and-services/residence-of-foreigners-in-slovakia"],
    "m-svk-3": ["o", "SAIA (Research in Slovakia)", "n.d.", "Temporary residence for the purpose of study (including PhD studies)", "https://www.researchinslovakia.saia.sk/en/main/welcome/visa-and-entry-conditions/entry/third-countries/more-than-90/temporary-residence-old/temporary-residence-study"],
    "m-svn-1": ["o", "Study in Slovenia", "n.d.", "Temporary residence: international students", "https://studyinslovenia.si/live/visa-and-residence-permit/"],
    "m-svn-2": ["o", "Study in Slovenia", "n.d.", "Temporary residence permit for studies", "https://studyinslovenia.si/live/visa-and-residence-permit/temporary-residence-permit-for-studies/"],
    "m-svn-3": ["o", "Study in Slovenia", "n.d.", "Residence permit", "https://studyinslovenia.si/live/visa-and-residence-permit/residence-permit/"],
    "m-svn-4": ["o", "Government of Slovenia (Gov.si)", "n.d.", "Employment and work of foreign nationals", "https://www.gov.si/en/topics/employment-and-work-of-foreign-nationals/"],
    "m-eu-1": ["o", "European Union (Your Europe)", "n.d.", "Study abroad, Erasmus+ and scholarship opportunities", "https://europa.eu/youreurope/citizens/education/university/study-abroad/index_en.htm"],
    "m-eu-2": ["o", "European Union (Your Europe)", "n.d.", "Students abroad in the EU: residence right", "https://europa.eu/youreurope/citizens/residence/residence-rights/students/index_en.htm"],
    "m-eu-3": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "Study and research", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/legal-migration-and-resettlement/study-and-research_en"],
    "m-eu-4": ["o", "European Commission (European Education Area)", "n.d.", "Planning your studies (Study in Europe)", "https://education.ec.europa.eu/study-in-europe/planning-your-studies"],
    "m-eu-5": ["o", "European Commission (European Education Area)", "n.d.", "Student visas in Europe: what you need to know", "https://education.ec.europa.eu/news/student-visas-in-europe-what-you-need-to-know"],
    "m-eu-6": ["o", "European Parliament & Council", "2016", "Regulation (EU) 2016/399 (Schengen Borders Code), consolidated text", "https://eur-lex.europa.eu/eli/reg/2016/399"],
    "m-eu-7": ["o", "European Parliament & Council", "2017", "Regulation (EU) 2017/2226 establishing the Entry/Exit System (EES)", "https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX:32017R2226"],
    "m-eu-8": ["o", "European Parliament & Council", "2018", "Regulation (EU) 2018/1240 establishing ETIAS, consolidated text of 12 June 2026", "https://eur-lex.europa.eu/eli/reg/2018/1240/2026-06-12/eng"],
    "m2-aut-1": ["o", "oesterreich.gv.at (Austrian Federal Government)", "n.d.", "General conditions for the issue of residence permits", "https://www.oesterreich.gv.at/en/themen/menschen_aus_anderen_staaten/aufenthalt/3/Seite.120217"],
    "m2-aut-2": ["o", "Migration.gv.at (Austrian Federal Ministry of the Interior)", "n.d.", "Temporary residence", "https://www.migration.gv.at/en/types-of-immigration/temporary-residence/"],
    "m2-aut-3": ["o", "Migration.gv.at (Austrian Federal Ministry of the Interior)", "n.d.", "Graduates of Austrian universities and universities of applied sciences", "https://migration.gv.at/en/types-of-immigration/permanent-immigration/students-and-graduates"],
    "m2-bel-1": ["o", "Belgian Immigration Office (FPS Home Affairs)", "n.d.", "Search year after higher studies", "https://dofi.ibz.be/en/themes/third-country-nationals/study/search-year-after-higher-studies"],
    "m2-bel-2": ["o", "Study in Flanders", "n.d.", "Work and study", "https://www.studyinflanders.be/practical-information/work-and-study"],
    "m2-bel-3": ["o", "Study in Belgium (ARES)", "n.d.", "Studying in French-speaking Belgium as an international student (Master or doctorate)", "https://studyinbelgium.be/en/studying-french-speaking-belgium-international-student"],
    "m2-bel-4": ["o", "Embassy of Belgium in New Delhi (FPS Foreign Affairs)", "2026", "Visa for Belgium: visa for students (Visa D)", "https://india.diplomatie.belgium.be/sites/default/files/2026-05/Visa%20D%20for%20Students.pdf"],
    "m2-bel-5": ["o", "Embassy of Belgium in Taipei (FPS Foreign Affairs)", "n.d.", "Student visa (long stays over 90 days)", "https://taipei.diplomatie.belgium.be/en/travel-belgium/visa-belgium/long-stays-over-90-days/student"],
    "m2-bgr-1": ["o", "Ministry of Foreign Affairs of Bulgaria", "n.d.", "Consular fees", "https://www.mfa.bg/en/services-travel/consular-services/fees"],
    "m2-hrv-1": ["o", "EURAXESS Croatia", "n.d.", "Third-country nationals: stay permit", "https://www.euraxess.hr/croatia/information-assistance/stay-permit/third-country-nationals"],
    "m2-hrv-2": ["o", "Ministry of Foreign and European Affairs of Croatia", "n.d.", "Temporary residence", "https://mvep.gov.hr/consular-information-246396/temporary-residence-247155/247155"],
    "m2-hrv-3": ["o", "Ministry of Foreign and European Affairs of Croatia", "n.d.", "Granting stay in Croatia", "https://mvep.gov.hr/consular-information-143353/granting-stay-in-croatia-180512/180512"],
    "m2-hrv-4": ["o", "Invest Croatia (Government of Croatia)", "n.d.", "Residence of third-country nationals", "https://investcroatia.gov.hr/en/stay-and-work-permits-and-visas/aliens-stay/"],
    "m2-hrv-5": ["o", "Ministry of the Interior of Croatia", "n.d.", "Work of third-country nationals", "https://mup.gov.hr/aliens-281621/stay-and-work/work-of-third-country-nationals/281663"],
    "m2-hrv-6": ["o", "Ministry of the Interior of Croatia", "n.d.", "Long-term residence and permanent stay", "https://mup.gov.hr/aliens-281621/stay-and-work/long-term-residence-and-permanent-stay/281682"],
    "m2-cyp-1": ["o", "Migration Department of Cyprus (Gov.cy)", "n.d.", "Stay for the purpose of job-searching or entrepreneurship after the completion of studies", "https://www.gov.cy/mip-md/en/documents/stay-for-the-purpose-of-job-searching-or-entrepreneurship-after-the-completion-of-studies/"],
    "m2-cyp-2": ["o", "Migration Department of Cyprus (Gov.cy)", "n.d.", "Procedure for application submission for entry and residence, processing time and maximum duration of residence", "https://www.gov.cy/mip-md/en/documents/procedure-for-application-submission-for-entry-and-residence-processing-time-and-maximum-duration-of-residence/"],
    "m2-cyp-3": ["o", "Migration Department of Cyprus (Gov.cy)", "n.d.", "School pupils", "https://www.gov.cy/mip-md/en/documents/school-pupils/"],
    "m2-cyp-4": ["o", "Cyprus Ministry of Education: Higher Education", "n.d.", "Student admission", "https://www.highereducation.ac.cy/index.php/en/citizens-info-student-admission"],
    "m2-cze-1": ["o", "Consulate General of the Czech Republic in Los Angeles", "n.d.", "Study (long-term residence permit)", "https://mzv.gov.cz/losangeles/en/visa_information/long_term_residence_permit/study.html"],
    "m2-dnk-1": ["o", "Study in Denmark", "n.d.", "Student jobs in Denmark", "https://studyindenmark.dk/live-in-denmark/student-jobs"],
    "m2-dnk-2": ["o", "Danish Agency for International Recruitment and Integration (New to Denmark)", "2024", "Change in foreign students' right to work part-time", "https://www.nyidanmark.dk/en-GB/News%20Front%20Page/2024/07/Students%20right%20to%20work"],
    "m2-dnk-3": ["o", "Danish Agency for International Recruitment and Integration (New to Denmark)", "n.d.", "Educational attachment", "https://nyidanmark.dk/en-GB/You-want-to-apply/Study/Educational-attachment-and-change-of-education/Educational-Attachment"],
    "m2-dnk-4": ["o", "Danish Agency for International Recruitment and Integration (New to Denmark)", "n.d.", "Change of education", "https://www.nyidanmark.dk/en-GB/You-want-to-apply/Study/Educational-attachment-and-change-of-education/Change-of-education"],
    "m2-dnk-5": ["o", "Danish Agency for International Recruitment and Integration (New to Denmark)", "2025", "New grounds for residence in the study area: master's degree programme for working professionals", "https://www.nyidanmark.dk/en-GB/News-Front-Page/2025/06/Erhvervskandidat"],
    "m2-est-1": ["o", "Police and Border Guard Board of Estonia", "2026", "Student guide", "https://politsei.ee/files/2026-07/student-guide.pdf?639a0bdda9="],
    "m2-est-2": ["o", "Study in Estonia", "n.d.", "Working while studying", "https://www.studyinestonia.ee/working"],
    "m2-est-3": ["o", "Study in Estonia", "n.d.", "Frequently asked questions", "https://www.studyinestonia.ee/frequently-asked-questions"],
    "m2-fin-1": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Instructions for exchange students", "https://migri.fi/en/instructions-for-exchange-students"],
    "m2-fin-2": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Instructions for students applying for an extended permit", "https://migri.fi/en/instructions-for-students-applying-for-an-extended-permit"],
    "m2-fin-3": ["o", "Finnish Immigration Service (Migri)", "n.d.", "Student: this is what you should do to apply for a residence permit", "https://migri.fi/en/-/student-this-is-what-you-should-do-to-apply-for-a-residence-permit"],
    "m2-fin-4": ["o", "Finnish Immigration Service (Migri)", "2025", "Information package: students", "https://migri.fi/documents/5202425/143961624/Information+package+-+Students.pdf/ca141561-eebc-b751-0227-d3bd4f2cf434?t=1764240895742"],
    "m2-grc-1": ["o", "Ministry of Foreign Affairs of Greece", "n.d.", "Codification of legislation on the entry, residence and social integration of third-country nationals", "https://www.mfa.gr/images/docs/ethnikes_theoriseis/codification_of_legislation_en.pdf"],
    "m2-grc-2": ["o", "Ministry of Labour and Social Affairs of Greece", "n.d.", "Work for third country nationals in Greece", "https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece/"],
    "m2-hun-1": ["o", "Stipendium Hungaricum (Tempus Public Foundation)", "n.d.", "Prepare your trip to Hungary", "https://stipendiumhungaricum.hu/news/prepare-your-trip-to-hungary/"],
    "m2-hun-2": ["o", "National Directorate-General for Aliens Policing (OIF), Hungary", "n.d.", "How to extend your residence permit for the purpose of studies", "https://oif.gov.hu/index.php/factsheets/how-to-extend-your-residence-permit-for-the-purpose-of-studies-know-how"],
    "m2-hun-3": ["o", "National Directorate-General for Aliens Policing (OIF), Hungary", "n.d.", "EnterHungary manual for case uploading: student", "https://oif.gov.hu/index.php/factsheets/eh-manual-for-case-uploading-student"],
    "m2-hun-4": ["o", "Stipendium Hungaricum (Tempus Public Foundation)", "n.d.", "Stipendium Hungaricum Programme: operational regulations", "https://stipendiumhungaricum.hu/documents/stipendium_hungaricum/OR/SH_OR.pdf"],
    "m2-lva-1": ["o", "Office of Citizenship and Migration Affairs of Latvia (PMLP)", "n.d.", "Studies at an accredited higher educational establishment", "https://www.pmlp.gov.lv/en/studies-accredited-higher-educational-establishment"],
    "m2-lva-2": ["o", "Office of Citizenship and Migration Affairs of Latvia (PMLP)", "n.d.", "Learning or studies at an accredited educational establishment on the basis of an exchange agreement", "https://www.pmlp.gov.lv/en/learning-or-studies-accredited-educational-establishment-basis-exchange-agreement"],
    "m2-lva-3": ["o", "Office of Citizenship and Migration Affairs of Latvia (PMLP)", "n.d.", "Studies practice", "https://www.pmlp.gov.lv/en/studies-practice"],
    "m2-lva-4": ["o", "Study in Latvia", "n.d.", "International students' survival guide: things to do before departure", "https://studyinlatvia.lv/survival-guide/things-to-do-before-departure"],
    "m2-lva-5": ["o", "Embassy of Latvia in the United Arab Emirates (Ministry of Foreign Affairs of Latvia)", "n.d.", "How to apply for a residence permit and a long-term visa for studies in Latvia", "https://www2.mfa.gov.lv/en/uae/consular-information/how-to-apply-for-a-residence-permit-and-a-long-term-visa-for-studies-in-latvia"],
    "m2-ltu-1": ["o", "Migration Department under the Ministry of the Interior of Lithuania", "n.d.", "I want to receive or renew a temporary residence permit", "https://www.migracija.lt/en/noriu-gauti/pakeisti-leidim%C4%85-laikinai-gyventi2"],
    "m2-ltu-2": ["o", "Migration Department under the Ministry of the Interior of Lithuania", "n.d.", "State fees for services: residence permits", "https://migracija.lrv.lt/en/services/state-fees-for-services/residence-permits/"],
    "m2-lux-1": ["o", "Guichet.lu (Government of Luxembourg)", "n.d.", "Visa type D for a residence permit for students", "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/etudiant/etudiant-pays-tiers.html"],
    "m2-lux-2": ["o", "Guichet.lu (Government of Luxembourg)", "n.d.", "Staying in Luxembourg to find a job or set up a business after completing your studies or research", "https://guichet.public.lu/en/citoyens/immigration/vivre/luxembourg/changement-categorie/recherche-emploi-creation.html"],
    "m2-lux-3": ["o", "Guichet.lu (Government of Luxembourg)", "n.d.", "Staying in Luxembourg to find a job or start a business after completing your studies", "https://guichet.public.lu/en/citoyens/immigration/plus-3-mois/ressortissant-tiers/etudiant/sejour-luxembourg-apres-etudes.html"],
    "m2-lux-4": ["o", "Embassy of Luxembourg in Moscow (Ministry of Foreign and European Affairs)", "n.d.", "Long-stay visa (national visa, D visa)", "https://moscou.mae.lu/en/service_citoyens/long-stay-visa-national-visa-d-visa.html"],
    "m2-lux-5": ["o", "Embassy of Luxembourg in Washington (Ministry of Foreign and European Affairs)", "n.d.", "Visa and immigration", "https://washington.mae.lu/en/service_citoyens/visa-immigration.html"],
    "m2-mlt-1": ["o", "Identità Malta", "2025", "FAQs: residence permits Malta (2025/26)", "https://identita.gov.mt/wp-content/uploads/2025/09/FAQs-Residence-Permits-Malta-002.pdf"],
    "m2-mlt-2": ["o", "Identità Malta", "2025", "Form N.03: Expatriates Unit, study", "https://identita.gov.mt/wp-content/uploads/2025/09/FORM-N.03.pdf"],
    "m2-prt-1": ["o", "AIMA (Agency for Integration, Migration and Asylum), Portugal", "n.d.", "Mobility of higher education students (Art. 91-A)", "https://aima.gov.pt/pt/estudar/mobilidade-de-estudantes-do-ensino-superior-art-91-o-a"],
    "m2-prt-2": ["o", "AIMA (Agency for Integration, Migration and Asylum), Portugal", "2026", "Frequently asked questions: information services (March 2026)", "https://aima.gov.pt/documents/respostas-perguntas-frequentes-informacoes-032026-en.pdf"],
    "m2-rou-1": ["o", "Study in Romania (Romanian Ministry of Education)", "n.d.", "Visa requirements FAQ for international students", "https://studyinromania.gov.ro/faq-visas"],
    "m2-rou-2": ["o", "Embassy of Romania in Colombo (Ministry of Foreign Affairs of Romania)", "n.d.", "Student visa (D/SD)", "https://colombo.mae.ro/en/node/1088"],
    "m2-svk-1": ["o", "Ministry of Foreign and European Affairs of Slovakia", "n.d.", "Residence of foreign nationals in Slovakia", "https://www.mzv.sk/en/web/en/visa-and-services/residence-of-foreign-nationals-in-slovakia"],
    "m2-svk-2": ["o", "Ministry of Education, Research, Development and Youth of Slovakia", "n.d.", "Study in Slovakia", "https://www.minedu.sk/7507-en/study-in-slovakia/"],
    "m2-svk-3": ["o", "Ministry of the Interior of Slovakia", "2011", "Act No. 404/2011 on the residence of foreigners (English text)", "https://www.minv.sk/swift_data/source/policia/hranicna_a_cudzinecka_policia/pravne_predpisy/404-ACT-Of-21-October-2011-On-Residence-of-Foreigners-and-Amendment-and-Supplementation-of-Certain-Acts.pdf"],
    "m2-svk-4": ["o", "Embassy of Slovakia in London (Ministry of Foreign and European Affairs)", "n.d.", "Residence of foreigners in the territory of Slovakia", "https://www.mzv.sk/en/web/londyn-en/services/residence"],
    "m2-svn-1": ["o", "Government of Slovenia (gov.si)", "2021", "Amendment to the Foreigners Act: sufficient means of subsistence", "https://www.gov.si/en/news/2021-06-11-amendment-to-the-foreigners-act-sufficient-means-of-subsistence/"],
    "m2-svn-2": ["o", "Employment Service of Slovenia (ZRSZ)", "n.d.", "Foreign nationals holding a residence permit", "https://www.ess.gov.si/en/jobseekers/employment-of-non-eu-migrant-workers/work-in-slovenia/foreign-nationals-holding-a-residence-permit"],
    "m2-fra-1": ["o", "Caisse d'Allocations Familiales (CAF)", "2025", "Foreign student: sign in to your My Account space with a provisional social security number", "https://www.caf.fr/sites/default/files/medias/061/logement/Flyer_ConnexionEtudiantEtranger_EN_2025.pdf"],
    "m2-fra-2": ["o", "Campus France", "n.d.", "Registering to social security", "https://www.campusfrance.org/en/registering-to-social-security"],
    "m2-fra-3": ["o", "Campus France", "n.d.", "Guide for scholarship holders: your day-to-day experience", "https://www.campusfrance.org/en/guide-scholarship-holder-your-day-to-day-experience"],
    "m2-fra-4": ["o", "Campus France India", "n.d.", "Student housing in France", "https://www.inde.campusfrance.org/student-housing-in-france"],
    "m2-fra-5": ["o", "Campus France USA", "n.d.", "Housing", "https://www.usa.campusfrance.org/housing"],
    "m2-deu-1": ["o", "Federal Office for Migration and Refugees (BAMF)", "n.d.", "Attracting and retaining international students in Germany (EMN working paper 85)", "https://www.bamf.de/SharedDocs/Anlagen/EN/EMN/Studien/wp85-internationale-studierende.pdf?__blob=publicationFile&v=18"],
    "m2-deu-2": ["o", "Federal Employment Agency (Bundesagentur für Arbeit)", "n.d.", "Education and training in Germany: your guide to starting out in Germany", "https://www.arbeitsagentur.de/vor-ort/datei/education-and-training-in-germany_ba176584.pdf"],
    "m2-deu-3": ["o", "Make it in Germany (Federal Government)", "2021", "Checklist for people from non-EU countries interested in studying", "https://www.make-it-in-germany.com/fileadmin/1_Rebrush_2022/a_Fachkraefte/PDF-Dateien/Checklisten/Englisch/2021_01_21_Checkliste_fu__r_Drittstaaten_Studierende_EN_neu.pdf"],
    "m2-deu-4": ["o", "Study in Germany (DAAD)", "n.d.", "After arriving: 5 things have to be done", "https://www.study-in-germany.de/blog/studying/after-arriving-5-things-have-to-be-done-2/"],
    "m2-nld-1": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Living in the Netherlands with a residence permit", "https://ind.nl/en/living-in-the-netherlands-with-a-residence-permit/living-in-the-netherlands"],
    "m2-nld-2": ["o", "Netherlands Worldwide (Ministry of Foreign Affairs)", "n.d.", "Studying and internship in the Netherlands", "https://www.netherlandsworldwide.nl/study-apprenticeship-home-country"],
    "m2-nld-3": ["o", "Government of the Netherlands", "n.d.", "Internships for foreign students in the Netherlands", "https://www.government.nl/themes/education/secondary-vocational-education-mbo-and-tertiary-higher-education/doing-an-internship-in-the-netherlands-if-you-are-a-non-dutch-student"],
    "m2-nld-4": ["o", "Netherlands Worldwide (Ministry of Foreign Affairs)", "n.d.", "Checklist: moving to the Netherlands", "https://www.netherlandsworldwide.nl/checklist-relocating-netherlands-immigration"],
    "m2-nld-5": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Your residence permit (brochure)", "https://ind.nl/en/forms/1331.pdf"],
    "m2-nld-6": ["o", "Immigration and Naturalisation Service (IND)", "n.d.", "Application for admission and residence for an orientation year as a highly educated migrant seeking employment (form)", "https://ind.nl/en/forms/9571.pdf"],
    "m2-nld-7": ["o", "Nuffic", "2023", "How do I hire an international student?", "https://www.nuffic.nl/sites/default/files/2023-02/how-do-I-hire-an-international-student.pdf"],
    "m2-esp-1": ["o", "Consulate General of Spain in Washington, D.C.", "n.d.", "Study visa", "https://www.exteriores.gob.es/Consulados/washington/en/ServiciosConsulares/Paginas/Consular/study-visa.aspx"],
    "m2-esp-2": ["o", "Ministry of Inclusion, Social Security and Migration of Spain", "n.d.", "Sheet 58: modifications from stay permits for higher education, secondary education, training activities or specialised health training", "https://www.inclusion.gob.es/en/web/migraciones/w/58.-modificaciones-desde-autorizaciones-de-estancia-por-estudios-superiores-ensenanza-secundaria-actividades-formativas-o-formacion-sanitaria-especializada"],
    "m2-ita-1": ["o", "Consulate General of Italy in Paris", "n.d.", "Study visa and university enrolment", "https://consparigi.esteri.it/fr/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/visto-di-studio-study-visa-visa-etudiant/"],
    "m2-ita-2": ["o", "Embassy of Italy in Abu Dhabi", "2026", "Student visa guidelines and university enrolment checklist 2026/27", "https://ambabudhabi.esteri.it/wp-content/uploads/2026/07/GUIDELINES-and-UNIVERSITY-ENROLMENT-CHECKLIST-2026-27_rev2.pdf"],
    "m2-ita-3": ["o", "Embassy of Italy in Tel Aviv", "2026", "Study visas and enrolment to the university, academic year 2026/27", "https://ambtelaviv.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/visti-studio-procedura-per-limmatricolazione-e-visti-anno-accademico-2025-2026/"],
    "m2-ita-4": ["o", "Embassy of Italy in Belgrade", "2026", "Visa for study 2026/27: enrolment", "https://ambbelgrado.esteri.it/wp-content/uploads/2026/07/VISTO-PER-STUDIO-2026-27-IMMATRICOLAZIONE-ENG-FINALE.rev_.pdf"],
    "m2-ita-5": ["o", "Consulate General of Italy in Dubai", "2025", "Student visa checklist, academic year 2025/26", "https://consdubai.esteri.it/wp-content/uploads/2025/05/StudyVisa_2025_2026.pdf"],
    "m2-irl-1": ["o", "Education in Ireland (Government of Ireland)", "n.d.", "Working in Ireland", "https://www.educationinireland.com/en/living-in-ireland/working-in-ireland"],
    "m2-irl-2": ["o", "Immigration Service Delivery (Ireland)", "2011", "Immigration regime for full-time non-EEA students: guidelines for degree programme students", "https://www.irishimmigration.ie/wp-content/uploads/2024/12/Guidelines-for-Degree-Programme-Students-January-2011.pdf"],
    "m2-pol-1": ["o", "Poznań Voivodeship Office (Government of Poland)", "n.d.", "Part-time studies: residence procedures for foreigners", "https://migrant.poznan.uw.gov.pl/en/procedury/part-time-studies"],
    "m2-pol-2": ["o", "Office for Foreigners of Poland (MOS portal)", "n.d.", "Temporary residence permit for studies", "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/study/permit-studies/"],
    "m2-pol-3": ["o", "Government of Poland (gov.pl)", "n.d.", "Temporary residence permit: what is a temporary residence permit?", "https://www.gov.pl/attachment/ed8948ec-c4e5-4a5b-994c-0995d6bc5939"],
    "m2-swe-1": ["o", "Swedish Migration Agency", "n.d.", "Apply for an extension of a residence permit for studies at higher education", "https://www.migrationsverket.se/en/you-want-to-extend/study/higher-education.html"],
    "m2-swe-2": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permit to work in Sweden after higher education studies in Sweden", "https://www.migrationsverket.se/en/you-want-to-apply/work/employee-or-self-employed/students-who-have-found-work.html"],
    "m2-swe-3": ["o", "Swedish Migration Agency", "n.d.", "If your study situation changes when you have a residence permit to study in Sweden", "https://www.migrationsverket.se/en/you-have-a-permit-in-sweden/study/changes-to-your-studies.html"],
    "m2-swe-4": ["o", "Swedish Migration Agency", "n.d.", "Apply for a residence permit for other studies and exchange studies at upper secondary school", "https://www.migrationsverket.se/en/you-want-to-apply/study/other-studies-and-exchange-studies-at-upper-secondary-school.html"],
    "m2-eu-1": ["o", "EUR-Lex (Publications Office of the European Union)", "2021", "Directive (EU) 2016/801 on third-country nationals for research, studies, training, voluntary service, pupil exchange and au pairing: consolidated version of 17 November 2021", "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02016L0801-20211117"],
    "m2-eu-2": ["o", "EUR-Lex (Publications Office of the European Union)", "n.d.", "Non-EU nationals: entry and residence for research, studies, training, voluntary service, secondary education and au pairing (summary)", "https://eur-lex.europa.eu/EN/legal-content/summary/non-eu-nationals-entry-and-residence-for-research-studies-training-voluntary-service-secondary-education-and-au-pairing.html"],
    "m2-eu-3": ["o", "EUR-Lex (Publications Office of the European Union)", "n.d.", "Admission of non-EU nationals for the purposes of study, training or voluntary service (summary)", "https://eur-lex.europa.eu/EN/legal-content/summary/admission-of-non-eu-nationals-for-the-purposes-of-study-training-or-voluntary-service.html?fromSummary=15"],
    "m2-eu-4": ["o", "Your Europe (European Union)", "n.d.", "University fees and financial help", "https://europa.eu/youreurope/citizens/education/university/fees-and-financial-help/indexamp_en.htm"],
    "m2-eu-5": ["o", "Council of the European Union", "n.d.", "Legal migration to the EU", "https://www.consilium.europa.eu/en/policies/legal-migration-to-the-eu/"],
    "m2-eu-6": ["o", "European Commission", "2010", "A guide to the rights of mobile students in the European Union (SEC(2010) 1047)", "https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=SEC:2010:1047:FIN:EN:PDF"],
    "m2-eu-7": ["o", "European External Action Service (EEAS)", "2025", "Issues to be considered when applying for a Schengen visa (factsheet)", "https://www.eeas.europa.eu/sites/default/files/2025/documents/Schengen_Factsheet_WEB.pdf"],
    "m2-eu-8": ["o", "European External Action Service (EEAS)", "n.d.", "Schengen area: frequently asked questions", "https://www.eeas.europa.eu/sites/default/files/schengen_area_-_frequently_asked_questions_faq.pdf"],
    "m2-eu-9": ["o", "European External Action Service (EEAS)", "n.d.", "General Schengen visa requirements", "https://www.eeas.europa.eu/sites/default/files/general_schengen_visa_requirments_en.pdf"],
    "m2-eu-10": ["o", "EU Delegation to India (EEAS)", "2024", "Common information sheet for Schengen visa applicants in India (April 2024)", "https://www.eeas.europa.eu/sites/default/files/documents/2024/Schengen_Common%20Information%20Sheet%20April%202024_0.pdf"],
    "m2-eu-11": ["o", "EU Delegation to China (EEAS)", "n.d.", "Travel and study", "https://www.eeas.europa.eu/delegations/china/travel-study_en?s=166"],
    "m2-eu-12": ["o", "EU Delegation to Türkiye (EEAS)", "n.d.", "Schengen visa", "https://www.eeas.europa.eu/delegations/t%C3%BCrkiye/visa_en?s=230"],
    "m2-eu-13": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "EU Immigration Portal: international service provider in the Netherlands", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/international-service-provider-netherlands_en"],
    "m2-eu-14": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "EU Immigration Portal: international service provider in Germany", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/international-service-provider-germany_en"],
    "m2-eu-15": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "EU Immigration Portal: international service provider in Portugal", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/international-service-provider-portugal_en"],
    "m2-eu-16": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "EU Immigration Portal: what category do I fit into?", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/what-category-do-i-fit_en"],
    "m2-eu-17": ["o", "European Commission (Migration and Home Affairs)", "n.d.", "EU Immigration Portal: EU Blue Card", "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card_en"],
    "m2-eu-18": ["o", "European Union (europa.eu)", "n.d.", "Immigration to the EU", "https://european-union.europa.eu/live-work-study/immigration-eu_en"],
    "m2-eu-19": ["o", "European Commission (Education and Training)", "n.d.", "Working in Europe after graduation: the EU Blue Card", "https://education.ec.europa.eu/node/1777"],
    "m2-eu-20": ["o", "Erasmus+ (European Commission)", "n.d.", "Erasmus Mundus Joint Masters (for students)", "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters"],
    "m2-eu-21": ["o", "Erasmus+ (European Commission)", "n.d.", "Erasmus Mundus action (programme guide)", "https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus"],
    "m2-eu-22": ["o", "ENIC-NARIC Networks (Council of Europe, UNESCO, European Commission)", "n.d.", "Global Convention on the Recognition of Qualifications concerning Higher Education", "https://www.enic-naric.net/page-global-convention"],
    "m2-eu-23": ["o", "ENIC-NARIC Networks (Council of Europe, UNESCO, European Commission)", "n.d.", "Recognition conventions", "https://www.enic-naric.net/page-recognition-conventions"],
    "m2-eu-24": ["o", "ENIC-NARIC Networks (Council of Europe, UNESCO, European Commission)", "n.d.", "About the ENIC-NARIC networks", "https://www.enic-naric.net/page-about-ENIC-NARIC-Networks"],
    "m2-eu-25": ["o", "Hague Conference on Private International Law (HCCH)", "n.d.", "Apostille Handbook: practical handbook on the operation of the Apostille Convention", "https://assets.hcch.net/docs/a19ae90b-27bf-4596-b5ee-0140858abeaa.pdf"],
    "m2-eu-26": ["o", "Hague Conference on Private International Law (HCCH)", "n.d.", "The ABCs of Apostilles: how to ensure that your public documents can be used abroad", "https://assets.hcch.net/docs/6dd54368-bebd-4b10-a078-0a92e5bca40a.pdf"],
    "m2-eu-27": ["o", "Hague Conference on Private International Law (HCCH)", "n.d.", "Apostille Convention: status table", "https://www.hcch.net/en/instruments/conventions/status-table/print/?cid=41"],
    "m2-o-ind-1": ["o", "Ministry of External Affairs of India", "n.d.", "Attestation and apostille of documents", "https://fsi.mea.gov.in/apostille-menu.htm"],
    "m2-o-ind-2": ["o", "Ministry of External Affairs of India", "2021", "Information regarding apostille and attestation of documents (press release)", "https://mea.gov.in/press-releases.htm?dtl%2F34086%2FInformation_regarding_ApostilleAttestation_of_documents="],
    "m2-o-ind-3": ["o", "Passport Seva (Ministry of External Affairs of India)", "n.d.", "Apply for a police clearance certificate (PCC)", "https://www.passportindia.gov.in/psp/ApplyPCC"],
    "m2-o-chn-1": ["o", "Government of China (english.www.gov.cn)", "2024", "Legalisation of documents and apostille", "https://english.www.gov.cn/services/visitchina/202408/13/content_WS66bb1869c6d0868f4e8e9e2a.html"],
    "m2-o-chn-2": ["o", "China Consular Service (Ministry of Foreign Affairs of China)", "n.d.", "Consular legalisation and apostillisation in China", "https://cs.mfa.gov.cn/wgrlh/lsrz/lsrzjjs/"],
    "m2-o-usa-1": ["o", "U.S. Department of State", "n.d.", "Criminal records checks", "https://travel.state.gov/en/international-travel/living-abroad/criminal-records.html"],
    "m2-o-usa-2": ["o", "Federal Bureau of Investigation (FBI)", "n.d.", "Identity history summary checks: frequently asked questions", "https://www.fbi.gov/how-we-can-help-you/more-fbi-services-and-information/identity-history-summary-checks/identity-history-summary-checks-faqs"],
    "m2-o-can-1": ["o", "Global Affairs Canada", "n.d.", "Authentication of documents: frequently asked questions", "https://www.international.gc.ca/gac-amc/about-a_propos/services/authentication-authentification/faq.aspx?lang=eng"],
    "m2-o-can-2": ["o", "Global Affairs Canada", "n.d.", "Authenticate your documents: requirements for your document (step 2)", "https://www.international.gc.ca/gac-amc/about-a_propos/services/authentication-authentification/step-etape-2.aspx?lang=eng"],
    "m2-o-can-3": ["o", "Global Affairs Canada", "2025", "Five tips for authenticating Canadian documents to use abroad", "https://www.international.gc.ca/world-monde/stories-histoires/2025/2025-01-09-authenticating-documents-authentifier.aspx?lang=eng"],
    "m2-o-gbr-1": ["o", "ACRO Criminal Records Office", "n.d.", "Police certificates", "https://www.acro.police.uk/s/acro-services/police-certificates"],
    "m2-o-gbr-2": ["o", "GOV.UK (Foreign, Commonwealth and Development Office)", "n.d.", "Get your document legalised: overview", "https://www.gov.uk/get-document-legalised"],
    "m2-o-gbr-3": ["o", "GOV.UK (Foreign, Commonwealth and Development Office)", "n.d.", "Check your documents are eligible: get a document legalised", "https://www.get-document-legalised.service.gov.uk/eligibility/check-documents-are-eligible"],
    "m2-o-zaf-1": ["o", "South African Government", "n.d.", "Legalising official documents and end-user certificates", "https://www.gov.za/services/services-residents/travel-outside-sa/legalising-official-documents-and-end-user"],
    "m2-o-zaf-2": ["o", "South African Police Service (SAPS)", "n.d.", "Applying for a police clearance certificate", "https://www.saps.gov.za/services/applying_clearence_certificate.php"],
    "m2-o-zaf-3": ["o", "Department of International Relations and Cooperation (DIRCO), South Africa", "n.d.", "Legalisation services", "https://dirco.gov.za/consular-notarial-services/"],
    "m2-o-zaf-4": ["o", "Department of International Relations and Cooperation (DIRCO), South Africa", "2025", "Police clearance certificates: legalisation requirements", "https://dirco.gov.za/wp-content/uploads/2026/05/Police-Clearance-Certificates.pdf"],
    "m2-o-ken-1": ["o", "Ministry of Foreign and Diaspora Affairs of Kenya", "n.d.", "Documents authentication", "https://mfa.go.ke/documents-authentication"],
    "m2-o-pak-1": ["o", "Ministry of Foreign Affairs of Pakistan", "n.d.", "Attestation: country directory", "https://attestation.mofa.gov.pk/countries"],
    "m2-o-pak-2": ["o", "Ministry of Foreign Affairs of Pakistan", "n.d.", "MOFA apostille: checklist", "https://apostille.mofa.gov.pk/sops"],
    "m2-o-bgd-1": ["o", "Embassy of Bangladesh in Kathmandu (Ministry of Foreign Affairs of Bangladesh)", "n.d.", "Documents attestation", "https://kathmandu.mofa.gov.bd/pages/static-pages/6952668d35ce18e1c05a9fc7"],
    "m2-o-lka-1": ["o", "Ministry of Foreign Affairs of Sri Lanka", "2026", "Consular Affairs Division: guidelines for the attestation of documents", "https://www.mfa.gov.lk/public/sites/default/files/2026-01/consular-guidlines-new.pdf"],
    "m2-o-phl-1": ["o", "Department of Foreign Affairs of the Philippines (Authentication Division)", "n.d.", "Documentary requirements for apostille", "https://www.apostille.gov.ph/documentary-requirements/"],
    "m2-o-phl-2": ["o", "Department of Foreign Affairs of the Philippines (Authentication Division)", "2025", "Apostille for NBI clearance", "https://www.apostille.gov.ph/2025/04/11/apostille-para-sa-nbi-clearance/"],
    "m2-o-phl-3": ["o", "Department of Foreign Affairs of the Philippines", "2025", "New and improved apostille system for faster and more effective services (21 April 2025)", "https://dohape.dfa.gov.ph/newsroom/announcements/1295-ew-and-improved-apostille-system.html"],
    "m2-o-phl-4": ["o", "Department of Foreign Affairs of the Philippines (Office of Consular Affairs)", "n.d.", "Requirements of documents for authentication", "https://consular.dfa.gov.ph/services/authentication/authentication-requirements/requirements-of-documents-for-authentication"],
    "m2-o-jpn-1": ["o", "Ministry of Foreign Affairs of Japan", "n.d.", "Apostille and authentication: certifiable documents (application procedure guide 1)", "https://www.mofa.go.jp/ca/cs/page22e_000418.html"],
    "m2-o-jpn-2": ["o", "Ministry of Foreign Affairs of Japan", "n.d.", "Apostille and authentication: flow of procedure (application procedure guide 2)", "https://www.mofa.go.jp/ca/cs/page22e_000419.html"],
    "m2-o-jpn-3": ["o", "Ministry of Foreign Affairs of Japan", "n.d.", "Apostille and authentication: frequently asked questions", "https://www.mofa.go.jp/ca/cs/page22e_000425.html"],
    "m2-o-kor-1": ["o", "Embassy of the Republic of Korea in the USA (Ministry of Foreign Affairs of Korea)", "n.d.", "Application for a criminal or investigation record check", "https://overseas.mofa.go.kr/us-en/brd/m_4507/view.do?seq=3"],
    "m2-o-bra-1": ["o", "Ministry of Foreign Affairs of Brazil (Consulate General in Washington)", "n.d.", "Apostille", "https://www.gov.br/mre/pt-br/consulado-washington/consulate-general-of-brazil-in-washington-dc/apostille"],
    "m2-o-bra-2": ["o", "Ministry of Foreign Affairs of Brazil (Consulate in Santiago)", "n.d.", "Certificate of criminal records (certidão de antecedentes criminais)", "https://www.gov.br/mre/pt-br/consulado-santiago/servicos-consulares/certidao-de-antecedentes-criminais"],
    "m2-o-mex-1": ["o", "Ministry of Foreign Affairs of Mexico (Consulate in São Paulo)", "n.d.", "Legalisations and apostille", "https://consulmex.sre.gob.mx/saopaulo/index.php/mexicanos/tramites-menu/54-mexicanos/96-legalizaciones-apostilla"],
    "m2-o-mex-2": ["o", "Ministry of Foreign Affairs of Mexico (Embassy in Argentina)", "n.d.", "Criminal record certificate (antecedentes penales)", "https://embamex.sre.gob.mx/argentina/index.php/menu-tramites/servicios-a-mexicanos?id=526"],
    "m2-o-arg-1": ["o", "Ministry of Foreign Affairs of Argentina (Consulate General in Montreal)", "n.d.", "Criminal records certificate", "https://cmrea.cancilleria.gob.ar/en/criminal-records-certificate"],
    "m2-o-arg-2": ["o", "Ministry of Foreign Affairs of Argentina (Consulate General in Atlanta)", "n.d.", "Criminal record certificate", "https://catla.cancilleria.gob.ar/en/criminal-record-certificate"]
  };

  var MORE = {
    AUT: ["m-eup-1", "m-aut-1", "m-aut-2", "m-aut-3", "m-aut-4", "m-aut-5", "m-aut-6", "m2-aut-1", "m2-aut-2", "m2-aut-3"],
    BEL: ["m-eup-2", "m-bel-1", "m-bel-2", "m-bel-3", "m-bel-4", "m2-bel-1", "m2-bel-2", "m2-bel-3", "m2-bel-4", "m2-bel-5"],
    BGR: ["m-eup-3", "m-bgr-1", "m-bgr-2", "m-bgr-3", "m-bgr-4", "m-bgr-5", "m-bgr-6", "m2-bgr-1"],
    HRV: ["m-eup-4", "m-hrv-1", "m-hrv-2", "m-hrv-3", "m-hrv-4", "m2-hrv-1", "m2-hrv-2", "m2-hrv-3", "m2-hrv-4", "m2-hrv-5", "m2-hrv-6"],
    CYP: ["m-eup-5", "b-cyp", "m-cyp-1", "m2-cyp-1", "m2-cyp-2", "m2-cyp-3", "m2-cyp-4"],
    CZE: ["m-eup-6", "m-cze-1", "m-cze-2", "m-cze-3", "m-cze-4", "m2-cze-1"],
    EST: ["m-eup-7", "m-est-1", "m-est-2", "m-est-3", "m-est-4", "m-est-5", "m2-est-1", "m2-est-2", "m2-est-3"],
    FIN: ["m-eup-8", "m-fin-1", "b-fin", "m-fin-2", "m-fin-3", "m-fin-4", "m-fin-5", "m-fin-6", "m2-fin-1", "m2-fin-2", "m2-fin-3", "m2-fin-4"],
    FRA: ["m-eup-9", "fr-fv-student", "m-fra-1", "m-fra-2", "m-fra-3", "m-fra-4", "m-fra-5", "m-fra-6", "m-fra-7", "m-fra-8", "m2-fra-1", "m2-fra-2", "m2-fra-3", "m2-fra-4", "m2-fra-5"],
    DEU: ["m-eup-10", "m-deu-1", "m-deu-2", "m-deu-3", "m-deu-4", "m-deu-5", "m-deu-6", "m-deu-7", "m-deu-8", "m-deu-9", "m-deu-10", "m2-deu-1", "m2-deu-2", "m2-deu-3", "m2-deu-4"],
    GRC: ["m-eup-11", "m-grc-1", "m-grc-2", "m-grc-3", "m2-grc-1", "m2-grc-2"],
    HUN: ["m-eup-12", "m-hun-1", "m-hun-2", "m-hun-3", "m-hun-4", "m-hun-5", "m-hun-6", "m2-hun-1", "m2-hun-2", "m2-hun-3", "m2-hun-4"],
    IRL: ["m-eup-13", "ie-student-perm", "m-irl-1", "m-irl-2", "m-irl-3", "m-irl-4", "m-irl-5", "m-irl-6", "m-irl-7", "m-irl-8", "m-irl-9", "m2-irl-1", "m2-irl-2"],
    ITA: ["m-eup-14", "m-ita-1", "m-ita-2", "m-ita-3", "m-ita-4", "m-ita-5", "m-ita-6", "m-ita-7", "m-ita-8", "m-ita-9", "m-ita-10", "m-ita-11", "m-ita-12", "m-ita-13", "m-ita-14", "m2-ita-1", "m2-ita-2", "m2-ita-3", "m2-ita-4", "m2-ita-5"],
    LVA: ["m-eup-15", "b-lva", "m-lva-1", "m-lva-2", "m-lva-3", "m2-lva-1", "m2-lva-2", "m2-lva-3", "m2-lva-4", "m2-lva-5"],
    LTU: ["m-eup-16", "m-ltu-1", "m-ltu-2", "m-ltu-3", "m-ltu-4", "m-ltu-5", "m-ltu-6", "m-ltu-7", "m2-ltu-1", "m2-ltu-2"],
    LUX: ["m-eup-17", "b-lux", "m-lux-1", "m2-lux-1", "m2-lux-2", "m2-lux-3", "m2-lux-4", "m2-lux-5"],
    MLT: ["m-eup-18", "b-mlt", "m-mlt-1", "m-mlt-2", "m-mlt-3", "m-mlt-4", "m2-mlt-1", "m2-mlt-2"],
    NLD: ["m-eup-19", "m-nld-1", "m-nld-2", "m-nld-3", "m-nld-4", "m-nld-5", "m-nld-6", "m-nld-7", "m-nld-8", "m-nld-9", "m-nld-10", "m-nld-11", "m-nld-12", "m-nld-13", "m2-nld-1", "m2-nld-2", "m2-nld-3", "m2-nld-4", "m2-nld-5", "m2-nld-6", "m2-nld-7"],
    POL: ["m-eup-20", "m-pol-1", "m-pol-2", "m-pol-3", "pl-study-gov", "m-pol-4", "m-pol-5", "pl-work", "m-pol-6", "m-pol-7", "m-pol-8", "m-pol-9", "m2-pol-1", "m2-pol-2", "m2-pol-3"],
    PRT: ["m-eup-21", "m-prt-1", "m-prt-2", "m-prt-3", "b-prt", "m2-prt-1", "m2-prt-2"],
    ROU: ["m-eup-22", "b-rou", "m-rou-1", "m-rou-2", "m-rou-3", "m-rou-4", "m-rou-5", "m-rou-6", "m2-rou-1", "m2-rou-2"],
    SVK: ["m-eup-23", "m-svk-1", "m-svk-2", "m-svk-3", "m2-svk-1", "m2-svk-2", "m2-svk-3", "m2-svk-4"],
    SVN: ["m-eup-24", "m-svn-1", "m-svn-2", "m-svn-3", "m-svn-4", "m2-svn-1", "m2-svn-2"],
    ESP: ["m-eup-25", "m-esp-1", "m-esp-2", "m-esp-3", "m-esp-4", "m-esp-5", "m-esp-6", "m-esp-7", "m-esp-8", "m-esp-9", "m-esp-10", "m-esp-11", "m-esp-12", "m-esp-13", "m2-esp-1", "m2-esp-2"],
    SWE: ["m-eup-26", "m-swe-1", "m-swe-2", "m-swe-3", "m-swe-4", "m-swe-5", "m-swe-6", "m-swe-7", "m-swe-8", "m-swe-9", "m-swe-10", "m-swe-11", "m2-swe-1", "m2-swe-2", "m2-swe-3", "m2-swe-4"],
    DNK: ["b-dnk", "m-dnk-1", "m-dnk-2", "m-dnk-3", "m-dnk-4", "m-dnk-5", "m-dnk-6", "m2-dnk-1", "m2-dnk-2", "m2-dnk-3", "m2-dnk-4", "m2-dnk-5"]
  };
  var MORE_EU = ["m-eu-1", "m-eu-2", "m-eu-3", "m-eu-4", "m-eu-5", "m-eu-6", "m-eu-7", "m-eu-8", "m2-eu-1", "m2-eu-2", "m2-eu-3", "m2-eu-4", "m2-eu-5", "m2-eu-6", "m2-eu-7", "m2-eu-8", "m2-eu-9", "m2-eu-10", "m2-eu-11", "m2-eu-12", "m2-eu-13", "m2-eu-14", "m2-eu-15", "m2-eu-16", "m2-eu-17", "m2-eu-18", "m2-eu-19", "m2-eu-20", "m2-eu-21", "m2-eu-22", "m2-eu-23", "m2-eu-24", "m2-eu-25", "m2-eu-26", "m2-eu-27"];

  /* Documents from the passport country: apostille, authentication, police certificates. Default list applies to every passport. */
  var MORE_ORIGIN = {
    ARG: ["m2-o-arg-1", "m2-o-arg-2"],
    BGD: ["m2-o-bgd-1"],
    BRA: ["m2-o-bra-1", "m2-o-bra-2"],
    CAN: ["m2-o-can-1", "m2-o-can-2", "m2-o-can-3"],
    CHN: ["m2-o-chn-1", "m2-o-chn-2"],
    GBR: ["m2-o-gbr-1", "m2-o-gbr-2", "m2-o-gbr-3"],
    IND: ["m2-o-ind-1", "m2-o-ind-2", "m2-o-ind-3"],
    JPN: ["m2-o-jpn-1", "m2-o-jpn-2", "m2-o-jpn-3"],
    KEN: ["m2-o-ken-1"],
    KOR: ["m2-o-kor-1"],
    LKA: ["m2-o-lka-1"],
    MEX: ["m2-o-mex-1", "m2-o-mex-2"],
    PAK: ["m2-o-pak-1", "m2-o-pak-2"],
    PHL: ["m2-o-phl-1", "m2-o-phl-2", "m2-o-phl-3", "m2-o-phl-4"],
    USA: ["m2-o-usa-1", "m2-o-usa-2"],
    ZAF: ["m2-o-zaf-1", "m2-o-zaf-2", "m2-o-zaf-3", "m2-o-zaf-4"]
  };
  var MORE_ORIGIN_DEFAULT = ["m2-eu-25", "m2-eu-26", "m2-eu-27"];

  var SOURCES = {};
  Object.keys(S).forEach(function (k) {
    var a = S[k];
    SOURCES[k] = { type: a[0] === "o" ? "official" : "secondary", pub: a[1], date: a[2], title: a[3], url: a[4] };
  });

  return {
    VERIFIED: VERIFIED, FX: FX, ORIGINS: ORIGINS, APS: APS, ORIGIN_EMB: ORIGIN_EMB, ADVICE: ADVICE, ADVICE_LABEL: ADVICE_LABEL,
    DEST: DEST, BASIC: BASIC, SHORT: SHORT, CHANGES: CHANGES, SOURCES: SOURCES, MORE: MORE, MORE_EU: MORE_EU, MORE_ORIGIN: MORE_ORIGIN, MORE_ORIGIN_DEFAULT: MORE_ORIGIN_DEFAULT
  };
})();

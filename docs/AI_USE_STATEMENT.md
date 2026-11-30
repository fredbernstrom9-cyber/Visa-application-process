# AI use statement

The course allows AI "provided that students clearly cite the sources they used and explain how they used the tool, including the prompt or prompts entered". This statement covers that requirement.

## Tool

- **Claude** (Anthropic), used through **Claude Code**, on 24 September and 30 November 2026.

## What we used it for

1. **Research:** web searches for current (2026) visa and study-permit rules in the EU, restricted to official government, embassy and EU domains, with a source recorded for each fact (see the website's *Sources & AI use* page, `assets/data.js` and `assets/embassies.js`).
2. **Embassy pages:** for each of the 43 passports, searches on each destination's foreign-service website to find the embassy or consulate page that applies, plus each passport country's foreign ministry.
3. **Code:** writing the website (HTML, CSS, JavaScript) in this repository, including the plain white redesign and the step-by-step checklist (30 November 2026).
4. **Drafting analysis:** the new Environmental and Legal rows and all "Revised" columns of our PESTEL (`docs/PESTEL.md`). An earlier version of the site also had a business-case page drafted by the AI; we removed it in the second round.

## What the group did (complete before submission)

> _Describe your own contribution and checks, for example: "We opened every item marked 'Verify' on the official website, corrected X, checked the embassy links for our own passports, and checked all APA references."_

## Prompts entered (verbatim)

**Prompt 1 (first version)**

```
Im doing a group project in Business organisation, the goal is just to get the highest grade possible, i want you to build me a website, the idea is that Students and travellers in general have a hard time finding information or finding informatiom that´s not outdated, new laws and policies change a lot the time, I want this idea to be EU focused, The core concept is the following: An application on the website where you can select what country your from aka what passport you have and then from that select the country your going to study in/travel to, and then get all necessary information on that, basically collect all information, you can start with the following countries, India, china, USA, canada, middle eastern gulf states, and any other relevant country for the application, Now i also want you to follow these perimeters to optimize my grades, [course outline, assessment criteria and reference expectations pasted here]
```

Pasted before the request as context: our draft PESTEL table ("PESTEL on your first workable problem") and our problem-statement table (problem, goal, root cause, users, size, segment, alternatives, competitors, sources).

**Prompt 2 (second version)**

```
remove the whole business case side as it´s not going to be useful here, but instead add more sources, scrape embassy websites both the local country and the country your travelling to and make sure all info is correct, also have cited sources for each specific country when you select it on the bottom of the page, way more sources and add 25 more countries and make the and verify all information everywhere and also remove the estimation for tution fee
```

**Prompt 3 (white redesign and data update)**

```
Can you please update the website so information is to date and make it white and less AI isch
```

**Prompt 4 (step-by-step checklist)**

```
Add a step by step checklist to the service, like a model where if you type in natioality and where you study youll get a step by step checklist for what to do
```

**Prompt 5 (pages, no AI statement on the site)**

```
Remove the whole AI prompt section its not needed for the webiste because it will be stated else where so remove everything with ai disclaimer and also make the website less wordy, and instead add more different like pages you can click onto instead
```

Note: the website no longer contains this statement or the prompts. They are kept here for the report.

**Prompt 6 (checklist page and calendar)**

```
Make the checklist like a different page on the website but other then that i like it and make the checklist more advanced like "add to calnder" festure and more
```

**Prompt 7**

```
remove embassies page and add way more sources also is it possible to add a chatbot to the webiste, like as an ai assistant
```

**Prompt 8**

```
Great but the website needs some more tweaking, like i need to look like an actual product/service that sells for 29 euros make it really good and professional the checklist has to been extremely good
```

**Prompt 9**

```
whats the vercel link to thos that anyone can access
```

**Prompt 10**

```
Add even more sources i want 500+ sources on the page
```

**Prompt 11 (current version)**

```
Name the page assisant to AI assisant and make it better its stinker right now
```

## AI inside the website

The AI Assistant page can call Claude when the site is opened inside claude.ai (the `sample` capability, which uses the viewer's own Claude account and asks for permission). It gives Claude six page tools that read the site's own rulebook, the user's plan and the library of official pages, and it tells Claude to answer only from them and to cite the official URLs they return. Outside claude.ai the page uses an intent-based engine over the same rulebook and plan (no language model) and shows an "Offline mode" label. Chats are kept in the user's own browser only.

## Limits of the AI output

- The AI's research environment could not open government websites directly (its network blocked them). Facts were therefore checked through web searches restricted to official government and EU domains, using the text of the official pages as the search engine returned it. Facts that could not be confirmed exactly are marked **Verify** in the checker and must be checked by hand.
- Re-checking corrected several figures from the first version (listed on the website under *What verification changed*). The key figures were checked again on 30 November 2026 and nothing had changed since 24 September. Rules can change after 30 November 2026.
- The embassy list covers the pages the searches found (150). Where a passport–destination pair has none, the checker points to the destination's worldwide portal.

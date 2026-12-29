# 22. Results: the Overview, the summary, the top five and the options table {#ch22}

## The Overview: the top three and the supply diagram

::: {.callout .built}
**Built 18 December 2026** (work package 45, items 2 and 3; owner, 15 December 2026, OPEN-QUESTIONS 313; Claude's readings in row 332; on `feature/app-look`, not merged). The results open on **Overview**, calmer than before, with less at once. The verdict, the plan check, the five cards and the options table below are one click deeper, on **Options**.
:::

**The top three.** Three cards side by side, best first: the three best-ranked **strategies**, each shown by its best-ranked option, so they are three different ways to supply the campus, not three sizes of one ("if the customer does not like the first, there is something else there"). A "step down" card, which powers less IT, comes after them. Each card has:

- the strategy in bold and its variant under it, with its rank;
- a plain line on how it is supplied: its supply from first power ("From" the month, then each supply with its MW, or its number of units × their size) and, where it changes, its supply at the end of the timeline, with any plant kept as standby;
- its **cost per MWh** (the LCOE) and its score;
- its status marks: adequacy, buildability tier, on plan or late;
- **Why here**: for the first, how far it leads the next card and on which axis most (in its own units, for example so many g/kWh less carbon); for the others, how far behind the first, on which axis, and where it does better;
- **Show its supply**, **Detail ▸** (its full detail, on Options) and a Compare tick.

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged).

- **The whole campus first.** Options that leave a building without power rank below every option that powers them all. The tick box **Also show options that do not power the whole campus (N)** brings them into Overview, Options and Trade-offs. It is one setting for all three, off by default, always shows how many there are, and starts no run. If no option powers the whole campus, every one is shown and a sentence says so. If the leader powers it all but is unlikely to be built, a sentence names the best option that could be built.
- **Cheapest workable strategy.** When the first two cards do not show it, the third card goes to the cheapest option that powers the whole campus, is tier A or B and meets resilience, with a green label. It may rank far down; "Why here" says why.
- **Hire** stands beside the capex: what the option pays to hire plant in all.
- **Two costs per MWh** show where a PPA loses money: with the loss, and without it.
- **Close to a limit** says when a figure of the option is within 10 % of a line that would change its programme or its tier, for example 300 MW of heat or 100 MW of hire. It also says when a hire is held at its size limit and which buildings wait, and when plant bought only to bridge is close to 600 MW. (Until 29 December 2026 it also spoke of the latest acceptable start, which is no longer a line.)
:::

**The supply diagram.** Under the cards, for the card picked (the first at the start), a simple single-line drawing of how the campus is supplied, **stage by stage** from first power to the end of the timeline. A new stage starts wherever the set of supplies changes: the grid arriving or stepping up, bridging plant arriving, being returned, retired or kept as standby, solar, wind or a battery coming in. Each stage has boxes for the grid, each kind of plant (with the number of units and their size, for example "24 × 2.5 MW = 60 MW"), the batteries, solar and wind, joined to the **campus** box (the buildings in use and their MW IT), and the standby plant under the campus, with a caption that says what changed (that the grid goes up to its new MW, that bridging plant is returned, retired or kept as standby, or that a supply is added). A battery outlined in dashes is not counted as firm supply. Every figure is the option's own, read by the rules the cards use; the drawing ranks, hides and resizes nothing. It is not in the PDF, and it is not tied to the Site plan view.

![The supply diagram of T1's first choice (18 December 2026): in stage 1, from first power in November 2029, the grid (120 MW, with the hybrid PPA) and the solar feed the campus, two of its four buildings in use; in stage 2, from March 2030, eleven 3 MW high-speed gas engines are added as top-up and all four buildings are in use. The HVO standby gensets (68 × 2.5 MW) sit under the campus, dashed.](img/s36-supply-diagram.png)

## The summary

::: {.callout .built}
**Built 24 October 2026 (work package 16; OPEN-QUESTIONS 12 and 86–92).** The Options tab opens with a **Summary**: a short text, at most 250 words, that says in plain words what the run shows under your weights and settings. It is written by fixed templates from the run's own figures, with no language model and no network, so the same run always gives the same words, in the browser and in the Windows program. It describes; it never advises, and it never uses the word "recommendation". **Hide** folds it away.
:::

![The Summary at the top of the Options tab after the T1 run (24 October 2026). The screen shows pounds, the display currency for the T1 site; the example text below was run in euro.](img/s25-summary.png)

It has seven parts, always in this order:

| Part | What it says |
|---|---|
| Leading option | The option that leads under the current weights, its score, LCOE, capex, carbon and time-to-power. With the Monte Carlo run, its LCOE from P10 to P90; otherwise, with a tornado run on the leader, its LCOE range with each tested input moved one at a time |
| Why it leads | How far it is ahead of #2, split into the axis differences that make up the gap (in score points): those that favour #1 with their figures, those that favour #2 by their points, so the named parts add up to the gap; and one of the choices on which #2 differs |
| What it gives up | The axes where #2 does better, and where the best option of the same group does better by more than 0.5 axis points |
| Confidence | How many other options score within 1 point; with the Monte Carlo run, how often the leader comes first and in the top three, and whether the robust pick differs; how many key inputs the leader uses were left at their defaults; how many default records are unverified |
| What would change the answer | The smallest change of one weight that puts another option first, and which option; once the breakeven table has been run (chapter 27), the two flips nearest today's values |
| Open flags on the leader | Resilience status; permitting and fuel flags; any other major flag. Site-fit flags only while the Site tab is on. When many flags would take the text past 250 words, it gives their count and More detail lists them |
| Inputs with most influence | With a tornado run on the leader, the three inputs with the largest swing, with their data confidence |

The summary ends with the guardrail sentence. **More detail** under it lists, part by part, the figures behind each sentence, every weight change that alters the leader, all the leader's flags, and what is not built yet. When a summary would be longer than 250 words, its least important sentences move into More detail. The tornado, the breakevens and the Monte Carlo run on request on the Sensitivity tab (chapter 27); until they have been run for the current result, the summary says so rather than guessing, and More detail lists them as not run. Chapter 44 shows how its numbers are worked out.

**The T1 example** (analysis start January 2027, run of 24 October 2026) reads, before any tornado:

> **Leading option.** The option that leads under the current weights (cost 35 %, carbon 25 %, time-to-power 25 %, deliverability 15 %) is #1, Grid + hvo-diesel prime bridge → retain as prime · retained-plant backup · Evaporative-adiabatic · PV 5.6 MWp · PPA hybrid 100 %, with a score of 94.1. LCOE €152/MWh, capex €84.9 m, carbon 121 g/kWh (location-based), power on time.
> **Why it leads.** It is 0.15 points ahead of #2: 0.11 points from cost (LCOE €152 against €153/MWh) and 0.04 points from carbon (121 against 122 g/kWh). #2 differs in 8 choices, among them bridging plant after grid arrives: Remove.
> **What it gives up.** On deliverability it has 89 points; the best of the adequate options, #595, has 96.8 points.
> **Confidence.** 21 other adequate options score within 1 point of it. It uses 13 key inputs left at their defaults; 549 of 573 default records are indicative — unverified.
> **What would change the answer.** #26 would lead if the deliverability weight fell from 15 % to 0 %, the other weights scaled in proportion. #595 would lead if the cost weight fell from 35 % to 13 %.
> **Open flags on the leader.** Resilience: meets the requirement. Permitting: aggregated combustion thermal input 337 MWth ≥ 50 MWth (IED threshold), a major flag, and 2 minor flags. Fuel and utilities: HVO-diesel prime bridging, a minor flag.
> **Inputs with most influence.** The tornado has not been run on #1 (Sensitivity tab), so the inputs with most influence are not listed.

This example is from before the realism rebuild. With the rebuild on, the leader is compared with the options in **its rank group** (the options with the same rank keys: adequacy, tier, resilience, IT powered and on-time start), and the summary says so: "the best of the options in its rank group", "14 other options in its rank group score within 1 point of it". More detail lists which options the group holds (work package 41, known issue 56).

After the tornado with its seven default drivers, the first part adds "its LCOE is €140 to €171/MWh" and the last reads "grid import price (confidence C) moves LCOE by up to €30.7/MWh across its range. Next: grid full-connection date (C), €11.7/MWh; capex (C), €10.2/MWh." After the breakevens, part 5 adds "Breakevens: #7 would lead if the grid full-connection date slipped by 14 months or more." (Figures of 30 October 2026, after known issue 22 was fixed; before it, a second flip, "#2 would lead if capex rose to × 1.41", came from the capex factor missing the cooling line.) The summary never drops the leader's flags, the nearest breakevens or the Monte Carlo's result to fit the 250 words (known issue 23); other sentences move to More detail first. With both, the summary keeps to 250 words by moving the LCOE range and the second weight change into More detail. (Figures in euro; the screen shows the display currency, pounds for T1.)

**Editing.** **Edit summary** opens the text in a box. **Save note** keeps your text as a note marked **edited**, shown in place of the generated text, with the generated summary one click below. If the result changes afterwards (another leader, other weights or scoring settings, other inputs), the note says it was written for an earlier result and the summary for the current result opens under it. **Discard edit** removes the note. The note is saved in the study file and printed in the PDF after the generated summary (chapter 29). Until 15 December 2026 a note written with the Site tab on was left out of the PDF; since the tab is out of Beta and on by default, every edited note is printed. The note also counts as written for an earlier result when the Site tab is switched, or when a tornado or the breakevens are run on the leader, since each changes the generated text. Editing it never starts a run.

## The top five cards

::: {.callout .built}
**Built 23 October 2026 (OPEN-QUESTIONS 24).** The Options tab opens on the **top five cards**: the best-ranked option of each of **five distinct strategies** (a strategy is the grid strategy, bridging plant, firm generation and backup together), in rank order, so near-identical variants do not fill the top five. Each card shows:

- the weighted score and the four axis scores;
- LCOE, location-based carbon, capex, resilience status and power adequacy;
- the main (major) flags;
- up to **three pros and three cons**, judged **against every option in the run** (the card says so): a pro is a figure in the best 10 % of the run that sets the option apart (no more than 10 % of the run as good or better, so a value most options share, such as no delay, is not a pro; 24 October 2026), a con one in the worse half, among LCOE, capex, carbon, hourly carbon-free energy, time-to-power and deliverability;
- a **Compare** tick box (chapter 25).

The list of assumed defaults on each card arrives with work package 2. Options whose every figure equals a better-ranked option's are marked **"Same results as #k"** in the options table and never take a card (KNOWN-ISSUES item 5).
:::

::: {.callout .built}
**Redrawn 7 December 2026** (work package 38, visual rework; accepted point 3; merged 9 December 2026). Each card reads from the top (on a 1440 px screen, three cards a row, each about 750 to 780 px tall, from 808 to 932 px before):

- the rank and the **strategy** in bold (the campus's permanent supply: on the grid or islanded, the bridging plant and what is kept of it, a firm top-up, a grid connection taken over), with the **variant** in small type under it (standby, solar, wind, batteries, PPA). The words are the option's own name, split in two;
- the **score**, with four small bars for the axis scores (cost, carbon, time-to-power, deliverability); the numbers show on hover and are read out by a screen reader;
- **the supply in the last month of the timeline** ("Supply in Feb 2037" for T1), counted as the Dispatch tab's phasing chart counts it: the grid (capped by any contracted capacity), the firm plant then in place, batteries that count as firm supply, solar, wind and a nearby renewable plant. One bar in the technology colours (grid blue, gas orange, solar yellow, battery green, fuel cells violet), drawn on the same scale on all five cards, with its key in MW (MWp for solar). Plant the option orders that is not in place by then is named under the bar with the month it arrives or stops (T1's SMR card: "Not in place in Feb 2037: SMR 80 MW (from Mar 2037)", which is why its building 4 is not built). The standby plant is a grey bar under it, marked "backup only", with any bridging plant kept as backup;
- **first power and full load** on a time axis shared by the five cards, with the planned date of building 1 as a dashed ring (since 9 December 2026 the second mark is the month the last building reaches full load, known issue 49);
- the **status marks** together (they wrap onto two or three lines on a narrow card): tier, IT powered, power adequacy and resilience, each with its mark and word; then the late start in words;
- **LCOE, capex and carbon** (location-based);
- the first **pro**; the number of conditions to clear (tier B) or of findings that make it unlikely (tier C), listed on hover and in the detail; the main flags, as before;
- **All pros (n) and cons (m)** (one click, or Enter on the keyboard), the number of **assumed defaults** (listed on hover, with their sources in the detail), **Compare** and **Detail**.

The five options, their figures and their pros and cons (judged against every option in the run) are the same as before; the supply bar and the time axis draw figures the option already had. What left the card (each building's dates, the list of conditions, the names of the assumed defaults) is in the option detail.
:::

::: {.callout .built}
**Changed 9 December 2026** (work package 41 part 2, known issues 49, 50 and 53; merged into `main` on 12 December 2026). With the realism rebuild on, the last cards can be a ladder: "Step down", the best buildable option that powers fewer buildings, and "Stands on its own". A "Step down" card is now shown only when its option is cheaper than every card above it **both with and without the credit for unused plant life** at the end of the evaluation period, and only when its plant **powers more IT than the grid alone**. Before, a long-lived plant (the T1 SMR) could take the card only because 83 % of its cost was credited back in year 20, or because it powered a building the grid alone also powered. A bridging plant with nothing left to bridge on the option's own building dates (it is ready only after the gap, or the buildings start later than planned and the grid carries them until it is fully connected) is no longer named a bridge: kept for the permanent shortfall it is "**Grid + … top-up bought early**", kept as the campus backup "**Grid + … as backup (no gap to bridge)**". Its figures are unchanged, and the PDF no longer says it bridges the gap (known issue 50). The card's second date is the month the last building reaches full load (known issue 49).
:::

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). Firm plant that never runs once the grid is in does not make a new strategy, so the cards no longer repeat the leader with idle engines. How the gap is bridged does: hired plant, hired plant up to the hire limit, own plant, hired then own, a battery, or waiting. One card is always the **cheapest workable strategy**, with its label. It may start buildings later than the latest acceptable start: read its dates. Options that do not power the whole campus take a card only with the tick box on. The cards also show the hire bill, both costs per MWh where a PPA loses money, and any limit close by.
:::

![The top five strategies of the T1 run (7 December 2026; the page's own run, realism rebuild on, every combination).](img/s27-top5-cards.png)

**What the T1 top five shows.** Before 23 October 2026 the five best options were variations of one strategy (wait for the grid, HVO-diesel gensets N+1, direct liquid cooling, a 100 % hybrid PPA), differing only in the solar size and the backup fuel, with scores 92.5 to 92.7. The cards now take the best option of five distinct strategies, so each card says something new. The shared scale makes the differences visible at a glance: a short bar of grid and gas against a long bar of an islanded campus, and where each strategy's full load falls on the same time axis.

::: {.callout .built}
**Answered 23 October 2026** (OPEN-QUESTIONS 24). Pros and cons are judged against every option in the run, and the top five are five distinct strategies. Options whose figures equal a better-ranked option's take no card.
:::

## The options table

![The options table in compact rows, T1 run (8 December 2026): the tool row, the sentence said once for every option on the page, and the first twelve rows.](img/s13-options.png)

::: {.callout .built}
**Built 8 December 2026** (visual rework, work package 38, item 5; `docs/visual-rework/shots/04-options-table.png`). The table opens in **compact rows**, about twelve to a screen at 1440 × 900 and with no sideways scroll (before: five rows a screen, 1,544 px wide). A **Compact / Full** switch on the right of the tool row brings back the rows described below, column for column. Both views list the same options in the same order: sorting, paging and the filters are shared.

A compact row shows the rank; the **strategy** in bold with the **variant** under it (select it to open the detail); small tags for an archetype, "same as #k", "dominated by #k" and "sized by search" (since 12 December 2026); the score and the four axis bars; LCOE, capex and carbon; **first power → full load**; the **status marks**: power adequacy and resilience (✓ meets, ▲ meets with flags, ✕ does not meet) and, with the realism rebuild on, the tier ("B·2": tier B with two conditions) and the plan ("▲ 9 mo": late by up to 9 months inside the latest acceptable start; ✕ beyond it); and the flag counts (✕ major, ▲ minor, i information). Hover over a mark for its words in full (the tier's conditions, the late building, the IT powered); a screen reader reads each mark's short words ("Late · up to 9 months", with the IT powered unless the sentence above the table says it). A late start is always in words on the page: under the option's name, or in the sentence above the table when it is the same for every row on the page. A key under the table says how to read the marks.

When a fact is true of **every option on the page** (the same late building and its cause, or the same IT powered), it is said **once** above the table, with a link to the plan check, instead of on every row. Each row keeps its mark. A row whose power supply is **not adequate** also says so in words under its name, with the reason and the unmet energy (Sonnet review, 9 December 2026); the tier's letter is its mark (A, B with the number of conditions, C), as the key under the table says.

**The plan check** sits above the options table in a run with the realism rebuild on. Its title gives the finding ("Plan check: building 1 cannot start on its date"). Under it, one time line shows each building: its planned date (a hollow ring), the earliest start that any option reaches (a dot), the slip between them in red with the months late, or "✓ on its date". The checks follow as flag lines (Major, Minor, Note), each with its cause in words. One bar shows how all the options stand against the plan: how many meet every planned date, how many are late within the latest acceptable start, how many later than that, and how many do not power every building; the key under the bar gives each count with a mark. The building dates as a table, and the country's rules for data centres, are one click away.

![The plan check of the T1 run (9 December 2026): building 1 cannot start on its date because the standby gensets are ready nine months after it; the bar splits the 6,170 options against the plan.](img/s28-plan-check.png)

::: {.callout .built}
**Built 9 December 2026** (work package 39, visual rework, item 8; merged 9 December 2026). The figures are the plan check's own (engine `plancheck.js`, unchanged): the bar's counts are the ones the run note gives in a sentence.
:::

**The tool row:** the name search; **All · Not dominated · One per strategy** (how many of each); **Filters** (every view filter listed below, with the number that are on); **Columns** (tick CFE or unmet MWh on, or any column off; rank, option and score stay); **Compact / Full**. Filters and Columns open as a panel under the tool row; Escape or a click outside closes them. Between 1,280 and 1,359 px wide the inputs column narrows from 400 to 320 px; below 1,360 px the axis bars start unticked in the Columns menu. "How the list is ranked" holds the two notes that stood above the table.
:::

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). **One per strategy** now shows how many more options each strategy holds; select it to open them under the row. Options with exactly the same results share one row ("+7 with the same results"); a link gives each its own row. An option whose bridging plant is not bought is named plain "Grid", with a small tag: "bridge too late, not bought" or "no bridge needed". Its flag gives the reason. The line above the table says how many options are left out because they do not power the whole campus.
:::

**Full rows** (the table before 8 December 2026, and the Full view now).

The **Options** tab lists every screened option in rank order. Columns:

| Column | Meaning |
|---|---|
| Rank | Position: adequate options first, then by weighted score (1 = best; chapter 44) |
| Option | Name built from the main choices and sizes; select to open the detail |
| Score | Weighted score, 0–100 |
| Cost · Carbon · TTP · Deliv. | The four axis scores as small bars |
| LCOE €/MWh | Levelised cost |
| Capex | Capital cost including contingency |
| Carbon | g/kWh by the scoring carbon metric |
| CFE | Hourly carbon-free energy share |
| First power → last building at full load | Months when the supply can first energise phase 1, and when the last building reaches its full load ("not reached" when a building is not built). Until 9 December 2026 the second month was "Full load", the month the supply could carry the full design load; the option detail shows both (work package 41 part 2, known issue 49) |
| Adequacy | Adequate, or Not adequate with the reasons (unmet load, above grid capacity, power gap). Built 23 October 2026 |
| Unmet MWh | Unmet load over all simulated years |
| Land take ha | Land used on site |
| Site fit, Resilience | Status of the two requirement checks |
| Flags | Count of flags by severity |

The table rounds to **two significant figures** (the detail view uses three), which is why the leader's €113.7 m capex shows as €110 m.

**Option names** are built from the choices: grid strategy (and the bridging plant and what happens to it), firm generation, backup and topology, cooling (first word), solar size, wind size, battery hours, and PPA type and coverage. For example "Grid + fuel cells bridge → remove · HVO N+1 · DLC · PV 7.2 MWp · PPA hybrid 100 %".

**Filters** (in the Filters menu above the table) change only what is shown, never a score or a rank:

- resilience status (Meets, Meets with flags, Does not meet) and site-fit status (Fits, Fits with flags, Does not fit);
- land take at most (ha) and capex at most (€ m);
- show only, or hide, options with a given flag;
- dominance: all options, non-dominated only, or dominated only;
- archetypes only (the name search is in the tool row);
- **Hide dominated options** (off by default; custom and pinned options are never hidden).

Active filters appear as chips that can be cleared one by one. Click a column heading to sort by it (click again to reverse). The table shows 50 rows a page.

A dominated option carries a label naming the option that beats it on every axis: in the full rows a dashed label "Dominated by #k …", in the compact rows a small "dominated by #k" tag with the name on hover.

**Sized by the search** (built 12 December 2026, work package 44; merged into `main` the same day). An option found by the sizing search (chapter 34, step 6) carries the tag "sized by search" in the compact rows and the badge "Sized by the search" in the full rows; hover over either for what the search changed. Its name gives its sizes, for example "BESS 1 h at 5 %" or "PV 6.0 MWp". The menu's own options stay in the list beside it, unchanged.

**Power adequacy first** (built 23 October 2026). A note under "How the list is ranked" says how many options are adequate. In rank order, a red divider row marks where the options that are not adequate begin: they do not serve their load in every hour, or their firm supply falls short of the design load in some months, and they rank below every adequate option (chapter 44). They are never hidden; to hide them, choose "Hide options with flag: Not adequate (power)". The run's facts under "Run details" also count adequate and not-adequate options (the header strip that counted them before 7 December 2026 is gone).

# 23. Option detail {#ch23}

Selecting an option's name opens its detail. It is the most useful single view in the tool: everything the engine worked out about that option.

![The option detail of the T1 leader as it opens (8 December 2026): a panel over the results column, with the name, the score, the status marks, five key figures, the section buttons and the overview.](img/s14-detail-a.png)

::: {.callout .built}
**Built 8 December 2026** (visual rework, work package 38, item 6; `docs/visual-rework/shots/08-option-detail.png`). On the **Options** tab the detail opens as a **panel over the results column** (the whole width on a screen narrower than 1,280 px), whether it is opened from a card ("Detail ▸" or the name), a row of the options table or the verdict's "Option detail". **Close**, **Escape** or a click beside the panel closes it, and the keyboard focus goes back to the button that opened it. While it is open, Tab stays inside it. Escape in a comment box closes only the comment editor.

**At the top:** the rank (of how many options), whether another option dominates it, the strategy in bold and the variant beside it, the score, **Add to compare**, **Dispatch ▸** and **Close**; the status marks (power adequacy, resilience, the IT powered and the tier with the realism rebuild on, late or on plan, major flags), each with its mark and its word; and **five key figures**: LCOE (with the other evaluation periods), capex (with its range), location-based carbon (with market-based), first power (with full load and building 1's planned date) and the hourly carbon-free share (with the PPA).

**Sized by the search** (since 12 December 2026). For an option the sizing search found, a paragraph under the status marks says so: that it started from the menu's best size of its technology mix, with that option's rank, score and LCOE now; how many sizes were tried for the mix and the option's place among the mix's best; what changed (for example "Battery: 2 h at 25 % (37.5 MW, 75 MWh) → 1 h at 5 % (7.5 MW, 7.5 MWh)"); and that the menu's options stay in the list as the cross-check.

**Section buttons:** Overview, Programme, Cost, Carbon and energy, Resilience and permitting, Sizing, Equipment (since 9 December 2026), Flags (with the number of flags), Defaults (with the number of assumed defaults) and Choices. Each opens its section and brings it into view.

**Overview:** *What it is*: where a steady year's energy comes from (one bar with GWh and shares) and the plant in the last month of the timeline, as on the cards; *What needs attention*: the major flags first, then the minor ones, the first sentence of each; *Score: how it is made up*: the four axis marks as bars, with the weights in use; and *Cost by evaluation period*.

**The rest is one click away**, in nine folds (eight before 9 December 2026) that each say what they hold in one line. Their content is the detail of before, unchanged (below). With every fold closed the detail of the T1 leader is about 1,400 px tall; before, it was about 4,000 px.

On the Trade-offs tab and in Compare the detail still opens under the chart or the table, with the same layout: there the chart keeps the keyboard.
:::

![The detail of the T1 leader with every fold closed: each fold's line says what it holds.](img/s15-detail-b.png)

**Power adequacy** (built 23 October 2026). Adequate or Not adequate, in words, then the unmet load over all simulated years (MWh, hours, peak MW and the longest unbroken run of unmet hours), import above the grid capacity (MWh and hours), and the power gap against the design load (MW-months and months). An option that is not adequate shows this in the overview, under "What needs attention"; an adequate one in the fold "Resilience and permitting".

**Score.** The weighted score and the four axis scores, in the overview.

**Programme** (fold). With the realism rebuild on: each building's dates against the plan, the plant's consent steps, and the tier with every finding. Then **time-to-power**: first power, the supply ready for the full design load, the last building at full load (two months since 9 December 2026: the supply can be ready long before the last building is; known issue 49), the power gap in MW-months, and the axis metric in months late (chapter 38). A link opens the option on the Dispatch tab.

**Cost** (fold): the **economics**.

- LCOE and NPV of net cost (chapter 39).
- Capex including contingency, with the Class 5 range (−30 % to +50 %).
- Opex in the first year with load and in the steady-state year (since 24 October 2026; before, the first year of the analysis, which showed €0 for T1 because 2027 has no load).
- Capex share of the present-value cost: how much of the NPV is capital (10 % for the T1 leader: its cost is mostly energy).
- **Loss on PPA energy the campus cannot take** (since 23 December 2026): counted in the LCOE and the rank; a gain is not counted (chapter 39). Before, the "PPA hedge (not counted)" stood outside the ledger. The LCOE without the loss is shown beside it.
- **Hire** (since 23 December 2026): what the option pays to hire or lease plant over the period.

The note under the table restates the capex scope: energy, backup, grid connection, substation and cooling delta only.

**Carbon and energy** (fold). Location-based and market-based carbon, the hourly CFE share, the yearly Scope 1 and Scope 2 averages and the WUE. Then the **steady-state year energy**: where the energy comes from in the last simulated year: facility demand; on-site renewables used; PPA delivered; firm on-site generation; grid import; battery charge, discharge and losses; curtailment; and unmet load over all simulated years.

**Resilience and permitting** (fold).

- **Resilience:** the status and each check (backed load, topology, autonomy, islanding) with its numbers.
- **Permitting outlook** (built 23 October 2026): for plant held by the IED or Seveso, the outlook (likely, uncertain, unlikely) with its reason, and the month it is ready against the month it is first needed, with the float or the months late (chapter 8).
- **Deliverability** (or the buildability score, with the realism rebuild on): the score and each penalty (chapter 43).
- **Site fit** (Beta, only with the Site tab turned on): the status, the land take against the net developable area, the ground solar fill, the residual area, and an estimate of the extra IT the leftover land could take. A link opens the Site tab with this option shown.

![The folds "Sizing" and "All flags" open for the T1 leader: the sizing sentences, and each flag with "Add comment".](img/s16-detail-c.png)

**Sizing** (fold). Plain-English sentences, one per sizing step, each with the arithmetic. These are the quickest way to see why an option is the size it is (chapter 35 explains every rule).

**Equipment** (fold; built 9 December 2026, work package 36). For each plant of the option (bridging, firm, standby gensets, battery), the three named models from the bundled catalogue (November 2026) that fit it best, with the units needed, the MW installed, the efficiency, the start time, the NOx without clean-up and why each is ranked where it is; and for rented plant the three rental providers that fit best for the site's country, with their unit sizes, a European data centre reference and any delivery claim. Models with no 50 Hz rating, standby sets that cannot start in 10 s or take the full load in one step, and running plant with a standby rating only are ruled out, each with its reason. The rest are ranked on the fewest spare MW, then efficiency for plant that runs most of the year, start time for standby and bridging plant, and NOx without SCR (OPEN-QUESTIONS 262, 299). **Advice only:** nothing in the option changes and nothing re-runs. No prices: the makers publish none per model.

**All flags** (fold). Every flag, with its severity (major, minor or info), category and message (chapter 42), and "Add comment" for the engineer's comment.

**Assumed defaults** (fold). The values you did not enter that this option uses, each with its source.

**Choices** (fold): the **choice vector**. The value of every choice (C1 to C23) for this option ("n/a" where the choice does not apply).

# 24. Trade-offs {#ch24}

The **Trade-offs** tab plots every screened option on two axes. Each axis can be any of: LCOE, NPV of net cost, location-based carbon, market-based carbon, 1 − hourly CFE, time-to-power, or deliverability.

With "Size and colour: time-to-power colour, capex size" (the encoding before 23 October 2026):

- **Colour** shows time-to-power in up to five classes (quantiles of all options, merged where many options tie).
- **Shape** shows site fit: circle for Fits, triangle for Fits with flags, square for Does not fit.
- **Fill**: solid for options not dominated; dominated options are small grey dots (since 9 December 2026; hollow before).
- **Size** shows capex.
- The **dashed step line** joins the options on the two-axis frontier.
- The **weighted pick** (the rank-1 option, the same as the header's leader) is ringed and named above the chart, with its score and its two plotted values.

Points are drawn on a canvas when there are more than 500 (faster), and as individual shapes below that. A **Table** button shows the same rows as a table. With the keyboard: focus the chart, then use the arrow keys to move between options, Home and End for the ends of the axis, P for the weighted pick and Enter to open its detail.

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). The chart leaves out options that do not power the whole campus, unless the tick box above it is on (chapter 22).
:::

**Reading the T1 chart.** The options form bands of carbon:

- **about 113 g/kWh**: every option supplied by the grid with no on-site plant running in normal hours, **with or without a PPA**. Location-based carbon counts PPA energy at the grid's intensity, so a PPA does not lower it (it lowers the market-based figure instead);
- **about 120 to 350 g/kWh**: options that run gas engines, fuel cells or CHP on site, lower when a larger PPA displaces some of the gas burn;
- **about 360 to 530 g/kWh**: islanded options, which burn gas for everything.

Within a band, cost varies with the cooling approach and the plant. The leader sits at the bottom-left of the lowest band.

::: {.callout .built}
**Built 23 October 2026.** The default chart is **cost on the vertical axis against carbon on the horizontal axis** (each following the scoring metrics), with **resilience status as the bubble size and colour** (Meets large and green, Meets with flags medium and amber, Does not meet small and red). Either axis can be switched, and "Size and colour" switches back to time-to-power colour and capex size.
:::

::: {.callout .built}
**Built 9 December 2026** (work package 39, visual rework, item 11; accepted point 5; merged 9 December 2026). The chart was tidied: options that another option beats on every axis (**dominated**) are drawn as **small grey dots**; they are still ranked, and their values are in the tooltip, the keyboard read-out and the table. Options that no other beats keep their colour and size. The **five strategy leaders** (the options on the top-five cards) are drawn large and **numbered 1 to 5**, and a key under the chart names each with its two plotted values; select a name to open its detail. The axis choices and **Chart / Table** sit in one row; "Hide dominated options" and "Size and colour" are in the **Chart options** menu beside them. The key of the resilience colours carries the status marks (✓ Meets, ▲ Meets with flags, ✕ Does not meet).
:::

![The Trade-offs tab of the T1 run (9 December 2026): dominated options as small grey dots, the five strategy leaders numbered, the weighted pick ringed.](img/s17-tradeoffs.png)


# 25. Compare {#ch25}

::: {.callout .built}
**Built 23 October 2026.** A **Compare** tab shows up to **three options side by side**: tick "Compare" on a top-five card, or use "Add to compare" in any option's detail (options table or trade-off chart); a fourth replaces the oldest. It lists the headline figures (rank, score and axis scores, power adequacy, LCOE, NPV, capex, both carbon figures, hourly CFE, first power and full load, deliverability, resilience, unmet load, flags), then the choices on which the options differ. Selecting an option's name opens its deep-dive card.
:::

::: {.callout .built}
**Built 9 December 2026** (work package 39, visual rework, item 10; merged 9 December 2026). Compare opens on **Differences first**: the **choices** on which the options differ come first, then the figures in groups (result, cost, carbon, programme and risk). A row whose figures differ is in **bold**, with **"✓ best"** beside the best value (lowest cost and carbon, highest score, earliest full load; where two options show the same best figure, both are marked). "Best" is a marking only: the columns stay in the order you chose them. A row that is the same for every option is grey, in one line ("same for all three: …"). **All rows** shows the table as it was, every row in its old order, with the choices under it.
:::

![Compare on the T1 run (9 December 2026): the first three top-five options, differences first. The three share the plan's late start, the tier and the IT powered; they differ in the bridging choices, cost, carbon and full load.](img/s29-compare.png)

The example shows why compare matters: the leader bridges with gas engines until the grid arrives and reaches full load in June 2030, fifteen months before the two "wait for grid" options, for about the same capex and a lower LCOE; the two others burn less carbon.

# 26. Dispatch {#ch26}

The **Dispatch** tab shows how one option is supplied. Choose the option at the top (the leader by default). The option is re-run with the same engine the ranking used, and checked against the ranking's figures.

![The phasing chart of the T1 leader (7 December 2026): the grid connection (blue) and the gas engines (orange) stacked against the design load (black step line), the spare capacity pale; the tightest month called out; the supply changes and the buildings in two lanes below, with building 1's late start in amber.](img/s18-dispatch-phasing.png)

**Phasing.** Month by month: the offered grid capacity and each firm on-site plant, stacked, against the design load as the buildings open and ramp. The part of each block in use is drawn full and the spare part pale; a red band marks any month with a power gap. The title says in words whether supply stays ahead of the load. The **tightest month** (the smallest spare, or the largest gap if there is one) is called out on the chart and marked in the table. Two lanes under the chart show when supply changes (the grid's full connection, a plant coming on or off) and when each building starts, with a late start against the plan in amber (▲, within the latest acceptable start) or red (✕, beyond it). The chart opens on the **build period** (from a few months before the first change to a year after the last); **Whole study** shows every month. **Table** opens the same numbers as a table, with a "Spare MW" column. On the chart, the left and right arrow keys read the values month by month.

::: {.callout .built}
**Built 7 December 2026** (work package 37, visual rework; OPEN-QUESTIONS 272, alternative A). The phasing chart was redrawn as above; its numbers are those of the earlier chart, from the same timeline.
:::

![Hourly dispatch of the T1 leader (7 December 2026): the PPA in green above the rest of the grid import, and under the chart the week's energy by source.](img/s19-dispatch-hourly.png)

**Hourly dispatch.** Choose a simulated year (Year 1 to Year 7 for T1 with the realism rebuild on; later years repeat the last), then a week, or jump to the **peak demand week**, the week with **most unmet load**, or the week with **least on-site renewables**. Above the axis, each hour's supply is stacked in merit order: solar and wind, battery discharge, firm plant, then grid import and, on top in green, the **PPA energy delivered over the grid connection**. The two top bands together are the import over the connection, hour by hour. Below the axis: battery charging, curtailment and export. The line is the facility demand; where it sits above the stack, demand was not met, and a red strip marks those hours. Hover (or use the table) for each hour's numbers. Under the chart, one bar shows the **energy of the week (or period) by source**, in MWh and as a share; its total is the sum of the hourly table's supply columns. **How to read this chart** opens the full explanation.

![The energy balance of the T1 leader (7 December 2026): an In bar and an Out bar, then the table.](img/s20-dispatch-balance.png)

**Energy balance.** For the chosen year: an **In** bar (every source, and any unmet load) and an **Out** bar (the facility demand, battery charging, curtailment and export), each split by share, with "✓ Balances" when the two totals match; then the table: each flow in MWh and as a share of the total in or out; lines that are zero on both sides are named in one "Zero this year" line. The notes below state the balance error (the largest hourly error was 7 × 10⁻¹⁵ MWh: rounding only), confirm that every year, time-to-power, LCOE, NPV, solar size, deliverability and site fit match the ranking, and report the PPA hedge.

::: {.callout .built}
**Built 7 and 8 December 2026** (work package 38, visual rework, item 7; merged 9 December 2026). The PPA band, the names of the bands in the right margin, the controls in one row where there is room (the year's note under them), the week's energy bar, "How to read this chart", the In and Out bars, and the balance table with a share for each line, the lines that are zero on both sides folded into one "Zero this year" line that names them. The numbers are those of the earlier chart: the PPA band plus the grid band equal the earlier grid band hour by hour, and the balance totals are unchanged.
:::

::: {.callout .built}
**Built (23 October 2026, work package 8).** Beside the weeks: **Any period**, a start day (1–365) and a length of 1, 2, 3, 7, 14 or 31 days; the chart, readout and table follow it, and "Back to weeks" returns. In a screening run (chapter 10) only the options verified with the full year are offered here.
:::

# 27. Sensitivity (tornado) {#ch27}

![The tornado for the T1 leader (9 December 2026): the title names the drivers that move the LCOE most; each bar end gives the input value and the LCOE it gives, and the swing is at the right.](img/s21-sensitivity.png)

::: {.callout .built}
**Built (23 October 2026, work package 9).** Tick the drivers to test; the decision log's seven are ticked by default (gas price, grid price, WACC, carbon price, capex, capacity factors, grid connection date). "Tick all" adds the other nine. The **result measured defaults to LCOE**; NPV of net cost, location-based carbon and the weighted score can be chosen. Changing the measure re-sorts the drivers at once, without a re-run.
:::

Choose the option to test (the leader by default). The tool re-runs that one option once for the base case and twice for each ticked driver (its low and its high value, everything else unchanged): 15 re-runs for the default seven, 33 for all sixteen. The other options and their ranks are not changed: the re-run scores are measured against the base run's axis ranges.

| Driver | Low | High | Ticked by default |
|---|---|---|---|
| Gas commodity price | × 0.7 | × 1.3 | yes |
| Grid import price | × 0.7 | × 1.5 | yes |
| WACC (real) | 4 % | 12 % | yes |
| Carbon price (Scope 1) | × 0.5 | × 1.5 | yes |
| Capex (every capex line) | × 0.7 | × 1.5 | yes |
| Capacity factors (on-site solar and wind output) | × 0.85 | × 1.15 | yes |
| Grid full-connection date | −6 months | +24 months | yes |
| IT load (all phases) | × 0.8 | × 1.2 | |
| Grid carbon intensity | × 0.8 | × 1.2 | |
| PUE (cooling energy and design-day cooling load) | × 0.8 | × 1.2 | |
| Battery capex | × 0.7 | × 1.3 | |
| Grid connection capex | × 0.5 | × 2 | |
| Evaluation period | 15 years | 25 years | |
| Electricity price escalation (real) | −2 %/yr | +2 %/yr | |
| Flexibility trigger level | × 0.8 | × 1.2 | |
| Generator test hours | 3 h/yr | 24 h/yr | |

Drivers are sorted by the swing in the chosen measure, largest first. A check confirms that the base re-run reproduces the ranking's score exactly. Every range is a registry record labelled indicative — unverified.

**Reading the T1 tornado.** IT load swings the score most (from 92.5 to 70.8): at 120 MW of IT the design load (136 MW) exceeds the 120 MW grid, the option never reaches full load, and its time-to-power score collapses. The grid date comes next (+24 months costs 7 points). The grid price moves LCOE most (€142 to €173/MWh), but the score less, because every option would pay it. Gas price has no effect: the leader burns no gas.

::: {.callout .built}
**Built 9 December 2026** (work package 39, visual rework, item 9; merged 9 December 2026). Each part of the tab states its finding in its title once it has run ("Sensitivity: carbon price (Scope 1), capex (every line) and grid import price move the LCOE most"; "Breakevens: 5 changes would put another option first"; "Uncertainty: #1 leads in 27 % of 300 samples; #11 is the robust pick"). The option, the measure, the **Drivers** menu (the sixteen tick boxes, closed until opened) and the Run button sit in one row. Each tornado bar end names the input value and the result it gives ("× 0.5 · £169", "£182 · × 1.5"); where both ends lie on one side of the base, one label names both. The swing is in a column at the right, and a key under the chart names the two shades. The table of values and the notes on the method are one click away under the chart. The numbers are those of before.
:::

## Breakevens

::: {.callout .built}
**Built 24 October 2026 (work package 17; OPEN-QUESTIONS 93–97).** Under the tornado, **Run breakevens** asks, for the leader and each of five competitors: how far would each of eight drivers have to move before the competitor takes the leader's place? It runs on request (T1: 224 re-runs, a few seconds) and changes nothing in the run.
:::

![The breakeven table for the T1 leader (9 December 2026): the nearest changes of leader in a line above the table; a dot where nothing in the driver's range changes the leader, an amber cell where a competitor takes the lead.](img/s26-breakevens.png)

- **Competitors:** #2, then the best option of each other strategy, in rank order. The strategies come from the first **six** cards: the leader's own card gives no competitor, so six cards are needed to reach five (the owner chose this on 26 October 2026; the alternative was five cards and then the next-ranked options, which on T1 would have added #3, the same strategy as #2).
- **Drivers:** the eight, of all sixteen, that move the leader's weighted score most between their low and high values. They are chosen afresh by the breakeven run, whatever is ticked for the tornado.
- **Each cell** gives, for one driver and one competitor, the value below the current one ("Lower", or "Earlier" for the grid date) and above it ("Higher", "Later") at which the two swap places, or "no flip" within the driver's range. For the grid date the cell also gives the date.
- **Nearest flips** in a line above the table (under it before 9 December 2026): the flips closest to today's values, as a share of each driver's range. The summary (chapter 22) names the two nearest.
- **Since 9 December 2026** (work package 39): a cell where neither side changes the leader shows a **dot**; a cell where a competitor takes the lead is **amber** and names only the side or sides where it does ("▲ Later: +7 months (2030-04)"). The title counts the changes.

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). A change that comes with any move from today is said in words ("if PUE rose at all"), with its cause, for example a grid connection with no margin. Before, it read "× 1".
:::

The order is the ranking's: an option that serves its load in every hour stays ahead of one that does not, then the weighted score decides, on the run's own axis scales. The search checks the middle and the end of each side of the current value and narrows the first swap to 2 % of the range (to one month, year or hour for the grid date, the evaluation period and test hours). A swap that reverses again between two checked points is not seen.

Two details (check H6, 26 October 2026). If the run used the representative-day screening tier (chapter 37), the leader and each competitor are re-run over the full year at today's values too, so that every point of the table uses one model; otherwise an option next to the leader could show a flip that is only the difference between the two models (on T1 the screening figures of options outside the best ten were up to 0.04 points off). And if you enter a value outside a driver's record range (a WACC of 13 % against 4–12 %), the range used grows to include it: nothing beyond the record's range is tested on that side, and the table says the range was widened.

**The T1 example** (24 October 2026). The competitors are #2, #5, #7, #11 and #16; the drivers, largest swing first, are electricity price escalation, grid import price, grid date, grid carbon, evaluation period, capex, WACC and battery capex. One cell flips: #7 (rented bridge, removed) takes the lead if the grid date slips by 14 months or more (re-checked 30 October 2026; the capex flip "#2 at × 1.41" reported earlier came from known issue 22, the capex factor missing the cooling line, and is gone). Every other competitor stays behind on every driver across its range: the T1 leader is robust to these inputs, while the margins are small (0.15 points to #2).

## Uncertainty (Monte Carlo)

::: {.callout .built}
**Built 25 October 2026 (work package 18; OPEN-QUESTIONS 98–104).** At the bottom of the Sensitivity tab, **Run uncertainty** draws the uncertain inputs together, many times over, and re-runs the 20 leading options each time. It answers: how wide is each option's likely range, and how often does the leader stay first? It runs on request and changes nothing in the run.
:::

- **Inputs drawn:** the thirteen tornado drivers that describe the world rather than the design: grid date, grid price, grid carbon, gas price, carbon price, WACC, capex, capacity factors, PUE, battery capex, grid connection capex, price escalation and test hours. The IT load, the evaluation period and the flexibility trigger are your choices and are not drawn. Each input is most likely at its current value and can go as low or high as its range (a triangle). Grid and gas price tend to move together, and so do the capex figures.
- **Samples:** 300 by default (100, 300 or 1,000 in the panel), drawn with a fixed seed, so the same run gives the same answer. Each sample re-runs the options with representative days instead of the full year, which is about 2.5 to 3 times faster (T1, 100 samples in Node: 4.0–5.3 s against 11–12 s, measured by check H6 and again by the lead). That costs exactness: adequacy is approximate, and so is the order of the options. In the H6 check on T1 the first place of a sample differed from a full-year run in 1 of 21 test cases, and the order of the top 20 in 13. The panel and the PDF say so.
- **The table**, one row per option: how often it comes first and in the top three (with a bar), how often it is within 1 % of the best score in its sample (to one decimal place), the score's range as a line from P10 to P90 with a dot at P50 (every row on one scale), and its P10, P50 and P90 score, LCOE, carbon and full-load date. P10 means one sample in ten is lower. The leader is tagged "leader" and the robust pick "✓ robust pick" (since 9 December 2026).

![The Monte Carlo table for the T1 run (9 December 2026, 300 samples): the title gives the finding; the bars, the range lines and the two tagged rows.](img/s30-uncertainty.png)
- **The robust pick** is the option most often within 1 % of the best score. Another option is named only when it is clearly ahead of the leader: its count must beat the leader's by more than two standard errors and by at least 2 samples (a judgement threshold; owner, 30 October 2026, OPEN-QUESTIONS 110). Otherwise the leader is the robust pick, and the panel and summary say it is level with the other option within the noise of sampling. The panel always gives the counts behind it.
- The verdict panel then gives the leader's chance of coming first, and the summary and the PDF use the results.

The table fills in as it runs, every ten samples, and the page stays usable. 300 samples take about 30 s in a browser, above the brief's 8 s target.

**The T1 example** (100 samples, 30 October 2026, after known issue 22 was fixed). The leader comes first in 88 % of samples and is in the top three in 100 %; #7 (rented bridge) comes first in 12 %. The leader's LCOE runs from €145 to €171/MWh (P10 to P90), higher than its €152/MWh in the run because the input ranges lean upwards (the grid price can rise to × 1.5 but fall only to × 0.7, and the grid date can slip 24 months but come only 6 months early). The robust pick is the leader itself. With 300 samples the leader comes first in 86 %; #7 is within 1 % of the best in 300 of 300 samples and the leader in 299, a gap within sampling noise, so the robust pick is the leader, level with #7. (Before 30 October the tool named #7 on that one-sample margin; known issue 24.)

# 28. Site {#ch28}

**Moved out of Beta (owner, 12 December 2026, "move the site tab out of beta").** The Site tab is shown by default, with no Beta label, and the building designer is on it: the building block in 3D (drawn with three.js 0.128.0, MIT licence, bundled into the program so it makes no outside request; a computer that cannot draw 3D gets a flat drawing), in plan, the area schedule, the plant and checks, and the comparison with today's tool. It is for space planning only: it changes no score, rank, cost, the PDF or the ground-solar land. The **site-fit penalty** and the site-fit ranking inputs stay Beta controls: off by default, and labelled as changing the ranking. Turning the Site tab off in the general settings hides it and clears the penalty.

::: {.callout .built}
**Built (22 October 2026).** The Site tab is a **Beta** feature: hidden by default, turned on in the general settings (chapter 30), and labelled Beta. Site fit never changes a score or a rank: "Rank requirement-compliant options first" uses the resilience status only, and dominance marks ignore site fit. With the tab off, the main views show no site fit at all: no header item, table columns, filters, chart shapes, option-detail section or site-fit flags. Turning the tab off also switches off the optional site-fit penalty, which is a Beta setting. The site inputs other than the area are still used while the tab is off: the POC and gas main set the route lengths, and the layout still runs. (Since 15 December 2026 the route lengths are shown and not costed: OPEN-QUESTIONS 314, work package 47.) Ground solar no longer depends on the layout: it comes from the ground area for PV (chapter 15, built 22 October 2026). Keeping the Site tab out of the PDF follows when the PDF is built.
:::

**Large campuses** (built 24 October 2026, work package 13). When laying out every option would take long (layout work above 20 million block², for example nine 100 MW buildings with hundreds of genset blocks) and site fit cannot change the ranking, the run leaves the options "Not laid out" and says so in a run flag. The options stay "Not laid out": the Site page draws any of them when you choose it and press **Run site plan**. Set "Site layout in the run" to "Every option, always" to lay them all out.

**Run site plan** (22 December 2026, OPEN-QUESTIONS 365; merged into `main` on 2026-12-22 with the owner's yes). The Site page is separate from the simulation. It is on the ribbon, before or after a run, and works in three steps.

1. **Design the site.** Give the number of buildings (up to 20), the IT in each, the grid connection, the power plant (gas engines, turbines, fuel cells or none), its size and the batteries. A blank box follows the study, and shows the value it takes. Draw the outline under the plan, or give the site area. **How it is laid out** holds the building layout and where the engines stand.
2. **Press Run site plan.** The tool lays out the whole site: buildings, standby yards, roads, substations, power plant, fuel, batteries and ponds. It takes from about 1 to 6 seconds. It then says **Everything fits** or **It does not all fit**, with a line for each check. What finds no room is drawn beside the site in red.
3. **Choose the load to simulate.** **Run with the full IT load** simulates the design as it is, whether it fits or not. When it does not fit there are two more buttons: **the load that fits** keeps every building and makes each one smaller, and **fewer buildings** keeps the size and drops some. Your choice is written into the Load page and the simulation starts.

If you leave the plant size blank, the plan sizes its own plant: the IT with its cooling and losses (the maximum PUE you entered; before 23 December 2026, always 1.5), less the grid connection, with one spare unit in every ten. This is for space only; the simulation still sizes every option itself. After a simulation the **Power plant** list also offers each of its options, so you can see any of them on your site. A line says when the plant drawn is the design's own and not the leader's; **Use the leader's plant** changes it in one press (23 December 2026).

When you change the design, the plan is marked **Out of date** and its load buttons wait until you press **Run site plan** again. The outline and the site area belong to the study too, so changing them also makes the simulation's results out of date. The rest of the design does not.

This replaces three earlier things: the leader's site laid out at the end of every run, the **Site plan** tab in Results, and the tick box "Run with the IT load that fits". Where the paragraphs below speak of the leader's plant or the option chosen at the top, read the plant of the last site plan.

**One page** (21 December 2026, OPEN-QUESTIONS 360; on `feature/site-one-page`, not merged). The Site tab works like the private page "Advanced site planning". It opens on the **Site** view. From the top:

1. **What the site holds**: the MW IT limit and the key figures (the buildings, the option's plant and the site's area).
2. **The outline**: a north-up plan of the site. **Draw a site outline** lets you click its corners; **Finish the outline** makes it the study's site boundary.
3. **The site in 3D** (below).
4. **Site details: picture, map, connection points and exclusions**: folded until you open it. It opens by itself while you draw or place something.

The old flat plan of blocks ("Campus layout") has gone, with its site-fit panel (area budget, height, separation and noise checks, roof use), its table of blocks, its layer switches and the small plans of the top options. The run still lays options out as before (chapter 36). Its site-fit statuses, the scores and the PDF are unchanged. Each option's detail still gives its site fit (chapter 23).

**Editing the site.** Under **Site details**, a plain plan shows the boundary, setbacks, exclusions, height zones, the POC, access, gas main and receptors, with dimensions. It has no layer switches, no map tiles and assumes flat ground. Draw the boundary on it, type coordinates, or import a GeoJSON or KML file. Add exclusion zones (hard or soft, by type), height zones, the POC, the gas main, access points and noise receptors. Per-edge setbacks override the uniform setback.

**The site in 3D** (added 15 December 2026, OPEN-QUESTIONS 317; merged into `main` with the release of 19 December 2026): the whole site as it might be built. The buildings, yards, roads, parking and campus substations are the building design's; the power plant is that of the option chosen at the top, or the plan's own plant. Gas engines in containers stand beside the data halls they serve, in a group centred on each hall and shared evenly between the buildings (16 December 2026, OPEN-QUESTIONS 324); rented engines stand on the same strips until they leave. The **Engines** list at the top puts them together in yards instead, in rows either side of an aisle. When they do not fit beside the halls, the view uses yards and a note says why. The run treats the engines as one plant either way. Fuel tanks stand in bunds, batteries in lines, and the grid substation in its own fence. The buttons move to one part of the site. Drag to turn the picture, hold Shift and drag to move it, and use + and − to zoom; with the keyboard, use the arrow keys, Shift with the arrow keys, + and −, and Home for the whole site. The month slider shows what stands on the site in each month: buildings, engine yards as they are added, and rented plant until it leaves. Point at anything to see what it is. Every cooler the building needs stands on its roof, in a group over each hall. Solar is not drawn; when the option has some, a note gives its size. Under the picture, notes say what to look out for, and a table sets what is drawn against what the option holds. Plant that finds no room is drawn beside the site with a red edge and named in a note. "Where the arrangements come from" names the real drawing behind each kind of plant. The view changes no cost, score, rank, site fit or PDF page.

**Each building on its own, and the most IT the site holds** (16 December 2026, OPEN-QUESTIONS 325 to 328; rebuilt on 18 December after the first copy was lost; merged into `main` with the release of 19 December 2026). The **Buildings** list chooses "Each placed on its own" (the default) or "As one campus block". Placed on its own, the campus substation goes first, nearest the grid connection, and each building's plot (the building, its road, its standby yard, its parking end and, with engines beside the halls, their strips) takes the free place nearest it, at least the building design's gap (15 m) from the next, along or across the site's long side. A banner gives the **MW IT limit**: the most buildings of the study's size that fit with all the infrastructure they need on the site (their plots, the campus substation, every compound of the plant and the drainage ponds), times their IT. When the study does not fit, the view shows that many buildings, with the option's plant scaled to them, and draws the others beside the site in red; when it fits, it says how many more would. Above the study's own size the figure is land only: the run has not checked the power. A plan beside the banner shows the same, north up, and **Draw a site outline** lets you click the corners of a new site on it; **Finish the outline** makes it the study's site boundary, as drawing one under **Site details** does, so the results are out of date until you press Run simulation. Space planning only: nothing here changes a cost, score, rank or PDF page. The same plan and banner are on the private page "Advanced site planning", which also has **Try an odd-shaped example**.

**The power plant round the campus** (19 December 2026, OPEN-QUESTIONS 350 to 354; since 22 December 2026 it is the site plan's, not each run's leader). **Buildings on the site** draws the plant of the last site plan on the land the fenced campus leaves: the grid substation, the gas reception, the engines, turbines or fuel cells in their yards, the batteries, the standby fuel store and any rented plant, and the drainage ponds. Until you press **Run site plan** it shows the buildings only and says so. Plant that finds no room is drawn beside the site, flagged, and never made smaller. A table under the plan sets what is drawn against what is needed. None of this changes a cost, score, rank or PDF page. Each generator yard has a link road at its east end, so the road round each building joins the campus roads on every face; standby sets stand 6.25 m apart in yards 25 m deep; transformers stand with open gaps (10 m at 110 to 150 kV, 15 m at 220 to 400 kV), not fire walls; batteries keep 30 m from the data halls; and the building design flags its 15 m gap between buildings as a judgement that assumes sprinklers (OPEN-QUESTIONS 320 to 322).

**Roads** (21 December 2026, OPEN-QUESTIONS 360). The roads form one network. A main loop road, 10 m wide, starts from the entrance. Link roads, 7 m wide, run off it to every building and compound, going round buildings, plant and ponds. If a stretch of road has no way through to the entrance, a note says so. This is drawing only.

**Site picture** (added 14 December 2026, OPEN-QUESTIONS 310; merged into `main` on 15 December 2026): under **Site details**, and on "Buildings on the site", **Upload a site picture** takes a satellite picture, for example a Google Earth screenshot with north up. It first shows at a guessed size, marked "scale not set". Set the scale with **Set the scale: click two points** (click two points a known distance apart, such as the ends of Google Earth's scale bar, then type the distance) or type its **width on the ground**. Turn it with **North turn** if its north is not up, move it 10 m at a time and fade it. Then **Draw the site outline on the picture**: click the corners one by one and press **Finish shape**. The outline becomes the site boundary, so the results go out of date until you press Run simulation, and the designed buildings arrange themselves inside it at once. The picture is kept with the study; no run reads it and the PDF does not show it.

**Close-up of the area** (21 December 2026, OPEN-QUESTIONS 358; merged into `main` on 2026-12-21 with the owner's yes). Under **Site details**, a map round your pin, 5, 15 or 50 km across, with your site outline and, if you added one, your site picture. It uses the built-in map only (main roads, railways, towns, water, high-voltage grid), so it needs no internet and can be several hundred metres out. It shows no fields or buildings: add a satellite picture of your own for that, and set its scale. Drawing only; no result changes.

How the run's layout works is in chapter 36.

## The building designer (built 10 December 2026)

::: {.callout .built}
**Built (10 December 2026, work package 43; merged into `main` on 12 December 2026).** The owner's artifact "Data centre building block" now designs the buildings in the Site tab, for **space planning only**: it changes no cost, score, rank or PDF page, and changing it needs no run of its own (OPEN-QUESTIONS 296). Since 14 December 2026 the Site tab is shown by default, with no Beta label (OPEN-QUESTIONS 305). The tab itself appears only once a run has finished (OPEN-QUESTIONS 311), so the designer, the site picture and the outline are reached after the first run. (Changed on 21 December 2026: they are now there before a run; see below.) Since 18 December 2026 the tab keeps its view, a drawing in progress and its last message while a new run goes, and comes back with them.
:::

The Site tab has six views, chosen with the buttons under its heading: **Site** (the first, above), **Buildings on the site**, **Building**, **Area schedule**, **Plant and checks** and **Compare with today's tool**.

- **Buildings on the site** (added 14 December 2026, OPEN-QUESTIONS 307; merged into `main` on 15 December 2026): the designed campus on the real site plan. Each building (B1, B2 and so on; building n is phase n) is drawn with the road round it, then outside the road its generator yards, any heat rejection on the ground and its zone for parking, fuel and extras; then the campus substation, the fence and the loop road. The road round each building (the owner's rule of 14 December 2026, OPEN-QUESTIONS 308) is 7.5 m wide and 3 m clear of every face; both figures are inputs under Campus, and 0 turns the road off. The fenced campus is placed whole inside the site's buildable area (inside the setbacks, clear of hard exclusions), turned and mirrored so that the substation sits nearest the grid POC. A line above the plan says whether it fits and how far the substation is from the POC; a table lists the buildings with their phase dates. When the site is too small, every building is still drawn, the part outside is given in hectares and each part outside is flagged. Like the rest of the designer it changes no result and needs no run of its own.
- **Building**: one building drawn in 3D (turn it and zoom with the buttons) and as a plan to scale, north up, with the halls (two side by side since 15 December 2026, with the mechanical gallery between them; OPEN-QUESTIONS 323), the electrical and mechanical galleries, the offices at the west end, the generator yard, the heat rejection units and the flues. The 3D view is drawn by the tool itself, so nothing is loaded from the internet.
- **Area schedule**: the block (building, yards, parking, corners), the floor inside the building (white space, galleries, offices) and the campus land (buildings, yards, gaps, substation, loop road and fence, setback and landscape, drainage and corridors), each in m², m² per MW of IT and as a share; then the campus drawn as the artifact arranges it.
- **Plant and checks**: the checks first (✓ inside the published range, ▲ a caution, · a note), then the generators, heat rejection, fuel and the substation. Every check is a flag, never a limit: a campus that needs more land than the site has is drawn in full and flagged.
- **Compare with today's tool**: the building design's figures beside the tool's own rules.

**One type for the campus** (OPEN-QUESTIONS 293): cloud (air-cooled) or AI (liquid-cooled), chosen at the top of the designer's inputs. Changing the type after changing values asks first, because the new type's preset replaces them.

**From the main inputs** (OPEN-QUESTIONS 292 and 297): the IT load, the campus load and the site area are not entered again. Each phase of "Load and phasing" is one building; the campus IT load is their sum. The artifact repeats one block, so when the phases differ the campus is drawn as that many equal buildings of the average IT load, with a note.

**The inputs** sit in six groups, each closed at first with its main values on the closed line. A value you change is marked "Your value" with the preset beside it; "Use the preset values" clears them. Each input's **Source** shows the project's label, the artifact's label and reason, the link, and what the source check of 10 December 2026 found at the link (OPEN-QUESTIONS 294; `verification/site-tab-43/H1-source-check.md`). Of the cloud preset's 55 defaults, 8 are "sourced — not independently checked" (the figure was found at its link), 19 "indicative — unverified" (six links no longer work or refuse automated reading) and 28 "judgement"; of the AI preset's, 4, 22 and 29.

# 29. Export: PDF report and run log {#ch29}

## Study files (built 24 October 2026)

**Save study** writes one file, named after the project and the date (for example `Pego-data-centre-campus-study-2026-10-24.json`; the Windows program asks where to save it). It holds:

- your inputs as entered: a value you did not enter is stored as "at default", so a reopened study takes the tool's defaults of the day;
- your edited summary note, if there is one (chapter 22; 24 October 2026);
- the inputs as they were run, with every default resolved, for the record;
- a record of the result of the last run of those inputs: its fingerprint (input hash), the number of options and adequate options, and the leader with its score, LCOE, carbon and capex.

**Open study…** reads a study file, replaces the inputs and runs the study. When the run finishes, the line under the header says either "Re-run matches the saved study" or that the tool's defaults or engine have changed since it was saved, naming the saved leader and today's. A study saved by an earlier version opens with today's defaults for any input it lacks (for example the existing-plant inputs), and the line lists them. A file that is not a study of this tool, or one saved by a newer version, is refused with a reason. Nothing is sent anywhere: the file stays on your computer.


## Run log (current version)

From the Run progress panel, **Download run log** saves the log of the last run as JSON or CSV. The Windows program asks where to save it. The log has the schema name `dc-energy-run-log/1` and one row per event: sequence number, stage, event type (start, progress, end or warning), milliseconds since the start, count, total, and details (the source, and stage-specific data such as cache hits or the leader). Two runs with the same inputs give identical logs apart from the timings.

## PDF report

::: {.callout .built}
**Built (23 October 2026, work package 10); rebuilt 2 November 2026 (work packages 21 and 22) in the layout of the study report.** **Save PDF report** at the top of the window makes one PDF of the run on screen. It leads with the answer, then short numbered sections with charts, then appendices with every input and table. The Windows program asks where to save it; a browser saves it to its downloads folder. Nothing is sent anywhere: the app writes the PDF itself, with the standard PDF fonts (Times and Helvetica), and uses no outside library. **No Excel export.** The Site tab is not included. **Out-of-date results** (work package 42, built 9 December 2026): if an input has changed since the run on screen, the PDF is still made from that run, and it says "Results out of date" in a paragraph on its first page (with the time the run started, in UTC) and at the start of every page's footer.
:::

The sections (OPEN-QUESTIONS 141 and 147, the owner's answers of 2 November 2026):

| Section | What it holds |
|---|---|
| Front page | The project name; the question the report answers (or "Which energy strategy suits the N MW campus, what it costs and what decides it"); prepared for, prepared by and the date; the basis and status. **The answer**: the leading option, its LCOE, carbon, full-load date and capex, the gap the grid leaves, the comparison with the best option with no bridging plant (which waits for the grid: whether it starts the buildings in the same months, and how much of the cost difference is capex and how much running cost) and a close runner-up. Four headline figures, as in the study report: the gap to bridge, the bridging plant, the cost against the best option with no bridging plant (per MW-month of IT handed over earlier when the leader starts its buildings earlier and costs more) and the months late at full load (since 9 December 2026, the months late of the most delayed building); LCOE, capex and carbon fill any place left. **What decides it**: the summary's parts (chapter 22). Your edited note, marked "edited". Since 9 December 2026 (work package 41 part 2, known issues 49 and 50) the answer names two months, "its supply is ready for the full design load in …" and "its last building reaches full load in …", and says "every building starts on its planned date" only when none starts late; a bridging plant with nothing left to bridge is not said to bridge the gap, and its tile says why |
| 1 · The question and what was modelled | The question, the campus, what the tool did, and a table of the key inputs with their basis (entered or tool default) |
| 2 · Power need against grid supply | The gap in words; figure 1 (IT handed over on the programme, the facility load at design and the grid import by month, the gap shaded and labelled); when each phase could be energised if the programme waited for the grid; figure 2, the programme timeline (the handovers, the grid, and for each strategy when its plant could be ready after permits and delivery, when the programme needs it, and its full-load date) |
| 3 · The alternatives | Figure 2: the present value of net cost of each strategy's best option against the best option with no bridging plant (or the leader when no option waits for the grid); a table with each one's plant, LCOE, carbon, full load, main issue and rank |
| 4 · Does it make financial sense? | The leader's present value of net cost, capex and running costs; against the best option with no bridging plant, whether the building dates differ, the split of the difference into capex and running cost, and the cost per MW-month of IT handed over earlier when they differ; figure 4, what makes up the LCOE (capex, O&M, grid import and network charges, PPA, fuel, hire, carbon) for the leader, the runner-up and waiting, adding up to each LCOE; the leader's capex by line; each strategy's LCOE and NPV over each evaluation period |
| 5 · Energy and carbon over the years | Where the leader's energy comes from at full load; figure 5, energy by source each modelled year; figure 6, location-based carbon intensity each year of the evaluation period for the leader, the runner-up and waiting. Since 9 December 2026, when the leader's gas plant runs, a sentence says its hours and carbon are estimates at the base year's prices (chapter 37) |
| 6 · Permitting, land and resilience | The leader's resilience and adequacy, its major and minor flags by subject, each in one plain line (the full wording is in Appendix F), and the main issue of each other strategy. Land fit is not checked (Site tab, Beta) |
| 7 · How robust is the answer? | What would change the answer and the confidence (from the summary); the tornado (figure 7 and its table), the breakevens and the Monte Carlo when they were run for this run |
| 8 · Recommendations | A numbered list written by fixed rules from the run's figures (below); since 9 December 2026, the named models that fit the leader's plant best and, for rented plant, the rental providers (advice only; chapter 23) |
| 9 · Limits of this report and what to do next | The guardrail, the defaults, the weather, the Site tab, what is not modelled or not run |
| Appendix A · Inputs | The inputs that apply to this run, by plain name, with "Entered", "Entered (required)" or "Default" and its basis; the gas plants near the site; the technology choices generated. The study file keeps every input |
| Appendix B · Defaults used | How many inputs and registry records are defaults, and the key inputs the leader takes from them |
| Appendix C · Ranked list | The top five cards (figures, pros, cons, main flags), the top 20, and LCOE against carbon for every option; since 12 December 2026 an option found by the sizing search is marked "(sized by the search)" |
| Appendix D · Compared options | The options ticked for comparison and the choices on which they differ |
| Appendix E · Energy balance | The top five in the last modelled year and in the first year with load (GWh) |
| Appendix F · Flags | Every flag on the leader and the major and minor flags of the other four top strategies, in the tool's full wording (not the site-fit flags), and the run notes |
| Appendix G · Summary and method | The summary as generated, and how the options are generated, dispatched, costed, ranked and recommended; the run settings line names how the options were sized (the sizing search with its counts, or menu sizes only) |

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged).

- Page 1 gives the hire bill beside the capex, the cost per MWh without the PPA loss where there is one, and any limit close by. When the leader hires plant first, it says how much, for how long and which buildings wait.
- Section 1 gives the grid charge in its parts.
- The comparison is with the best option that really waits for the grid: no plant of its own on site before the full connection. If none waits, the words say "with no bridging plant" and name its plant.
- Options that do not power the whole campus are left out of the alternatives and the top 20 unless the tick box is on. The report says how many.
- The average IT utilisation is the one the load shape uses (90 % for AI training).
:::

**Report details.** Inputs section 1 has a folded box, **Report details (PDF only)**, with the question the report answers, "Prepared for" and "Prepared by". They are printed on the front page and saved with the study. They change no figure, so editing them never asks for a new run.

**How the recommendations are written.** Each one follows from a rule on the run's figures (OPEN-QUESTIONS 143, Claude's defaults for the owner to confirm), and the report says so above the list:

1. take #1 forward, or, when no option meets the power need in every hour, change the programme, the grid offer or the plant allowed;
2. keep #2 open when it is within 3 points of the weighted score or 2 % of the LCOE;
3. secure the bridging plant: its size, when it is needed and for how long, what happens to it after, and its permits;
4. ask for more grid capacity or plan the permanent shortfall, or check the margin when the design load at full build takes 95 % of the grid import or more;
5. clear the leader's major flags;
6. replace the key inputs left at their default, those with the largest tornado swing first;
7. watch the nearest breakevens;
8. consider the Monte Carlo's robust pick when it is not #1;
9. load measured weather when the run uses the synthetic year;
10. run the tests not yet run.

Since 2 November 2026 (work package 22, OPEN-QUESTIONS 152) the list also has: start the consents (each permit of the leader's plant, its outlook, when it is needed and when it could be ready); decide the standby fuel hours early when the fuel store is above the hazardous-substances (COMAH) threshold, with the hours that stay below it; confirm the gas supply (the MW thermal the running gas plant needs, and from when); plan the permanent backup (units, topology, fuel and capex); and a budget in the bridging item (hire a year, or capex).

The tool cannot weigh what it does not know (the client's priorities, the site, the market, the permitting authority): treat the list as a starting point for your own judgement.

Run the sensitivity test, the breakevens and the Monte Carlo, and tick options to compare, **before** saving the PDF if you want those sections filled; otherwise they say what was not run. Each page carries the project name, the date and "Page n of N"; the reader's side panel lists the sections.

::: {.callout .built}
**Built 9 December 2026** (work package 40, visual rework, item 12; merged 9 December 2026). The report uses **the screens' colours and marks**: one colour per technology (grid blue, PPA green, gas orange, solar yellow, battery teal, fuel cells violet, SMR pink, standby grey), red only for a problem, and the status marks drawn as small shapes (a tick, a triangle, a cross) before their words, because the report's fonts cannot print ✓ ▲ ✕. Figure 1 keeps its content: the grid import in blue, the facility load at design as the black line, the IT handed over as a grey dashed line, the gap shaded red. The programme timeline draws each plant in its technology's colour (bridging plant pale). A new figure in section 2, **the leading option month by month**, draws the leader's firm supply against the design load as the Dispatch tab's phasing chart does (the same timeline, colours and tightest month). Fonts stay Times and Helvetica.
:::

![The new figure 3 of the T1 report (9 December 2026): the leader's grid connection and gas plant stacked against the design load, the spare part pale, the tightest month called out.](img/s32-pdf-phasing.png)

# 30. Settings {#ch30}

::: {.callout .built}
**Built 9 December 2026** (work package 40, visual rework, item 13; accepted point 6; merged 9 December 2026). **Settings** in the top bar opens a panel at the right with every setting that is not an input of the study, in four groups. It holds the keyboard focus while it is open; Escape, "Close settings" or a click beside it closes it, and the focus goes back to the Settings button.

- **Display:** the **currency shown** (by country by default; kept with the study; chapter 14) and the options table's **Compact / Full** choice (the same switch is in the table's tool row).
- **Run:** **Sample above cap** (kept with the study; the generation cap and the other run settings stay in "Run and dispatch settings" at the end of the inputs) and the **rows a page** of the options table and the trade-off table (50, a view setting of the program, shown with its source, not set from the screen).
- **Features:** the **Site tab** switch, on by default (moved out of Beta, 12 December 2026). It is a view setting: turning it on or off changes what is shown, never the ranking or the PDF.
- **Study:** **Load T1 example** and **Reset to defaults** (both replace your inputs and run).

There is no colour theme switch: the program follows the computer's light or dark setting. The run-log option and an "About this copy" panel, proposed earlier, are not built.
:::

![The Settings panel (9 December 2026).](img/s31-settings.png)

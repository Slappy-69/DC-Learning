# Part I. Getting started {#part1 .part}

This part explains what the tool is for, how to get it running on a Windows computer, how to do a first run, and what is on the screen.

# 1. What the tool does {#ch1}

## The question it answers

A data centre campus needs a lot of electricity, reliably, from the day each building opens. At concept stage the design team has to choose an energy strategy long before anything is certain: wait for a grid connection or bridge with on-site generation; which backup power; whether to add solar, batteries or a power purchase agreement; which cooling approach. Each choice affects cost, carbon, how soon the site can take load, and how hard the scheme will be to deliver.

The tool answers: **for this site, which energy strategies are worth taking forward, and what do you give up with each?**

## How it answers it

For each run the tool:

1. **Builds the options.** It combines the values of up to 20 design choices (grid strategy, bridging supply, firm on-site generation, backup technology, redundancy, fuel storage, cooling, heat rejection, solar, wind, batteries, PPAs and others) into every logically possible combination, adds eleven reference strategies called archetypes, and, if there are more than 2,000, picks a spread-out sample of 2,000.
2. **Sizes each option with the same rules.** Backup generators from the critical load, fuel tanks from the autonomy hours, solar from the free roof and ground, batteries from the design load, and so on. No option is tuned by hand.
3. **Simulates every hour of every year.** For each option it works out, hour by hour over 8,760 hours a year, where each megawatt-hour comes from: solar, wind, the PPA, the battery, on-site plant or the grid, and how much demand cannot be met.
4. **Costs it.** It builds a year-by-year cost ledger over the evaluation period (20 years by default) and works out the net present cost and the levelised cost of energy.
5. **Works out carbon and water.** Location-based and market-based carbon, the share of carbon-free energy matched hour by hour, and water use.
6. **Checks requirements.** Does the backup meet the resilience requirement? (and, on the Beta Site tab, does the plant fit on the site?)
7. **Raises flags.** Grid capacity binding, permitting thresholds, fuel availability, targets missed and so on.
8. **Scores and ranks.** Each option gets four scores (cost, carbon, time-to-power and deliverability), each from 0 to 100 relative to the other options, and a weighted overall score. Options are ranked by that score.

A full run of 2,000 options takes about 15 to 20 seconds on a typical laptop.

## The principles behind it

These come from the design brief and the walkthrough, and they explain much of the tool's behaviour.

- **Use whatever you know.** Some inputs are always known (location, site area); some sometimes (the grid offer, the IT load); some rarely. Every input has a default, and you can run with nothing but a location and a site area. *Agreed:* every value you did not enter is flagged on each option that uses it, with its source.
- **Flag, don't enforce.** Constraints are reported, never used to hide or reject options. An option whose demand exceeds the grid connection keeps its place in the ranking; the shortfall is shown as unmet load and flagged. You decide what is acceptable.
- **Same rules for every option.** Every option is sized by the same rules before any check is made, so the comparison is fair.
- **Every number can be traced.** Each option carries plain-English sizing sentences, a year-by-year ledger and a list of flags; every run writes a log of every stage.
- **Private and offline.** The program runs entirely on your computer. It makes no network connection and needs no account.

## What it is not

The tool does not replace design. In particular it does not:

- do electrical studies (load flow, fault levels, harmonics, protection) or model anything faster than one hour (for example AI training load swings of seconds);
- design the cooling plant: cooling is represented by a simple model of power use against outdoor temperature;
- make permitting determinations: permitting flags are screening proxies based on EU thresholds;
- replace a financial model: there is no tax, debt, inflation or revenue modelling beyond simple export income;
- produce a site layout for planning: the Site tab is a concept-stage proxy.

## Who it is for

The agreed audience is **data centre consultancies in general**: senior engineers running option studies, often live in workshops with clients, with results exported for clients and investors.

# 2. Getting the program and opening it {#ch2}

## The Windows program

::: {.callout .built}
**Built.** The Windows program is built automatically on GitHub. It is not code-signed yet, and there is no installer: you unzip a folder and run the program from it.
:::

To get it:

1. Sign in to GitHub and open the repository's **Actions** page, then **Desktop builds**.
2. Open the latest run with a green tick (or press **Run workflow** to make a fresh one).
3. Under **Artifacts**, download **desktop-win32-x64** (about 151 MB).
4. GitHub wraps the download in a second zip file: unzip both.
5. Open the folder and run **Concept Energy Optioneering.exe**. Keep the folder together: the program needs the files next to it.

The first time, Windows shows "Windows protected your PC" (this is Windows SmartScreen, which warns about programs that are not signed with a paid certificate). Choose **More info**, then **Run anyway**. Signing can be added later without changing the program.

What the program does and does not do:

- It runs the model in a locked-down window: the page has no access to your files except through the save dialog, and it cannot run other programs.
- It **makes no network connection at all**. This was checked by tracing every process of the program during start-up and a full run. Links to websites open in your normal browser.
- It does not update itself. To update, download a newer build.
- It remembers its window size and position. Opening it a second time brings the open copy to the front.

## The single-file version

::: {.callout .built}
**Built.** The same app is also built as one HTML file, `energy-tool-single-file.html`. Open it in Chrome, Edge or Firefox; it works offline with no setup.
:::

The single file is handy for a quick look or for testing. It runs the model in background threads (Web Workers) where the browser allows; if it cannot, it runs on the main thread in short slices and says so in the status line. That is slower but gives the same results.

## Phone

The walkthrough dropped the phone version on 21 October 2026; the owner asked for it again on 30 October 2026. It is the same program as the Windows version, published as a private Claude page ("Concept Energy Optioneering"). Open the link in the Claude app or a phone browser while signed in to Claude. The model runs on the phone itself: nothing is sent anywhere.

- **Saving.** "Save PDF report", "Save study" and the run log ask you to confirm each save. You can decline; nothing is then saved and the page says so.
- **Opening a study.** "Open study…" opens a study file from the phone's files.
- **Inputs.** "Inputs" opens a drawer over the page. Close it with "Done" at its top, or by tapping beside it.
- **Speed.** A full T1 run took about 15–20 s on a two-core test machine (17 s in the browser check); a phone may take longer. The run progress shows every stage while it works.
- **What it does not have.** The Windows program's save dialog and offline start: the page needs a connection to open, and then runs without one.

## What your computer needs

- Windows 10 or 11, 64-bit.
- The brief's reference machine is a four-core laptop from 2020 or later with 16 GB of memory. The model splits the options between background threads: one per processor core minus one, at least one and at most eight.
- About 370 MB of disk space for the unzipped program (the download is about 151 MB). *Agreed:* the offline map will add to this (its size is still to be checked; see chapter 52).

## Privacy

Nothing you enter leaves your computer. There is no account, no telemetry and no update check. Files are only written when you save them (today the run log; agreed, the PDF report).

# 3. Your first run {#ch3}

This chapter takes you from opening the program to reading a result. It follows the current version and notes where the agreed design differs.

## Step 1. Open the program

The program opens with the **launch study** (ten buildings of 125 MW IT in the UK) filled in, and no run: the results area says "No run yet". Press **Run simulation** (Step 3) when the inputs are as you want them. While it runs, the **Run progress** panel shows the 13 stages filling up. The launch study takes about a minute; the **T1 example** (in Settings, **Load T1 example**) takes 15 to 40 seconds.

![Current version: the run progress panel after a complete run. Each of the 13 stages shows 100 %, with cache counts and warnings; below is the event log, which can be downloaded as JSON or CSV.](img/s08-run-progress.png)

## Step 2. Enter your site

The inputs are on the **tabs along the top**, like an office program's ribbon: **Project**, **Site**, **Load**, **Grid**, **Economics**, **Requirements**, **Choices**, **Equipment** and **Run settings**, then **Results** at the end. Each tab fills the whole screen below it. The program opens on **Project**, which holds the site map and a **First run** box with the inputs to enter first and its own **Run simulation** button.

![The Project tab as the program opens (T1 example, 18 December 2026): the tabs along the top, the First run box with its Run simulation button, and the site map beside it.](img/s33-tabs-project.png)

At minimum, enter:

- **Location.** Today: latitude and longitude. *Agreed:* click on a map to drop a pin (chapter 14).
- **Site area** in hectares.
- **IT load at full build** in MW, and the **number of data centre buildings**. The phasing then fills itself: one phase per building, each with the IT load divided by the number of buildings (chapter 16). If you do not know the IT load, the tool estimates it from the site area.
- **Grid**: import capacity available now, at full connection, and the full-connection date. *Agreed:* each can be "Not known", in which case a country default is used and flagged (chapter 17).

Every field you leave alone keeps its default. Every default that is not yet verified shows a small hollow amber ring beside its field (a dashed blue ring once it has a source that has not been checked independently); hover over the ring for its source. The key is at the top of the inputs. Required fields filled in with the T1 example values show a grey **required · example value** tag. Since 18 December 2026 the values the launch study filled in where the owner gave none (the site area, the grid now, the full-connection date, the phase dates, gas available and the PPA included; OPEN-QUESTIONS 306 and 349) show a grey **example value** tag while they are unchanged, with their source on hover: replace them with your site's values.

## Step 3. Run it

Change as many inputs as you need, then press **Run simulation** in the top bar. **Changing an input does not start a run.** Until you run again, the results on screen stay exactly as the last run left them, and they say so: the status pill reads "▲ Results out of date" and a notice under the status line says "Results out of date: inputs changed since the last run", with its own **Run simulation** button. If you change an input back to its value at the last run, the notice goes.

Since 15 December 2026 the program opens without a run: the launch study's inputs are filled in and the results area says "No run yet" until you press **Run simulation** (OPEN-QUESTIONS 311). **Load T1 example**, **Reset to defaults** (in Settings) and opening a study file also wait: each puts its inputs in place, clears the earlier results and asks you to press **Run simulation** (there is a button in the message too); after a study's run, the results are compared with the ones saved in the file. Only **Run simulation** starts a run. When a run starts, the last run's results are let go, so the results area shows the run's progress until the new results arrive. If you change an input during a run, "Run simulation" stays available: pressing it stops that run and starts one with the inputs as they are.

Some changes need no run at all. Changing the **weights**, the cost or carbon metric used for scoring, "rank requirement-compliant options first", your comments on flags or the display currency re-scores or re-draws the options already run, in a fraction of a second.

The PDF report, the Compare tab and the Sensitivity tab work on the results on screen even when they are out of date, and each repeats the notice: the PDF says "Results out of date" on its first page and at the start of every page's footer.

::: {.callout .built}
**Built 9 December 2026** (work package 42; owner's decisions of 8 and 9 December 2026, OPEN-QUESTIONS 290 and 300; merged into `main` on 12 December 2026). Until then a run started by itself about a third of a second after each change, and the Run button (built 7 December 2026) only started one at once.
:::

## Step 4. Read the top three

**Run simulation** takes you to **Results**. The results open on **Overview**: the **top three** strategies side by side, best first, each with a plain line on how it is supplied, its cost per MWh, its score, its status marks and a line on why it ranks where it does. Under them is the **supply diagram** of the one you pick: how the campus is supplied, stage by stage over the years (chapter 22). Everything else is one click deeper, in the views beside Overview: Options, Trade-offs, Compare, Site plan, Dispatch and Sensitivity.

::: {.callout .built}
**Built 18 December 2026** (work package 45, the look of the app; owner, 15 December 2026, OPEN-QUESTIONS 313, 315 and 316; Claude's readings in rows 330 to 333; on the branch `feature/app-look`, not merged). Until then the inputs were a narrow column on the left (a drawer below 1,280 px, opened with an **Inputs** button), and the results opened with the verdict and the map. The verdict described next is now at the top of the **Options** view, and the map is on the **Project** tab.
:::

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). Every option in the top three powers the whole campus. Options that leave a building without power are left out until you tick **Also show options that do not power the whole campus** (chapter 22). When the first two cards do not show it, the third goes to the **cheapest workable strategy**. **Run details** now closes after every run that finishes; its line says how many notes to check.
:::

**The verdict** (on Options). The verdict names the leading strategy under your weights and its score. It shows its status as marks and words: power adequate, resilience, how much IT it powers against the plan, its buildability tier and any late start. It gives four key figures (LCOE, capex, carbon and first power), says why it leads and what to watch out for, and links to the full summary, the option's detail and the Sensitivity tab. The verdict ranks nothing and hides no option: every figure on it is the leader's own, from the same yearly ledger as the rest of the results.

Under them, **Run details** is one closed line: the stages done, the options screened and the run time, the warnings and the run notes. Open it for the run notes, the run's facts (options shown, screened and possible; power adequacy; the model; the settings; the weights; the count of unverified defaults), the run progress with its event log, and the run summary. It opens by itself while a run is in progress and closes again when the run ends.

On a phone-width screen "Why it leads" and "Watch out" fold into one line each (the line says how many major flags the leader has).

**Streets** (22 December 2026). The built-in map shows main roads only. For streets, buildings and names, select **Load street pack…** under the map and open a street pack: one file per country, kept on your computer. The map goes to your site, and you can zoom in to single buildings and place the pin on the exact spot. **Streets** switches them off and on. Load the pack again each time you open the app. In the Windows program (since 29 December 2026; not merged) Portugal and the United Kingdom are already inside and open by themselves. No internet is used, and the streets change no figure. The data is from OpenStreetMap, which volunteers make: check anything that matters.

**The pictures at the top of the input pages** (22 December 2026) say in one sentence and a drawing what the inputs on the page mean. They follow the inputs as you change them. "Hide the picture" folds them on every page.

**The full-screen map** ("Full-screen map" under the map) opens zoomed to the site, so roads, towns and the grid near it show at once; "All of Europe" zooms out. Its layers and key stay closed until you select "Layers and key", in the card and in full screen, and the sources are behind "About this map". The site is marked with rings in dark ink (red until 9 December 2026, which read as a problem); the grid voltages keep their usual map colours, as the key says (work package 40, item 14).

![The results after the T1 run (18 December 2026): the tabs along the top with Results selected, the Run details line, the results views with Overview selected, the top three strategies side by side and the supply diagram of the first. The picture of the first screen before work package 45, with the verdict beside the map, was `s01-results-first-screen.png`.](img/s35-overview.png)

::: {.callout .built}
**Built 7 December 2026** (work package 37, visual rework; OPEN-QUESTIONS 270 to 275 and 289). The verdict, the map card and Run details replace the eight-box header strip; nothing in the strip was lost: its counts are in Run details, its leader in the verdict.
:::

## Step 5. Look at the best options

The **Options** view shows the verdict, the plan check, the **top five strategies** as cards (each with its supply, dates, status marks, cost, capex and carbon, the first pro and the main flags) and then every screened option in rank order (chapter 22).

## Step 6. Open the leader

Select the leader's name to open its detail: scores, economics, carbon and energy, time-to-power, resilience, deliverability, the plain-English sizing sentences, its flags and its full list of choices (chapter 23). Read the flags first: they tell you what to worry about.

## Step 7. See the trade-offs

The **Trade-offs** tab plots every option on two axes: by default cost against carbon. Options in the bottom-left corner are cheap and clean. The line joining the best of them is the trade-off frontier (chapter 24).

## Step 8. Look inside

- The **Dispatch** tab shows how one option is supplied, month by month and hour by hour, with an energy balance for each year (chapter 26).
- The **Sensitivity** tab re-runs one option with each key input set low and high, to show which assumptions matter most (chapter 27).

## Step 9. Change the priorities

Move the **weights** (cost, carbon, time-to-power, deliverability) or pick a preset such as "Lowest carbon". The ranking updates at once. *Agreed:* the impact of each weight change is described live.

## Step 10. Save the result

*Current version:* save the run log (JSON or CSV) from the Run progress panel.

*Agreed:* export one PDF report with the inputs first and the results after (chapter 29).

# 4. A tour of the screen {#ch4}

## The top bar

- **Concept energy optioneering**: the program's title, with the project, the country and the IT load under it.
- The **status pill**: "Results up to date" with the number of options and the run time; "Results out of date" (with ▲) when an input has changed since the run on screen; "Running" with the stage during a run; "Run failed" if a run failed.
- **Run simulation** ("Run" on a phone): runs the model with the inputs as they are. Changing an input does not start a run (work package 42, built 9 December 2026).
- **Study: Open…, Save, PDF report**: open a study file, save your inputs to one (built 24 October 2026; chapter 29), and save the PDF report.
- **Settings**: a panel at the right with every setting that is not an input of the study (chapter 30), and **Load T1 example** (replaces your inputs with the T1 example) and **Reset to defaults** (replaces them with the defaults; required fields keep the example values, marked as such). These two were behind a "⋯ More actions" button until 9 December 2026.

::: {.callout .built}
**Built 7 December 2026** (work package 37). The top bar was regrouped: the status pill, the Run button, the three study buttons as one group, Settings, and the two actions that replace your inputs behind "More actions" (moved into the Settings panel by work package 40, 9 December 2026).
:::

::: {.callout .built}
**Built 9 December 2026** (work package 40, visual rework, item 13; merged 9 December 2026). **The inputs column:** the six first-run fields, then each section as **one closed line that shows its main values** (for T1: "100 MW IT · 4 phases · PUE 1.3 (max 1.5)" under "3 · Load and building"); select a line to open it. Each field's **"?"** sits beside its label; its text opens under the field. The currency shown and "Sample above cap" moved to the Settings panel.
:::

::: {.callout .built}
**Built 24 October 2026** (work package 15, OPEN-QUESTIONS 27). A study is saved as one JSON file and reopened from it: chapter 29 says what it holds and what happens when the tool has changed since it was saved.
:::

## The tabs along the top

Under the top bar, one row of tabs: one per input section, then **Results**. Each fills the screen below it, so the inputs get as much room as the results. Each input tab starts with its title and the line of its main values (for T1 on Load: "100 MW IT · 4 buildings, phased by hand · PUE 1.3 (max 1.5)"). The arrow keys move between the tabs, Home and End go to the first and last. On a narrow screen the row scrolls sideways. While the results are out of date, the **Results** tab carries ▲.

| Tab | Section | Chapter |
|---|---|---|
| Project | Project and location, the map and the First run box | 14 |
| Site | Site | 15 |
| Load | Load and building, with the number of buildings and the phasing | 16 |
| Grid | Utilities and grid | 17 |
| Economics | Economics | 19 |
| Requirements | Requirements and priorities | 18 |
| Choices | Choices (C1–C20) | 20 |
| Equipment | Equipment | 20 |
| Run settings | Run and dispatch settings | 19 |
| Results | The results views | 22 to 28 |

Every input's **"?"** says, in plain words, what the input is and how the calculation uses it, then its default in one line, and its effect in the T1 example where it changes that example's result. The history of each default (when and why it was set) is in the records and in the source shown on the amber ring, not in the "?".

::: {.callout .built}
**Built 18 December 2026** (work package 45; OPEN-QUESTIONS 313 (1), 315, 331 and 333; on `feature/app-look`, not merged). Before, the inputs were a numbered column of closed sections on the left, and each "?" repeated the default's note, which was often its decision history.
:::

## The results area

The **Results** tab, from top to bottom:

1. **Status line**: "Screening options…" with the current stage while running; then "Last run 14 s on 3 workers", for example. Warnings appear here too (for example "Web Workers unavailable: running on the main thread instead").
2. **Run details**, one closed line. Inside: the run notes; the run's facts; the **run progress**, with the 13 stages and the event log; and the **run summary**: how the options were generated, the compatibility rules, the values not generated, the dispatch settings and the run-level flags (chapter 21).
3. **Results views**, a second row of tabs that appears once a run has finished: **Overview** (the top three and the supply diagram, chapter 22), **Options** (the verdict, the plan check, the five cards and the options table), Trade-offs, Compare, Dispatch and Sensitivity. (The site plan left the results on 22 December 2026: it is on the ribbon's **Site** page, chapter 28.)

**The Site page works on its own** (22 December 2026, OPEN-QUESTIONS 365; merged into `main` on 2026-12-22 with the owner's yes). Design the site on the ribbon's **Site** page, press **Run site plan** and the tool draws the whole campus in 3D and says whether everything fits. It needs no simulation and starts none. Then choose the load to simulate: the full IT load, or a load that fits (chapter 28).

**Load graphs** (21 December 2026, OPEN-QUESTIONS 357; merged into `main` on 2026-12-21 with the owner's yes). The **Load** page draws the IT load by month as the buildings arrive and ramp up, and one year at full build, each with a table. They show IT load only, without cooling or losses.

## Keyboard and accessibility

The program is built to the WCAG 2.2 AA accessibility standard (the brief's choice): every chart has a table alternative, tabs and charts work with the keyboard (arrow keys, Home and End), status colours always come with an icon and words (since 7 December 2026 the same four marks for every status: ✓ fine, ▲ caution, ✕ problem, i note; neutral labels such as "Step down" are an outline without a mark), and "Skip to results", "Skip to trade-offs chart" and "Skip to site plan" links appear at the top for keyboard users. A full screen-reader walk-through has not been done yet.

# Planning note: options by sizing search (owner's choice of option B, 2026-12-08)

Status: **planning only. Nothing is built.** Written for the owner to review before any build starts.
Open-question record: OPEN-QUESTIONS 2 (answered "option B" on 2026-12-08).

Written for: the owner, who needs to decide the open points in section 4 before a build.

## 1. What changes, in plain words

Today the tool builds its list of options from a fixed menu of 20 design choices (C1 to C20). Each combination on the menu is then sized by fixed engineering rules, and a range of sizes is tried for each plant. The menu and the rules are in `app/src/engine/generator.js` and `app/src/engine/sizing.js`.

Option B means the tool searches for the best sizes directly. Instead of a menu, it asks: for a given mix of technologies, what sizes give the best result under the owner's weights? The list of options then comes out of that search.

## 2. What stays the same (the rules that do not move)

- **Flag, never enforce.** A breached limit still raises a flag. It never hides, demotes or resizes an option (brief §2, principle 5).
- **One ledger.** LCOE, NPV and every cost breakdown still come from the same yearly cash-flow ledger.
- **Every default keeps its source label.** A new search setting is a default and must carry a label.
- **Offline.** The Windows program makes no network connection.
- **Site tab stays Beta.** Hidden by default, out of the ranking and the PDF.
- **Reproducible runs.** The same inputs and seed give the same list.

## 3. What would be affected

| Area | Effect |
|---|---|
| Option generator (`generator.js`) | Largely replaced for the search part. The compatibility rules (a) to (r) still apply to any technology mix the search tries. |
| Sizing (`sizing.js`) | Becomes the function the search calls, so the sizing rules still decide what is feasible. |
| Ranking and scoring (`scoring.js`, `pareto.js`) | Every figure can move, so the ranking moves. |
| Sampling above the cap | Replaced by the search budget (section 4, question C). |
| Tests | Many tests check the menu's counts and names. They will need rewriting, and new ones added for the search. |
| User guide | The chapter on how options are made (Part IV) and the mock-ups change. |
| Verification | A full fresh check of the numbers, since the results change. |

## 4. Decisions the owner needs to make first

These are the points that shape the work. Each needs a yes or a choice before a build.

- **A. What the search optimises. DECIDED 2026-12-08:** keep the weighted score (cost 35, carbon 25, delay 25, buildability 15) as the headline ranking, and show the trade-off view (the options not beaten on every measure) beside it. This was Claude's recommendation; the owner said "I'm happy with your recommendation".
- **B. The mix of technologies. DECIDED 2026-12-08:** the search uses only the technologies the owner ticks in section 7 of the inputs, and sizes them. It does not add technologies of its own. (Claude's recommendation, chosen by the owner.)
- **C. The search budget. DECIDED 2026-12-08:** a count limit (option 2), so the same inputs always give the same answer. A time limit is not used. (Claude's recommendation, chosen by the owner.) The size of the count is still to be set in the prototype, and is a visible run setting.
- **D. Showing the answer. DECIDED 2026-12-08:** the screens show the best few sizes for each mix of technologies, close to today's ranked list. The whole range of good sizes is not shown in this version; it can be added later. (Claude's recommendation, chosen by the owner.)
- **E. Keeping the menu as a check. DECIDED 2026-12-08:** yes. The old menu of 20 choices stays available as a cross-check, so the search and the menu can be compared on the same inputs. It can be removed later once the owner trusts the search. (Claude's recommendation, chosen by the owner.)

## 5. Steps (once the decisions are made)

1. **Scope and design note.** Write the search design, including the answers to section 4. Owner approval.
2. **Search engine.** Build the search on a branch, using the existing sizing rules as the check on every candidate.
3. **Comparison run.** Run the T1 example through both methods on the same inputs and compare the top results and the ranking. Record every difference in a report.
4. **Screens and PDF.** Show the chosen result form (question D).
5. **Tests and guide.** Rewrite the tests that check the menu; add tests for the search; update the user guide.
6. **Checks.** Haiku checks each step, Opus reviews every third, as the project rules say.
7. **Owner's yes** before any merge into `main`.

## 6. Risks

- **Results will change.** Every ranking may move. The owner should expect this and review the first comparison before accepting it.
- **Run time.** A search can be slower than the menu. The budget (question C) controls this.
- **Harder to explain.** A menu is easy to explain: "this option is gas plus solar plus batteries". A search gives sizes that need more explaining. The screens must still say which plant is sized how.
- **Repeatability.** The search must use a fixed seed so the same inputs give the same answer.
- **Size.** This is one of the largest changes so far. It should not run alongside the visual rework (packages 37 to 40) or the run-button request (package 42), which touch the same screens.

## 7. Suggested order with the other work

1. Finish the visual rework (38 to 40), then the run-button request (42).
2. Then this search work, as its own package with its own branch.

Reason: the visual rework and the run-button request change the screens; the search changes every number on them. Doing the search last avoids rebuilding the screens twice.

## 8. What I have not checked

- The exact size of the work. The estimate depends on the answers to section 4.
- Whether the current sizing rules can be called on any technology mix without change. This needs a short check of `sizing.js` before the design note.
- The effect on run time, which can only be measured in a prototype.

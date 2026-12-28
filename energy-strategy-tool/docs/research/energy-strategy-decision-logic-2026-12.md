# How data centre developers decide their energy strategy

Research report, 28 December 2026. For the concept-design energy strategy tool.

**How to read this.** *Fact* = a regulator, a filing or two sources that agree. *Claim* = a company or adviser says so. *Inference* = my own reasoning or sum. Money is in the currency of the source. Web pages were read through a tool that summarises them, so check a figure at its link before you quote it to a client.

## The answer in one paragraph

Developers do not start by comparing cost per MWh. They start with a customer, a date and a site, and ask one question: **can the grid give firm power by the date the customer needs it?** If yes, they take the grid. If no, they ask what can legally be built, fuelled and delivered sooner. Law, gas supply, air permits and equipment delivery rule options out. What is left must be reliable enough for the tenant and simple enough for a lender. Only then do cost and carbon choose between the survivors. The tipping point is usually time. For AI operators a month of delay is worth far more than the extra cost of on-site power. For a landlord it is worth less, but a late building can lose the lease. On-site plant wins when it arrives well ahead of the grid. In one US model the head start must be about two years. Europe differs in three ways: gas costs more, national rules bite harder, and few large on-site plants are yet running.

## The decision sequence

No source publishes this list in order. It is my synthesis of the sources below. The gates have good support; their exact order has moderate support.

| Gate | Question | If no | Who decides |
|---|---|---|---|
| 1. Customer and date | What load, what availability, first building when, full campus when? Is there a contract with a long-stop date? | Do not size anything. Use a phased plan. | Tenant or hyperscaler |
| 2. Grid | Is there a firm offer, with MW and a date? | Go to gate 3. If the grid is refused, move site or test an islanded campus at gates 5 to 7. | Grid operator, under the regulator's rules |
| 3. Gap | How many months, and how many MW, between the need and the firm grid? | No gap: **grid with standby**. Go to gate 8. | Developer |
| 4. Shrink the gap | Can the grid come sooner: pay to accelerate, take part of the load, accept cuts at peak hours, change phasing? | Go to gate 5 with what is left. | Developer and grid operator |
| 5. Allowed and fuelled | Do national rules, planning, the air permit and a firm gas supply allow plant that runs? | On-site gas is out. **Wait, or move site.** | Planning and environment authorities, gas network |
| 6. In time | Do delivery + building + consents beat the grid by enough? | Short head start: hire or wait. Long: own plant. | Developer, plant suppliers |
| 7. Reliable and bankable | Does it survive loss of any one supply? Will the tenant and the lender accept the plant, its owner and its contract? | Add standby or spare units, or drop it. | Tenant, lender |
| 8. Choose | Of what is left: cost, carbon, risk, exit plan. | – | Developer's investment committee |
| 9. Afterwards | When the grid arrives, does the plant become standby, go back to its owner, or keep running? | If nobody can answer, treat the plant as stranded. | Developer, plant owner |

As a flowchart: 1 → 2 → 3 → (no gap → 8) → 4 → 5 → 6 → 7 → 8 → 9. A "no" at 5, 6 or 7 goes back to 4, then to a new site.

## Which strategy wins when

| Strategy | Wins when | Fails when | Evidence |
|---|---|---|---|
| **Wait for the grid** | The date is firm and close to the need; cheap clean power; no gas route | The wait is years and the tenant will not hold | Moderate. Google dropped a site at Mittenwalde, with grid problems [cited](https://www.cleanenergywire.org/news/data-centres-germany-planning-own-fossil-fuel-plants-citing-slow-grid-connections-report) (July 2025) |
| **Pay to bring the grid forward** | The delay is in works that money can speed up | The delay is deep reinforcement | Moderate. QTS paid about $55m for four months (below) |
| **Partial or non-firm grid** | The shortage is a few hours a year; standby or batteries can cover it | No scheme exists; the tenant refuses cuts | Moderate for the idea, weak for finished cases |
| **Bridge, then grid** | The gap is one to a few years; plant can be hired, or becomes standby | The hire is too large, or the owner wants a 10-year term | Strong in the US, thin in Europe |
| **On-site as permanent supply** | The grid is far away or refused; gas is cheap; air permit possible | Dear gas, carbon limits, short head start | Strong in the US, one large live case in Europe |
| **Beside a power station** | The regulator agrees who pays for the network | The regulator says no; no spare units | Moderate. The best-known case went back to the grid |
| **Islanded** | A grid connection was refused, or the campus is very large | One gas supply and no second fuel; tenant or lender says no | Moderate. Dublin works; several US cases are not yet running |

## 1. The order of decisions

**Power comes before price.** L.E.K. asked 145 energy executives in spring 2026. Availability and lead time ranked above cost and emissions; grid connection was the top problem in every group. L.E.K. expects cost and emissions to matter more as grid capacity catches up ([L.E.K., 16 Dec 2026](https://www.lek.com/insights/energy-environment/powering-data-center-constraints-reshape-data-center-power-strategy)).

**The grid operator now sets a readiness test.**
- *Great Britain:* Ofgem's July 2026 proposal looks for a real customer, orders for long-lead equipment, finance and technical readiness. It proposes a returnable fee for 40 MW and above of £237,500 to £712,500 per MW. The data centre queue was about 73 GW in 315 projects ([Ofgem, 29 July 2026](https://www.ofgem.gov.uk/sites/default/files/2026-07/Proposed-data-centre-connection-reforms-curate-consultation-document.pdf)). I did not find the final decision.
- *Germany:* since 1 April 2026 the four transmission operators rank requests by maturity, not by date of request. First results were due at the end of November ([CMS, Oct 2026](https://cms.law/de/deu/publication/re-connect-real-estate-construction-update-oktober-2026/rechenzentren-netz-strom-und-regulierung-im-fokus)).

**The wait is long, but the sources disagree on how long.** AVK's survey of 152 executives gives an average of 6.1 years for 100 MW or more in five European markets. About four in ten projects were delayed, made smaller, moved or cancelled ([Data Center Knowledge, 16 Dec 2026](https://www.datacenterknowledge.com/energy-power-supply/europe-s-six-year-grid-wait-pushes-data-centers-toward-on-site-power)). AVK sells on-site power. Norton Rose Fulbright, a law firm, gives up to 13 years in the main hubs ([Oct 2026](https://www.nortonrosefulbright.com/en/knowledge/publications/e88b2ef5/power-supply-takes-centre-stage-in-europes-data-centres)).

**The tenant holds the date and the lender holds the veto.** Cleary Gottlieb says a construction delay can trigger the tenant's right to leave, and that power contracts must be bankable ([2026](https://www.clearygottlieb.com/-/media/files/alert-memos-2026/financing-the-data-center-boom-the-investment-opportunity-the-risks-and-the-capital-solutions-taking.pdf)).

## 2. What a month of delay is worth

| Measure | Figure | Per MW and month (my sum) | Source and quality |
|---|---|---|---|
| Lost life-cycle value, AI operator, 100 MW, US | $178m for 3 months; $353m for 6; $543m for 12 | **$450,000 to $590,000** | [Carnegie, June 2026](https://assets.carnegieendowment.org/files/Phillips-Robins%20et%20al._Compute_final.pdf). Independent; the authors call the model tentative |
| AI cloud revenue (not profit) | $10m to $12m per MW and year | $830,000 to $1m | [SemiAnalysis, Dec 2025](https://newsletter.semianalysis.com/p/how-ai-labs-are-solving-the-power). Sells research |
| Price actually paid | QTS, about $55m for four months, 1 GW Iowa campus | about $14,000 | [Energy Central](https://www.energycentral.com/energy-biz/post/news-data-center-developers-are-shelling-out-millions-to-accelerate-the-d7sYc8glKLKbcnF); [second source, citing a FERC filing](https://ambitioncapital.substack.com/p/time-to-power) |

The last line is a price for works that could be hurried. It does not show the most QTS would have paid.

**Three comparisons matter:**
- In Carnegie's model a one-year delay costs more than doubling the electricity price for the life of the site ($543m against $441m).
- Doubling the price of on-site turbines costs $168m, about the same as three months of delay.
- Rabobank puts US on-site gas power at $100 to $165/MWh against $90 to $95 for the grid ([May 2026](https://www.rabobank.com/knowledge/d011524694-the-sprint-data-centers-are-building-a-parallel-energy-system-in-the-us)). At the worst end that is about $55,000 per MW and month. So one month gained pays for about eight months of on-site premium (*inference*, AI operator only).

**There is a limit.** Enverus models a 1 GW campus with its own power, running 39 months before the same campus on the grid. It is worth about $1.4bn, or 20 %, more. A 15-month slip removes the whole gain ([Enverus, 2 Dec 2026](https://www.enverus.com/newsroom/behind-the-meter-data-centers-hold-the-edge-but-for-how-long)). So the break-even head start is about **24 months** in the base case (*inference*: 39 − 15). Enverus's own range is wide: a buffer of 0 to 44 months.

**Landlords face a different sum.** They lose rent and may lose the tenant. In the SB Energy and OpenAI lease in Ohio, each late day gives one free day, and two after 90 days. A year late gives about 640 free days ([Crypto Briefing, Oct 2026](https://cryptobriefing.com/ai-data-center-tenants-delay-penalties/); a weak, secondary source).

## 3. What makes each strategy win, and what kills it

**Bridge or permanent?** The answer changed in 2025 and 2026. Bloom's survey still finds bridging the most common near-term plan, with permanent on-site plant ranked first by 2030 ([Bloom, 2026 report; 84 % US respondents](https://www.bloomenergy.com/wp-content/uploads/2026-power-report.pdf)). The UK gas networks had more than 100 data centre requests in two years, and some now ask for over 100 MW on a permanent basis ([Resultsense, citing The Guardian, May 2026](https://www.resultsense.com/news/2026-05-18-uk-datacentres-plan-burn-gas-ai-grid/)).

**Non-firm grid.** A Camus, encoord and Princeton study modelled six 500 MW sites in one US utility area. A flexible connection plus on-site capacity could bring them online three to five years sooner. On-site plant would run only 40 to 70 hours a year. Google has put 1 GW of demand response into contracts with five US utilities ([Verdantix, 2026](https://www.verdantix.com/insights/blog/data-centre-load-flexibility-is-becoming-the-new-currency-for-quicker-grid-access)). I found no named European data centre that got an earlier date this way. The rules are moving, though. Dutch users above 50 MW must already offer flexibility ([Norton Rose Fulbright](https://www.nortonrosefulbright.com/en/knowledge/publications/e88b2ef5/power-supply-takes-centre-stage-in-europes-data-centres)). Germany's draft law would let operators require a flexible contract ([CMS](https://cms.law/de/deu/publication/re-connect-real-estate-construction-update-oktober-2026/rechenzentren-netz-strom-und-regulierung-im-fokus)).

## 4. Reliability

**On-site prime plant needs far more machines than the load.** SemiAnalysis shows 26 engines (286 MW) for 200 MW of load, and nine turbines (270 MW) for the same load. That is 43 % and 35 % extra. VoltaGrid's Texas plant is 2.3 GW for 1.4 GW of IT ([Dec 2025](https://newsletter.semianalysis.com/p/how-ai-labs-are-solving-the-power)). Rabobank assumes 40 to 65 % extra. N+1 of a few large machines is not enough on its own.

**Does on-site plant replace diesel?** Sometimes the engine sets go; the second fuel stays.
- *Dublin, islanded:* gas engines, with 72 hours of HVO on site. The target is five nines ([Computer Weekly](https://www.computerweekly.com/feature/Pure-AVK-self-powered-Dublin-datacentre-dodges-grid-constraints)).
- *Mainz, on the grid:* a 54 MW gas plant takes the place of diesel sets for a 54 MW campus ([DCD, Nov 2025](https://www.datacenterdynamics.com/en/news/innio-to-build-54mw-peaking-plant-to-provide-backup-for-green-mountain-kmw-data-center-in-mainz-germany/)).
- *Nexus, US:* 613 MW of gas engines and still 152 MW of diesel standby (SemiAnalysis).
- *Oracle's Project Jupiter, US:* dropped both turbines and diesel for fuel cells with spare capacity (section 8).

Uptime's Tier standards require at least 12 hours of fuel on site; many sites hold 48 to 72 hours ([Uptime, April 2026](https://intelligence.uptimeinstitute.com/resource/energy-crisis-elevates-importance-fuel-management)). Piped gas is not stored on site, so a gas-only design needs a second fuel or an agreed exception (*inference*).

## 5. Money

- **Who owns the plant.** Third parties increasingly do. Blackstone committed $5.34bn for 49 % of five Williams gas projects for data centres. Williams can buy it out between years 7 and 14 ([DCD](https://www.datacenterdynamics.com/en/news/blackstone-invests-534bn-in-williams-behind-the-meter-natural-gas-power-projects-for-the-data-center-sector/)). Rabobank reports a 15-year contract for the 2.5 GW plant for Meta in Louisiana.
- **So third-party plant is not a short bridge** (*inference*). Investors want 7 to 15 years. A three-year gap suits hired plant, or owned plant that becomes standby.
- **Stranded plant.** L.E.K. expects redeployment risk to matter more. I found no public resale price for used data centre engines.
- **Leases.** Hyperscale leases often run 15 to 20 years, and tenants press for exit rights over delay ([DLA Piper, Oct 2025](https://www.dlapiper.com/en-ie/insights/publications/2025/10/navigating-hyperscale-lease-terms-and-termination-rights)). Moody's asset management arm says late power can still bring penalties and strain on debt cover ([July 2026](https://www.moodys.com/web/en/us/insights/credit-risk/private-credit/power-without-delivery.html)).
- **Gas price.** Rabobank's US figures use gas at $4.00 to $4.50 per MMBtu, about $14 to $15/MWh. At 44 % efficiency, each extra €10/MWh on gas adds about €23/MWh to the power (*inference*). US cost results should not be copied to Europe.

## 6. Carbon and rules: limit or preference?

**Mostly a preference on price, but a hard limit where a permit or a connection depends on it.**

| Place | What it does | Hard or soft |
|---|---|---|
| **Ireland** | From 10 MVA: generation or storage, on site or nearby, at least equal to the import capacity on a de-rated basis. It must trade in the market. At least 80 % of yearly demand from new Irish renewables, within six years ([CRU, 12 Dec 2025](https://www.cru.ie/about-us/news/the-cru-publishes-its-decision-on-new-electricity-connection-policy-for-data-centres/); [A&L Goodbody, May 2026](https://www.algoodbody.com/insights-publications/irelands-new-large-energy-users-leus-connection-policy-what-it-means-for-the-irish-energy-sector)) | **Hard**: no plan, no connection |
| **Germany** | 50 % renewable supply on a yearly basis today. A draft would ask for 100 % from 1 January 2030, instead of an earlier date (CMS) | Hard, but guarantees of origin can meet it |
| **EU** | Draft label from 15 August 2027. Guarantees of origin would count only for the same 15 minutes, the same bidding zone, and plant up to ten years old (CMS) | Soft; a draft that points to hourly matching |
| **Netherlands** | Unused capacity can be withdrawn, typically after about two years; flexibility above 50 MW (Norton Rose Fulbright) | **Hard** on phasing |
| **Great Britain** | Fee and readiness tests proposed (Ofgem) | Hard if adopted |

**Air permits decide sites.** SemiAnalysis says a permit can take a year or more even in Texas, and that xAI chose a site on a state border partly for this. Cleary Gottlieb calls gas air permits a major gating issue.

## 7. Supply chain and how lead time grows with the order

**The queue is the main wait.** GE Vernova held 122 GW of backlog and reservations at the end of Q3 2026 and shipped 5 GW in the quarter ([Turbomachinery Magazine, Oct 2026](https://www.turbomachinerymag.com/view/ge-vernova-q3-2026-gas-power-backlog-122-gw-trench-acquisition)). That is about six years of work at that rate (*inference*). Rabobank gives 12 to 24 months for engines, one to two years for small turbines and 36 to 84 months for heavy turbines. **Power transformers average more than 32 months** (L.E.K.), longer than many engines.

### Published multi-unit orders

| Order | Size | Ordered | Delivery | Pace (my sum) |
|---|---|---|---|---|
| [AIP Monarch, Caterpillar G3516](https://www.nasdaq.com/press-release/american-intelligence-power-forms-strategic-alliance-caterpillar-and-boyd-cat-deploy) | 2,000 MW; units not given | Announced 28 Jan 2026 | **Sept 2026 to Aug 2027** | **about 167 MW a month** |
| [VoltaGrid, INNIO Jenbacher](https://mgrid.org/2026/02/12/voltagrid-orders-1-5-gw-of-jenbacher-gas-engines-from-innio-for-behind-the-meter-data-center-power/) | 1,500 MW, 300 engines | Feb 2026 | Complete by 2028 | At least 43 MW a month from the day of order to the end of 2028; higher once deliveries start |
| [INNIO J624, US energy company](https://pgjonline.com/news/2026/september/innio-secures-450-mw-order-to-power-next-generation-data-centers) | 450 MW | Q3 2026 | By 2028 | Cannot be worked out |
| [Wärtsilä 34SG, Ohio](https://www.wartsila.com/aus/media/news/16-04-2026-wartsila-s-34sg-engine-makes-its-data-center-debut-with-new-412-mw-u-s-project-3740972) | 412 MW, 40 engines | 16 Apr 2026 | Plant running early 2028 | All within about 21 to 23 months |
| [Wärtsilä 50SG, US utility](https://www.datacenterdynamics.com/en/news/w%C3%A4rtsil%C3%A4-to-supply-429mw-of-gas-turbines-to-us-power-plant-set-to-serve-data-center/) | 429 MW, 24 engines | Q1 2026 | Running late 2028 to early 2029 | See below |
| [Wärtsilä 50SG, Texas](https://finance.yahoo.com/sectors/energy/articles/w-rtsil-wins-790mw-off-104806854.html) | 790 MW, 42 engines | Q2 2026 | Delivery in 2028, full running late 2029 | See below |
| [Crusoe, ProEnergy PE6000 turbines](https://cryptobriefing.com/crusoe-proenergy-gas-turbines-ai-data-centers/) | 650 MW, 13 units | 16 Apr 2026 | By summer 2027 | All within about 14 to 16 months |

**What the numbers say about a "queue plus pace" rule:**
- **The shape is right.** 2 GW arrives over 12 months, not at once. The first units are due about seven months after the announcement, probably on places reserved earlier (*inference*).
- **100 MW a month is fair for small and containerised engines.** One buyer gets about 167. That is the best published case, and a maker's plan, not a record.
- **It may be too fast for large medium-speed engines.** The two 50SG orders use the same engine. The larger one adds 361 MW and takes about eight months longer to full running: **about 45 MW a month**, with a range of roughly 30 to 105 because the dates are loose. This includes building time.
- **Small turbines:** 650 MW in one order inside about 15 months fits 100 MW a month or better.
- **Fuel cells: 17 MW a month is cautious.** Bloom's chief executive says power reached Oracle's Utah site in under two months, but gives no MW. An analyst put total output at 250 to 300 MW a quarter, or 83 to 100 MW a month for all customers. Management did not confirm it ([Q3 2026 call, third-party transcript](https://www.webull.com/news/15794836976870400)). One customer getting 17 is about a fifth of that. One getting 50 would be about half. No European project shows any pace.
- **New makers are a risk.** Crusoe cancelled a $1.25bn order with Boom Supersonic in September 2026 (Crypto Briefing).

## 8. Real projects

| Project | Size | Chosen | Rejected or changed | Why, and when |
|---|---|---|---|---|
| **Pure DC and AVK, Dublin** | 54 MW built, 110 MW planned | Islanded gas engines, batteries, HVO second fuel, mains gas | Waiting for the grid; wind and solar alone | Connection was denied. First stage uses 10 MW of temporary plant, then larger engines. Live 2026 ([Computer Weekly](https://www.computerweekly.com/feature/Pure-AVK-self-powered-Dublin-datacentre-dodges-grid-constraints)). [Another report](https://www.resilience.org/stories/2026-05-21/inside-the-plot-to-cover-europe-with-gas-powered-ai-data-centres/) says 90 MW of turbines; the first account is more detailed |
| **Amazon and Talen, Pennsylvania** | 300 MW, now up to 1,920 MW | Grid-connected supply from the nuclear plant, 17 years, $18bn | A larger direct connection at the plant | The federal regulator refused in Nov 2024 over fairness and reliability. The new deal pays network charges ([POWER, 2025](https://www.powermag.com/talen-amazon-launch-18b-nuclear-ppa-a-grid-connected-ipp-model-for-the-data-center-era/)) |
| **Oracle, Project Jupiter, New Mexico** | More than 2 GW | Fuel cells on gas, almost no grid | Gas turbines and diesel sets | NOx about 92 % lower, less water, better fit with state law ([Oracle, July 2026](https://www.oracle.com/news/announcement/blog/weve-overhauled-project-jupiters-power-plan-2026-07-01/)). Company claim. Crypto Briefing says Oracle gave a force majeure notice in Sept 2026 |
| **CyrusOne, Frankfurt** | 61 MW gas plant | Grid first (2026), own gas plant later (2029) | Relying on the grid alone | Regional grid growth is late ([Clean Energy Wire, July 2025](https://www.cleanenergywire.org/news/data-centres-germany-planning-own-fossil-fuel-plants-citing-slow-grid-connections-report)) |
| **Green Mountain and KMW, Mainz** | 54 MW | Grid, with a gas plant as standby | Diesel standby | Maker claims up to 95 % less NOx; due by end of 2027 (DCD) |
| **QTS, Iowa** | 1 GW | Grid, brought forward | Waiting four more months | Paid about $55m; line due May 2027 (Energy Central) |
| **Meta and Williams, Ohio** | Two plants of 200 MW | Third-party gas plant beside the campus | Not stated | In that area new load may wait until Q4 2031 or later (Rabobank) |

**The pattern.** Refusal or a long wait pushed three of the seven towards on-site plant. Two changed plan because of a regulator or local emissions, not cost. In what I read, none gave the lowest cost per MWh as the main reason.

## 9. What this means for the tool

### Where the tool agrees with practice
- Power adequacy first, cost later. This is the strongest match.
- Buildability as a gate above the score. Permits, gas and other owners' consent do rule options out.
- Testing the loss of any one supply, and hire first then own plant. Dublin does both.
- Delivery as a queue plus a pace, with each building waiting only for its own units.
- A 24-month test matches the Enverus break-even, but as a **head start over the grid**, not as permitted lateness.

### Where it differs
- **Delay is worth more in practice, for AI operators.** At 300 MW the tool's weights imply about €135,000 (Portugal) to €252,000 (Great Britain) per MW and month (`verification/campus-studies-50/CHANGES.md`, row B4). Carnegie gives $450,000 to $590,000.
- **A hard line at 24 months late has no source.** Real cliffs come from contracts. Between them, value falls steadily.
- **There is no non-firm grid option.** The tool's own list names this gap (OPEN-QUESTIONS 255 and 283).
- **Transformers do not move any date.** The tool only shows a warning when the grid is due in under 20 months (`plancheck.js`). Its own source gives 20 to 32 months from smaller European makers and 48 to 60 from the largest.
- **Spare plant looks thin.** N+1 in blocks of ten adds about 10 %. The published US designs add 35 to 43 % over the load.
- **Whole campus first is stricter than practice.** Real campuses grow in phases and some are cut in size.

### Suggested changes, in order

| # | Change | Evidence | Strength | Likely effect on rankings |
|---|---|---|---|---|
| 1 | **Price delay by type of customer, and replace the 24-month line with the tenant's own date.** Offer presets: AI operator $450,000 to $590,000 per MW and month, converted; landlord = rent entered by the user. No contract date: points fall steadily and a warning shows. This would settle OPEN-QUESTIONS 409 | Carnegie, SemiAnalysis, L.E.K., lease terms | **Strong** on direction; **moderate** on the AI figure; **weak** for landlords | Bridges and staged plant rise for AI tenants. Leaders that sit just inside 24 months at 800 MW may change |
| 2 | **Add a non-firm or partial grid connection.** Inputs: firm MW, non-firm MW, hours cut a year (start at 40 to 70), months gained | Camus study, Google, Dutch and German rules | **Moderate**; no finished European case | Smaller bridge, less permanent plant. Could lead in GB, DE and NL. Tier B until an operator confirms |
| 3 | **Tune the delivery rule by class.** Small engines: keep 100 MW a month, high case 165. Medium-speed: 45 to 100, middle about 70. Small turbines: keep 100. Fuel cells: keep 17 as the European default, high case 50. Also check the 36-month class time for medium-speed engines: the 412 MW Ohio plant should be running after about 22 | The order table | **Moderate** for small engines; **weak to moderate** for the rest | Large medium-speed plants start later; ones of about 10 MW a unit may start sooner; staged options gain |
| 4 | **Let high-voltage transformers set a date**, for grid options and for large on-site plant that needs step-up transformers. Start at 30 months, range 20 to 60, zero if already ordered | L.E.K. (more than 32 months on average); the tool's own European source | **Moderate** to strong | On-site options lose some of their lead. Fast fuel cells help less than they seem to |
| 5 | **Make Irish rules a gate**, with plant at least equal to the import capacity and the 80 % renewable plan costed. Add the carrying cost of the British fee as an option, marked "proposed" | CRU, Ofgem | **Strong** (Ireland); **moderate** (GB) | Grid-only options leave the Irish list; gas or battery standby that can trade rises |
| 6 | **Add third-party owned plant with a minimum term of 10 to 15 years** | Williams, Blackstone, Meta in Louisiana | **Moderate**, all US | Moves capex to opex, but loses to hire for gaps under about five years |
| 7 | **Raise spare plant on islanded options**, or cost the standby that covers maintenance and a trip together. Test 35 to 45 % above the load | SemiAnalysis, Rabobank | **Moderate**, US; the figures mix heat losses, maintenance and spares | Islanded and permanent on-site options cost more; the grid gains |
| 8 | **Keep whole-campus-first, but show one card for the best phased plan** and the month each building starts | AVK survey, Dublin phases | **Moderate** | No change of rank |

**The "equipment available at once" setting is useful.** It separates the best technical answer from the best answer today. If change 4 is built, give transformers their own tick.

**If only one thing is done, do number 1.** It changes the most answers and has the best evidence.

## Where the evidence is thin, and who is selling

- **Sellers:** Bloom, AVK, INNIO, Wärtsilä, Caterpillar and its partner, Oracle. Their dates are plans. L.E.K., SemiAnalysis and Enverus sell advice or data.
- **US bias:** most orders, prices and delay values are American. Europe has little beyond Dublin at large scale.
- **AI bias:** delay values are for owners of AI chips. They do not fit an ordinary landlord. Carnegie's baseline also leaves out the war with Iran and its effect on fuel prices.
- **Not found:** a European landlord's delay value; resale prices for used plant; a lender's written rules on on-site power; a finished non-firm connection in Europe; the final Ofgem decision; the German ranking results due in November 2026.
- **Not checked:** the Dutch, French and Italian rules were read only in one law firm's summary. ENTSO-E, the IEA and lenders' own papers were not read directly; IEA figures appear here only through others.
- **One site refused:** The Register's piece on Oracle and Bloom sent the reader to a paid gateway, so I left it.

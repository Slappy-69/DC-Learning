/* global __HOSTED__ */
import { setStations, setStationsMissing, nearestStations, stationWeather } from './engine/stations.js';
import { realismOn } from './engine/defaults.js';
import { ENGINE_VERSION } from './engine/run.js';
import { APP_VERSION_LABEL } from './version.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import InputsPanel, { mapMarkers } from './components/InputsPanel.jsx';
import MapPicker from './components/MapPicker.jsx';
import Verdict from './components/Verdict.jsx';
import Overview from './components/Overview.jsx';
import RankedList from './components/RankedList.jsx';
import RunSummary from './components/RunSummary.jsx';
import RunProgress from './components/RunProgress.jsx';
import ParetoView from './components/ParetoView.jsx';
import SiteView from './components/SiteView.jsx';
import { useFit } from './useFit.js';
import { withFittedLoad } from './components/site/fitLoad.js';
import DispatchView from './components/DispatchView.jsx';
import CompareView from './components/CompareView.jsx';
import SensitivityView, { latestSensitivity } from './components/SensitivityView.jsx';
import SummaryPanel from './components/SummaryPanel.jsx';
import { latestBreakevens } from './components/BreakevenPanel.jsx';
import { latestMonteCarlo } from './components/UncertaintyPanel.jsx';
import { buildReport, reportFileName } from './report/report.js';
import { saveFile, saveRefusal, hostDownloads } from './saveFile.js';
import { useCompute } from './useCompute.js';
import { computeKeyOf, runState, studyRunNote } from './runState.js';
import { withDetail } from './engine/detail.js';
import { referenceT1, launchStudy, buildDefaultInputs, normalizeInputs, getRegistry, LABEL, COUNTRIES, weightedPick, defaultView, activeFilterCount, studyFile, studyFileName, readStudyFile, compareWithSaved, hashInputs, applyFlagNotes, pinCountryInfo } from './engine/index.js';
import { FlagNotesContext } from './components/FlagNotes.jsx';
import { ResolveContext } from './components/Realism.jsx';
import NearbyPlantsBox from './components/NearbyPlantsBox.jsx';
import { viewSetting, withoutSiteFilters } from './engine/view.js';
import SettingsPanel from './components/SettingsPanel.jsx';
import { scoreOptions, effectiveWeights, applyView } from './engine/scoring.js';
import { describeWeightChange } from './engine/cards.js';
import { GUARDRAIL, sig, setDisplayCurrency, inDisplayCurrency } from './format.js';
import { displayCurrencyCode, FX } from './engine/index.js';

// The inputs that only affect scoring and ranking, and need no run, are listed in runState.js (computeKeyOf).
function setIn(obj, path, val) {
  const keys = path.split('.');
  const out = { ...obj };
  let cur = out;
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] = Array.isArray(cur[keys[i]]) ? cur[keys[i]].slice() : { ...cur[keys[i]] };
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = val;
  return out;
}

// "?example=t1" in the page address: open the T1 example (browser checks only; see App below).
function opensWithT1() {
  try { return typeof location !== 'undefined' && new URLSearchParams(location.search).get('example') === 't1'; } catch { return false; }
}

// Media query state (phone layout, §16 "Phone (360–767 px)"). Re-renders when the viewport crosses the query.
function useMediaQuery(q) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false);
  const [m, setM] = useState(get);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    if (mq.addEventListener) mq.addEventListener('change', on); else mq.addListener(on);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', on); else mq.removeListener(on); };
  }, [q]);
  return m;
}

// The ribbon (work package 45, item 1): one tab per input section, in the order of the old inputs column, then Results.
const PAGES = [['project', 'Project'], ['site', 'Site'], ['load', 'Load'], ['grid', 'Grid'], ['economics', 'Economics'], ['requirements', 'Requirements'], ['choices', 'Choices'], ['equipment', 'Equipment'], ['run', 'Run settings'], ['results', 'Results']];

export default function App() {
  // Work package 42 (owner 2026-12-08 and 2026-12-09, OPEN-QUESTIONS 290 and 300): a run starts only on a request, not
  // when an input changes. The app requests one when it opens, after "Load T1 example", "Reset to defaults" and
  // opening a study, and when the engineer presses "Run simulation". runReq holds the inputs of the last request.
  // The browser checks written for the T1 example open the page with "?example=t1" in its address (2026-12-14): read once
  // here, it opens T1 in place of the launch study, so those checks need no second run. Nothing else reads it; the page
  // opened normally and the Windows program open the launch study.
  const [first] = useState(() => (opensWithT1() ? referenceT1() : launchStudy()));
  const [inputs, setInputs] = useState(first);
  // The owner, 2026-12-15: no run when the app opens ("I want to be able to press a button because I want to go through
  // the inputs without it automatically being running already"). runReq starts at n 0, which useCompute leaves idle; the
  // first run is the engineer's "Run simulation". (Load T1 example, Reset to defaults and opening a study still run.)
  const [runReq, setRunReq] = useState(() => ({ n: 0, inputs: first, key: null }));
  const requestRun = useCallback((ins) => setRunReq((r) => ({ n: r.n + 1, inputs: ins, key: computeKeyOf(ins) })), []);
  // "Load T1 example", "Reset to defaults" and opening a study put new inputs in place and wait for "Run simulation"
  // (owner, 2026-12-15): the results of the earlier inputs are cleared, and the results area says what was loaded and
  // asks for a run (noRunWhy).
  const [noRunWhy, setNoRunWhy] = useState('');
  // A study opened before stops waiting for its run here (Sonnet review N-1): opening one sets its own message after this.
  const clearRun = useCallback((ins, why, cleared) => { setRunReq({ n: 0, inputs: ins, key: null }); setNoRunWhy(`${why}${cleared ? ' The results of the earlier inputs were cleared.' : ''}`); setOpenedStudy(null); setStudyMsg(''); }, []);
  const runReqRef = useRef(runReq);
  runReqRef.current = runReq;
  const [view, setView] = useState(() => defaultView()); // registry defaults: no filter, hide dominated off
  // The options table's rows (work package 38): compact by default; "Full" brings back the rows as they were.
  const [tableMode, setTableMode] = useState('compact');
  // Inside "Run details" (work package 37): the run summary starts closed (its rules table is long), the progress
  // panel open, so opening Run details during a run shows the stages at once.
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(true);
  // Work package 45, item 1 (owner, 2026-12-15, OPEN-QUESTIONS 313): tabs along the top, like an office program's ribbon.
  // Each fills the whole screen below it: one page per input section, then Results. The app opens on Project (no run
  // yet); "Run simulation" goes to Results. The inputs drawer of narrower screens is gone: the ribbon scrolls sideways.
  const [page, setPage] = useState('project');
  const [announce, setAnnounce] = useState('');
  // Compare (work package 7): up to three option ids; the oldest drops out when a fourth is added.
  const [compareIds, setCompareIds] = useState([]);
  const toggleCompare = (id) => setCompareIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-3)));
  // Results views (§16). Work package 45, item 2: the results open on Overview (the top three, side by side, and the
  // supply diagram); the leading strategy's verdict, the plan check, the five cards and the options table are one
  // click deeper, on Options.
  const [tab, setTab] = useState('overview');
  const [siteOptionId, setSiteOptionId] = useState(null); // option shown on the Site tab (null = the leader)
  const [dispatchOptionId, setDispatchOptionId] = useState(null); // option shown on the Dispatch tab (null = the leader)
  const [sensOptionId, setSensOptionId] = useState(null); // option tested on the Sensitivity tab (null = the leader)
  // Plain-English summary (work package 16, BRIEF §14): the engineer's edit, kept as a note marked "edited" (saved in the
  // study file, printed in the PDF), and whether the summary is shown on the Options tab.
  const [summaryNote, setSummaryNote] = useState(null);
  const [summaryShown, setSummaryShown] = useState(true);
  // Report details (work package 21): the question the PDF answers, and who it is for and by. Kept with the study, not in
  // the inputs, so editing them never makes the result out of date.
  const [reportDetails, setReportDetails] = useState({});
  // Bumped when the breakevens or the Monte Carlo finish, so the header and the summary read the new result.
  const [, setExtras] = useState(0);
  const [focusChart, setFocusChart] = useState(false); // "Skip to trade-offs chart" request
  const [focusPlan, setFocusPlan] = useState(false); // "Skip to site plan" request
  // General settings (§12.12): the Site tab (Beta) switch, off by default (walkthrough, 2026-10-21). A view setting:
  // it changes what is shown, never a score, a rank or a run (AC 27).
  const [siteBeta, setSiteBetaState] = useState(() => viewSetting('siteTabBeta') === true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Results first (work package 37; review O1 at every width): the run progress panel, its event log, the run summary
  // and the run notes sit in one "Run details" line, closed after a run so the verdict, the map and the tabs come
  // first. It opens by itself while a run is in progress, when a run fails, and when a run brings a run note at
  // Caution or Problem level that the results do not show elsewhere, or a run summary entry that is new since the
  // last run (Claude's reading, OPEN-QUESTIONS 289). The phone width keeps the map card folded.
  const narrow = useMediaQuery('(max-width: 767px)');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const autoOpen = useRef(false); // Run details was opened by a run, not by the engineer
  const detailsOpenRef = useRef(false);
  detailsOpenRef.current = detailsOpen;
  // Work package 40: "Load T1 example" and "Reset to defaults" moved from the header's "More actions" menu into the
  // Settings panel (SettingsPanel.jsx), with every other setting.
  // The leader's detail opened from the verdict panel (a request the options list acts on).
  const [openRequest, setOpenRequest] = useState(null);
  // The Run button (accepted point 7; "Run simulation" since work package 42) runs the model with the inputs as they
  // are. It never changes an input. inputsKey is the inputs as a run sees them: the weights, the scoring settings, the
  // flag comments and the display currency are left out, because changing them re-scores or re-draws without a run.
  // "Run with the IT load that fits" (owner, 2026-12-21; OPEN-QUESTIONS 356): when the tick box is on, the run is given a
  // copy of the inputs with the smaller load; the typed load is not changed. runInputs is what a run would be given now.
  const { fit, pending: fitPending } = useFit(inputs, siteBeta);
  const fitOn = !!(inputs.site && inputs.site.fitLoad === true && inputs.site.boundary);
  const fitWait = fitOn && fitPending;
  const runInputs = useMemo(() => withFittedLoad(inputs, fit), [inputs, fit]);
  const inputsKey = useMemo(() => computeKeyOf(runInputs), [runInputs]);
  const [runAsked, setRunAsked] = useState(false); // "Run simulation" pressed while the fit was being worked out
  // Display currency for every figure on screen and in the PDF (work package 1); set before the children render.
  const curCode = displayCurrencyCode(inputs);
  setDisplayCurrency(curCode, FX[curCode]);
  const compute = useCompute(runReq.inputs, runReq.n, runReq.key);
  // Each new run's Site tab starts on its leader again (OPEN-QUESTIONS 350): the run lays the leader out for it.
  useEffect(() => { setSiteOptionId(null); }, [compute.run]);
  const prevLeader = useRef(null);
  const prevRunRules = useRef(null);

  const update = useCallback((path, val) => setInputs((cur) => setIn(cur, path, val)), []);
  // Bundled NOAA station years (OPEN-QUESTIONS 114): only the Windows program carries them, next to the page. Loaded
  // once; nothing happens in the single-file or phone page, where the fetch is not even tried.
  const [stationsReady, setStationsReady] = useState(false);
  const [, setStationsAbsent] = useState(false); // re-renders the panel when the station file is missing
  useEffect(() => {
    if (typeof location === 'undefined' || location.protocol !== 'app:' || typeof DecompressionStream === 'undefined') return;
    fetch('weather-stations.json.gz').then((r) => (r.ok ? r.body.pipeThrough(new DecompressionStream('gzip')) : null))
      .then((s) => (s ? new Response(s).json() : null))
      .then((b) => { if (b && setStations(b) > 0) setStationsReady(true); else { setStationsMissing(); setStationsAbsent(true); } })
      .catch(() => { setStationsMissing(); setStationsAbsent(true); }); // R3 M5: the panel says the stations are missing from this build
  }, []);
  // With the bundle, the station nearest the pin is the weather unless an EPW file was uploaded. Work package 42: the
  // program sets this weather itself, so when the last run requested was for the inputs as they were (on opening, after
  // "Load T1 example" or "Reset to defaults") it is requested again with the station's weather; after the engineer's own
  // change (a pin moved) the results stay out of date until "Run simulation".
  useEffect(() => {
    if (!stationsReady) return;
    const w = inputs.weather || {};
    if (w.source === 'epw') return;
    const n = nearestStations(inputs.project.lat, inputs.project.lon, 1)[0];
    if (!n || w.id === n.s.id) return;
    const sw = stationWeather(n.s);
    if (!sw) return;
    const next = setIn(inputs, 'weather', sw);
    setInputs(next);
    if (runReqRef.current.key === computeKeyOf(inputs)) requestRun(next);
  }, [stationsReady, inputs.project.lat, inputs.project.lon, inputs.weather && inputs.weather.source, inputs.weather && inputs.weather.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Turning the Site tab off removes every site-fit part of the main flow: the tab, site-fit view filters and the
  // optional site-fit penalty (which belongs to the Beta settings only, BRIEF §9.9).
  const setSiteBeta = (on) => {
    setSiteBetaState(on);
    if (!on) {
      setTab((t) => (t === 'site' ? 'options' : t));
      setView((v) => withoutSiteFilters(v));
      if (inputs.deliverability.siteFitPenalty) update('deliverability.siteFitPenalty', false);
      setRunAsked(false);
      setInputs((cur) => { if (!cur.site || !cur.site.fitLoad) return cur; const { fitLoad, ...site } = cur.site; void fitLoad; return { ...cur, site }; });
    }
  };
  const setWeights = useCallback((w) => setInputs((cur) => ({ ...cur, weights: { ...w } })), []);

  // Re-score the latest run with the current weights and scoring settings (no dispatch).
  // The run's figures sorted for the cards' pros and cons: they do not change with the weights (work package 23).
  const sortedFigures = useMemo(() => new Map(), [compute.run]);
  const scoredRun = useMemo(() => {
    if (!compute.run) return null;
    const r = { ...compute.run, options: compute.run.options.map((o) => ({ ...o })) };
    // Dominance depends on the cost and carbon measures, not the weights: kept from the run when those match.
    const rs = compute.run.inputs.settings || {};
    const keepDominance = rs.costMetric === inputs.settings.costMetric && rs.carbonMetric === inputs.settings.carbonMetric && compute.run.options.every((o) => 'dominatedBy' in o);
    // The engineer's comments on flags (work package 27): applied to copies, a lowered permitting flag moves deliverability.
    const nf = applyFlagNotes(r.options, inputs.flagNotes, normalizeInputs(inputs));
    r.scoring = scoreOptions(r.options, normalizeInputs(inputs), { keepDominance: keepDominance && !nf });
    r.sortedFigures = sortedFigures;
    r.inputs = { ...r.inputs, flagNotes: inputs.flagNotes, weights: inputs.weights, settings: { ...r.inputs.settings, costMetric: inputs.settings.costMetric, carbonMetric: inputs.settings.carbonMetric, rankCompliantFirst: inputs.settings.rankCompliantFirst } };
    return r;
  }, [compute.run, inputs.weights, inputs.flagNotes, inputs.settings.costMetric, inputs.settings.carbonMetric, inputs.settings.rankCompliantFirst]); // eslint-disable-line react-hooks/exhaustive-deps
  // Work package 23 (owner 2026-11-06, "Keep detail for the top 2,000"): options below the best 2,000 hold light records.
  // Those the screens read in full (the top 50, the strategy cards, the options on the Dispatch, Site, Sensitivity and
  // Compare tabs) are rebuilt here; an option opened further down the list is rebuilt by its detail panel.
  const run = useMemo(() => withDetail(scoredRun, [dispatchOptionId, siteOptionId, sensOptionId, ...compareIds], compute.run),
    [scoredRun, dispatchOptionId, siteOptionId, sensOptionId, compareIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // The leader is the weighted pick (rank 1): the same function the Trade-offs view uses, so the header,
  // the live region and the highlighted pick always name the same option (AC5).
  const leader = useMemo(() => (run ? weightedPick(run.options) : null), [run]);
  // Saving files: always in the single file and the Windows program; in the hosted page (the phone version, owner
  // 2026-10-30) only once the host offers its downloads capability, which asks the viewer to confirm each save.
  const [canSave, setCanSave] = useState(!__HOSTED__);
  useEffect(() => {
    if (!__HOSTED__) return undefined;
    let live = true;
    hostDownloads().then((ns) => { if (live) setCanSave(!!ns); });
    return () => { live = false; };
  }, []);
  // PDF report (work package 10): made on this device from the run on screen.
  const [pdfMsg, setPdfMsg] = useState('');
  // Study files (work package 15, OPEN-QUESTIONS 27): save the inputs (and a record of the result); open one, re-run it and
  // say whether the result matches the record.
  const [studyMsg, setStudyMsg] = useState('');
  const [openedStudy, setOpenedStudy] = useState(null);
  const studyInput = useRef(null);
  const saveStudy = () => {
    if (!canSave) return;
    try {
      const hash = hashInputs(normalizeInputs(runInputs));
      const f = studyFile(inputs, compute.run && compute.run.inputHash === hash ? compute.run : null, { note: summaryNote, report: reportDetails, appVersion: APP_VERSION_LABEL });
      const done = () => setStudyMsg(`Study saved: ${f.name}${f.result ? `, with the result of the last run (leader ${f.result.leader.name})` : ' (inputs only: run it before saving to keep a record of the result)'}.`);
      const saving = saveFile(studyFileName(inputs), JSON.stringify(f, null, 1), 'application/json');
      if (__HOSTED__) { setStudyMsg('Saving the study: confirm the save to keep the file.'); saving.then(done, (e) => setStudyMsg(saveRefusal(e, 'Study'))); } else done();
    } catch (e) { setStudyMsg(`Could not save the study: ${e && e.message ? e.message : e}`); }
  };
  const openStudy = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const r = readStudyFile(await file.text());
      if (!r.ok) { setStudyMsg(`Could not open ${file.name}: ${r.error}`); return; }
      // With the Site tab (Beta) off, the Beta site-fit penalty is cleared, as switching the tab off does, so the ranking
      // never uses site fit unseen (Opus review N-5, owner 2026-10-30, OPEN-QUESTIONS 112). The site itself is kept.
      let ins = r.inputs, betaNote = '';
      // Windows program (R3 M1): a study without an EPW file takes the nearest NOAA station now, before the hash is
      // taken, so the re-run is compared with the saved result; the message says when the weather differs from the save.
      if (stationsReady && (!ins.weather || ins.weather.source !== 'epw')) {
        const n = nearestStations(ins.project.lat, ins.project.lon, 1)[0];
        const sw = n ? stationWeather(n.s) : null;
        if (sw && (!ins.weather || ins.weather.id !== sw.id)) {
          const was = ins.weather && ins.weather.source === 'station' ? `NOAA station ${ins.weather.name}` : 'the synthetic weather';
          ins = setIn(ins, 'weather', sw);
          betaNote = `${betaNote} The study was saved with ${was}; this program uses the nearest NOAA station, ${sw.name}, so results can differ from the saved ones.`.trim();
        }
      }
      if (!siteBeta && ins.deliverability && ins.deliverability.siteFitPenalty) {
        ins = setIn(ins, 'deliverability.siteFitPenalty', false);
        betaNote = 'The study used the site-fit penalty from the Site tab, which is off, so the penalty was cleared; turn the Site tab on in General settings to use it.';
      }
      if (!siteBeta && ins.site && ins.site.fitLoad) {
        const { fitLoad, ...site } = ins.site; void fitLoad;
        ins = { ...ins, site };
        betaNote = `${betaNote} The study ran with the IT load that fits its site outline (Site tab, which is off), so that was switched off.`.trim();
      }
      setInputs(ins);
      // Opening a study no longer runs it (owner, 2026-12-15; it did since work package 42, OPEN-QUESTIONS 300).
      clearRun(ins, `Study "${r.file.name}" opened (saved ${String(r.file.savedAt || '').slice(0, 10)}).`, !!compute.run);
      setSummaryNote(r.notes && r.notes.summary ? r.notes.summary : null);
      setReportDetails(r.notes && r.notes.report ? r.notes.report : {});
      // `before` is the number of the run on screen (or in progress) as the study opens. That run is cleared only once
      // this render is done, so for one render it still shows; when the study holds the same inputs, the check below
      // would take it for the re-run and say "matches the saved study" with no run at all. Only a run made after opening
      // counts (2026-12-15). The number, not the run: holding the run here kept it in memory until the next run, and
      // for the session if the inputs were changed before it (Sonnet review N-1, 2026-12-18; known issue 78).
      setOpenedStudy({ file: r.file, hash: hashInputs(normalizeInputs(ins)), betaNote, warnings: r.warnings.join(' '), before: compute.runId });
      setStudyMsg(`Opened "${r.file.name}" (saved ${String(r.file.savedAt || '').slice(0, 10)}). ${r.warnings.join(' ')} ${betaNote} No run yet: check the inputs, then press Run simulation; the results are then compared with the ones saved in the file.`.replace(/\s+/g, ' '));
    } catch (err) { setStudyMsg(`Could not open ${file.name}: ${err && err.message ? err.message : err}`); }
  };
  // The first run after opening a study: of the study's inputs, it is compared with the saved result when it finishes;
  // of inputs changed since opening, it is not compared, and the message says so at once (Sonnet review N-1).
  useEffect(() => {
    const note = studyRunNote(openedStudy, compute);
    if (!note) return;
    const o = openedStudy, tail = `${o.betaNote ? ` ${o.betaNote}` : ''}`;
    if (note.kind === 'changed') setStudyMsg(`Opened "${o.file.name}". The inputs were changed after opening, so this run is not compared with the result saved in the file.${tail}`);
    else if (note.kind === 'running') setStudyMsg(`Opened "${o.file.name}". ${o.warnings ? `${o.warnings} ` : ''}Running the study's inputs; the results are compared with the ones saved in the file when the run finishes.${tail}`.replace(/\s+/g, ' '));
    else if (note.kind === 'compare') { const c = compareWithSaved(o.file, compute.run); setStudyMsg(`Opened "${o.file.name}". ${c ? c.message : 'The file holds no saved result to compare with.'}${tail}`); }
    else setStudyMsg(`Opened "${o.file.name}". The run failed, so nothing was compared with the result saved in the file.${tail}`);
    if (note.done) setOpenedStudy(null);
  }, [compute.status, compute.run, compute.runId, openedStudy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPdfMsg(''); }, [run]);
  const savePdf = () => {
    if (!canSave || !run) return;
    try {
      const sens = latestSensitivity(run);
      const created = new Date();
      // Work package 42 (OPEN-QUESTIONS 300): a report of out-of-date results says so on its first page.
      const stale = outOfDate ? { ranAt: compute.ranAt } : null;
      const r = buildReport(run, { compareIds, sensitivity: sens ? sens.result : null, sensitivityMeasure: sens ? sens.measure : null, created, summaryNote, breakevens: latestBreakevens(run), monteCarlo: latestMonteCarlo(run), details: reportDetails, outOfDate: stale, appVersion: APP_VERSION_LABEL });
      const saving = saveFile(reportFileName(run, created), r.bytes, 'application/pdf');
      if (__HOSTED__) {
        setPdfMsg(`PDF report made (${r.pages} pages): confirm the save to keep the file.`);
        saving.then(() => setPdfMsg(`PDF report saved: ${r.pages} pages.`), (e) => setPdfMsg(saveRefusal(e, 'PDF report')));
        return;
      }
      setPdfMsg(`PDF report made: ${r.pages} pages${compareIds.length ? `, ${compareIds.length} compared option${compareIds.length === 1 ? '' : 's'}` : ''}${sens ? ', with the sensitivity test' : ', without a sensitivity test (run one in the Sensitivity tab to include it)'}${latestBreakevens(run) ? ', the breakevens' : ''}${latestMonteCarlo(run) ? ', the Monte Carlo' : ''}.${stale ? ' Its first page says the results are out of date.' : ''}`);
    } catch (e) { setPdfMsg(`Could not make the PDF report: ${e && e.message ? e.message : e}`); }
  };

  useEffect(() => {
    if (!leader) return;
    // The option id is the hash of its choices; its name carries sizes (e.g. PV MWp), which a site
    // edit can change while the choices, and so the leader, stay the same (review, H3 F3).
    const prev = prevLeader.current;
    // A weight change on the same run is described live (BRIEF §11; walkthrough 2026-10-21; work package 6).
    const wNow = effectiveWeights(inputs.weights).w;
    const sameRun = prev && prev.ranAt === compute.ranAt;
    const wDesc = sameRun && prev.w ? describeWeightChange(prev.w, wNow, prev, leader, run.options) : null;
    const msg = wDesc ? wDesc
      : prev && prev.id !== leader.id ? `Options updated. New leader: ${leader.name}.`
        : prev && prev.name !== leader.name ? `Options updated. Leader unchanged (same choices, re-sized): ${leader.name}.`
          : 'Options updated. Leader unchanged.';
    // The run is known by when it started, not held: holding it here kept a whole run alive into the next (known issue 78).
    prevLeader.current = { id: leader.id, name: leader.name, score: leader.score, ranAt: compute.ranAt, w: wNow };
    setAnnounce(msg);
  }, [leader, inputs.weights]); // eslint-disable-line react-hooks/exhaustive-deps

  // The selected tab is scrolled into view inside the tab list (it scrolls sideways on phones), without moving the page.
  useEffect(() => {
    const el = typeof document !== 'undefined' ? document.getElementById(`tab-${tab}`) : null;
    const bar = el && el.parentElement;
    if (!el || !bar || bar.scrollWidth <= bar.clientWidth) return;
    const br = bar.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (er.left < br.left) bar.scrollLeft -= br.left - er.left + 8;
    else if (er.right > br.right) bar.scrollLeft += er.right - br.right + 8;
  }, [tab, run ? 1 : 0]);

  // Expand the run summary when any entry is new since the last run (§12); a run note at Caution or Problem level that
  // the results do not show elsewhere (the plan check has its own line on the Options tab) opens Run details too.
  const prevNotes = useRef(null);
  useEffect(() => {
    if (!compute.run) return;
    const sig2 = JSON.stringify([compute.run.rules.map((r) => r.removed), compute.run.generation.valuesNotGenerated.map((v) => v.id + v.omitted.length), compute.run.generation.sampled]);
    const notes = compute.run.runFlags.filter((f) => (f.severity === 'major' || f.severity === 'minor') && f.id !== 'plan-check').map((f) => f.id).sort().join('|');
    const newRules = prevRunRules.current !== null && prevRunRules.current !== sig2;
    const newNotes = notes !== '' && notes !== prevNotes.current;
    if (newRules) setSummaryOpen(true);
    if (newRules || newNotes) { setDetailsOpen(true); autoOpen.current = false; }
    else if (autoOpen.current) { setDetailsOpen(false); autoOpen.current = false; }
    prevRunRules.current = sig2;
    prevNotes.current = notes;
  }, [compute.run]);
  // Run details opens by itself while a run is in progress and when a run fails.
  useEffect(() => {
    if (compute.status === 'running') { if (!detailsOpenRef.current) { autoOpen.current = true; setDetailsOpen(true); } }
    else if (compute.status === 'error') { setDetailsOpen(true); autoOpen.current = false; }
  }, [compute.status]);

  const onInclude = (id, values) => {
    setInputs((cur) => {
      const n = normalizeInputs(cur);
      const st = n.choices[id];
      const vals = [...new Set([...(st.state === 'locked' ? st.values.slice(0, 1) : st.values), ...values])];
      return setIn(cur, `choices.${id}`, { state: 'open', values: vals });
    });
  };

  const [unverifiedCount, recordCount] = useMemo(() => {
    const reg = Object.values(getRegistry());
    return [reg.filter((r) => r.label === LABEL).length, reg.length];
  }, []);
  const { w } = effectiveWeights(inputs.weights);
  const start = run ? run.meta.analysisStart : inputs.project.analysisStart;
  const viewFilterCount = activeFilterCount(view);
  const dominated = run ? run.options.filter((o) => o.dominatedBy).length : 0;
  const adequate = run ? run.options.filter((o) => !o.adequacy || o.adequacy.adequate).length : 0;
  const shown = useMemo(() => (run ? applyView(run.options, view).list.length : 0), [run, view]);
  // "Skip to results" shows the Results tab at once (flushSync), so the focus is on the results before the next key press,
  // as the link's own jump did before the tabs along the top (browser check B54).
  const skipToResults = (e) => { e.preventDefault(); flushSync(() => setPage('results')); document.getElementById('results')?.focus(); };
  const skipToChart = (e) => { e.preventDefault(); setPage('results'); setTab('tradeoffs'); setFocusChart(true); };
  const skipToPlan = (e) => { e.preventDefault(); setPage('results'); setTab('site'); setFocusPlan(true); };
  const showSite = (id) => { setSiteOptionId(id); setPage('results'); setTab('site'); setTimeout(() => document.getElementById('tab-site')?.focus(), 0); };
  const showDispatch = (id) => { setDispatchOptionId(id); setPage('results'); setTab('dispatch'); setTimeout(() => document.getElementById('tab-dispatch')?.focus(), 0); };
  const fitCounts = useMemo(() => {
    const c = { Fits: 0, 'Fits with flags': 0, 'Does not fit': 0 };
    if (run) for (const o of run.options) if (o.siteFit) c[o.siteFit.status]++;
    return c;
  }, [run]);
  // The settings the results were run with (work package 42: the inputs can differ from them until the next run); the
  // scoring settings in run.inputs are the current ones, as the run is re-scored with them.
  const runSet = run ? run.inputs.settings || {} : inputs.settings;
  const penaltyOn = !!((run ? run.inputs : inputs).deliverability || {}).siteFitPenalty;
  // The results views. "Site plan" (was "Site" before work package 45, now the name of the site inputs' tab in the ribbon).
  const TABS = [['overview', 'Overview'], ['options', 'Options'], ['tradeoffs', 'Trade-offs'], ['compare', compareIds.length ? `Compare (${compareIds.length})` : 'Compare'], ...(siteBeta ? [['site', 'Site plan']] : []), ['dispatch', 'Dispatch'], ['sensitivity', 'Sensitivity']];

  // Run progress, run summary and the run notes, all inside "Run details" (work package 37).
  const progressEl = <RunProgress compute={compute} open={progressOpen} onToggle={setProgressOpen} />;
  const summaryEl = run ? <RunSummary run={run} open={summaryOpen} onToggle={setSummaryOpen} onInclude={onInclude} onSamplingOff={() => update('settings.sampleAboveCap', false)} siteBeta={siteBeta} /> : null;
  const SEV = { major: ['✕', 'Problem'], minor: ['▲', 'Caution'], info: ['i', 'Note'] };
  const notesEl = run && run.runFlags.length ? (
    <>
      <h3 className="rd-notes-h">Run notes ({run.runFlags.length})</h3>
      <ul className="run-flags">{run.runFlags.map((f) => <li key={f.id} className={`sev-${f.severity}`}><span className="sev"><span aria-hidden="true">{(SEV[f.severity] || SEV.info)[0]} </span>{(SEV[f.severity] || SEV.info)[1]} · {f.severity}</span> <span className="cat">{f.category}</span> {inDisplayCurrency(f.message)}</li>)}</ul>
    </>
  ) : null;
  // The engineer's comments on flags (work package 27): read and set from any option panel.
  const resolveCtx = useMemo(() => ({ inputs, update }), [inputs, update]);
  const flagNotesCtx = useMemo(() => ({
    notes: inputs.flagNotes || { byOption: {}, byType: {} },
    setNote: (key, flagId, note, toType) => setInputs((cur) => {
      const fn = cur.flagNotes || { byOption: {}, byType: {} };
      const byOption = { ...(fn.byOption || {}) }, byType = { ...(fn.byType || {}) };
      const own = { ...(byOption[key] || {}) };
      const empty = !note || !(note.comment || note.mitigated || note.severity);
      if (toType) { if (empty) delete byType[flagId]; else byType[flagId] = note; delete own[flagId]; }
      else if (empty) delete own[flagId]; else own[flagId] = note;
      if (Object.keys(own).length) byOption[key] = own; else delete byOption[key];
      return { ...cur, flagNotes: { byOption, byType } };
    }),
  }), [inputs.flagNotes]); // eslint-disable-line react-hooks/exhaustive-deps
  const prog = compute.progress;
  // Work package 42: the results on screen are out of date when the inputs differ from those of the run that made them.
  // The old results stay, figure for figure, until "Run simulation"; the notice goes when the inputs match that run
  // again (OPEN-QUESTIONS 300). A failed run keeps the notice: the results shown are still the earlier run's.
  const { running, runningCurrent, outOfDate } = runState({ status: compute.status, hasRun: !!compute.run, shownKey: compute.tag, requestKey: runReq.key, inputsKey });
  // Work package 45: "Run simulation" also goes to Results, where the run's progress and then its results show.
  const startRun = () => {
    // A study just opened is compared with the run of what it holds, fitted load and all.
    if (openedStudy && runInputs !== inputs && openedStudy.hash === hashInputs(normalizeInputs(inputs))) setOpenedStudy({ ...openedStudy, hash: hashInputs(normalizeInputs(runInputs)) });
    requestRun(runInputs);
  };
  const runNow = () => { if (fitWait) setRunAsked(true); else startRun(); setPage('results'); };
  useEffect(() => { if (runAsked && !fitWait) { setRunAsked(false); startRun(); } }, [runAsked, fitWait]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastRunWhen = compute.run && compute.ranAt ? new Date(compute.ranAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const staleText = running ? 'inputs changed since this run started.' : `inputs changed since the last run${lastRunWhen ? ` (${lastRunWhen})` : ''}.`;
  const nWarn = prog ? prog.warnings : 0;
  const nNotes = run ? run.runFlags.length : 0;
  const nCaution = run ? run.runFlags.filter((f) => f.severity === 'major' || f.severity === 'minor').length : 0;
  const stagesDone = prog ? prog.stages.filter((x) => x.status === 'done').length : 0;
  const detailsLine = (
    <>
      {running ? <>Running{prog && prog.current ? ` · ${prog.current.label} ${Math.round(prog.current.pct * 100)} %` : ''}</> : compute.status === 'error' ? <span className="rd-bad"><span aria-hidden="true">✕ </span>Run failed</span> : compute.status === 'idle' ? 'No run yet' : 'Complete'}
      {prog ? ` · ${stagesDone} of ${prog.stages.length} stages` : ''}
      {run ? ` · ${run.generation.screened.toLocaleString('en-GB')} of ${run.generation.totalCombinations.toLocaleString('en-GB')} screened${compute.status === 'done' ? ` in ${sig(compute.ms / 1000, 2)} s` : ''}` : ''}
      {nWarn ? <> · <span className="rd-warn"><span aria-hidden="true">▲ </span>{nWarn} warning{nWarn === 1 ? '' : 's'}</span></> : ''}
      {run ? ` · ${nNotes} run note${nNotes === 1 ? '' : 's'}${nCaution ? ` (${nCaution} to check)` : ''}` : ''}
      <span className="rd-hint">{' · event log, rules applied, values not generated'}</span>
    </>
  );
  // The settings that change the ranking, said on the verdict when they are on (they were in the header strip).
  const rankingNotes = [
    runSet.gridHandling === 'exceedance' ? 'grid capacity in exceedance mode' : null,
    runSet.rankCompliantFirst ? 'requirement-compliant options ranked first' : null,
    penaltyOn ? 'site-fit penalty in deliverability' : null,
  ].filter(Boolean);
  const pinInfo = pinCountryInfo(inputs.project.lat, inputs.project.lon);
  const coords = `${Number(inputs.project.lat).toFixed(3)}°, ${Number(inputs.project.lon).toFixed(3)}°`;
  const placeName = pinInfo && pinInfo.mapName ? pinInfo.mapName : '';
  const normIn = useMemo(() => normalizeInputs(inputs), [inputs]);
  const markers = useMemo(() => mapMarkers(inputs, normIn), [inputs, normIn]);
  const mapEl = <MapPicker lat={inputs.project.lat} lon={inputs.project.lon} onPick={(la, lo) => { update('project.lat', la); update('project.lon', lo); }} markers={markers} />;
  // The pill's words sit in .pill-text, which ends in "…" if a phone-width header has no room for them all.
  const pill = running
    ? <span className="run-pill pill-run"><span className="spinner" aria-hidden="true" /><span className="pill-text">Running{prog && prog.current ? ` · ${prog.current.label} ${Math.round(prog.current.pct * 100)} %` : ''}</span></span>
    : compute.status === 'error' ? <span className="run-pill pill-bad"><span aria-hidden="true">✕</span><span className="pill-text">Run failed</span></span>
      : compute.status === 'done' && run && outOfDate ? <span className="run-pill pill-stale"><span aria-hidden="true">▲</span><span className="pill-text"><span className="pill-long">Results out of date</span><span className="pill-short">Out of date</span> · inputs changed</span></span>
      : compute.status === 'done' && run ? <span className="run-pill pill-ok"><span aria-hidden="true">✓</span><span className="pill-text"><span className="pill-long">Results up to date</span><span className="pill-short">Up to date</span> · {run.options.length.toLocaleString('en-GB')} options · run {sig(compute.ms / 1000, 2)} s</span></span>
        : compute.status === 'idle' ? <span className="run-pill pill-note"><span aria-hidden="true">i</span><span className="pill-text"><span className="pill-long">No run yet: press Run simulation</span><span className="pill-short">No run yet</span></span></span>
          : <span className="run-pill pill-note"><span aria-hidden="true">i</span><span className="pill-text">Waiting for the required inputs</span></span>;
  const openSummary = () => { setPage('results'); setTab('options'); setSummaryShown(true); setTimeout(() => { const h = document.getElementById('summary-h'); if (h) { h.scrollIntoView({ block: 'start' }); h.setAttribute('tabindex', '-1'); h.focus(); } }, 0); };
  const openLeaderDetail = () => { if (!leader) return; setPage('results'); setTab('options'); setOpenRequest({ id: leader.id, n: Date.now() }); };
  const openDetail = (id) => { setPage('results'); setTab('options'); setOpenRequest({ id, n: Date.now() }); };
  const openSensitivity = () => { setSensOptionId(null); setTab('sensitivity'); setTimeout(() => document.getElementById('tab-sensitivity')?.focus(), 0); };
  const projectLine = [inputs.project.name, run ? COUNTRIES[run.country].name : null, inputs.load && inputs.load.itMW ? `${sig(Number(inputs.load.itMW), 3)} MW IT` : null].filter(Boolean).join(' · ');

  return (
    <FlagNotesContext.Provider value={flagNotesCtx}>
    <ResolveContext.Provider value={resolveCtx}>
    <div className="app">
      <a className="skip" href="#results" onClick={skipToResults}>Skip to results</a>
      {run ? <a className="skip" href={`#tradeoffs-chart`} onClick={skipToChart}>Skip to trade-offs chart</a> : null}
      {run && siteBeta ? <a className="skip" href="#site-plan" onClick={skipToPlan}>Skip to site plan</a> : null}
      <header className="topbar">
        <div className="brand">
          <h1>Concept energy optioneering</h1>
          <span className="sub">{projectLine || 'Data centre campus'}<span className="sub-tail"> · data centre campus energy options</span><span className="app-version" title={`Program version ${APP_VERSION_LABEL} (model engine ${ENGINE_VERSION})`}> · version {APP_VERSION_LABEL}</span></span>
        </div>
        <div className="topbar-actions">
          {pill}
          <span className="tb-break" aria-hidden="true" />
          <button type="button" className="btn-primary" id="run-now" onClick={runNow} disabled={runningCurrent} title="Runs the model with the inputs as they are. Changing an input starts no run: the results say when they are out of date.">
            <span aria-hidden="true">▶ </span>{runningCurrent ? 'Running…' : <><span className="pill-long">Run simulation</span><span className="pill-short">Run</span></>}
          </button>
          <div className="btn-group" role="group" aria-label="Study">
            <span className="bg-label" aria-hidden="true">Study</span>
            <button type="button" id="open-study" aria-label="Open study…" onClick={() => studyInput.current && studyInput.current.click()}>Open…</button>
            {canSave ? <button type="button" id="save-study" aria-label="Save study" onClick={saveStudy}>Save</button> : null}
            {run && canSave ? <button type="button" id="save-pdf" aria-label="Save PDF report" onClick={savePdf} disabled={running}>PDF report</button> : null}
          </div>
          <input ref={studyInput} id="open-study-file" type="file" accept=".json,application/json" hidden onChange={openStudy} aria-label="Study file to open" />
          <button type="button" className="chip-btn" aria-expanded={settingsOpen} aria-haspopup="dialog" onClick={() => setSettingsOpen(!settingsOpen)}><span aria-hidden="true">⚙ </span>Settings</button>
        </div>
      </header>
      {settingsOpen ? (
        <SettingsPanel inputs={inputs} update={update} siteBeta={siteBeta} setSiteBeta={setSiteBeta} tableMode={tableMode} setTableMode={setTableMode}
          onLoadT1={() => { const t = referenceT1(); setSettingsOpen(false); setInputs(t); clearRun(t, 'The T1 example is loaded.', !!compute.run); setSummaryNote(null); setReportDetails({}); }}
          onReset={() => { const d = buildDefaultInputs(); setSettingsOpen(false); setInputs(d); clearRun(d, 'The inputs are back to their defaults.', !!compute.run); setSummaryNote(null); setReportDetails({}); }}
          onClose={() => setSettingsOpen(false)} />
      ) : null}

      <nav className="ribbon" aria-label="Sections">
        <div className="ribbon-tabs" role="tablist" aria-label="Inputs and results">
          {PAGES.map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`rib-${id}`} aria-selected={page === id} aria-controls={id === 'results' ? 'results' : `ip-${id}`} tabIndex={page === id ? 0 : -1}
              className={`rib ${page === id ? 'on' : ''}${id === 'results' ? ' rib-results' : ''}`} onClick={() => setPage(id)}
              onKeyDown={(e) => {
                // ARIA tabs pattern (automatic activation): arrows wrap, Home and End go to the first and last tab.
                const i = PAGES.findIndex((t) => t[0] === page);
                let k = null;
                if (e.key === 'ArrowRight') k = (i + 1) % PAGES.length;
                else if (e.key === 'ArrowLeft') k = (i + PAGES.length - 1) % PAGES.length;
                else if (e.key === 'Home') k = 0;
                else if (e.key === 'End') k = PAGES.length - 1;
                if (k == null) return;
                e.preventDefault();
                const n = PAGES[k][0];
                setPage(n); setTimeout(() => document.getElementById(`rib-${n}`)?.focus(), 0);
              }}>
              {id === 'results' && run && outOfDate ? <span className="rib-mark" aria-hidden="true">▲ </span> : null}{label}{id === 'results' && run && outOfDate ? <span className="sr-only"> (out of date)</span> : null}
            </button>
          ))}
        </div>
      </nav>

      <div className="layout">
        <div id="inputs-panel" className="inputs-pages" hidden={page === 'results'}>
          <InputsPanel inputs={inputs} update={update} setWeights={setWeights} siteBeta={siteBeta} report={reportDetails} onReport={setReportDetails} page={page} mapEl={mapEl} coords={coords} placeName={placeName} onRun={runNow} running={runningCurrent} />
          {/* The Site tab before a run (owner, 2026-12-19; OPEN-QUESTIONS 355): the outline, the buildings, the site picture and the
              plan are on the ribbon's "Site" page. With a run they are in Results, "Site plan", with the plant laid out. */}
          {page === 'site' && siteBeta ? (
            <div className="site-on-page">
              {run
                ? <p className="note">The site layout, in plan and 3D, is in Results. <button type="button" className="chip-btn" onClick={() => showSite(siteOptionId)}>Open the site plan</button></p>
                : <SiteView run={null} fit={fit} fitPending={fitPending} inputs={inputs} update={update} optionId={null} setOptionId={setSiteOptionId} computing={compute.status === 'running'} />}
            </div>
          ) : null}
        </div>

        <main id="results" className="main" tabIndex={-1} role="tabpanel" aria-labelledby="rib-results" hidden={page !== 'results'}>
          {studyMsg ? <p className="study-msg" role="status" aria-live="polite">{studyMsg}</p> : null}
          <div className="status" role="status" aria-live="polite">
            {compute.notice ? <span className="flag-text">{compute.notice} </span> : null}
            {compute.status === 'running' ? (
              // Visual only: the run progress panel's live region announces stage changes (not every event).
              <span className="running" aria-hidden="true"><span className="spinner" /> Screening options: {compute.progress && compute.progress.current ? `${compute.progress.current.label} · ${Math.round(compute.progress.current.pct * 100)} %` : 'starting'}</span>
            ) : compute.status === 'error' ? (
              <span className="flag-text">Run failed: {compute.error}</span>
            ) : compute.status === 'done' ? (
              <span>{announce} Last run {sig(compute.ms / 1000, 2)} s on {compute.mode}.{pdfMsg ? ` ${pdfMsg}` : ''}</span>
            ) : null}
          </div>
          {/* Work package 42: the out-of-date notice. Its live region is always there, so the notice is announced when it
              appears; its button is the header's "Run simulation" again, next to the words that ask for it. */}
          <div className="stale-region" role="status" aria-live="polite">
            {outOfDate ? (
              <p className="stale-note" id="stale-note">
                <span aria-hidden="true">▲ </span><strong>Results out of date:</strong> {staleText} The results shown are the last run's, unchanged. Press Run simulation to update them.{' '}
                <button type="button" className="chip-btn stale-run" id="stale-run" onClick={runNow}><span aria-hidden="true">▶ </span>Run simulation</button>
              </p>
            ) : null}
          </div>

          {/* The run used the load that fits the site, not the one typed (OPEN-QUESTIONS 356). */}
          {run && run.inputs.site.fitted ? <p className="stale-note" id="fitted-note"><strong>Fitted IT load:</strong> these results are for {run.inputs.site.fitted.fittedMW.toLocaleString('en-GB')} MW of IT ({run.inputs.site.fitted.count} × {run.inputs.site.fitted.mwEach.toLocaleString('en-GB')} MW), not the {run.inputs.site.fitted.typedMW.toLocaleString('en-GB')} MW you typed, because that is what fits on the site outline.</p> : null}

          <details className="run-details" open={detailsOpen} onToggle={(e) => setDetailsOpen(e.currentTarget.open)}>
            <summary onClick={() => { autoOpen.current = false; }}><span className="section-title">Run details</span>{' '}<span className="rd-line">{detailsLine}</span></summary>
            <div className="rd-body">
              {notesEl}
              {run ? (
                <dl className="run-facts">
                  <div><dt>Options</dt><dd>{shown.toLocaleString('en-GB')} shown / {run.options.length.toLocaleString('en-GB')} screened / {run.generation.totalCombinations.toLocaleString('en-GB')} combinations · {dominated.toLocaleString('en-GB')} dominated</dd></div>
                  <div><dt>Power adequacy</dt><dd><span aria-hidden="true">✓ </span>{adequate.toLocaleString('en-GB')} adequate · <span aria-hidden="true">✕ </span>{(run.options.length - adequate).toLocaleString('en-GB')} not adequate. Adequate options rank first; none is hidden.</dd></div>
                  {siteBeta ? <div><dt>Site fit</dt><dd><span aria-hidden="true">✓ </span>{fitCounts.Fits.toLocaleString('en-GB')} fit · <span aria-hidden="true">▲ </span>{fitCounts['Fits with flags'].toLocaleString('en-GB')} with flags · <span aria-hidden="true">✕ </span>{fitCounts['Does not fit'].toLocaleString('en-GB')} do not fit. {penaltyOn ? 'Site-fit penalty on: deliverability includes site fit.' : 'Status only: it changes no score or rank.'} The POC and gas-main positions set the route lengths, which are shown and not costed.</dd></div> : null}
                  <div><dt>Model</dt><dd>{run.verification ? `Screening (representative days); best ${run.verification.verified} verified with the full year` : 'Full-year hourly (8760 h)'} · synthetic profiles · {COUNTRIES[run.country].name}</dd></div>
                  <div><dt>Settings</dt><dd>Sample above cap: {runSet.sampleAboveCap ? 'On' : 'Off'} · Hide dominated: {view.hideDominated ? 'On' : 'Off'} · View filters: {viewFilterCount}{runSet.gridHandling === 'exceedance' ? <> · <strong className="warn-text">Grid capacity: exceedance mode</strong></> : null}{runSet.rankCompliantFirst ? <> · <strong>Requirement-compliant options ranked first</strong></> : null}{penaltyOn ? <> · <strong>Site-fit penalty in deliverability: on</strong></> : null}</dd></div>
                  <div><dt>Weights</dt><dd>Cost {(w.cost * 100).toFixed(0)} · Carbon {(w.carbon * 100).toFixed(0)} · {realismOn(inputs) ? 'Delay' : 'TTP'} {(w.ttp * 100).toFixed(0)} · {realismOn(inputs) ? 'Buildability' : penaltyOn ? 'Deliverability (incl. site fit)' : 'Deliv.'} {(w.deliverability * 100).toFixed(0)} %</dd></div>
                  <div><dt>Unverified defaults</dt><dd>{unverifiedCount} of {recordCount} default records are <span className="tag tag-unverified">{LABEL}</span>{recordCount - unverifiedCount > 0 ? <> · {recordCount - unverifiedCount} <span className="tag tag-sourced">sourced — not independently checked</span></> : null}. The count affecting the leader needs a per-option record map (not in this slice).</dd></div>
                </dl>
              ) : null}
              {progressEl}
              {summaryEl}
            </div>
          </details>

          {run ? (
            <>
              <div className="tabs" role="tablist" aria-label="Results views">
                {TABS.map(([id, label]) => (
                  <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1}
                    className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}
                    onKeyDown={(e) => {
                      // ARIA tabs pattern (automatic activation): arrows wrap, Home and End go to the first and last tab.
                      const i = TABS.findIndex((t) => t[0] === tab);
                      let k = null;
                      if (e.key === 'ArrowRight') k = (i + 1) % TABS.length;
                      else if (e.key === 'ArrowLeft') k = (i + TABS.length - 1) % TABS.length;
                      else if (e.key === 'Home') k = 0;
                      else if (e.key === 'End') k = TABS.length - 1;
                      if (k == null) return;
                      e.preventDefault();
                      const n = TABS[k][0];
                      setTab(n); setTimeout(() => document.getElementById(`tab-${n}`)?.focus(), 0);
                    }}>{label}</button>
                ))}
              </div>
              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {/* Work package 42 (OPEN-QUESTIONS 300): Compare and Sensitivity may use out-of-date results, with the notice repeated. */}
                {outOfDate && (tab === 'compare' || tab === 'sensitivity') ? (
                  <p className="stale-note stale-repeat"><span aria-hidden="true">▲ </span><strong>Results out of date:</strong> {tab === 'compare' ? 'this comparison is of the last run\'s options' : 'the test uses the last run\'s options and inputs'}; inputs changed since{lastRunWhen ? ` (last run ${lastRunWhen})` : ''}. Press Run simulation to update.</p>
                ) : null}
                {tab === 'options' && leader ? (
                  <div className="first-row first-row-one">
                    <Verdict run={run} leader={leader} start={start} siteBeta={siteBeta} monteCarlo={latestMonteCarlo(run)} settingsNotes={rankingNotes} compact={narrow}
                      onFullSummary={openSummary} onDetail={openLeaderDetail} onSensitivity={openSensitivity} />
                  </div>
                ) : null}
                {tab === 'options' ? <NearbyPlantsBox inputs={inputs} update={update} /> : null}
                {tab === 'overview' ? <Overview run={run} start={start} onDetail={openDetail} onCompare={toggleCompare} compareIds={compareIds} onShowTab={(t) => { setTab(t); setTimeout(() => document.getElementById(`tab-${t}`)?.focus(), 0); }} />
                  : tab === 'options' ? <RankedList run={run} view={view} setView={setView} tableMode={tableMode} onTableMode={setTableMode} start={start} onShowSite={showSite} onShowDispatch={showDispatch} siteBeta={siteBeta} onCompare={toggleCompare} compareIds={compareIds} openRequest={openRequest}
                  summary={<SummaryPanel run={run} sensitivity={latestSensitivity(run) ? latestSensitivity(run).result : null} breakevens={latestBreakevens(run)} monteCarlo={latestMonteCarlo(run)} siteBeta={siteBeta} note={summaryNote} onSaveNote={setSummaryNote} onDiscardNote={() => setSummaryNote(null)}
                    onShowSensitivity={() => { setSensOptionId(null); setTab('sensitivity'); setTimeout(() => document.getElementById('tab-sensitivity')?.focus(), 0); }} open={summaryShown} onToggle={setSummaryShown} />} />
                  : tab === 'tradeoffs' ? <ParetoView run={run} view={view} setView={setView} start={start} focusChart={focusChart} onChartFocused={() => setFocusChart(false)} onShowSite={showSite} onShowDispatch={showDispatch} siteBeta={siteBeta} onCompare={toggleCompare} compareIds={compareIds} />
                    : tab === 'compare' ? <CompareView run={run} ids={compareIds} onRemove={toggleCompare} onClear={() => setCompareIds([])} start={start} siteBeta={siteBeta} />
                    : tab === 'site' && siteBeta ? <SiteView run={run} fit={fit} fitPending={fitPending} inputs={inputs} update={update} optionId={siteOptionId} setOptionId={setSiteOptionId} computing={compute.status === 'running'} focusPlan={focusPlan} onPlanFocused={() => setFocusPlan(false)} />
                      : tab === 'dispatch' ? <DispatchView run={run} optionId={dispatchOptionId} setOptionId={setDispatchOptionId} />
                        : <SensitivityView run={run} optionId={sensOptionId} setOptionId={setSensOptionId} onResult={() => setExtras((x) => x + 1)} />}
              </div>
            </>
          ) : compute.status === 'running' ? (
            <p className="empty" id="run-in-progress">Running. The options appear here when the run finishes; the last run's results were let go when this one started.</p>
          ) : compute.status === 'idle' ? (
            <div className="empty no-run" id="no-run-yet">
              <p><strong>No run yet.</strong> {noRunWhy ? `${noRunWhy} ` : ''}Go through the inputs and change any you need, then press <strong>Run simulation</strong> at the top to screen the options.</p>
              <button type="button" className="btn-primary" id="no-run-run" onClick={runNow}><span aria-hidden="true">▶ </span>Run simulation</button>
            </div>
          ) : compute.status !== 'error' ? (
            <p className="empty">Options appear here once the required inputs are set: location, site area or boundary, IT load, grid capacity now and at full connection, and the full-connection date. Site fit needs a site boundary or an area.</p>
          ) : null}
        </main>
      </div>

      <footer className="footer">
        <p>{GUARDRAIL}</p>
        <p className="sub">Not built yet: parallel coordinates, choice-impact and radar charts, the rest of the tornado drivers, scenarios, manual layout editing, 2.5D massing, map tiles and underlays, exports, a range for every numeric input in the Monte Carlo, an automatic Monte Carlo. Site layouts and noise figures are concept-stage proxies. PPA settlement counts only on PPA energy delivered over the grid connection. Profiles are synthetic and seeded; every default is indicative — unverified.</p>
      </footer>
    </div>
    </ResolveContext.Provider>
    </FlagNotesContext.Provider>
  );
}

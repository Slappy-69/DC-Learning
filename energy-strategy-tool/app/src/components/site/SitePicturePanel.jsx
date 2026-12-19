import React, { useEffect, useState } from 'react';
import { cleanSitePicture, newSitePicture, pictureOnPlan, scaleByWidth, movePicture, PICTURE_MAX_PX, PICTURE_MAX_CHARS, PICTURE_MIN_WIDTH_M, PICTURE_MAX_WIDTH_M } from '../../engine/sitepicture.js';
import { fmtLL } from './SiteEditor.jsx';

// The site picture's controls (owner, 2026-12-14; OPEN-QUESTIONS 310): upload a satellite picture (a Google Earth
// screenshot, say), set its scale (two points a known distance apart, or its width on the ground), turn it until north
// is up, move it, fade it, remove it; then draw the site outline on it. The picture is a drawing aid kept with the
// study: no run reads it.

const f0 = (n) => Math.round(n).toLocaleString('en-GB');

// The upload: read the file, shrink it so its longer side is at most PICTURE_MAX_PX, and keep it as a JPEG held in the
// study (no link: the Windows program makes no outside request).
export async function readPictureFile(file) {
  if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPEG or WebP picture.');
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('The file could not be read.')); r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('The file is not a picture this program can show.')); i.src = url; });
  const k = Math.min(1, PICTURE_MAX_PX / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(img, 0, 0, w, h);
  return { src: cv.toDataURL('image/jpeg', 0.85), w, h, name: file.name || 'site picture' };
}

// A number field that keeps what is typed and commits on Enter or when it loses focus.
function NumberInput({ id, value, onCommit, step = 1, min, max, label, unit }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => { const v = parseFloat(draft); if (Number.isFinite(v) && (min == null || v >= min) && (max == null || v <= max)) onCommit(v); else setDraft(String(value)); };
  return (
    <label className="inline" htmlFor={id}>{label}
      <input id={id} type="number" inputMode="decimal" step={step} min={min} max={max} value={draft}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      {unit}
    </label>
  );
}

export default function SitePicturePanel({ inputs, site, update, startEdit, editing, idPrefix = 'pic' }) {
  const pic = cleanSitePicture(inputs.siteImage);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setBusy(true);
    try {
      const read = await readPictureFile(file);
      const p = newSitePicture(site, read);
      // A picture that cannot be placed is said so, and any picture already there is kept (Sonnet review N-11 (b),
      // 2026-12-18: before, the picture was cleared with no message).
      if (p) update('siteImage', p);
      else setError(read.src.length > PICTURE_MAX_CHARS
        ? 'The picture is too large to keep with the study, even after it was shrunk: choose a smaller one.'
        : 'The picture could not be placed: the site has no valid boundary or area to centre it on. Check the site area or the site boundary in the inputs, then upload the picture again.');
    } catch (err) { setError(err.message || String(err)); }
    setBusy(false);
  };
  const set = (p) => update('siteImage', p);
  const drawBoundary = () => startEdit({ kind: 'boundary', shape: 'polygon', label: 'the site boundary', initial: site.boundary.llUser.map(fmtLL).join('\n') });
  const scaleTwo = () => startEdit({ kind: 'scale', shape: 'line', label: 'two points a known distance apart' });
  const dis = !!editing;
  if (!pic) {
    return (
      <section className="site-pic" aria-labelledby={`${idPrefix}-h`}>
        <h3 id={`${idPrefix}-h`}>Site picture</h3>
        <p className="small">Upload a satellite picture of the site, for example a Google Earth screenshot with north up. Set its scale, then draw the site outline on it point by point; the buildings arrange themselves inside the outline. The picture is kept with the study; no run reads it.</p>
        <div className="btn-row">
          <label className={`chip-btn file-btn${dis || busy ? ' is-disabled' : ''}`}>{busy ? 'Reading the picture…' : 'Upload a site picture'}
            <input id={`${idPrefix}-file`} type="file" accept="image/png,image/jpeg,image/webp" disabled={dis || busy} onChange={onFile} />
          </label>
          <button type="button" className="chip-btn" disabled={dis} onClick={drawBoundary}>Draw the site outline</button>
        </div>
        {error ? <p className="flag-text" role="alert">{error}</p> : null}
      </section>
    );
  }
  const on = pictureOnPlan(site, pic);
  return (
    <section className="site-pic" aria-labelledby={`${idPrefix}-h`}>
      <h3 id={`${idPrefix}-h`}>Site picture</h3>
      <p className="small" id={`${idPrefix}-state`}>{pic.name || 'Picture'}, {f0(pic.w)} × {f0(pic.h)} px: {f0(on.wM)} × {f0(on.hM)} m on the ground{pic.scaleSet
        ? ` (${(pic.mPerPx).toFixed(2)} m a pixel).`
        : <span className="pic-warn"> <span aria-hidden="true">▲ </span>— scale not set yet: the size is a guess. Set it before you draw the outline.</span>}</p>
      <div className="btn-row">
        <button type="button" className="chip-btn" disabled={dis} onClick={scaleTwo}>Set the scale: click two points</button>
        <NumberInput id={`${idPrefix}-width`} label="or width on the ground" unit="m" value={Math.round(on.wM)} min={PICTURE_MIN_WIDTH_M} max={PICTURE_MAX_WIDTH_M} step={1} onCommit={(v) => set(scaleByWidth(pic, v))} />
      </div>
      <div className="btn-row">
        <NumberInput id={`${idPrefix}-rot`} label="North turn" unit="degrees clockwise" value={Math.round(pic.rotDeg * 10) / 10} min={-180} max={180} step={1} onCommit={(v) => set({ ...pic, rotDeg: v })} />
        <label className="inline" htmlFor={`${idPrefix}-op`}>Fade
          <input id={`${idPrefix}-op`} type="range" min={0.2} max={1} step={0.05} value={pic.opacity} onChange={(e) => set({ ...pic, opacity: Number(e.target.value) })} />
        </label>
      </div>
      <div className="btn-row" role="group" aria-label="Move the picture">
        <span className="small">Move by 10 m:</span>
        <button type="button" className="chip-btn" disabled={dis} onClick={() => set(movePicture(site, pic, 0, 10))} aria-label="Move the picture 10 m north">↑ N</button>
        <button type="button" className="chip-btn" disabled={dis} onClick={() => set(movePicture(site, pic, 0, -10))} aria-label="Move the picture 10 m south">↓ S</button>
        <button type="button" className="chip-btn" disabled={dis} onClick={() => set(movePicture(site, pic, 10, 0))} aria-label="Move the picture 10 m east">→ E</button>
        <button type="button" className="chip-btn" disabled={dis} onClick={() => set(movePicture(site, pic, -10, 0))} aria-label="Move the picture 10 m west">← W</button>
      </div>
      <div className="btn-row">
        <button type="button" className="chip-btn" disabled={dis} onClick={drawBoundary}>Draw the site outline on the picture</button>
        <label className={`chip-btn file-btn${dis || busy ? ' is-disabled' : ''}`}>{busy ? 'Reading the picture…' : 'Use another picture'}
          <input id={`${idPrefix}-file`} type="file" accept="image/png,image/jpeg,image/webp" disabled={dis || busy} onChange={onFile} />
        </label>
        <button type="button" className="chip-btn" disabled={dis} onClick={() => update('siteImage', null)}>Remove the picture</button>
      </div>
      {error ? <p className="flag-text" role="alert">{error}</p> : null}
    </section>
  );
}

// What the site plan draws for the picture (SitePlan's `picture`), or null.
export function pictureForPlan(inputs, site) {
  const pic = cleanSitePicture(inputs.siteImage);
  if (!pic || !site) return null;
  const on = pictureOnPlan(site, pic);
  return { src: pic.src, centre: on.centre, wM: on.wM, hM: on.hM, rotDeg: pic.rotDeg, opacity: pic.opacity, corners: on.corners };
}

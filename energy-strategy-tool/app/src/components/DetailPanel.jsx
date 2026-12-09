import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Visual rework, work package 38 item 6: on the Options tab the option detail opens as a panel over the results column,
// as wide as that column (the whole width below 1,280 px), instead of inside the table about 2,000 px below the card that
// was clicked. It holds keyboard focus while open (Tab and Shift+Tab go round inside it; the rest of the page is inert)
// and gives it back on close (Close, Escape or a click beside it) to the button that opened it.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

// side="right" (work package 40, the settings panel): a panel at the right edge, up to 460 px wide.
export default function DetailPanel({ label, onClose, fallbackFocus = null, side = 'results', children }) {
  const ref = useRef(null);
  const opener = useRef(null);
  if (opener.current === null) opener.current = (typeof document !== 'undefined' && document.activeElement) || false;
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const place = () => {
      if (side === 'right') { const w = Math.min(460, window.innerWidth); setBox({ left: window.innerWidth - w, width: w }); return; }
      const m = document.getElementById('results');
      const wide = window.innerWidth >= 1280 && m;
      const r = wide ? m.getBoundingClientRect() : null;
      setBox(r ? { left: Math.round(r.left), width: Math.round(r.width) } : { left: 0, width: window.innerWidth });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);
  useEffect(() => {
    const root = document.getElementById('root');
    if (root) root.setAttribute('inert', '');
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    const panel = ref.current;
    const h = panel && (panel.querySelector('[data-autofocus]') || panel.querySelector('h3'));
    if (h) h.focus(); else if (panel) panel.focus();
    return () => {
      if (root) root.removeAttribute('inert');
      html.style.overflow = before;
      const o = opener.current;
      const back = o && o.isConnected && o !== document.body ? o : fallbackFocus ? fallbackFocus() : null;
      if (back && back.focus) back.focus();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      // A drop-down or editor inside the panel closes first; otherwise Escape closes the panel.
      if (e.defaultPrevented) return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const els = [...ref.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (!els.length) return;
    const first = els[0], last = els[els.length - 1];
    const at = document.activeElement;
    if (e.shiftKey) { if (at === first || !els.includes(at)) { e.preventDefault(); last.focus(); } } else if (at === last || !ref.current.contains(at)) { e.preventDefault(); first.focus(); }
  };
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="od-layer">
      <div className="od-backdrop" aria-hidden="true" onMouseDown={onClose} />
      <div ref={ref} className={`od-panel${side === 'right' ? ' od-panel-right' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={onKeyDown}
        style={box ? { left: `${box.left}px`, width: `${box.width}px` } : undefined}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

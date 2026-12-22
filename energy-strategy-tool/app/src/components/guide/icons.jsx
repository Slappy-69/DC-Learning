import React from 'react';

// Line icons for the pictures at the top of each input page (owner, 2026-12-22): drawn here, 24 × 24, in the colour of
// the text round them. Decoration only: the words beside an icon always say the same thing.
const P = {
  pin: <><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  building: <><path d="M3 20V9l9-3.5L21 9v11z" /><path d="M7 12.5h10M7 16h10" /><path d="M7 20v-1.5M12 20v-1.5M17 20v-1.5" /></>,
  grid: <><path d="M9 21 11 3h2l2 18M7 21h10M5 8h14M6.5 12.5h11M10 12.5l4.5 8.5M14 12.5 9.5 21M5 8v2M19 8v2" /></>,
  mix: <><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="12" r="2.5" /><path d="M8.5 6.5 15.5 11M8.5 17.5 15.5 13" /></>,
  rank: <><path d="M4 20h16" /><path d="M5 20v-7h4v7M10 20V5h4v15M15 20v-10h4v10" /></>,
  engine: <><rect x="4" y="9" width="14" height="8" rx="1" /><path d="M7 9V6M11 9V6M15 9V6M18 12h3v4h-3M6 17v2M16 17v2" /></>,
  turbine: <><path d="M3 9v6l10 3V6zM13 8h5l3 2v4l-3 2h-5" /><path d="M6.5 10v4M10 9v6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" /></>,
  battery: <><rect x="3" y="7" width="16" height="10" rx="1.5" /><path d="M19 10h2v4h-2M7 10v4M10.5 10v4M14 10v4" /></>,
  wind: <><path d="M12 12v9M9.5 21h5" /><circle cx="12" cy="10" r="1.5" /><path d="M12 8.5V3M13.3 10.8l4.7 2.7M10.7 10.8 6 13.5" /></>,
  flame: <path d="M12 21c-3.6 0-6-2.3-6-5.5 0-4 3.5-5.5 4-11.5 3 2 4 4.5 4 6.5 1-.5 1.5-1.5 1.5-2.5 1.6 1.8 2.5 4.5 2.5 7 0 3.7-2.4 6-6 6z" />,
  truck: <><path d="M2.5 7h11v9h-11zM13.5 10h4l3.5 3v3h-7.5" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  drop: <path d="M12 3.5c3.5 4.5 5.5 7.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-3 2-6 5.5-10.5z" />,
  cell: <><rect x="4" y="5" width="16" height="14" rx="1.5" /><path d="M9.5 5v14M14.5 5v14M6 12h1.5M16.5 12H18" /></>,
  atom: <><circle cx="12" cy="12" r="1.5" /><ellipse cx="12" cy="12" rx="9" ry="3.6" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" /></>,
  h2: <><circle cx="8" cy="12" r="4.5" /><circle cx="16" cy="12" r="4.5" /></>,
  heat: <path d="M7 20c-2-3 2-5 0-8s2-5 0-8M12 20c-2-3 2-5 0-8s2-5 0-8M17 20c-2-3 2-5 0-8s2-5 0-8" />,
  flex: <><path d="M3 15c3 0 3-7 6-7s3 7 6 7 3-4 6-4" /><path d="M3 20h18" /></>,
  cool: <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />,
  bolt: <path d="M13 3 5.5 13.5H11L10 21l8-11h-5.5z" />,
  contract: <><path d="M6 3h9l4 4v14H6zM15 3v4h4" /><path d="M9 11h7M9 14.5h7M9 18h4" /></>,
  tools: <path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.5zM14.5 6.5 17 4a4 4 0 0 1 3 3l-2.5 2.5" />,
  crane: <path d="M6 21V4h2v17M4 21h6M4 7h16M8 4l12 3M17 7v5M15.5 12h3v3h-3z" />,
  cloud: <path d="M7 18.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1 4.5 4.5 0 0 1-.1 9z" />,
  price: <><circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5A4.5 4.5 0 1 0 15.5 15.5M7 11h6M7 13.5h6" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
};
export function Icon({ name, size = 24, className = '' }) {
  return <svg className={`gi ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{P[name] || null}</svg>;
}
export const TECH_ICON = { grid: 'grid', gensets: 'drop', gasEngines: 'engine', gasEnginesHs: 'engine', solar: 'sun', battery: 'battery', gasTurbines: 'turbine', gasTurbinesCc: 'turbine', dieselPrime: 'drop', rented: 'truck', rentedHvo: 'truck', chp: 'heat', wind: 'wind', fuelCells: 'cell', hydrogen: 'h2', smr: 'atom', heatReuse: 'heat', flexibility: 'flex' };
export const CLASS_ICON = { gasRecipHs: 'engine', gasRecip: 'engine', gasTurbine: 'turbine', gasTurbineCc: 'turbine', chp: 'heat', fuelCell: 'cell', dieselPrime: 'drop', rented: 'truck', rentedHvo: 'truck', backupHvo: 'drop', backupDiesel: 'drop', backupGas: 'flame', bess: 'battery', smr: 'atom', hydrogen: 'h2' };

// What to say about the drawn site (siteScene.js), once it is drawn: what was drawn against what the option asks for (rows),
// what to know about it (notes), and the views of the picture. s is drawSite's own record of what it drew.

import { TECH } from '../../engine/defaults.js';
import { ARRANGEMENTS } from './sceneData.js';
import { f0, f1, plural } from './sceneKit.js';
import { evenly, STRIP_M } from './scenePlant.js';
import { hullOf, rectOf } from './siteGeometry.js';
import { pondWaterM2 } from './siteLandscape.js';

// ---- What was drawn, against the option --------------------------------------------------------------------------------

export function sceneRows(s) {
  const { each, model, pl, sz, nInputs, beside, where } = s, { list } = where, rows = [], P = model.P;
  const ofKind = (key) => list.filter((c) => c.key === key);
  const runHa = (key) => ofKind(key).reduce((t, c) => t + (c.runM2 || 0), 0) / 1e4;
  const drawnUnits = (key) => ofKind(key).filter((c) => !c.off).reduce((t, c) => t + (c.units || 1), 0);
  const drawnHa = (key) => ofKind(key).reduce((t, c) => t + c.shape.w * c.shape.h, 0) / 1e4;
  rows.push({
    what: 'Buildings',
    drawn: `${model.campus.buildings} × ${f1(model.campus.mwEach)} MW IT${each && pl.unplaced ? `, ${f0(pl.placed)} on the site` : ''}`,
    option: `${f0(model.main.campusMW)} MW IT`,
    basis: each ? `The building design; each placed on its own, ${f0(pl.gapM)} m apart` : 'The building design',
    ok: !each || !pl.unplaced,
  });
  if (sz) {
    const bk = sz.backup;
    if (bk && bk.tech) {
      rows.push({
        what: TECH[bk.tech].name, drawn: plural(s.setsDrawn, 'set'), option: `${plural(s.setsWant, 'set')} of ${f1(bk.unitMW)} MW`,
        basis: `The building design's yard, ${f1(P.pitch)} m apart`, ok: s.setsDrawn === s.setsWant,
      });
    }
    for (const [key, plant, role] of [['prime', sz.prime, 'Top-up plant'], ['bridge', sz.bridge, 'Bridging plant']]) {
      if (!plant || !(plant.units > 0)) continue;
      const what = `${role}: ${TECH[plant.tech].name}`, asked = `${plural(plant.units, 'unit')} of ${f1(plant.unitMW)} MW`;
      const byHalls = beside.filter((c) => c.key === key), yards = ofKind(key);
      if (byHalls.length) {
        const got = byHalls.reduce((t, c) => t + c.units, 0), buildings = new Set(byHalls.map((c) => c.building));
        rows.push({
          what, drawn: `${plural(got, 'unit')} beside the halls of ${plural(buildings.size, 'building')}`, option: asked,
          basis: `${ARRANGEMENTS[byHalls[0].arr].title}; the strip of ${STRIP_M} m is a judgement`, arr: byHalls[0].arr,
          ok: got === plant.units,
        });
      } else if (yards.length) {
        rows.push({
          what,
          drawn: `${plural(drawnUnits(key), 'unit')} in ${plural(yards.filter((c) => !c.off).length, 'yard')}, ${f1(drawnHa(key))} ha`,
          option: `${asked}; the tool's own figure is ${f1(runHa(key))} ha`,
          basis: ARRANGEMENTS[yards[0].shape.arr].title, arr: yards[0].shape.arr, ok: drawnUnits(key) === plant.units,
        });
      }
    }
    const batteries = ofKind('bess');
    if (batteries.length) {
      rows.push({
        what: 'Battery storage', drawn: `${plural(drawnUnits('bess'), 'container')}, ${f1(drawnHa('bess'))} ha`,
        option: `${f0(((sz.storage && sz.storage.mwh) || 0) + ((sz.backup && sz.backup.bessMWh) || 0))} MWh`,
        basis: ARRANGEMENTS.bessYard.title, arr: 'bessYard', ok: !batteries.some((c) => c.off),
      });
    }
    const grid = list.find((c) => c.key === 'gridSub');
    if (grid) {
      rows.push({
        what: grid.title, drawn: grid.off ? 'no room on the site' : `${f0(grid.shape.w)} × ${f0(grid.shape.h)} m`,
        option: `${f0(nInputs.grid.fullMW)} MW`, basis: ARRANGEMENTS[grid.shape.arr].title, arr: grid.shape.arr, ok: !grid.off,
      });
    }
    const fuel = list.find((c) => c.key === 'fuel');
    if (fuel) {
      rows.push({
        what: fuel.title,
        drawn: fuel.off
          ? 'no room on the site'
          : `${plural(fuel.shape.tanks, 'tank')} in ${plural(fuel.shape.bunds, 'bund')}, ${f1((fuel.shape.w * fuel.shape.h) / 1e4)} ha`,
        option: `${f0(sz.backup.fuelM3)} m³; the tool's own figure is ${f1(fuel.runM2 / 1e4)} ha`,
        basis: ARRANGEMENTS.tankFarm.title, arr: 'tankFarm', ok: !fuel.off,
      });
    }
  }
  rows.push({
    what: 'Drainage ponds',
    drawn: `${f1(where.pondM2 / 1e4)} ha of land, ${f1(where.pondRects.reduce((t, r) => t + pondWaterM2(r), 0) / 1e4)} ha of it water`,
    option: `${f1(where.pondWant / 1e4)} ha held by the building design`, basis: `${f1(P.suds)} % of the site needed`,
    ok: each ? where.pondsDone : where.pondM2 >= where.pondWant * 0.9,
  });
  return rows;
}

// ---- What to know about it ----------------------------------------------------------------------------------------------

export function sceneNotes(s) {
  const { each, site, model, option, sz, pl, beside, why, where } = s, { list, none } = where, notes = [];
  const n = model.campus.buildings, building = model.block.building, cooling = model.block.heatRejection;
  const note = (text) => notes.push({ level: 'note', text }), flag = (text) => notes.push({ level: 'flag', text });
  if (each) layoutNotes(s, note, flag);
  else if (!pl.fits) flag(`The fenced campus does not fit inside the buildable area: about ${f1(pl.outsideHa)} ha of it lies outside. Every building is still drawn.`);
  if (none.length) {
    const what = none.length === 1
      ? none[0].title.toLowerCase()
      : `${none.length} compounds (${[...new Set(none.map((c) => c.title.toLowerCase()))].join(', ')})`;
    flag(`No room on the site for ${what}: drawn beside it, with a red edge.`);
  }
  if (beside.length) note(enginesBesideText(s));
  if (why) note(`The engines are drawn in yards, not beside the halls they serve: ${why}.`);
  if (s.noTanks) note('The yards and the parking have no clear space for the sprinkler tanks, pump house and tanker stand, so they are not drawn.');
  if (s.over) {
    flag(`The option has more standby sets than the building design's yards hold at ${s.over === n ? 'every building' : plural(s.over, 'building')}. `
      + 'The sets are all drawn, in a deeper yard that runs into the gap between the buildings.');
  }
  const coolers = option && option.v ? option.v.C9 : null; // where the run puts the coolers
  if (sz && (coolers === 'split' || coolers === 'ground') && cooling.onGround === 0) {
    const ha = (sz.area && sz.area.parts ? sz.area.parts.heatRejection : 0) / 1e4;
    note(`The run puts ${coolers === 'split' ? 'half' : 'all'} of this option's coolers on the ground (${f1(ha)} ha). `
      + `The building design finds room for all of them on the roofs (${f0(cooling.onRoof)} of ${f0(cooling.roofCapacity)} places each), so they are drawn there.`);
  }
  const solar = sz ? [[sz.solarRoofMWp, 'on the roofs'], [sz.solarGroundMWp, 'on the ground']].filter(([mw]) => mw > 0) : [];
  if (solar.length) {
    note(`The option also counts ${solar.map(([mw, place]) => `${f1(mw)} MWp of solar ${place}`).join(' and ')}. This view does not draw it.`);
  }
  if (building.lengthM > 300) {
    const halls = model.block.halls.across === 2 ? ', with two data halls across' : '';
    note(`Each building holds ${f1(model.block.itMW)} MW of IT and is ${f0(building.lengthM)} × ${f0(building.depthM)} m${halls}. `
      + 'The real buildings measured are about 180 to 290 m long; a 482 MW campus at Nierstein, Germany, uses nine buildings of about 54 MW, each 200 × 62 m.');
  }
  if (list.some((c) => c.sharesWith)) {
    note('The rented plant stands on land that engine yards take later, so it needs no land of its own. Move the month slider to see it.');
  }
  const noGrid = site.points.poc.isDefault, noGas = !site.points.gasMain;
  if (noGrid || noGas) {
    const said = [];
    if (noGrid) said.push('The grid connection is at its default place');
    if (noGas) said.push(`${noGrid ? 'no' : 'No'} gas main has been placed, so the gas reception sits by the substation`);
    note(`${said.join(', and ')}. Place them under "Site details".`);
  }
  return notes;
}

// How the buildings were placed, each on its own (OPEN-QUESTIONS 325), and what found no room.
function layoutNotes({ model, pl, plan, tidy }, note, flag) {
  const n = model.campus.buildings, gap = `at least ${f0(pl.gapM)} m from the next (the building design's gap between blocks, a judgement)`;
  if (tidy) {
    const where = n > 2 ? 'in parallel rows along an avenue, with its offices and parking facing it' : 'along the road in from the entrance';
    note(`The campus is laid out as a plan: each building is placed on its own plot, ${where}${plan ? ' and the strips of engines beside it' : ''}, ${gap}. `
      + 'The campus substation stands as near the grid connection as the rows allow. '
      + 'Service streets run between the yards, and a perimeter road and a fence follow the site boundary. '
      + 'The spacing of the avenue, the streets and the entrance is a judgement.'
      + (tidy.moved > 5 ? ` No entrance has been placed, so it is drawn at the end of the avenue, ${f0(tidy.moved)} m along the side from its default place.` : ''));
  } else {
    note('Each building is placed on its own inside the site\'s buildable area, its plot (the building, the road round it, its yards and its parking end'
      + `${plan ? ', and the strips of engines beside it' : ''}) ${gap}. `
      + 'The campus substation goes first, nearest the grid connection, and the buildings take the free places nearest it. '
      + 'Each plot is along or across the site\'s long side. '
      + 'A main loop road from the entrance and link roads off it join every building and compound; the fence runs along the site boundary.');
  }
  if (pl.unplaced) {
    const who = pl.unplaced === n ? 'No building finds room' : `${f0(pl.unplaced)} of the ${n} buildings ${pl.unplaced === 1 ? 'finds' : 'find'} no room`;
    flag(`${who} on the site with ${f0(pl.gapM)} m between the plots: drawn beside it, on red ground.`);
  }
  if (!pl.substationPlaced) flag('The campus substation finds no room on the site: drawn beside it.');
  if (pl.soft.length) flag(`${pl.soft.length === 1 ? `Building ${pl.soft[0]} stands` : `Buildings ${pl.soft.join(', ')} stand`} partly on a soft exclusion.`);
  if (pl.tall.length) flag(`${pl.tall.length === 1 ? `Building ${pl.tall[0]} is` : `Buildings ${pl.tall.join(', ')} are`} above a height limit.`);
}

function enginesBesideText({ model, option, plan, beside, where }) {
  const own = beside.filter((c) => c.arr === 'engineYard'), bays = model.block.halls.perRow * plan.sides.length;
  const distinct = (list) => [...new Set(list)].sort((a, b) => a - b);
  const range = (a) => (a.length > 1 ? `${a[0]} ${a.length === 2 && a[1] === a[0] + 1 ? 'or' : 'to'} ${a[a.length - 1]}` : `${a[0]}`);
  const perBuilding = distinct(plan.own.map((q) => q.length)), perHall = distinct(plan.own.flatMap((q) => evenly(q.length, bays)));
  const roofM = model.block.building.heightM;
  const stackM = Math.min(...where.all.filter((c) => c.shape.arr === 'engineYard').map((c) => c.shape.stackM));
  return `The ${f0(own.reduce((t, c) => t + c.units, 0))} engines stand beside the halls they serve, shared evenly: `
    + `${range(perBuilding)} at each building, in groups of ${range(perHall)} centred on the halls.`
    + (plan.rented ? ' The rented engines stand on the same strips first, at the buildings already running.' : '')
    + (option.own ? '' : ' The run treats them as one plant.')
    + ' Engines this close to the halls need their own noise, exhaust and gas-safety checks, which this view does not make.'
    + (stackM < roofM ? ` Their stacks are drawn ${f0(stackM)} m high, below the ${f0(roofM)} m roof with its coolers, so taller stacks may be needed.` : '');
}

// ---- The views of the picture: el and az are the height and the bearing looked from, in degrees -------------------------

// whole: everything drawn, on the site and beside it; first: the building looked at, { no, fr } (drawBuildings' list).
export function sceneViews({ model, plan, beside, where: { placed } }, whole, first) {
  const views = [{ key: 'all', label: 'Whole site', rect: whole, el: 33, az: -28 }, { key: 'above', label: 'From above', rect: whole, el: 89, az: 0 }];
  const { lengthM, depthM, supportStripM } = model.block.building;
  // In the building's own frame: (0, 0) at its centre, x along it from its office end (west).
  const west = -lengthM / 2, east = lengthM / 2, south = -depthM / 2, north = depthM / 2;
  // A view of the building between two corners, looked at from the way of a point in its frame.
  const ofBuilding = (key, label, a, b, el, from) => {
    const pt = first.fr.pt, o = pt([0, 0]), f = pt(from);
    views.push({ key, label, rect: rectOf(pt(a), pt(b)), el, az: (Math.atan2(o[0] - f[0], o[1] - f[1]) * 180) / Math.PI });
  };
  // One building: its office end and the first halls, seen from the generator yard's side.
  if (first) ofBuilding('building', 'One building', [west - 45, south - 8], [Math.min(east, west + 150), north + 34], 24, [-0.75, 1]);
  const yards = placed.filter((c) => c.key === 'prime');
  if (yards.length) {
    views.push({
      key: 'plant', label: /^engine/.test(yards[0].shape.arr) ? 'Engine yards' : 'Power plant',
      rect: hullOf(yards.slice(0, 4).map((c) => c.rect)), el: 27, az: -35,
    });
  }
  // Engines beside the halls: three groups at the first building, seen from outside the strip.
  if (beside.length && first) {
    ofBuilding(
      'plant', 'Engines', [west + supportStripM * 0.6, north - 6],
      [Math.min(east, west + supportStripM + 110), north + model.block.block.road.ringM + plan.yardM[1] + STRIP_M + 4], 30, [-0.5, 1]
    );
  }
  const grid = placed.find((c) => c.key === 'gridSub'), fuel = placed.find((c) => c.key === 'fuel'), rented = placed.find((c) => c.to != null);
  if (grid) views.push({ key: 'sub', label: 'Grid substation', rect: grid.rect, el: 24, az: -38 });
  if (fuel) views.push({ key: 'fuel', label: 'Fuel store', rect: fuel.rect, el: 26, az: -32 });
  if (rented) views.push({ key: 'temp', label: /^rented/.test(String(rented.tech)) ? 'Rented plant' : 'Bridging plant', rect: rented.rect, el: 27, az: -35, month: rented.from });
  const hired = rented ? [] : beside.filter((c) => c.arr === 'rentedYard');
  if (hired.length) {
    views.push({
      key: 'temp', label: 'Rented plant', rect: hullOf(hired.filter((c) => c.building === hired[0].building).map((c) => c.rect)),
      el: 40, az: -35, month: hired[0].from,
    });
  }
  return views;
}

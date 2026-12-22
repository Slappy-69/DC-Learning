// What the drawn site is made from: how each kind of plant is arranged and where that comes from, the layers and the
// surface colours. Part of siteScene.js, which says what is drawn and gives these on.

// ---- Where each arrangement comes from ---------------------------------------------------------------------------
// basis: 'measured' (Claude measured the drawing), 'stated' (the document says it), 'judgement' (no drawing found).
export const ARRANGEMENTS = Object.freeze({
  engineStrip: {
    title: 'Engines beside the halls', basis: 'judgement',
    text: 'A strip 28 m deep outside the standby yard, with a group centred on each hall. No drawing opened so far shows engines at every hall. The containers and the space between them are those measured for the yards, below.',
    doc: '',
  },
  engineYard: {
    title: 'Gas engines in containers', basis: 'measured',
    text: 'Microsoft, Grange Castle, Dublin: 22 engines of about 3.3 MW in a yard of about 70 × 114 m; two rows of units either side of an aisle, 7.1 m apart, switch rooms down one side, a transformer for each pair.',
    doc: 'Irish EPA licence P1187-01, inspector’s report, 29 May 2023, appendix 1',
  },
  rentedYard: {
    title: 'Rented engines in containers', basis: 'measured',
    text: 'Hindlow, Buxton: units 15.3 × 3.4 m, 6.0 m apart on average, silencers on the ground between pairs, a transformer for each pair.',
    doc: 'Drawing G000182-1007-J-PPC3, 1:250',
  },
  engineHall: {
    title: 'Gas engines in a hall', basis: 'measured',
    text: 'Thurrock Flexible Generation: halls 24.5 m wide, engines 7.0 m apart, stacks in fours, radiators beside the hall; roof ridge 11.15 m.',
    doc: 'EN010092, document A2.6, sheet 2, and A2.8',
  },
  turbineYard: {
    title: 'Gas turbines', basis: 'measured',
    text: 'Shannonbridge temporary plant: eight 33 MW units about 30 m apart, one stack each.',
    doc: 'Licence LA010682, operational report, figure 3.2 (to about 15 %)',
  },
  fuelCellYard: {
    title: 'Fuel cells', basis: 'measured',
    text: 'Colchester, Connecticut: 4.99 MW in a compound 31.8 × 35.7 m, eight double rows with the electrical pads between.',
    doc: 'Connecticut Siting Council, petition 1533',
  },
  bessYard: {
    title: 'Battery containers', basis: 'measured',
    text: 'Old Wood Energy Park: containers 6.06 × 2.5 m at 9.0 m centres, rows 5.4 m apart, tracks 4.5 m. The yards stand 30 m from the buildings: the UK fire chiefs\' figure before mitigation (NFCC, December 2025), used everywhere for now (the owner, 2026-12-19, OPEN-QUESTIONS 322 (b)).',
    doc: 'Drawing WLL02A-EXG-04-00-D-K003 P07 (Rushcliffe planning appeal, document CD-86)',
  },
  tankFarm: {
    title: 'Fuel tanks', basis: 'stated',
    text: 'Shannonbridge: 2,060 m³ tanks, 13.5 m across and 14.4 m high, three to a concrete bund; Profile Park: tanks 15.2 m apart (1.45 times the diameter).',
    doc: 'Licence LA010682; drawing 11069-3002 Rev C',
  },
  gasCompound: {
    title: 'Gas reception', basis: 'measured',
    text: 'Profile Park, Dublin: gas network compound about 28 × 38 m. Microsoft, Grange Castle: about 29 × 34 m.',
    doc: 'Drawing 11069-3002 Rev C; licence P1187-01',
  },
  substationAis: {
    title: 'Open-air substation', basis: 'measured',
    text: 'Thurrock, 275 kV: transformers in bunds of 18.5 × 14.4 m, 29 m apart; bays 14 m apart. Open gaps between the transformers, no fire walls (the owner, 2026-12-19): at least 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement). Bay spacing at 400 kV and the number of transformers: judgement.',
    doc: 'EN010092, document A2.6, sheet 2',
  },
  substationGis: {
    title: 'Indoor (gas-insulated) substation', basis: 'measured',
    text: 'Amazon, Drogheda, 110 kV: switchgear building 19 × 55 m, medium-voltage building 16 × 54 m. Drogheda has fire walls between transformers 12.7 m apart; the tool draws open gaps instead (the owner, 2026-12-19): 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement).',
    doc: 'epawebapp.epa.ie, 090151b2808c8938, p. 47',
  },
  plain: {
    title: 'Plain block', basis: 'judgement',
    text: 'No drawing found yet for this kind of plant, so only its land and height are shown.', doc: '',
  },
});

export const LAYERS_3D = Object.freeze([
  ['buildings', 'Buildings'], ['roof', 'Roof coolers'], ['standby', 'Standby sets'], ['plant', 'Power plant'],
  ['grid', 'Substations'], ['fuel', 'Gas and fuel'], ['roads', 'Roads, parking and fences'], ['land', 'Ponds and trees'], ['labels', 'Labels'],
]);

// Surface colours (the 3D view's own; one name per material).
export const MAT = Object.freeze({
  grass: 0xa9b98c, campus: 0xb9c3a3, concrete: 0xafaea8, gravel: 0xaaa9a1, asphalt: 0x6f7377, paving: 0x8b8f92, line: 0xf2f2ee, pad: 0xb7a98d,
  clad: 0xc8caca, clad2: 0xb8bcbe, cladMid: 0xa8b0b3, cladAnth: 0x687278, cladDark: 0x9aa3aa, plinth: 0x7d858b, glass: 0x566067, louvre: 0x66717a, door: 0x7b868d, roofing: 0xafb2b3,
  screen: 0x8d969b, walk: 0x949999, pipe: 0xc0c4c5, sedum: 0x93a578, kerb: 0xbab8b1, bollard: 0xd8b545, bayBlue: 0x5c85ae, bayGreen: 0x86ac8d,
  cooler: 0xd4d5d5, fan: 0x3d464d,
  genset: 0xaaafab, tank: 0x4a5157, steel: 0x9ba2a7, silencer: 0xa9adb0, flue: 0xa3abb0,
  engine: 0xbdbfb9, engine2: 0xafb2ae, rented: 0xc4a274, turbine: 0xc6c8c9, hall: 0x9da7ae, fuelCell: 0xcacccd, battery: 0xd1d2d2,
  trafo: 0x6d7c75, wall: 0xa7a39a, insulator: 0x8a4f38, gis: 0xb4babe, gasPipe: 0xe2b93b, fuelTank: 0xd2d3d1, bund: 0x9d9a90,
  fence: 0x3b444a, water: 0x5f8ea8, bank: 0x94a577, tree: 0x5f7d4c, tree2: 0x718f58, trunk: 0x6b5a45, flag: 0xc2362b, gate: 0x2f6f9f, plain: 0xc5bda8, tower: 0xf2f4f5,
});
export const CAR_MAT = Object.freeze({ car1: 0xe4e6e7, car2: 0x3a4046, car3: 0x8a949c, car4: 0x3f5f86 });

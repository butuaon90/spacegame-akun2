// Dustfall Rover: one parametric engine, twenty configs. Every number that changes how the
// game plays, looks or lays out lives here. A variant is a data object, never a second codebase:
// terrain seed, mechanic emphasis, palette, HUD density and cover staging all come from it.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const WORLD_WIDTH = 7200;

// The default variant (index into VARIANTS below) is the game a plain load plays. The duel
// winner is written into this slot at the end of the build.
export const DEFAULT_VARIANT = 0;

export const PALETTES = {
  ember: {
    skyTop: '#2b1a2e', skyBottom: '#c96f3a', sun: '#ffd9a0',
    mesaFar: '#7a4a3a', mesaNear: '#5a3328', groundTop: '#a85f38',
    groundFill: '#6e3b22', strata1: '#8a4c2c', strata2: '#54301d',
    rock: '#3c2318', dust: '#d9a06a', roverBody: '#e8e3d5', roverDark: '#4a4a48',
    roverAccent: '#e8a13c', glass: '#9fd8e8', panel: '#1d1410', panelEdge: '#e8a13c',
    text: '#fdf6ec', muted: '#d8b48f', beacon: '#7de8a8', beaconGlow: '#7de8a8',
    stormHaze: '#b98a5a', good: '#7de8a8', warn: '#ffcf5c', bad: '#ff6b57',
  },
  dawn: {
    skyTop: '#8fa8c8', skyBottom: '#f2d3a8', sun: '#fff3d0',
    mesaFar: '#b08a78', mesaNear: '#8a6248', groundTop: '#c08a5c',
    groundFill: '#8a5c38', strata1: '#a87048', strata2: '#6e4526',
    rock: '#54331d', dust: '#ecd9b8', roverBody: '#f2ede0', roverDark: '#3a3a38',
    roverAccent: '#3f8fb8', glass: '#bfe8f2', panel: '#241a12', panelEdge: '#3f8fb8',
    text: '#fffaf0', muted: '#e0c8a8', beacon: '#5ce8c8', beaconGlow: '#5ce8c8',
    stormHaze: '#c8b090', good: '#5ce8c8', warn: '#ffcf5c', bad: '#ff6b57',
  },
  dusk: {
    skyTop: '#1c1230', skyBottom: '#8a4a6e', sun: '#ffb08a',
    mesaFar: '#5c3a58', mesaNear: '#452a44', groundTop: '#7e4a3e',
    groundFill: '#4e2c28', strata1: '#68402e', strata2: '#3c201e',
    rock: '#2c1816', dust: '#c89890', roverBody: '#ddd5c8', roverDark: '#33302e',
    roverAccent: '#c85c78', glass: '#a8d8e8', panel: '#180f1c', panelEdge: '#c85c78',
    text: '#f8eef0', muted: '#c8a0a8', beacon: '#8af0c8', beaconGlow: '#8af0c8',
    stormHaze: '#9a6a72', good: '#8af0c8', warn: '#ffcf5c', bad: '#ff6b57',
  },
  noon: {
    skyTop: '#7ec8e8', skyBottom: '#f8e0b0', sun: '#fff8e0',
    mesaFar: '#c89a6a', mesaNear: '#a87848', groundTop: '#d89a58',
    groundFill: '#a86838', strata1: '#c08048', strata2: '#7e5028',
    rock: '#5c3a1e', dust: '#f0d8a8', roverBody: '#ffffff', roverDark: '#3a3a38',
    roverAccent: '#d85828', glass: '#78c8e8', panel: '#2a1e12', panelEdge: '#d85828',
    text: '#fffaf0', muted: '#e8d0a8', beacon: '#28d898', beaconGlow: '#28d898',
    stormHaze: '#d8b888', good: '#28d898', warn: '#ffb83c', bad: '#e83c28',
  },
  umber: {
    skyTop: '#241410', skyBottom: '#8a4a28', sun: '#e8b878',
    mesaFar: '#4e2c1e', mesaNear: '#3c2116', groundTop: '#7e4a28',
    groundFill: '#4e2c18', strata1: '#68402a', strata2: '#38200f',
    rock: '#241408', dust: '#b88858', roverBody: '#cfc4ae', roverDark: '#28241e',
    roverAccent: '#e88838', glass: '#88b8c8', panel: '#140c08', panelEdge: '#e88838',
    text: '#f8efe2', muted: '#c8a878', beacon: '#a8e878', beaconGlow: '#a8e878',
    stormHaze: '#8a6242', good: '#a8e878', warn: '#ffcf5c', bad: '#ff6b57',
  },
  teal: {
    skyTop: '#143038', skyBottom: '#c88a58', sun: '#ffe8b8',
    mesaFar: '#5a6a60', mesaNear: '#46564c', groundTop: '#9a6844',
    groundFill: '#64402e', strata1: '#7e5438', strata2: '#48301f',
    rock: '#33200f', dust: '#c8a878', roverBody: '#e8e0cc', roverDark: '#2c3430',
    roverAccent: '#38b8a8', glass: '#a8e8e0', panel: '#101c1a', panelEdge: '#38b8a8',
    text: '#f2f8f2', muted: '#b8c8a8', beacon: '#f0e878', beaconGlow: '#f0e878',
    stormHaze: '#a8886a', good: '#f0e878', warn: '#ffcf5c', bad: '#ff6b57',
  },
  gold: {
    skyTop: '#3a2a10', skyBottom: '#e8b858', sun: '#fff0b8',
    mesaFar: '#8a6a34', mesaNear: '#684e24', groundTop: '#b8823c',
    groundFill: '#7a5424', strata1: '#96682e', strata2: '#543a16',
    rock: '#3a2810', dust: '#e8c888', roverBody: '#f8f0dc', roverDark: '#3a3428',
    roverAccent: '#f0c83c', glass: '#a8d8e8', panel: '#201808', panelEdge: '#f0c83c',
    text: '#fff8e8', muted: '#e0c898', beacon: '#78e8a8', beaconGlow: '#78e8a8',
    stormHaze: '#c8a858', good: '#78e8a8', warn: '#ffb83c', bad: '#ff6b57',
  },
  violet: {
    skyTop: '#241438', skyBottom: '#b86a78', sun: '#ffc8a8',
    mesaFar: '#6a4868', mesaNear: '#4e344e', groundTop: '#8a5844',
    groundFill: '#58342e', strata1: '#74482f', strata2: '#40241e',
    rock: '#2c1a16', dust: '#d0a090', roverBody: '#e8dce0', roverDark: '#38302e',
    roverAccent: '#a878e8', glass: '#b8d8f0', panel: '#1a1024', panelEdge: '#a878e8',
    text: '#f8f0f8', muted: '#d0a8c0', beacon: '#88f0d8', beaconGlow: '#88f0d8',
    stormHaze: '#a87888', good: '#88f0d8', warn: '#ffcf5c', bad: '#ff6b57',
  },
  pale: {
    skyTop: '#a8bcc8', skyBottom: '#f2e0c0', sun: '#fff8e8',
    mesaFar: '#c0a088', mesaNear: '#987858', groundTop: '#c8986a',
    groundFill: '#987848', strata1: '#b08858', strata2: '#74552f',
    rock: '#5c4022', dust: '#f0e0c0', roverBody: '#f8f4ea', roverDark: '#44403a',
    roverAccent: '#c85848', glass: '#c8e8f0', panel: '#2c2218', panelEdge: '#c85848',
    text: '#fffaf0', muted: '#e8d4b0', beacon: '#38d8a8', beaconGlow: '#38d8a8',
    stormHaze: '#d0b898', good: '#38d8a8', warn: '#ffb83c', bad: '#e84838',
  },
  rust: {
    skyTop: '#33180f', skyBottom: '#d87a38', sun: '#ffe0a8',
    mesaFar: '#8a4a2c', mesaNear: '#683622', groundTop: '#b86434',
    groundFill: '#78401f', strata1: '#96502a', strata2: '#4e2a14',
    rock: '#381e0e', dust: '#e0a868', roverBody: '#efe8da', roverDark: '#3a322a',
    roverAccent: '#f07828', glass: '#a8dce8', panel: '#1c1008', panelEdge: '#f07828',
    text: '#fdf6ec', muted: '#dcb088', beacon: '#6ee8a0', beaconGlow: '#6ee8a0',
    stormHaze: '#c08858', good: '#6ee8a0', warn: '#ffcf5c', bad: '#ff6b57',
  },
};

const BASE_MECH = {
  roverSpeed: 300, roverAccel: 900, batteryMax: 100, startBattery: 100,
  drainDrive: 1.15, drainIdle: 0.14, solarRate: 0.6, drillCost: 12, drillTime: 2.5,
  stormSeconds: 240, devils: 3, rockDensity: 0.5, siteCount: 6, hiddenSites: 0,
  siteSpread: 0.86, baseRecharge: 8,
};

const BASE_LAYOUT = {
  hud: 'bar', logWidth: 320, logLines: 5, minimap: 'wide', banner: true,
};

const BASE_STAGING = { scene: 'cover', preDrilled: 0, stormPhase: 0, roverOffset: 0 };

function variant(id, name, mode, palette, mech, layout, staging, seed) {
  return { id, name, mode, palette, seed, mech: { ...BASE_MECH, ...mech }, layout: { ...BASE_LAYOUT, ...layout }, staging: { ...BASE_STAGING, ...staging } };
}

// Ten 2D (side-view) variants. Each changes seed, palette, mechanics, layout and staging.
export const VARIANTS_2D = [
  variant('2d-ember', 'Ember Survey', '2d', 'ember', {}, {}, {}, 7101),
  variant('2d-dawn', 'Dawn Patrol', '2d', 'dawn', { roverSpeed: 360, drainDrive: 1.5, stormSeconds: 200, siteCount: 5, siteSpread: 0.62 }, { hud: 'clusters', logWidth: 260, logLines: 4 }, { preDrilled: 1 }, 2207),
  variant('2d-storm', 'Storm Race', '2d', 'rust', { stormSeconds: 150, drainDrive: 1.7, solarRate: 0.35, siteCount: 5, siteSpread: 0.9 }, { hud: 'compact', minimap: 'small' }, { stormPhase: 0.55 }, 9031),
  variant('2d-deep', 'Deep Survey', '2d', 'umber', { siteCount: 8, drillCost: 8, drillTime: 1.8, stormSeconds: 330, solarRate: 0.8 }, { logWidth: 340, logLines: 6, minimap: 'wide' }, { preDrilled: 2 }, 4415),
  variant('2d-devils', 'Devil Run', '2d', 'gold', { devils: 6, rockDensity: 1.0, drainDrive: 1.35, stormSeconds: 210 }, { hud: 'bar', banner: true }, {}, 5173),
  variant('2d-far', 'Far Canyons', '2d', 'pale', { siteCount: 5, siteSpread: 1.0, batteryMax: 130, startBattery: 130, solarRate: 0.4, roverSpeed: 330 }, { hud: 'minimal', minimap: 'wide' }, { preDrilled: 1 }, 8829),
  variant('2d-dusk', 'Glass Dusk', '2d', 'dusk', { solarRate: 1.1, drillCost: 10, stormSeconds: 260, siteCount: 6 }, { logWidth: 300, logLines: 5 }, { preDrilled: 1 }, 3347),
  variant('2d-noon', 'Iron Noon', '2d', 'noon', { roverSpeed: 320, drainDrive: 1.25, stormSeconds: 230, siteCount: 6 }, { hud: 'bar', minimap: 'wide', logWidth: 280 }, {}, 6641),
  variant('2d-ops', 'Canyon Ops', '2d', 'teal', { siteCount: 7, devils: 4, stormSeconds: 250, drillTime: 2.2 }, { hud: 'full', logWidth: 330, logLines: 6, banner: true }, { preDrilled: 2 }, 1093),
  variant('2d-relic', 'Relic Hunt', '2d', 'violet', { siteCount: 7, hiddenSites: 2, stormSeconds: 270, drillCost: 11 }, { hud: 'clusters', logWidth: 300 }, { preDrilled: 1 }, 2759),
];

// Ten 3D (relief-projection) variants: same engine, same world model, relief renderer.
export const VARIANTS_3D = [
  variant('3d-ember', 'Relief Ember', '3d', 'ember', {}, {}, {}, 6117),
  variant('3d-dawn', 'Relief Dawn', '3d', 'dawn', { roverSpeed: 350, drainDrive: 1.45, stormSeconds: 205, siteCount: 5, siteSpread: 0.66 }, { hud: 'clusters', logWidth: 260, logLines: 4 }, { preDrilled: 1 }, 1309),
  variant('3d-storm', 'Relief Storm', '3d', 'rust', { stormSeconds: 155, drainDrive: 1.65, solarRate: 0.4, siteCount: 5, siteSpread: 0.9 }, { hud: 'compact', minimap: 'small' }, { stormPhase: 0.55 }, 7743),
  variant('3d-deep', 'Relief Deep', '3d', 'umber', { siteCount: 8, drillCost: 8, drillTime: 1.8, stormSeconds: 325, solarRate: 0.8 }, { logWidth: 340, logLines: 6, minimap: 'wide' }, { preDrilled: 2 }, 2023),
  variant('3d-devils', 'Relief Devils', '3d', 'gold', { devils: 6, rockDensity: 1.0, drainDrive: 1.35, stormSeconds: 210 }, { hud: 'bar', banner: true }, {}, 4481),
  variant('3d-far', 'Relief Far', '3d', 'pale', { siteCount: 5, siteSpread: 1.0, batteryMax: 130, startBattery: 130, solarRate: 0.4, roverSpeed: 330 }, { hud: 'minimal', minimap: 'wide' }, { preDrilled: 1 }, 9167),
  variant('3d-dusk', 'Relief Dusk', '3d', 'dusk', { solarRate: 1.1, drillCost: 10, stormSeconds: 260, siteCount: 6 }, { logWidth: 300, logLines: 5 }, { preDrilled: 1 }, 5513),
  variant('3d-noon', 'Relief Noon', '3d', 'noon', { roverSpeed: 320, drainDrive: 1.25, stormSeconds: 230, siteCount: 6 }, { hud: 'bar', minimap: 'wide', logWidth: 280 }, {}, 3833),
  variant('3d-ops', 'Relief Ops', '3d', 'teal', { siteCount: 7, devils: 4, stormSeconds: 250, drillTime: 2.2 }, { hud: 'full', logWidth: 330, logLines: 6, banner: true }, { preDrilled: 2 }, 2461),
  variant('3d-relic', 'Relief Relic', '3d', 'violet', { siteCount: 7, hiddenSites: 2, stormSeconds: 270, drillCost: 11 }, { hud: 'clusters', logWidth: 300 }, { preDrilled: 1 }, 6917),
];

export const VARIANTS = [...VARIANTS_2D, ...VARIANTS_3D];

export const SITE_NAMES = [
  'Rust Flats', 'Whisper Dunes', 'Old Beacon', 'Glass Hollow', 'Deep Cut',
  'Veil Spring', 'Ember Shelf', 'Quiet Mesa', 'Salt Garden', 'Hollow Sun',
];

export const SITE_SAMPLES = [
  'iron oxides', 'dune salts', 'beacon core', 'impact glass', 'canyon core',
  'briny ice', 'ember shards', 'mesa pollen', 'salt crystals', 'sunstone',
];

export const SITE_REWARDS = [
  { type: 'science', label: 'Survey logged' },
  { type: 'solar', label: 'Solar tuning: charge +50%' },
  { type: 'reveal', label: 'Beacon map: hidden site revealed' },
  { type: 'solar', label: 'Glass array: charge +50%' },
  { type: 'capacity', label: 'Cell cache: battery +25' },
  { type: 'science', label: 'Ice assay logged' },
  { type: 'efficiency', label: 'Motor tune: drive drain -25%' },
  { type: 'science', label: 'Pollen count logged' },
  { type: 'solar', label: 'Salt cells: charge +50%' },
  { type: 'capacity', label: 'Cell cache: battery +25' },
];

export function resolveConfig(search) {
  const params = new URLSearchParams(search || '');
  const indexParam = Number.parseInt(params.get('variant') ?? '', 10);
  let config = VARIANTS[Number.isInteger(indexParam) && indexParam >= 0 && indexParam < VARIANTS.length ? indexParam : DEFAULT_VARIANT];
  const mode = params.get('mode');
  if (mode === '2d' || mode === '3d') {
    config = { ...config, mode, id: `${config.id}-${mode}`, name: `${config.name} (${mode})` };
  }
  const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
  if (Number.isInteger(seedParam)) config = { ...config, seed: seedParam };
  return { config, palette: PALETTES[config.palette] };
}

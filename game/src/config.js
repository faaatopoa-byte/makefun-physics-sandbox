// Runtuh! — Collapse Lab: every tunable number of the game in one place.
// One job: constants. Nothing here moves, draws or listens.

/** Logical playfield the physics lives in; the canvas scales to fit it. */
export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 800;

/** Fixed simulation step, seconds. The loop always steps in these slices. */
export const STEP = 1 / 60;
/** Gravity, pixels per second squared. */
export const GRAVITY = 1500;
/** Air drag on verlet velocity, per step. */
export const DAMPING = 0.999;
/** Constraint solver passes per step. */
export const SOLVER_PASSES = 4;
/** How far a dragged beam end snaps to an existing joint, pixels. */
export const SNAP_RADIUS = 22;
/** A beam's length, clamped to this range, pixels. */
export const BEAM_MIN = 40;
export const BEAM_MAX = 190;
/** A rod constraint snaps when stretched past this multiple of its rest length. */
export const BEAM_BREAK_STRAIN = 1.22;
export const BOX_BREAK_STRAIN = 1.35;

/** Ground line: the floor top edge, pixels from the top of the world. */
export const GROUND_Y = 724;
/** Pixels that make one metre on the tower challenge's height ruler. */
export const PIXELS_PER_METRE = 40;

/** The build tools, in toolbar order. id is the tool's key everywhere else. */
export const TOOLS = [
  { id: 'grab', label: 'Tangan', hint: 'Seret benda, tahan lalu lepas', key: '1' },
  { id: 'beam', label: 'Balok', hint: 'Seret dari satu titik ke titik lain', key: '2' },
  { id: 'plank', label: 'Papan', hint: 'Klik untuk menaruh papan baja', key: '3' },
  { id: 'wheel', label: 'Roda', hint: 'Klik untuk menaruh roda', key: '4' },
  { id: 'rope', label: 'Tali', hint: 'Seret dari satu titik ke titik lain', key: '5' },
  { id: 'weight', label: 'Beban', hint: 'Klik untuk menaruh beban berat', key: '6' },
  { id: 'ball', label: 'Bola Perusak', hint: 'Klik untuk menggantung bola perusak', key: '7' },
  { id: 'erase', label: 'Hapus', hint: 'Klik bagian untuk menghapusnya', key: '8' },
];

/** The four play modes, in tab order. */
export const CHALLENGES = [
  { id: 'sandbox', label: 'Bebas', goal: 'Bangun apa saja, lalu runtuhkan.' },
  { id: 'bridge', label: 'Jembatan', goal: 'Bangun jembatan, lalu uji dengan gerobak.' },
  { id: 'tower', label: 'Menara', goal: 'Tumpuk menara setinggi mungkin, tahan gempa.' },
  { id: 'demolish', label: 'Hancurkan', goal: 'Hancurkan menara target dengan 3 bola.' },
];

/** The big primary button's label and job, per challenge. */
export const PRIMARY_ACTION = {
  sandbox: { label: 'RUNTUHKAN!', action: 'wreck' },
  bridge: { label: 'UJI BEBAN', action: 'cart' },
  tower: { label: 'GEMPA!', action: 'quake' },
  demolish: { label: 'LEMPAR BOLA', action: 'wreck' },
};

/** Palette tokens, shared by the page CSS and the canvas painter. */
export const PALETTE = {
  skyTop: '#8ec3e8',
  skyBottom: '#dceef8',
  hillFar: '#a8c8a0',
  hillNear: '#7ba870',
  groundTop: '#c9a06a',
  groundDirt: '#8a6a42',
  wood: '#b07a45',
  woodDark: '#7d5327',
  woodLight: '#d29a5f',
  steel: '#5b6b7a',
  steelDark: '#3d4a57',
  steelLight: '#8ba0b2',
  rope: '#c9b18a',
  ballIron: '#3a4149',
  ballIronLight: '#6b7683',
  accent: '#f5b301',
  accentDark: '#c78d00',
  danger: '#d64541',
  ink: '#1c2733',
  paper: '#f4efe6',
  dust: '#cbb693',
};

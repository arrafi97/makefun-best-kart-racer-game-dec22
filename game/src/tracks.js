// Three original circuits: control points, themes, shortcuts and item rows.
export const TRACKS = [
  {
    id: "bara-bloom", name: "BARA BLOOM CIRCUIT", place: "Volcano island · sunset",
    blurb: "Fast volcano sweepers, a flower-field dirt cut and chili boost pads.",
    width: 158, laps: 5, ground: "#69bd7c", ground2: "#57a96e", road: "#33415e",
    road2: "#3d4d6e", kerb: "#e94f4f", accent: "#ffb340", water: "#1d9db4",
    points: [[0,-520],[430,-500],[700,-300],[650,-40],[860,150],[760,430],[380,520],[60,380],[-260,540],[-650,430],[-760,110],[-560,-180],[-700,-430],[-360,-560]],
    shortcut: [3, 6], itemRows: [0.16, 0.42, 0.68, 0.9], boostRows: [0.3, 0.58, 0.82],
    landmark: "volcano", decor: "flower",
  },
  {
    id: "lantern-lagoon", name: "LANTERN LAGOON", place: "Night harbour · teal water",
    blurb: "Tight lantern hairpins over the lagoon. Drift early, boost out.",
    width: 146, laps: 5, ground: "#1e6f73", ground2: "#185d66", road: "#2b3350",
    road2: "#354064", kerb: "#ffd166", accent: "#ff8fa3", water: "#0d4d66",
    points: [[0,-500],[360,-560],[620,-330],[430,-120],[700,80],[560,360],[180,470],[-120,300],[-430,500],[-720,330],[-620,40],[-820,-220],[-520,-480],[-220,-380]],
    shortcut: [4, 6], itemRows: [0.12, 0.38, 0.62, 0.88], boostRows: [0.26, 0.52, 0.78],
    landmark: "lighthouse", decor: "lantern",
  },
  {
    id: "frangipani-falls", name: "FRANGIPANI FALLS", place: "Rainforest dawn · waterfalls",
    blurb: "A plunging S-bend, market-stall chicane and a muddy falls shortcut.",
    width: 152, laps: 5, ground: "#4da866", ground2: "#3f9257", road: "#3a3f5c",
    road2: "#454b6b", kerb: "#ffffff", accent: "#ff6b9d", water: "#35b6c9",
    points: [[-80,-540],[380,-430],[560,-140],[300,60],[620,300],[430,560],[40,430],[-300,580],[-680,380],[-520,90],[-780,-160],[-560,-470],[-300,-300]],
    shortcut: [2, 5], itemRows: [0.18, 0.44, 0.7, 0.92], boostRows: [0.34, 0.6, 0.86],
    landmark: "falls", decor: "palm",
  },
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map((i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export function buildTrack(def) {
  const pts = def.points, samples = [], per = 36;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      samples.push({ x, y, angle: 0, curve: 0 });
    }
  }
  let length = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y); length += a.seg;
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 6 + samples.length) % samples.length];
    const b = samples[(i + 6) % samples.length];
    let d = b.angle - a.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    samples[i].curve = Math.abs(d);
  }
  const at = (frac) => samples[Math.floor(frac * samples.length) % samples.length];
  const cutA = pts[def.shortcut[0]], cutB = pts[def.shortcut[1]];
  const decor = scatterDecor(def, samples);
  return { ...def, samples, length, at, cut: { ax: cutA[0], ay: cutA[1], bx: cutB[0], by: cutB[1] }, decor };
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function scatterDecor(def, samples) {
  const rnd = seeded(def.id.length * 7919 + 12345), out = [];
  for (let tries = 0; tries < 900 && out.length < 150; tries++) {
    const x = -1050 + rnd() * 2100, y = -780 + rnd() * 1560;
    let near = 1e9;
    for (let i = 0; i < samples.length; i += 4) {
      const d = Math.hypot(samples[i].x - x, samples[i].y - y);
      if (d < near) near = d;
    }
    if (near < def.width / 2 + 42) continue;
    out.push({ x, y, r: 12 + rnd() * 26, kind: rnd(), hue: rnd() });
  }
  return out;
}

export function nearestSample(track, x, y, hint = -1) {
  const n = track.samples.length;
  let best = 0, bestD = Infinity;
  const scan = (i) => {
    const s = track.samples[(i % n + n) % n];
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD) { bestD = d; best = (i % n + n) % n; }
  };
  if (hint >= 0) { for (let i = hint - 40; i <= hint + 60; i++) scan(i); }
  else { for (let i = 0; i < n; i += 2) scan(i); for (let i = best - 3; i <= best + 3; i++) scan(i); }
  return { index: best, dist: Math.sqrt(bestD), sample: track.samples[best] };
}

function distToSegment(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
}

export function surfaceAt(track, x, y, near) {
  if (near.dist <= track.width / 2) return "road";
  const cutDist = distToSegment(x, y,
    { x: track.cut.ax, y: track.cut.ay }, { x: track.cut.bx, y: track.cut.by });
  if (cutDist < 58) return "shortcut";
  if (near.dist <= track.width / 2 + 26) return "kerb";
  return "offroad";
}

export function gridSlot(track, slot) {
  const s = track.samples[0], back = 70 + Math.floor(slot / 2) * 74;
  const lane = slot % 2 === 0 ? -38 : 38;
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  return {
    x: s.x - Math.cos(s.angle) * back + nx * lane,
    y: s.y - Math.sin(s.angle) * back + ny * lane,
    angle: s.angle,
  };
}

export function itemBoxSpots(track) {
  const spots = [];
  for (const frac of track.itemRows) {
    const s = track.at(frac);
    const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
    for (const lane of [-46, 0, 46]) {
      spots.push({ x: s.x + nx * lane, y: s.y + ny * lane, frac, timer: 0 });
    }
  }
  return spots;
}

export function boostPadSpots(track) {
  return track.boostRows.map((frac) => {
    const s = track.at(frac);
    return { x: s.x, y: s.y, angle: s.angle, frac };
  });
}

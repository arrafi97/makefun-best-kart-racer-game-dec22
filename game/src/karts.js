// Kart physics with drift-boost tiers, plus AI rivals that race the line.
import { gridSlot, nearestSample, surfaceAt } from "./tracks.js";
import { hitKart, useItem } from "./items.js";

export const RACERS = [
  { name: "YOU", color: "#ff4757", helmet: "#ffffff", skill: 1 },
  { name: "SARI", color: "#ffa502", helmet: "#2f3542", skill: 0.97 },
  { name: "BIMO", color: "#2ed573", helmet: "#ffffff", skill: 0.95 },
  { name: "LUNA", color: "#5352ed", helmet: "#ffd32a", skill: 0.99 },
  { name: "KAI", color: "#1e90ff", helmet: "#ffffff", skill: 0.93 },
  { name: "MAYA", color: "#eccc68", helmet: "#ff4757", skill: 0.96 },
  { name: "RIZKI", color: "#ff6b81", helmet: "#2f3542", skill: 0.92 },
  { name: "NARA", color: "#7bed9f", helmet: "#5352ed", skill: 0.98 },
];

export function makeKarts(track) {
  const gridOrder = [4, 0, 1, 2, 3, 5, 6, 7]; // player starts 5th, must overtake
  return RACERS.map((r, i) => {
    const slot = gridSlot(track, gridOrder[i]);
    return {
      id: i, ...r, x: slot.x, y: slot.y, angle: slot.angle,
      vx: 0, vy: 0, speed: 0, steer: 0, drift: 0, driftCharge: 0,
      boost: 0, boostTier: 0, spin: 0, shield: 0, crown: 0, magnet: 0,
      magnetTarget: null, item: null, itemTimer: 0, sample: 0, progress: -gridOrder[i] * 0.004,
      lap: 1, lapStart: 0, bestLap: 0, finished: false, finishTime: 0,
      position: i + 1, surface: "road", aiLane: (i % 3 - 1) * 34,
      aiThink: Math.random() * 0.4, wobble: Math.random() * 9,
    };
  });
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function driveKart(race, kart, input, dt) {
  const track = race.track;
  kart.boost = Math.max(0, kart.boost - dt);
  kart.shield = Math.max(0, kart.shield - dt);
  kart.crown = Math.max(0, kart.crown - dt);
  kart.magnet = Math.max(0, kart.magnet - dt);
  if (kart.spin > 0) {
    kart.spin = Math.max(0, kart.spin - dt);
    kart.angle += dt * Math.PI * 2 / 0.95;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return;
  }
  const near = nearestSample(track, kart.x, kart.y, kart.sample);
  kart.sample = near.index;
  kart.surface = surfaceAt(track, kart.x, kart.y, near);
  const off = kart.surface === "offroad";
  const topSpeed = (kart.boost > 0 ? 520 + kart.boostTier * 45 : 385) *
    (off ? 0.46 : kart.surface === "shortcut" ? 0.94 : 1) *
    (kart.crown > 0 ? 1.12 : 1);
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fwd = kart.vx * fx + kart.vy * fy;
  let lat = -kart.vx * fy + kart.vy * fx;
  const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && fwd > 190;
  kart.drift = wantDrift ? clamp(kart.drift + dt * 4, 0, 1) : clamp(kart.drift - dt * 6, 0, 1);
  if (wantDrift) {
    kart.driftCharge = Math.min(2.4, kart.driftCharge + dt);
  } else if (kart.driftCharge > 0.55) {
    kart.boostTier = kart.driftCharge > 1.5 ? 3 : kart.driftCharge > 1 ? 2 : 1;
    kart.boost = Math.max(kart.boost, 0.55 + kart.boostTier * 0.35);
    kart.driftCharge = 0;
    race.burst(kart.x, kart.y, ["#4db6ff", "#ffb340", "#ff4dff"][kart.boostTier - 1], 18);
    if (kart.id === 0) race.sound.boost(kart.boostTier);
  } else kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2);
  const turnRate = (2.55 + kart.drift * 1.15) * clamp(Math.abs(fwd) / 220, 0.25, 1);
  kart.angle += input.steer * turnRate * dt * (fwd < -5 ? -1 : 1);
  kart.steer = input.steer;
  if (input.throttle) fwd += (kart.boost > 0 ? 430 : 300) * dt;
  if (input.brake) fwd -= (fwd > 20 ? 430 : 190) * dt;
  fwd -= fwd * (off ? 0.9 : 0.22) * dt;
  fwd = clamp(fwd, -130, topSpeed);
  const grip = kart.drift > 0.4 ? 2.1 : 8.5;
  lat *= Math.exp(-grip * dt);
  if (kart.magnet > 0 && kart.magnetTarget) {
    const t = kart.magnetTarget;
    const d = Math.hypot(t.x - kart.x, t.y - kart.y) || 1;
    kart.vx += ((t.x - kart.x) / d) * 260 * dt;
    kart.vy += ((t.y - kart.y) / d) * 260 * dt;
  }
  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fwd - nfy * lat;
  kart.vy = nfy * fwd + nfx * lat;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = fwd;
  updateProgress(race, kart);
}

function updateProgress(race, kart) {
  const n = race.track.samples.length;
  const near = nearestSample(race.track, kart.x, kart.y, kart.sample);
  let delta = near.index - kart.sample;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  kart.sample = near.index;
  kart.progress += delta / n;
  const lapNow = Math.floor(kart.progress) + 1;
  if (lapNow > kart.lap && kart.progress > 0) {
    const lapTime = race.time - kart.lapStart;
    if (kart.lapStart > 0 && (!kart.bestLap || lapTime < kart.bestLap)) kart.bestLap = lapTime;
    kart.lapStart = race.time;
    kart.lap = lapNow;
    if (kart.id === 0 && lapNow === race.track.laps) race.banner("FINAL LAP!", "#ffd700");
    if (lapNow > race.track.laps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = race.time;
      race.onFinish(kart);
    }
  }
}

export function aiInput(race, kart, dt) {
  const track = race.track, n = track.samples.length;
  kart.aiThink -= dt;
  if (kart.aiThink <= 0) {
    kart.aiThink = 0.5 + Math.random() * 0.8;
    kart.aiLane = clamp(kart.aiLane + (Math.random() - 0.5) * 46, -48, 48);
    if (kart.item && Math.random() < 0.72) useItem(race, kart);
  }
  const look = Math.floor(16 + Math.abs(kart.speed) * 0.055);
  const target = track.samples[(kart.sample + look) % n];
  const nx = Math.cos(target.angle + Math.PI / 2), ny = Math.sin(target.angle + Math.PI / 2);
  const wob = Math.sin(race.time * 0.7 + kart.wobble) * 12;
  const tx = target.x + nx * (kart.aiLane + wob), ty = target.y + ny * (kart.aiLane + wob);
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleDelta(want, kart.angle);
  const curveAhead = track.samples[(kart.sample + 26) % n].curve;
  const player = race.karts[0];
  const rubber = clamp(1 + (player.progress - kart.progress) * 0.05, 0.94, 1.07);
  const cruise = 372 * kart.skill * rubber;
  const cornerSpeed = cruise * clamp(1.12 - curveAhead * 0.85, 0.52, 1);
  return {
    steer: clamp(diff * 2.4, -1, 1),
    throttle: kart.speed < cornerSpeed,
    brake: kart.speed > cornerSpeed + 95,
    drift: Math.abs(diff) > 0.62 && kart.speed > 265,
  };
}

export function collideKarts(race) {
  const ks = race.karts;
  for (let i = 0; i < ks.length; i++) {
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 44) {
        const push = (44 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const crowned = a.crown > 0 ? a : b.crown > 0 ? b : null;
        if (crowned) hitKart(race, crowned === a ? b : a, "crown");
      }
    }
  }
}

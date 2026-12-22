// Deterministic screenshot staging: real game state, posed for the camera.
import { ITEMS } from "./items.js";

function placeOnTrack(race, kart, frac, lane, progress, lap) {
  const n = race.track.samples.length;
  const idx = Math.floor(frac * n) % n;
  const s = race.track.samples[idx];
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  kart.x = s.x + nx * lane;
  kart.y = s.y + ny * lane;
  kart.angle = s.angle;
  kart.sample = idx;
  kart.progress = progress;
  kart.lap = lap;
  kart.speed = 430;
  kart.vx = Math.cos(s.angle) * 430;
  kart.vy = Math.sin(s.angle) * 430;
}

export function stageShot(race, shot, helpers) {
  const { setupRace, rankKarts } = helpers;
  if (shot === "menu") {
    setupRace(0);
    race.state = "menu";
    race.trackIndex = 0;
    return;
  }
  setupRace(0);
  if (shot === "grid") {
    race.state = "countdown";
    race.countdown = 2.4;
    race.time = 0;
    race.karts[0].item = null;
    rankKarts();
    return;
  }
  if (shot === "podium") {
    race.state = "podium";
    const times = [68.4, 70.9, 72.2, 74.8, 77.1, 79.5, 82.2, 85.7];
    race.karts.forEach((kart, i) => {
      placeOnTrack(race, kart, 0.02 + i * 0.004, (i % 3 - 1) * 40, 5.02 - i * 0.01, 6);
      kart.finished = true;
      kart.finishTime = times[i];
      kart.bestLap = 13.1 + i * 0.4;
    });
    race.karts[0].finishTime = times[0];
    race.karts[0].bestLap = 13.1;
    race.time = times[0];
    rankKarts();
    return;
  }
  // Cover: final-lap drift battle into an item row, rivals alongside.
  race.state = "race";
  race.time = 58.4;
  race.banner("FINAL LAP!", "#ffd700");
  race.bannerTimer = 1.4;
  const poses = [
    [0.402, -20, 4.402, 5], [0.42, 36, 4.42, 5],
    [0.434, -40, 4.434, 5], [0.388, 42, 4.388, 5],
    [0.375, -42, 4.375, 5], [0.448, 6, 4.448, 5],
    [0.36, 12, 4.36, 5], [0.462, -28, 4.462, 5],
  ];
  race.karts.forEach((kart, i) => {
    const [frac, lane, progress, lap] = poses[i];
    placeOnTrack(race, kart, frac, lane, progress, lap);
  });
  const p = race.karts[0];
  p.angle += 0.42; // mid-drift, nose turned into the corner
  p.drift = 1; p.driftCharge = 1.85; p.boost = 0.8; p.boostTier = 3;
  p.item = ITEMS[0];
  p.bestLap = 13.1;
  race.karts[1].item = ITEMS[1];
  race.karts[2].shield = 6;
  race.karts[5].boost = 1; race.karts[5].boostTier = 2;
  race.hazards.push({ x: p.x + 150, y: p.y - 60, owner: 1, age: 2, life: 14 });
  for (let i = 0; i < 26; i++) {
    race.particles.push({
      x: p.x - Math.cos(p.angle) * (24 + i * 5) + (i % 5 - 2) * 7,
      y: p.y - Math.sin(p.angle) * (24 + i * 5) + (i % 3 - 1) * 9,
      vx: 0, vy: 0, r: 5 + (i % 4), color: i % 2 ? "#ff4dff" : "#ffb340",
      life: 0.6, maxLife: 0.7,
    });
  }
  race.camera = { x: p.x - 30, y: p.y - 115 };
  race.zoom = 0.92;
  rankKarts();
  p.position = 3;
}

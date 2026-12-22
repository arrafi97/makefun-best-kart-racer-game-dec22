// Bara Bloom GP: race state machine, input, pickups and the game loop.
import { TRACKS, buildTrack, itemBoxSpots, boostPadSpots } from "./tracks.js";
import { makeKarts, driveKart, aiInput, collideKarts } from "./karts.js";
import { rollItem, useItem, hitKart } from "./items.js";
import { drawWorld, VIEW_W, VIEW_H } from "./render.js";
import { drawHud, drawMenu, drawPodium } from "./hud.js";
import { KartAudio } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").remove();

const race = {
  state: "menu", trackIndex: 0, track: null, trackCache: TRACKS.map(buildTrack),
  karts: [], itemBoxes: [], boostPads: [], hazards: [], particles: [], notes: [],
  time: 0, countdown: 0, bannerText: "", bannerColor: "#ffd700", bannerTimer: 0,
  squall: 0, camera: null, zoom: 1, sound: new KartAudio(), finishedCount: 0,
  banner(str, color = "#ffd700") {
    this.bannerText = str; this.bannerColor = color; this.bannerTimer = 2.1;
  },
  announce(kart, str) {
    if (kart.id === 0 || Math.random() < 0.4) {
      this.notes.push({ str: `${kart.name}: ${str}`, color: kart.color, life: 1.8, slot: this.notes.length });
      if (this.notes.length > 3) this.notes.shift();
    }
  },
  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 170;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 6, color, life: 0.7, maxLife: 0.7,
      });
    }
  },
  onFinish(kart) {
    this.finishedCount++;
    if (kart.id === 0) {
      this.state = "podium";
      this.sound.stopEngine();
      this.sound.fanfare(kart.position === 1);
      this.burst(kart.x, kart.y, "#ffd700", 60);
    } else if (kart.position === 1) {
      this.banner(`${kart.name} TAKES THE FLAG!`, "#ff8fa3");
    }
  },
};

function setupRace(index) {
  race.trackIndex = index;
  race.track = race.trackCache[index];
  race.karts = makeKarts(race.track);
  race.itemBoxes = itemBoxSpots(race.track);
  race.boostPads = boostPadSpots(race.track);
  race.hazards = []; race.particles = []; race.notes = [];
  race.time = 0; race.squall = 0; race.finishedCount = 0;
  race.camera = null; race.zoom = 1;
  rankKarts();
}

function startCountdown() {
  setupRace(race.trackIndex);
  race.state = "countdown";
  race.countdown = 3.6;
  race.lastCount = 4;
  race.sound.unlock();
}

function rankKarts() {
  const ordered = [...race.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
  ordered.forEach((k, i) => { k.position = i + 1; });
}

const keys = new Set();
let mouseSteer = 0, mouseDown = false;
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  race.sound.unlock();
  if (race.state === "menu") {
    if (e.code === "ArrowLeft" || e.code === "KeyA") race.trackIndex = (race.trackIndex + 2) % 3;
    if (e.code === "ArrowRight" || e.code === "KeyD") race.trackIndex = (race.trackIndex + 1) % 3;
    if (["Digit1", "Digit2", "Digit3"].includes(e.code)) race.trackIndex = Number(e.code.slice(-1)) - 1;
    if (e.code === "Enter") startCountdown();
  } else if (race.state === "podium") {
    if (e.code === "Enter") startCountdown();
    if (e.code === "Escape") { race.state = "menu"; setupRace(race.trackIndex); }
  } else {
    if (e.code === "Space") useItem(race, race.karts[0]);
    if (e.code === "KeyP" || e.code === "Escape") {
      race.state = race.state === "paused" ? "race" : "paused";
      if (race.state === "paused") race.sound.stopEngine();
    }
    if (e.code === "KeyR") startCountdown();
  }
  if (e.code === "KeyM") race.banner(race.sound.toggleMute() ? "MUTED" : "SOUND ON", "#7bedff");
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("pointerdown", (e) => {
  race.sound.unlock();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * VIEW_W;
  const y = (e.clientY - rect.top) / rect.height * VIEW_H;
  if (race.state === "menu") {
    for (let i = 0; i < 3; i++) {
      if (x > 64 + i * 392 && x < 424 + i * 392 && y > 246 && y < 498) {
        if (race.trackIndex === i) startCountdown();
        else race.trackIndex = i;
      }
    }
  } else if (race.state === "race") {
    mouseDown = true;
    mouseSteer = x < VIEW_W / 2 ? -1 : 1;
    if (y > VIEW_H - 150 && x < 240) useItem(race, race.karts[0]);
  } else if (race.state === "podium") startCountdown();
});
addEventListener("pointerup", () => { mouseDown = false; mouseSteer = 0; });

function playerInput() {
  const steer = (keys.has("ArrowLeft") || keys.has("KeyA") ? -1 : 0) +
    (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) + (mouseDown ? mouseSteer : 0);
  return {
    steer: Math.max(-1, Math.min(1, steer)),
    throttle: keys.has("ArrowUp") || keys.has("KeyW") || mouseDown,
    brake: keys.has("ArrowDown") || keys.has("KeyS"),
    drift: keys.has("ShiftLeft") || keys.has("ShiftRight"),
  };
}

function updatePickups(dt) {
  for (const box of race.itemBoxes) {
    box.timer = Math.max(0, box.timer - dt);
    if (box.timer > 0) continue;
    for (const kart of race.karts) {
      if (!kart.item && !kart.finished && Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        kart.item = rollItem(kart.position, race.karts.length);
        box.timer = 5;
        race.burst(box.x, box.y, "#ffe66d", 12);
        if (kart.id === 0) {
          race.sound.pickup();
          race.banner(kart.item.icon + " " + kart.item.name, kart.item.color);
        }
        break;
      }
    }
  }
  for (const pad of race.boostPads) {
    for (const kart of race.karts) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52 && kart.boost < 0.7) {
        kart.boost = 1.1; kart.boostTier = Math.max(kart.boostTier, 2);
        if (kart.id === 0) race.sound.boost(2);
      }
    }
  }
  race.hazards = race.hazards.filter((h) => {
    h.age += dt;
    if (h.age > h.life) return false;
    for (const kart of race.karts) {
      if (h.age > 0.8 && Math.hypot(kart.x - h.x, kart.y - h.y) < 38) {
        hitKart(race, kart, "coconut");
        return false;
      }
    }
    return true;
  });
}

function update(dt) {
  race.bannerTimer = Math.max(0, race.bannerTimer - dt);
  race.squall = Math.max(0, race.squall - dt);
  race.notes = race.notes.filter((n) => (n.life -= dt) > 0);
  race.notes.forEach((n, i) => { n.slot = i; });
  for (const p of race.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.pow(0.2, dt); p.vy *= Math.pow(0.2, dt);
  }
  race.particles = race.particles.filter((p) => p.life > 0);
  if (race.state === "countdown") {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown);
    if (n !== race.lastCount && n >= 1 && n <= 3) { race.sound.count(false); race.lastCount = n; }
    if (race.countdown <= 0) {
      race.state = "race";
      race.banner("GO! GO! GO!", "#2ed573");
      race.sound.count(true);
      for (const k of race.karts) k.lapStart = 0;
    }
    return;
  }
  if (race.state !== "race") return;
  race.time += dt;
  const player = race.karts[0];
  driveKart(race, player, playerInput(), dt);
  for (const kart of race.karts.slice(1)) {
    if (!kart.finished) driveKart(race, kart, aiInput(race, kart, dt), dt);
    else driveKart(race, kart, { steer: 0, throttle: false, brake: true, drift: false }, dt);
  }
  collideKarts(race);
  updatePickups(dt);
  rankKarts();
  if (player.drift > 0.4 && Math.abs(player.speed) > 200) {
    const tier = player.driftCharge > 1.5 ? "#ff4dff" : player.driftCharge > 1 ? "#ffb340" : "#4db6ff";
    race.particles.push({
      x: player.x - Math.cos(player.angle) * 24, y: player.y - Math.sin(player.angle) * 24,
      vx: -player.vx * 0.15, vy: -player.vy * 0.15, r: 6, color: tier, life: 0.45, maxLife: 0.45,
    });
  }
  race.sound.setEngine(player.speed / 520, player.drift > 0.4);
}

function render() {
  if (race.state === "menu") {
    drawMenu(ctx, race, TRACKS, race.trackIndex);
    return;
  }
  drawWorld(ctx, race);
  if (race.state === "podium") { drawPodium(ctx, race); return; }
  drawHud(ctx, race);
}

setupRace(0);
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  stageShot(race, shot, { setupRace, rankKarts });
  render();
  document.title = "shot-ready " + shot;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.__baraBloom = race;

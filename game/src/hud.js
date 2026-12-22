// HUD, title/track-select menu, countdown, banners and podium screens.
import { VIEW_W, VIEW_H } from "./render.js";

export function panel(ctx, x, y, w, h, fill = "#10182ed9", radius = 16) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill();
  ctx.strokeStyle = "#ffffff38"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = "#ffffff", align = "left", weight = 900) {
  ctx.save();
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(3, size / 10);
  ctx.strokeStyle = color.startsWith("#1") || color.startsWith("#7") ? "#ffffff" : "#10182e";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}

export function fmtTime(sec) {
  if (!sec && sec !== 0) return "--:--.-";
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

export function drawHud(ctx, race) {
  const p = race.karts[0], t = race.track;
  panel(ctx, 22, 20, 252, 104);
  text(ctx, `POS ${p.position}/8`, 42, 56, 44, p.position === 1 ? "#ffd700" : "#ffffff");
  text(ctx, `LAP ${Math.min(p.lap, t.laps)}/${t.laps}`, 42, 98, 27, "#7bedff");
  panel(ctx, VIEW_W - 274, 20, 252, 104);
  text(ctx, fmtTime(race.time), VIEW_W - 42, 54, 38, "#ffffff", "right");
  text(ctx, `BEST ${p.bestLap ? fmtTime(p.bestLap) : "--:--.-"}`, VIEW_W - 42, 94, 21, "#ffd166", "right");
  // item slot
  panel(ctx, 22, VIEW_H - 128, 196, 106, p.item ? "#3a2a10e6" : "#10182eb8");
  text(ctx, "ITEM  [SPACE]", 40, VIEW_H - 104, 17, "#ffd166");
  if (p.item) {
    text(ctx, p.item.icon, 66, VIEW_H - 58, 46, "#ffffff", "center");
    text(ctx, p.item.name, 104, VIEW_H - 66, 19, "#ffffff");
    text(ctx, p.item.blurb, 104, VIEW_H - 40, 15, "#dfe6ee", "left", 700);
  } else {
    text(ctx, "drive through ?", 40, VIEW_H - 62, 19, "#aebbd0", "left", 700);
  }
  // speed + drift meter
  panel(ctx, VIEW_W - 250, VIEW_H - 128, 228, 106);
  text(ctx, `${Math.round(Math.abs(p.speed) * 0.42)}`, VIEW_W - 118, VIEW_H - 90, 52, "#ffffff", "right");
  text(ctx, "km/h", VIEW_W - 42, VIEW_H - 78, 20, "#7bedff", "right");
  ctx.save();
  ctx.fillStyle = "#ffffff2a";
  ctx.beginPath(); ctx.roundRect(VIEW_W - 228, VIEW_H - 46, 184, 16, 8); ctx.fill();
  const tierColors = ["#4db6ff", "#ffb340", "#ff4dff"];
  const tier = p.driftCharge > 1.5 ? 2 : p.driftCharge > 1 ? 1 : 0;
  ctx.fillStyle = p.boost > 0 ? "#ff7b1c" : tierColors[tier];
  ctx.beginPath(); ctx.roundRect(VIEW_W - 228, VIEW_H - 46, 184 * Math.min(1, p.driftCharge / 2.2), 16, 8); ctx.fill();
  ctx.restore();
  text(ctx, p.boost > 0 ? "BOOST!" : "DRIFT", VIEW_W - 228, VIEW_H - 58, 15, "#ffd166", "left");
  drawStandings(ctx, race);
  drawMinimap(ctx, race);
  if (race.bannerText && race.bannerTimer > 0) {
    const scale = 1 + Math.max(0, race.bannerTimer - 1.7) * 0.7;
    ctx.save(); ctx.translate(VIEW_W / 2, 150); ctx.scale(scale, scale);
    text(ctx, race.bannerText, 0, 0, 58, race.bannerColor || "#ffd700", "center");
    ctx.restore();
  }
  for (const note of race.notes) {
    text(ctx, note.str, VIEW_W / 2, 214 + note.slot * 34, 25, note.color, "center");
  }
  if (race.state === "countdown") {
    const n = Math.ceil(race.countdown);
    text(ctx, race.countdown > 0.25 ? String(Math.max(1, n)) : "GO!", VIEW_W / 2, 196, 118,
      race.countdown > 0.25 ? "#ffffff" : "#2ed573", "center");
    text(ctx, `${t.name} · ${t.laps} LAPS · 8 KARTS`, VIEW_W / 2, 282, 28, "#ffd166", "center");
  }
  if (race.state === "paused") {
    ctx.fillStyle = "#10182e99"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, "PAUSED", VIEW_W / 2, 300, 72, "#ffffff", "center");
    text(ctx, "P resume · R restart · M mute", VIEW_W / 2, 368, 26, "#dfe6ee", "center", 700);
  }
}

function drawStandings(ctx, race) {
  const ordered = [...race.karts].sort((a, b) => a.position - b.position);
  panel(ctx, 22, 140, 168, 8 * 27 + 16, "#10182eb8");
  ordered.forEach((k, i) => {
    const y = 166 + i * 27;
    ctx.save(); ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.roundRect(36, y - 9, 18, 18, 5); ctx.fill(); ctx.restore();
    text(ctx, `${i + 1} ${k.name}`, 62, y, 18, k.id === 0 ? "#ffd700" : "#ffffff");
    if (k.finished) text(ctx, "FIN", 172, y, 13, "#ffd700", "center");
    else if (k.item) text(ctx, k.item.icon, 172, y, 16, "#ffffff", "center");
  });
}

function drawMinimap(ctx, race) {
  const x = VIEW_W - 218, y = 140, w = 196, h = 150;
  panel(ctx, x, y, w, h, "#10182eb8");
  const samples = race.track.samples;
  const sx = (v) => x + w / 2 + v * 0.088, sy = (v) => y + h / 2 + v * 0.088;
  ctx.save();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 9; ctx.lineJoin = "round";
  ctx.beginPath();
  samples.forEach((s, i) => i === 0 ? ctx.moveTo(sx(s.x), sy(s.y)) : ctx.lineTo(sx(s.x), sy(s.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = race.track.accent; ctx.lineWidth = 3; ctx.stroke();
  for (const k of race.karts) {
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.id === 0 ? 7 : 5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#10182e"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  text(ctx, race.track.name, x + w / 2, y + h - 14, 13, "#dfe6ee", "center", 800);
}

export function drawMenu(ctx, race, tracks, selected) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#1b2a52"); grad.addColorStop(0.55, "#7a3b69"); grad.addColorStop(1, "#ff8c42");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(1080, 130, 74, 0, 7); ctx.fill();
  ctx.fillStyle = "#5d4037";
  ctx.beginPath(); ctx.moveTo(820, 470); ctx.lineTo(1010, 190); ctx.lineTo(1075, 190); ctx.lineTo(1280, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff5722"; ctx.beginPath(); ctx.ellipse(1042, 192, 34, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#14301f";
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 560); ctx.quadraticCurveTo(360, 470, 760, 580);
  ctx.quadraticCurveTo(1040, 650, 1280, 580); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, "BARA BLOOM GP", 64, 92, 86, "#ffffff");
  text(ctx, "VOLCANO KART CUP", 68, 152, 36, "#ffd166");
  text(ctx, "3 tracks · 8 karts · 6 items · 5 laps · drift boost · dirt shortcuts", 68, 196, 24, "#ffffff", "left", 800);
  tracks.forEach((def, i) => {
    const x = 64 + i * 392, y = 246, w = 360, h = 252;
    panel(ctx, x, y, w, h, i === selected ? "#ffffffee" : "#10182ed9", 20);
    if (i === selected) {
      ctx.save(); ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.stroke(); ctx.restore();
    }
    drawTrackOutline(ctx, race.trackCache[i], x + w / 2, y + 92, 0.105,
      i === selected ? "#33415e" : "#ffffff");
    text(ctx, def.name, x + w / 2, y + 176, 25, i === selected ? "#17203a" : "#ffffff", "center");
    text(ctx, def.place, x + w / 2, y + 206, 18, i === selected ? "#7a3b69" : "#ffd166", "center", 800);
    text(ctx, `${i + 1}`, x + 34, y + 34, 30, i === selected ? "#e94f4f" : "#7bedff", "center");
  });
  panel(ctx, 64, 532, 1152, 128, "#10182ee6", 20);
  text(ctx, "← → / A D steer    ↑ / W accelerate    ↓ / S brake-reverse", 640, 566, 25, "#ffffff", "center", 800);
  text(ctx, "SHIFT drift (release for boost)    SPACE use item    P pause    R restart    M mute", 640, 604, 25, "#dfe6ee", "center", 800);
  text(ctx, "Click a track or press 1-3 · ENTER to race — cross the FINISH first!", 640, 640, 24, "#ffd700", "center");
}

function drawTrackOutline(ctx, track, cx, cy, scale, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 13; ctx.lineJoin = "round";
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const x = cx + s.x * scale, y = cy + s.y * scale;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "#ff7b1c"; ctx.lineWidth = 4; ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(cx + track.cut.ax * scale, cy + track.cut.ay * scale);
  ctx.lineTo(cx + track.cut.bx * scale, cy + track.cut.by * scale);
  ctx.stroke();
  ctx.restore();
}

export function drawPodium(ctx, race) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#1b2a52"); grad.addColorStop(1, "#3a2a52");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#ffd16622";
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.arc((i * 173) % VIEW_W, (i * 97) % 300, 4, 0, 7); ctx.fill();
  }
  const ordered = [...race.karts].sort((a, b) =>
    (a.finishTime || 1e9) - (b.finishTime || 1e9) || b.progress - a.progress);
  const playerPlace = ordered.findIndex((k) => k.id === 0) + 1;
  text(ctx, playerPlace === 1 ? "★ YOU WIN THE CUP! ★" : `FINISHED ${ORDINAL[playerPlace - 1]}`,
    VIEW_W / 2, 84, 62, playerPlace === 1 ? "#ffd700" : "#ffffff", "center");
  text(ctx, `${race.track.name} · your time ${fmtTime(race.karts[0].finishTime || race.time)} · best lap ${fmtTime(race.karts[0].bestLap || 0)}`,
    VIEW_W / 2, 136, 24, "#dfe6ee", "center", 800);
  const heights = [190, 140, 105], order = [1, 0, 2];
  order.forEach((place, col) => {
    const kart = ordered[place];
    if (!kart) return;
    const x = 390 + col * 250, base = 560, h = heights[place];
    ctx.save();
    ctx.fillStyle = ["#ffd700", "#cfd8dc", "#ffab91"][place];
    ctx.beginPath(); ctx.roundRect(x - 105, base - h, 210, h, 14); ctx.fill();
    ctx.restore();
    text(ctx, String(place + 1), x, base - h + 52, 64, "#17203a", "center");
    text(ctx, kart.name, x, base - h - 58, 34, kart.id === 0 ? "#ffd700" : "#ffffff", "center");
    text(ctx, fmtTime(kart.finishTime || race.time), x, base - h - 20, 22, "#dfe6ee", "center", 800);
    drawMiniKart(ctx, kart, x, base - h - 108);
  });
  ordered.slice(3).forEach((kart, i) => {
    text(ctx, `${i + 4}. ${kart.name}  ${fmtTime(kart.finishTime || race.time)}`,
      250 + i * 190, 616, 21, kart.id === 0 ? "#ffd700" : "#ffffff", "center", 800);
  });
  text(ctx, "ENTER race again · ESC track select", VIEW_W / 2, 672, 26, "#7bedff", "center");
}

function drawMiniKart(ctx, kart, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "#17203a";
  for (const [wx, wy] of [[24, -24], [24, 24], [-24, -24], [-24, 24]]) {
    ctx.beginPath(); ctx.roundRect(wx - 12, wy - 8, 24, 16, 6); ctx.fill();
  }
  ctx.fillStyle = kart.color;
  ctx.beginPath(); ctx.roundRect(-38, -24, 76, 48, 16); ctx.fill();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-4, 0, 15, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "900 18px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(kart.id + 1), 22, 0);
  ctx.restore();
}

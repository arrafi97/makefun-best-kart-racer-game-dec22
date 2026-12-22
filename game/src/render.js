// World rendering: ribbon track, kerbs, landmarks, item crates and karts.
export const VIEW_W = 1280, VIEW_H = 720;

function pathThrough(ctx, samples, close = true) {
  ctx.beginPath();
  samples.forEach((s, i) => i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y));
  if (close) ctx.closePath();
}

function strokeTrack(ctx, track, width, style, dash = null, offset = 0) {
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = style; ctx.lineWidth = width;
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = offset; }
  pathThrough(ctx, track.samples);
  ctx.stroke();
  ctx.restore();
}

function drawGround(ctx, race, cam) {
  const t = race.track;
  const grad = ctx.createLinearGradient(0, cam.y - 500, 0, cam.y + 600);
  grad.addColorStop(0, t.ground); grad.addColorStop(1, t.ground2);
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - 760, cam.y - 520, 1520, 1040);
  ctx.fillStyle = "#ffffff10";
  for (let i = 0; i < 7; i++) {
    const px = cam.x - 620 + (i * 317) % 1240, py = cam.y - 420 + (i * 211) % 840;
    ctx.beginPath(); ctx.ellipse(px, py, 190, 82, i * 0.7, 0, 7); ctx.fill();
  }
  for (const d of t.decor) {
    if (Math.abs(d.x - cam.x) > 820 || Math.abs(d.y - cam.y) > 560) continue;
    drawDecor(ctx, t, d, race.time);
  }
  drawLandmark(ctx, t);
}

function drawDecor(ctx, track, d, time) {
  ctx.save(); ctx.translate(d.x, d.y);
  if (track.decor === "lantern") {
    ctx.fillStyle = "#00000033"; ctx.beginPath(); ctx.ellipse(4, 8, d.r, d.r * 0.4, 0, 0, 7); ctx.fill();
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, d.r * 2.2);
    glow.addColorStop(0, "#ffd166cc"); glow.addColorStop(1, "#ffd16600");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, d.r * 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = d.hue > 0.5 ? "#ff8fa3" : "#ffd166";
    ctx.beginPath(); ctx.ellipse(0, 0, d.r * 0.55, d.r * 0.75, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 3; ctx.stroke();
  } else if (track.decor === "palm") {
    ctx.strokeStyle = "#2e7d4f"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + d.hue;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a) * d.r, Math.sin(a) * d.r - 8,
        Math.cos(a) * d.r * 1.7, Math.sin(a) * d.r * 1.7 + 10);
      ctx.stroke();
    }
    ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "#00000026"; ctx.beginPath(); ctx.ellipse(5, 9, d.r, d.r * 0.42, 0, 0, 7); ctx.fill();
    ctx.fillStyle = d.kind > 0.45 ? "#2f8f57" : "#3aa864";
    ctx.beginPath(); ctx.arc(0, 0, d.r, 0, 7); ctx.fill();
    ctx.fillStyle = d.hue > 0.6 ? "#ff9ecb" : d.hue > 0.3 ? "#ffd166" : "#ffffff";
    for (let i = 0; i < 5; i++) {
      const a = d.hue * 9 + i * 1.7;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d.r * 0.6, Math.sin(a) * d.r * 0.6, 4.5, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawLandmark(ctx, track) {
  ctx.save();
  if (track.landmark === "volcano") {
    ctx.translate(-40, -30);
    ctx.fillStyle = "#00000030"; ctx.beginPath(); ctx.ellipse(16, 96, 190, 44, 0, 0, 7); ctx.fill();
    const cone = ctx.createLinearGradient(0, -190, 0, 110);
    cone.addColorStop(0, "#8d6e63"); cone.addColorStop(1, "#5d4037");
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(-185, 105); ctx.lineTo(-42, -165); ctx.lineTo(48, -165); ctx.lineTo(190, 105); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff5722"; ctx.beginPath(); ctx.ellipse(3, -165, 48, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffb340"; ctx.beginPath(); ctx.ellipse(3, -165, 27, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ff7043"; ctx.lineWidth = 13; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-8, -152); ctx.quadraticCurveTo(-52, -40, -88, 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -150); ctx.quadraticCurveTo(66, -30, 104, 92); ctx.stroke();
    ctx.fillStyle = "#ffffffbb";
    for (const [x, y, r] of [[-30, -205, 26], [18, -228, 34], [66, -202, 22]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
  } else if (track.landmark === "lighthouse") {
    ctx.translate(30, -10);
    ctx.fillStyle = "#f5f6fa"; ctx.fillRect(-26, -150, 52, 210);
    ctx.fillStyle = "#e94f4f";
    ctx.fillRect(-26, -112, 52, 34); ctx.fillRect(-26, -38, 52, 34);
    ctx.fillStyle = "#2f3542"; ctx.fillRect(-34, -178, 68, 30);
    const beam = ctx.createRadialGradient(0, -163, 4, 0, -163, 190);
    beam.addColorStop(0, "#fff7ae"); beam.addColorStop(1, "#fff7ae00");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(0, -163, 190, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -163, 15, 0, 7); ctx.fill();
  } else {
    ctx.translate(-10, 0);
    ctx.fillStyle = "#607d8b";
    ctx.beginPath(); ctx.moveTo(-150, 110); ctx.lineTo(-70, -160); ctx.lineTo(90, -160); ctx.lineTo(160, 110); ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(0, -160, 0, 120);
    fall.addColorStop(0, "#b3e5fc"); fall.addColorStop(1, "#29b6f6");
    ctx.fillStyle = fall; ctx.fillRect(-34, -158, 68, 258);
    ctx.fillStyle = "#ffffffcc";
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-52 + i * 17, 112, 15, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#ff9ecb";
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-130 + i * 32, -168, 9, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

function drawShortcut(ctx, track) {
  ctx.save(); ctx.lineCap = "round";
  ctx.strokeStyle = "#c9a06b"; ctx.lineWidth = 104;
  ctx.beginPath(); ctx.moveTo(track.cut.ax, track.cut.ay); ctx.lineTo(track.cut.bx, track.cut.by); ctx.stroke();
  ctx.strokeStyle = "#a87f4e"; ctx.lineWidth = 88; ctx.setLineDash([26, 30]);
  ctx.beginPath(); ctx.moveTo(track.cut.ax, track.cut.ay); ctx.lineTo(track.cut.bx, track.cut.by); ctx.stroke();
  ctx.restore();
}

function drawStartFinish(ctx, track) {
  const s = track.samples[0];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  const w = track.width, cell = w / 8;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#111827" : "#ffffff";
    ctx.fillRect(-18 + r * 12, -w / 2 + c * cell, 12, cell);
  }
  ctx.fillStyle = "#ffffff"; ctx.font = "900 25px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText("FINISH", 0, -34); ctx.restore();
  // painted grid boxes behind the line
  ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 4;
  for (let slot = 0; slot < 8; slot++) {
    const back = 70 + Math.floor(slot / 2) * 74, lane = slot % 2 === 0 ? -38 : 38;
    ctx.strokeRect(-back - 30, lane - 24, 60, 48);
    ctx.fillStyle = "#ffffffdd"; ctx.font = "900 20px Trebuchet MS, sans-serif";
    ctx.fillText(String(slot + 1), -back, lane + 7);
  }
  ctx.restore();
}

function drawBoostPads(ctx, race) {
  for (const pad of race.boostPads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = "#ff7b1c";
    ctx.beginPath(); ctx.roundRect(-34, -44, 68, 88, 12); ctx.fill();
    ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (const off of [-16, 8]) {
      ctx.beginPath(); ctx.moveTo(off - 12, -26); ctx.lineTo(off + 12, 0); ctx.lineTo(off - 12, 26); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawItemBoxes(ctx, race) {
  for (const box of race.itemBoxes) {
    if (box.timer > 0) continue;
    const bob = Math.sin(race.time * 4 + box.x * 0.01) * 5;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(race.time * 1.6 + box.x);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    glow.addColorStop(0, "#ffe66dcc"); glow.addColorStop(1, "#ffe66d00");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
    const grad = ctx.createLinearGradient(-24, -24, 24, 24);
    grad.addColorStop(0, "#7bedff"); grad.addColorStop(0.5, "#ff9ecb"); grad.addColorStop(1, "#ffd166");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(-25, -25, 50, 50, 10); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.stroke();
    ctx.rotate(-(race.time * 1.6 + box.x));
    ctx.fillStyle = "#17203a"; ctx.font = "900 34px Trebuchet MS, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 2);
    ctx.restore();
  }
}

function drawHazards(ctx, race) {
  for (const h of race.hazards) {
    ctx.save(); ctx.translate(h.x, h.y);
    ctx.fillStyle = "#00000035"; ctx.beginPath(); ctx.ellipse(3, 7, 20, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#6d4c2f"; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(19, 0); ctx.stroke();
    ctx.fillStyle = "#2e7d4f";
    ctx.beginPath(); ctx.ellipse(0, -19, 12, 6, -0.5, 0, 7); ctx.fill();
    ctx.restore();
  }
}

export function drawKart(ctx, kart, time, showName = true) {
  ctx.save(); ctx.translate(kart.x, kart.y);
  ctx.fillStyle = "#00000040";
  ctx.beginPath(); ctx.ellipse(5, 10, 34, 17, kart.angle, 0, 7); ctx.fill();
  if (kart.shield > 0) {
    ctx.strokeStyle = "#ff9ecbcc"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 46 + Math.sin(time * 6) * 3, 0, 7); ctx.stroke();
  }
  if (kart.crown > 0) {
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 66);
    glow.addColorStop(0, "#ffd700aa"); glow.addColorStop(1, "#ffd70000");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 66, 0, 7); ctx.fill();
  }
  ctx.rotate(kart.angle);
  if (kart.boost > 0) {
    const flame = 26 + Math.sin(time * 42 + kart.id) * 9 + kart.boostTier * 7;
    const grad = ctx.createLinearGradient(-26, 0, -26 - flame, 0);
    grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.35, "#ffb340"); grad.addColorStop(1, "#ff4d2e00");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-24, -11); ctx.lineTo(-26 - flame, 0); ctx.lineTo(-24, 11); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#17203a";
  for (const [wx, wy] of [[18, -22], [18, 22], [-18, -23], [-18, 23]]) {
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(kart.steer * 0.4);
    ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 5); ctx.fill();
    ctx.fillStyle = "#dfe6ee"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
    ctx.restore(); ctx.fillStyle = "#17203a";
  }
  const body = ctx.createLinearGradient(-28, -20, 30, 20);
  body.addColorStop(0, kart.color); body.addColorStop(1, shade(kart.color, -42));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.quadraticCurveTo(30, -19, 8, -20);
  ctx.lineTo(-20, -20); ctx.quadraticCurveTo(-32, -12, -32, 0);
  ctx.quadraticCurveTo(-32, 12, -20, 20); ctx.lineTo(8, 20);
  ctx.quadraticCurveTo(30, 19, 34, 0); ctx.fill();
  ctx.strokeStyle = "#ffffff88"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(10, -5, 22, 10, 5); ctx.fill(); // nose stripe
  ctx.fillStyle = shade(kart.color, -70);
  ctx.beginPath(); ctx.roundRect(-30, -19, 10, 38, 4); ctx.fill(); // rear wing
  ctx.fillStyle = "#2f3542";
  ctx.beginPath(); ctx.ellipse(-7, 0, 14, 12, 0, 0, 7); ctx.fill(); // seat
  ctx.fillStyle = shade(kart.color, -25);
  ctx.beginPath(); ctx.ellipse(-9, 0, 9, 11, 0, 0, 7); ctx.fill(); // driver suit
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-3, 0, 9.5, 0, 7); ctx.fill();
  ctx.strokeStyle = kart.color; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(-3, 0, 9.5, -0.7, 0.7); ctx.stroke();
  ctx.fillStyle = "#17203a";
  ctx.beginPath(); ctx.ellipse(2.5, 0, 4, 6.5, 0, 0, 7); ctx.fill(); // visor
  ctx.fillStyle = "#ffffff"; ctx.font = "900 14px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(kart.id + 1), -25, 0);
  ctx.restore();
  if (kart.id !== 0 && showName) {
    ctx.save();
    ctx.font = "800 14px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#00000088";
    const w = ctx.measureText(kart.name).width + 14;
    ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 58, w, 20, 9); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(kart.name, kart.x, kart.y - 43);
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(kart.x, kart.y - 56 + Math.sin(time * 5) * 4);
    ctx.fillStyle = "#ffd700"; ctx.strokeStyle = "#17203a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-13, -6); ctx.lineTo(13, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawWorld(ctx, race) {
  const player = race.karts[0];
  const lookAhead = race.state === "menu" ? 0 : 0.32;
  const cam = {
    x: player.x + Math.cos(player.angle) * Math.abs(player.speed) * lookAhead,
    y: player.y + Math.sin(player.angle) * Math.abs(player.speed) * lookAhead,
  };
  if (race.camera) { cam.x = race.camera.x; cam.y = race.camera.y; }
  const zoom = race.zoom || 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, race, cam);
  drawShortcut(ctx, race.track);
  strokeTrack(ctx, race.track, race.track.width + 26, "#f5f6fa");
  strokeTrack(ctx, race.track, race.track.width + 26, race.track.kerb, [42, 42]);
  strokeTrack(ctx, race.track, race.track.width, race.track.road);
  strokeTrack(ctx, race.track, race.track.width - 34, race.track.road2);
  strokeTrack(ctx, race.track, 5, "#ffffff55", [34, 40], -race.time * 30);
  drawBoostPads(ctx, race);
  drawStartFinish(ctx, race.track);
  drawItemBoxes(ctx, race);
  drawHazards(ctx, race);
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, race.time, race.state === "race" || race.state === "paused");
  ctx.restore();
  if (race.squall > 0) drawRain(ctx, race.time);
  if (player.boost > 0 && race.state === "race") drawSpeedLines(ctx, race.time);
}

function drawRain(ctx, time) {
  ctx.save();
  ctx.fillStyle = "#2b4c7e33"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = "#bfe6ffcc"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 + time * 620) % (VIEW_W + 120) - 60;
    const y = (i * 97 + time * 900) % (VIEW_H + 80) - 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 13, y + 34); ctx.stroke();
  }
  ctx.restore();
}

function drawSpeedLines(ctx, time) {
  ctx.save(); ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2 + Math.sin(time * 9 + i) * 0.05;
    const r1 = 470 + (i % 3) * 55, r2 = r1 + 85;
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 + Math.cos(a) * r1, VIEW_H / 2 + Math.sin(a) * r1 * 0.62);
    ctx.lineTo(VIEW_W / 2 + Math.cos(a) * r2, VIEW_H / 2 + Math.sin(a) * r2 * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

// Six original items: comeback-weighted rolls, readable icons, one spin per hit.
export const ITEMS = [
  { id: "chili", name: "ROCKET CHILI", icon: "⚡", color: "#ff4d2e", blurb: "Instant boost" },
  { id: "coconut", name: "COCONUT BOMB", icon: "●", color: "#8a5a33", blurb: "Drop a spin hazard" },
  { id: "shield", name: "FRANGIPANI SHIELD", icon: "♥", color: "#ff9ecb", blurb: "Block one hit" },
  { id: "squall", name: "MONSOON SQUALL", icon: "☂", color: "#4db6ff", blurb: "Rain slows rivals ahead" },
  { id: "mango", name: "MAGNET MANGO", icon: "◎", color: "#ffb340", blurb: "Slipstream pull to rival" },
  { id: "durian", name: "GOLDEN DURIAN", icon: "♛", color: "#ffd700", blurb: "Brief crown speed" },
];

export function rollItem(position, fieldSize, rnd = Math.random) {
  const behind = fieldSize <= 1 ? 0 : (position - 1) / (fieldSize - 1);
  const weights = [
    3 + behind * 2,          // chili: useful anywhere
    3.2 - behind * 1.4,      // coconut: leader's defence
    2.4,                     // shield
    behind * behind * 4.5,   // squall: only from behind
    1 + behind * 3.4,        // mango: comeback pull
    behind > 0.55 ? 1.6 : 0.12, // durian: rare crown
  ];
  let total = weights.reduce((a, b) => a + b, 0), pick = rnd() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return ITEMS[i];
  }
  return ITEMS[0];
}

export function useItem(race, kart) {
  const item = kart.item;
  if (!item || kart.spin > 0 || kart.finished) return false;
  kart.item = null;
  if (item.id === "chili") { kart.boost = Math.max(kart.boost, 1.5); kart.boostTier = 2; }
  if (item.id === "durian") { kart.crown = 3.2; kart.boost = Math.max(kart.boost, 3.2); kart.boostTier = 3; }
  if (item.id === "shield") { kart.shield = 9; }
  if (item.id === "coconut") {
    race.hazards.push({
      x: kart.x - Math.cos(kart.angle) * 46, y: kart.y - Math.sin(kart.angle) * 46,
      owner: kart.id, age: 0, life: 14,
    });
  }
  if (item.id === "squall") {
    race.squall = 2.2;
    for (const rival of race.karts) {
      if (rival !== kart && rival.progress > kart.progress && !rival.finished) {
        hitKart(race, rival, "squall");
      }
    }
  }
  if (item.id === "mango") {
    const ahead = race.karts
      .filter((r) => r !== kart && r.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    kart.magnet = ahead ? 2.4 : 1.2;
    kart.magnetTarget = ahead || null;
    kart.boost = Math.max(kart.boost, 1.2);
  }
  race.announce(kart, item.name + "!");
  race.sound.item(item.id);
  race.burst(kart.x, kart.y, item.color, 16);
  return true;
}

export function hitKart(race, kart, cause) {
  if (kart.finished || kart.spin > 0 || kart.crown > 0) return false;
  if (kart.shield > 0) {
    kart.shield = 0;
    race.announce(kart, "SHIELD BLOCK!");
    race.burst(kart.x, kart.y, "#ff9ecb", 18);
    return false;
  }
  kart.spin = 0.95; // exactly one full spin, then control returns
  kart.spinCause = cause;
  kart.boost = 0;
  race.burst(kart.x, kart.y, "#ffffff", 14);
  race.sound.hit();
  return true;
}

export const CONFIG = Object.freeze({
  // Physics values are expressed in CSS pixels and seconds.
  gravity: 980,
  initialLives: 3,
  maxBalloons: 2,
  firstSpawnDelay: 1.25,
  spawnInterval: 2.65,
  balloonSpeed: 82,
  balloonSpeedPerPoint: 1.4,
  balloonRadius: 27,
  projectileRadius: 12,
  projectileMaxAge: 5.5,
  trajectoryStep: 0.055,
  trajectoryMaxTime: 4.5,
  maxParticles: 190,
  maxProjectiles: 5,
  cannonXRatio: 0.15,
  groundRatio: 0.755,
  spikeStartRatio: 0.725,
  spikeBarHeight: 49,
  spikeLength: 76,
  colors: {
    skyTop: "#70eee8",
    skyBottom: "#bafff4",
    ground: "#78f65a",
    groundEdge: "#111414",
    balloon: ["#ee4942", "#ffd15a", "#35df38", "#4c9cff", "#bb70ed", "#ff8b46"]
  }
});

export function worldScale(height) {
  return Math.max(0.52, Math.min(1.35, height / 900));
}

export function formatScore(value) {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}
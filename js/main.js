import { Game } from "./game.js";
import { InputController } from "./input.js";
import { AudioEngine } from "./audio.js";
import { UIController } from "./ui.js";

// ===================================
// INITIALISE HTML ELEMENTS
// ===================================

const canvas = document.getElementById("gameCanvas");

const startOverlay = document.getElementById("startOverlay");
const startButton = document.getElementById("startButton");

// ===================================
// INITIALISE GAME SYSTEMS
// ===================================

const audio = new AudioEngine();
const ui = new UIController();
const game = new Game(canvas, audio, ui);

// The game must not advance until Start Game is clicked.
let hasStarted = false;

// ===================================
// INPUT CONTROLLER
// ===================================

const input = new InputController(canvas, {
  canAim: () =>
    hasStarted && game.state === "playing",

  getAimPoint: () => game.aim,

  setAimPoint: (point) =>
    game.setAimPoint(point),

  getAimBounds: () =>
    game.getAimBounds(),

  getScale: () =>
    game.getScale(),

  onFire: () =>
    game.fire(),

  onInteraction: () =>
    audio.unlock()
});

// ===================================
// EXISTING UI CALLBACKS
// ===================================

ui.setCallbacks({
  onRestart: () => {
    audio.playButton();

    game.restart();

    input.reset();
  },

  onMute: async () => {
    await audio.unlock();

    const muted = audio.toggleMute();

    ui.setMuted(muted);

    audio.playButton();
  }
});

// ===================================
// PART 2 — START GAME
// ===================================

startButton.addEventListener(
  "click",
  () => {
    // Prevent the game from starting more than once.
    if (hasStarted) return;

    hasStarted = true;

    // Hide the welcome screen.
    startOverlay.classList.add("is-hidden");

    // Reset pointer interaction.
    input.reset();

    // Unlock audio following the user's click.
    void audio.unlock().then(() => {
      audio.playButton();
    });
  },
  { once: true }
);

// ===================================
// GAME ANIMATION LOOP
// ===================================

let previousTime = performance.now();
let animationFrame = 0;

function frame(now) {
  // Calculate delta time.
  // Clamp long pauses caused by switching browser tabs.
  const dt = Math.min(
    0.04,
    Math.max(0, (now - previousTime) / 1000)
  );

  previousTime = now;

  // PART 2:
  // Gameplay updates only after clicking Start Game.
  if (hasStarted) {
    game.update(dt);
  }

  // Rendering continues even before the game starts.
  game.render();

  animationFrame = window.requestAnimationFrame(frame);
}

// ===================================
// INITIAL PAGE SETUP
// ===================================

// Initialise the sound-control label.
ui.setMuted(false);

// Start rendering immediately.
// Gameplay remains paused until Start Game is clicked.
animationFrame = window.requestAnimationFrame(frame);

// ===================================
// CLEANUP
// ===================================

window.addEventListener(
  "pagehide",
  () => {
    window.cancelAnimationFrame(animationFrame);

    input.destroy();
    game.destroy();
    audio.destroy();
  },
  { once: true }
);
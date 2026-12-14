import { formatScore, worldScale } from "./config.js";

const HEART_PIXELS = [
  "01100110",
  "11111111",
  "11111111",
  "11111111",
  "01111110",
  "00111100",
  "00011000"
];

function drawPixelHeart(ctx, x, y, cell, alpha = 1, scale = 1) {
  const step = cell * scale;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (let row = 0; row < HEART_PIXELS.length; row += 1) {
    for (let column = 0; column < HEART_PIXELS[row].length; column += 1) {
      if (HEART_PIXELS[row][column] !== "1") continue;

      const hasNeighbourOutside = [
        HEART_PIXELS[row - 1]?.[column],
        HEART_PIXELS[row + 1]?.[column],
        HEART_PIXELS[row]?.[column - 1],
        HEART_PIXELS[row]?.[column + 1]
      ].some((value) => value !== "1");

      if (hasNeighbourOutside) {
        ctx.fillStyle = "#171c20";
        ctx.fillRect(
          x + column * step - step * 0.12,
          y + row * step - step * 0.12,
          step * 1.24,
          step * 1.24
        );
      }

      ctx.fillStyle = "#f21d18";
      ctx.fillRect(
        x + column * step + step * 0.07,
        y + row * step + step * 0.07,
        step * 0.88,
        step * 0.88
      );
    }
  }

  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.fillRect(x + step * 1.1, y + step * 1.0, step * 0.75, step * 0.7);
  ctx.fillRect(x + step * 2.1, y + step * 1.0, step * 0.45, step * 0.7);

  ctx.restore();
}

export function drawHUD(ctx, game, width, height, effects) {
  const scale = worldScale(height);
  const left = 42 * scale;
  const top = 24 * scale;

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#030d0d";
  ctx.font = `900 ${Math.max(22, 35 * scale)}px "Trebuchet MS", "Comic Sans MS", cursive`;
  ctx.shadowColor = "rgba(0, 71, 69, .12)";
  ctx.shadowBlur = 1;

  ctx.fillText(
    `High Score: ${formatScore(game.highScore)}`,
    left,
    top
  );

  ctx.fillText(
    `Score: ${formatScore(game.score)}`,
    left,
    top + 45 * scale
  );

  ctx.restore();

  const cell = 5.1 * scale;
  const heartWidth = cell * 8.0;
  const totalWidth = heartWidth * 3 + 17 * scale * 2;
  const startX = width * 0.5 - totalWidth * 0.5;
  const heartY = 29 * scale;

  for (let index = 0; index < game.lives; index += 1) {
    drawPixelHeart(
      ctx,
      startX + index * (heartWidth + 17 * scale),
      heartY,
      cell
    );
  }

  for (const pop of effects.heartPops) {
    const progress = Math.min(1, pop.age / pop.life);
    const popScale = 1 + Math.sin(progress * Math.PI) * 0.34;
    const alpha = Math.max(0, 1 - progress);
    const x = startX + pop.index * (heartWidth + 17 * scale);

    drawPixelHeart(ctx, x, heartY, cell, alpha, popScale);
  }

  if (game.score > 0 && game.scoreFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.scoreFlash * 2.5);
    ctx.fillStyle = "#fff6a5";
    ctx.font = `900 ${15 * scale}px "Trebuchet MS", sans-serif`;
    ctx.fillText("+1", left + 158 * scale, top + 51 * scale);
    ctx.restore();
  }
}

export class UIController {
  constructor() {
    this.overlay = document.getElementById("gameOverOverlay");
    this.finalScore = document.getElementById("finalScore");
    this.finalHighScore = document.getElementById("finalHighScore");
    this.restartButton = document.getElementById("restartButton");
    this.muteButton = document.getElementById("muteButton");
    this.muteLabel = document.getElementById("muteLabel");
    this.aimHint = document.getElementById("aimHint");

    this.onRestart = null;
    this.onMute = null;

    this.restartButton.addEventListener("click", () => {
      this.onRestart?.();
    });

    this.muteButton.addEventListener("click", () => {
      this.onMute?.();
    });
  }

  setCallbacks({ onRestart, onMute }) {
    this.onRestart = onRestart;
    this.onMute = onMute;
  }

  showGameOver(score, highScore) {
    this.finalScore.textContent = formatScore(score);
    this.finalHighScore.textContent = formatScore(highScore);
    this.overlay.classList.remove("is-hidden");
  }

  hideGameOver() {
    this.overlay.classList.add("is-hidden");
  }

  setMuted(muted) {
    this.muteLabel.textContent = muted ? "Sound off" : "Sound on";

    this.muteButton.setAttribute(
      "aria-label",
      muted ? "Unmute sound" : "Mute sound"
    );

    this.muteButton.title = muted ? "Unmute sound" : "Mute sound";

    this.muteButton.querySelector(".speaker-icon").textContent =
      muted ? "×" : "♪";
  }

  setHint(text) {
    this.aimHint.textContent = text;
  }
}
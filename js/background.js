import { CONFIG, worldScale } from "./config.js";

/**
 * Returns the local time period, unless a preview is selected with
 * ?tod=morning, ?tod=day, ?tod=evening, or ?tod=night.
 */
export function getTimeOfDay(date = new Date()) {
  const preview = new URLSearchParams(window.location.search)
    .get("tod")
    ?.toLowerCase();

  if (["morning", "day", "evening", "night"].includes(preview)) {
    return preview;
  }

  const hour = date.getHours();

  if (hour >= 5 && hour < 9) return "morning";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "evening";

  return "night";
}

function getSceneTheme(period) {
  const themes = {
    morning: {
      skyTop: "#f5a77f",
      skyMiddle: "#ffd0a0",
      skyBottom: "#fff0c5",
      cloudFill: "rgba(255, 244, 226, .78)",
      cloudHighlight: "rgba(255, 255, 255, .42)",
      groundTop: "#a5db70",
      groundBottom: "#6dbd59",
      sun: "#fff0a6"
    },

    day: {
      skyTop: CONFIG.colors.skyTop,
      skyMiddle: "#9af6ef",
      skyBottom: CONFIG.colors.skyBottom,
      cloudFill: "rgba(245, 255, 255, .50)",
      cloudHighlight: "rgba(255, 255, 255, .20)",
      groundTop: "#7cf45e",
      groundBottom: "#70f451",
      sun: "#fff3b0"
    },

    evening: {
      skyTop: "#754d83",
      skyMiddle: "#e58176",
      skyBottom: "#ffc18d",
      cloudFill: "rgba(255, 205, 185, .48)",
      cloudHighlight: "rgba(255, 229, 210, .25)",
      groundTop: "#648a54",
      groundBottom: "#334b43",
      sun: "#ffbd78"
    },

    night: {
      skyTop: "#07152d",
      skyMiddle: "#142b4c",
      skyBottom: "#344966",
      cloudFill: "rgba(91, 113, 143, .30)",
      cloudHighlight: "rgba(169, 190, 216, .12)",
      groundTop: "#355b4b",
      groundBottom: "#1c382f",
      moon: "#f2f0d8"
    }
  };

  return themes[period] ?? themes.day;
}

/**
 * Shared terrain function used for drawing,
 * cannon placement and collisions.
 */
export function terrainHeight(x, width, height) {
  const ratio = Math.max(
    0,
    Math.min(1, x / Math.max(1, width))
  );

  const waveA =
    Math.sin(ratio * Math.PI * 2.0 + 0.45) *
    height * 0.014;

  const waveB =
    Math.sin(ratio * Math.PI * 5.2 + 1.1) *
    height * 0.006;

  const gentleSlope = ratio * height * 0.006;

  return Math.max(
    height * 0.68,
    Math.min(
      height * 0.82,
      height * CONFIG.groundRatio +
      waveA +
      waveB +
      gentleSlope
    )
  );
}

export function getSpikeGeometry(width, height) {
  const scale = worldScale(height);

  const x = width * CONFIG.spikeStartRatio;
  const barHeight = CONFIG.spikeBarHeight * scale;
  const spikeLength = CONFIG.spikeLength * scale;

  const count = 8;
  const inset = 20 * scale;

  const usable = Math.max(
    1,
    width - x - inset * 2
  );

  const spikeXs = Array.from(
    { length: count },
    (_, index) =>
      x + inset + (usable * index) / (count - 1)
  );

  return {
    x,
    y: 0,
    width: width - x,
    barHeight,
    spikeLength,
    bottomY: barHeight + spikeLength,
    spikeXs,
    scale
  };
}

function drawCloud(ctx, x, y, scale, drift, theme) {
  ctx.save();

  ctx.translate(x + drift, y);
  ctx.scale(scale, scale);

  ctx.shadowColor = "rgba(25, 42, 68, .12)";
  ctx.shadowBlur = 12;

  ctx.fillStyle = theme.cloudFill;

  ctx.beginPath();

  ctx.ellipse(-43, 7, 48, 27, -0.1, 0, Math.PI * 2);
  ctx.ellipse(-9, -13, 38, 37, 0, 0, Math.PI * 2);
  ctx.ellipse(31, -6, 43, 32, 0.08, 0, Math.PI * 2);
  ctx.ellipse(64, 12, 43, 24, 0.08, 0, Math.PI * 2);
  ctx.ellipse(4, 17, 73, 23, 0, 0, Math.PI * 2);

  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = theme.cloudHighlight;

  ctx.beginPath();

  ctx.ellipse(-15, -14, 28, 18, -0.2, Math.PI, Math.PI * 2);
  ctx.ellipse(31, -7, 25, 16, 0.1, Math.PI, Math.PI * 2);

  ctx.fill();

  ctx.restore();
}

function drawStars(ctx, width, height, elapsed) {
  ctx.save();

  for (let i = 0; i < 64; i += 1) {
    const x =
      ((i * 137.508) % 997) / 997 * width;

    const y =
      (0.035 + (((i * 73.17) % 587) / 587) * 0.48) *
      height;

    const radius =
      (i % 5 === 0 ? 2 : 1.15) *
      worldScale(height);

    const alpha =
      0.55 + 0.35 * Math.sin(elapsed * 1.8 + i * 1.7);

    ctx.globalAlpha = Math.max(0.18, alpha);
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSun(ctx, width, height, theme, period) {
  const x = width * (period === "evening" ? 0.76 : 0.79);

  const y = height * (
    period === "morning" ? 0.22 :
    period === "evening" ? 0.34 :
    0.18
  );

  const radius = Math.max(
    24,
    Math.min(width, height) * 0.055
  );

  ctx.save();

  const glow = ctx.createRadialGradient(
    x,
    y,
    radius * 0.25,
    x,
    y,
    radius * 2.5
  );

  glow.addColorStop(0, "rgba(255, 226, 160, .40)");
  glow.addColorStop(1, "rgba(255, 226, 160, 0)");

  ctx.fillStyle = glow;

  ctx.beginPath();
  ctx.arc(x, y, radius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sun;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMoon(ctx, width, height, theme) {
  const x = width * 0.79;
  const y = height * 0.19;

  const radius = Math.max(
    20,
    Math.min(width, height) * 0.045
  );

  ctx.save();

  ctx.shadowColor = "rgba(237, 242, 255, .45)";
  ctx.shadowBlur = radius * 1.2;

  ctx.fillStyle = theme.moon;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Paint a sky-coloured circle over the moon to form a crescent.
  ctx.shadowBlur = 0;
  ctx.fillStyle = theme.skyTop;

  ctx.beginPath();

  ctx.arc(
    x + radius * 0.42,
    y - radius * 0.24,
    radius * 0.88,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.restore();
}

function drawGround(ctx, width, height, theme) {
  const scale = worldScale(height);

  ctx.beginPath();

  ctx.moveTo(
    0,
    terrainHeight(0, width, height)
  );

  for (let x = 0; x <= width + 10; x += 9 * scale) {
    ctx.lineTo(
      x,
      terrainHeight(x, width, height)
    );
  }

  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();

  const groundGradient = ctx.createLinearGradient(
    0,
    height * 0.72,
    0,
    height
  );

  groundGradient.addColorStop(0, theme.groundTop);
  groundGradient.addColorStop(1, theme.groundBottom);

  ctx.fillStyle = groundGradient;
  ctx.fill();

  ctx.beginPath();

  ctx.moveTo(
    0,
    terrainHeight(0, width, height)
  );

  for (let x = 0; x <= width + 10; x += 8 * scale) {
    ctx.lineTo(
      x,
      terrainHeight(x, width, height)
    );
  }

  ctx.strokeStyle = CONFIG.colors.groundEdge;
  ctx.lineWidth = 17 * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.stroke();
}

function drawMetalSpike(ctx, x, top, length, scale, variant) {
  ctx.save();

  ctx.translate(x, top);

  ctx.beginPath();

  ctx.moveTo(-7 * scale, 0);
  ctx.lineTo(7 * scale, 0);
  ctx.lineTo(5 * scale, length * 0.76);
  ctx.lineTo(0, length);
  ctx.lineTo(-5 * scale, length * 0.76);

  ctx.closePath();

  const metal = ctx.createLinearGradient(
    -8 * scale,
    0,
    8 * scale,
    0
  );

  metal.addColorStop(0, "#697579");
  metal.addColorStop(0.28, "#d4dcdd");
  metal.addColorStop(0.54, "#8e9a9e");
  metal.addColorStop(0.82, "#c8d0d1");
  metal.addColorStop(1, "#596468");

  ctx.fillStyle = metal;
  ctx.strokeStyle = "rgba(42, 52, 56, .8)";
  ctx.lineWidth = 1.4 * scale;

  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,.65)";
  ctx.lineWidth = 1.2 * scale;

  ctx.beginPath();
  ctx.moveTo(-3 * scale, 3 * scale);
  ctx.lineTo(-2 * scale, length * 0.69);
  ctx.stroke();

  if (variant % 3 === 1) {
    ctx.strokeStyle = "rgba(55,65,69,.55)";

    ctx.beginPath();
    ctx.moveTo(-4 * scale, length * 0.72);
    ctx.lineTo(4 * scale, length * 0.81);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpikes(ctx, width, height) {
  const geometry = getSpikeGeometry(width, height);

  const s = geometry.scale;
  const { x, barHeight, spikeLength } = geometry;

  geometry.spikeXs.forEach((spikeX, index) => {
    drawMetalSpike(
      ctx,
      spikeX,
      barHeight - 1 * s,
      spikeLength,
      s,
      index
    );
  });

  ctx.save();

  ctx.shadowColor = "rgba(15, 28, 32, .22)";
  ctx.shadowBlur = 7 * s;
  ctx.shadowOffsetY = 3 * s;

  const barGradient = ctx.createLinearGradient(
    0,
    0,
    0,
    barHeight
  );

  barGradient.addColorStop(0, "#111719");
  barGradient.addColorStop(0.45, "#30373a");
  barGradient.addColorStop(1, "#171d20");

  ctx.fillStyle = barGradient;

  ctx.beginPath();

  ctx.roundRect(
    x,
    0,
    width - x,
    barHeight + 4 * s,
    8 * s
  );

  ctx.fill();

  ctx.restore();

  geometry.spikeXs.forEach((spikeX, index) => {
    const cy = barHeight * 0.49;
    const radius = 11.5 * s;

    const bolt = ctx.createRadialGradient(
      spikeX - 3 * s,
      cy - 4 * s,
      1,
      spikeX,
      cy,
      radius
    );

    bolt.addColorStop(0, "#f2f5f5");
    bolt.addColorStop(0.55, "#aab3b6");
    bolt.addColorStop(1, "#687276");

    ctx.fillStyle = bolt;

    ctx.beginPath();
    ctx.arc(spikeX, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(8,13,15,.85)";
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();

    if (index % 2 === 1) {
      ctx.strokeStyle = "rgba(36,43,46,.55)";
      ctx.lineWidth = 1.2 * s;

      ctx.beginPath();

      ctx.moveTo(
        spikeX - 5 * s,
        cy + 6 * s
      );

      ctx.lineTo(
        spikeX + 5 * s,
        cy - 6 * s
      );

      ctx.stroke();
    }
  });
}

/**
 * Draws the complete scene using the current local time
 * or the ?tod= preview parameter.
 */
export function drawBackground(ctx, width, height, elapsed = 0) {
  const period = getTimeOfDay();
  const theme = getSceneTheme(period);

  // Sky
  const sky = ctx.createLinearGradient(
    0,
    0,
    0,
    height
  );

  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.58, theme.skyMiddle);
  sky.addColorStop(1, theme.skyBottom);

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Sun or moon and stars
  if (period === "night") {
    drawStars(ctx, width, height, elapsed);
    drawMoon(ctx, width, height, theme);
  } else {
    drawSun(ctx, width, height, theme, period);
  }

  // Clouds
  const drift =
    Math.sin(elapsed * 0.13) *
    7 *
    worldScale(height);

  drawCloud(
    ctx,
    width * 0.17,
    height * 0.16,
    worldScale(height) * 1.35,
    drift,
    theme
  );

  drawCloud(
    ctx,
    width * 0.51,
    height * 0.11,
    worldScale(height) * 1.02,
    -drift * 0.65,
    theme
  );

  drawCloud(
    ctx,
    width * 0.82,
    height * 0.25,
    worldScale(height) * 0.76,
    drift * 0.45,
    theme
  );

  // Ground and obstacles
  drawGround(ctx, width, height, theme);
  drawSpikes(ctx, width, height);
}
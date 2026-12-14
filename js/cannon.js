import { worldScale } from "./config.js";

export function getCannonPose(width, height, terrainHeight, angle = -0.3) {
  const scale = worldScale(height);
  const baseX = width * 0.15;
  const groundY = terrainHeight(baseX, width, height);
  const pivot = { x: baseX, y: groundY - 54 * scale };

  return {
    pivot,
    angle,
    barrelLength: 112 * scale,
    scale,
    groundY,
    wheelX: baseX - 4 * scale,
    wheelY: groundY - 25 * scale
  };
}

function drawWheel(ctx, x, y, radius, scale) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#63351f";
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#a85d2d";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#51301f";
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.76, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#6c3a21";
  ctx.lineWidth = 5 * scale;

  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2;

    ctx.beginPath();
    ctx.moveTo(
      Math.cos(angle) * radius * 0.14,
      Math.sin(angle) * radius * 0.14
    );
    ctx.lineTo(
      Math.cos(angle) * radius * 0.73,
      Math.sin(angle) * radius * 0.73
    );
    ctx.stroke();
  }

  ctx.fillStyle = "#42291e";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCannon(ctx, pose) {
  const {
    pivot,
    angle,
    barrelLength,
    scale: s,
    wheelX,
    wheelY,
    groundY
  } = pose;

  ctx.save();

  ctx.fillStyle = "#8a4c28";
  ctx.beginPath();
  ctx.moveTo(wheelX - 23 * s, groundY - 42 * s);
  ctx.lineTo(wheelX + 28 * s, groundY - 49 * s);
  ctx.lineTo(wheelX + 42 * s, groundY - 31 * s);
  ctx.lineTo(wheelX - 14 * s, groundY - 18 * s);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#4a2b1d";
  ctx.lineWidth = 3 * s;
  ctx.stroke();

  drawWheel(ctx, wheelX, wheelY, 24 * s, s);
  ctx.restore();

  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(angle);

  const barrelGradient = ctx.createLinearGradient(
    0, -21 * s,
    0, 22 * s
  );

  barrelGradient.addColorStop(0, "#788084");
  barrelGradient.addColorStop(0.25, "#4d5559");
  barrelGradient.addColorStop(0.74, "#3b4246");
  barrelGradient.addColorStop(1, "#20282b");

  ctx.fillStyle = barrelGradient;
  ctx.strokeStyle = "#252b2e";
  ctx.lineWidth = 3 * s;

  ctx.beginPath();
  ctx.moveTo(-25 * s, -18 * s);
  ctx.quadraticCurveTo(-31 * s, -18 * s, -31 * s, -9 * s);
  ctx.lineTo(-31 * s, 12 * s);
  ctx.quadraticCurveTo(-30 * s, 21 * s, -20 * s, 21 * s);
  ctx.lineTo(barrelLength - 5 * s, 15 * s);
  ctx.lineTo(barrelLength, 11 * s);
  ctx.lineTo(barrelLength, -15 * s);
  ctx.lineTo(barrelLength - 9 * s, -20 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f3a93e";
  ctx.strokeStyle = "#a65e25";
  ctx.lineWidth = 1.8 * s;

  ctx.beginPath();
  ctx.moveTo(22 * s, -19 * s);
  ctx.lineTo(43 * s, -18 * s);
  ctx.lineTo(43 * s, 18 * s);
  ctx.lineTo(22 * s, 20 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 221, 126, .45)";
  ctx.fillRect(25 * s, -15 * s, 5 * s, 28 * s);

  ctx.fillStyle = "#242a2d";
  ctx.beginPath();
  ctx.ellipse(
    barrelLength - 2 * s, 0,
    13 * s, 21 * s,
    0, 0, Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = "#4f585d";
  ctx.beginPath();
  ctx.ellipse(
    barrelLength - 3 * s, 0,
    10 * s, 17 * s,
    0, 0, Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = "#101719";
  ctx.beginPath();
  ctx.ellipse(
    barrelLength - 1 * s, 0,
    7 * s, 13 * s,
    0, 0, Math.PI * 2
  );
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,.24)";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-18 * s, -12 * s);
  ctx.lineTo(barrelLength - 18 * s, -12 * s);
  ctx.stroke();

  ctx.restore();

  drawWheel(ctx, wheelX + 7 * s, wheelY + 1 * s, 22 * s, s);
}
import { CONFIG, worldScale } from "./config.js";

let nextBalloonId = 1;

export function createBalloon(x, y, speed, width, height) {
  const scale = worldScale(height);

  return {
    id: nextBalloonId++,
    x,
    y,
    previousX: x,
    previousY: y,
    radius: CONFIG.balloonRadius * scale * (0.9 + Math.random() * 0.18),
    speed,
    color: CONFIG.colors.balloon[
      Math.floor(Math.random() * CONFIG.colors.balloon.length)
    ],
    active: true,
    resolved: false,
    wobble: Math.random() * Math.PI * 2
  };
}

export function updateBalloon(balloon, dt) {
  balloon.previousX = balloon.x;
  balloon.previousY = balloon.y;
  balloon.y -= balloon.speed * dt;
  balloon.wobble += dt * 1.4;
}

export function drawBalloon(ctx, balloon, elapsed) {
  const r = balloon.radius;
  const sway = Math.sin(elapsed * 1.25 + balloon.wobble) * r * 0.035;

  ctx.save();
  ctx.translate(balloon.x + sway, balloon.y);

  // Shadow
  ctx.fillStyle = "rgba(35, 104, 105, .13)";
  ctx.beginPath();
  ctx.ellipse(3, r * 1.22, r * 0.33, r * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Balloon body
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.28);
  ctx.bezierCurveTo(-r * 0.78, -r * 1.34, -r * 1.02, -r * 0.62, -r * 0.87, r * 0.12);
  ctx.bezierCurveTo(-r * 0.75, r * 0.72, -r * 0.30, r * 1.00, 0, r * 1.04);
  ctx.bezierCurveTo(r * 0.30, r * 1.00, r * 0.75, r * 0.72, r * 0.87, r * 0.12);
  ctx.bezierCurveTo(r * 1.02, -r * 0.62, r * 0.78, -r * 1.34, 0, -r * 1.28);
  ctx.closePath();

  const fill = ctx.createRadialGradient(
    -r * 0.34, -r * 0.55, r * 0.08,
    r * 0.10, -r * 0.05, r * 1.35
  );

  fill.addColorStop(0, lighten(balloon.color, 0.28));
  fill.addColorStop(0.42, balloon.color);
  fill.addColorStop(1, darken(balloon.color, 0.24));

  ctx.fillStyle = fill;
  ctx.strokeStyle = darken(balloon.color, 0.33);
  ctx.lineWidth = Math.max(1.4, r * 0.055);
  ctx.fill();
  ctx.stroke();

  // Glossy highlight
  ctx.strokeStyle = "rgba(255,255,255,.88)";
  ctx.lineWidth = Math.max(2.2, r * 0.13);
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(-r * 0.53, -r * 0.70);
  ctx.quadraticCurveTo(-r * 0.72, -r * 0.48, -r * 0.69, -r * 0.22);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,.48)";
  ctx.lineWidth = Math.max(1, r * 0.045);

  ctx.beginPath();
  ctx.moveTo(-r * 0.37, -r * 0.82);
  ctx.quadraticCurveTo(-r * 0.23, -r * 0.96, -r * 0.10, -r * 0.92);
  ctx.stroke();

  // Tied neck and string
  ctx.fillStyle = darken(balloon.color, 0.28);

  ctx.beginPath();
  ctx.moveTo(-r * 0.13, r * 0.94);
  ctx.lineTo(r * 0.13, r * 0.94);
  ctx.lineTo(0, r * 1.18);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(79, 103, 103, .82)";
  ctx.lineWidth = Math.max(1, r * 0.045);

  ctx.beginPath();
  ctx.moveTo(0, r * 1.17);
  ctx.bezierCurveTo(-r * 0.24, r * 1.42, r * 0.22, r * 1.57, 0, r * 1.92);
  ctx.stroke();

  ctx.restore();
}

function lighten(hex, amount) {
  return shiftColor(hex, amount);
}

function darken(hex, amount) {
  return shiftColor(hex, -amount);
}

function shiftColor(hex, amount) {
  const value = hex.replace("#", "");
  const number = Number.parseInt(value, 16);

  const channels = [
    (number >> 16) & 255,
    (number >> 8) & 255,
    number & 255
  ];

  const shifted = channels.map((channel) => {
    if (amount >= 0) {
      return Math.round(channel + (255 - channel) * amount);
    }

    return Math.round(channel * (1 + amount));
  });

  return `rgb(${shifted[0]}, ${shifted[1]}, ${shifted[2]})`;
}
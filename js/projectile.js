import { CONFIG, worldScale } from "./config.js";

let nextProjectileId = 1;

export function createProjectile(shot, height) {
  const scale = worldScale(height);

  return {
    id: nextProjectileId++,
    x: shot.origin.x,
    y: shot.origin.y,
    previousX: shot.origin.x,
    previousY: shot.origin.y,
    originX: shot.origin.x,
    originY: shot.origin.y,
    vx: shot.vx,
    vy: shot.vy,
    age: 0,
    angle: shot.angle,
    rotation: 0,
    radius: CONFIG.projectileRadius * scale,
    active: true,
    resolved: false
  };
}

export function updateProjectile(projectile, dt, gravity) {
  projectile.previousX = projectile.x;
  projectile.previousY = projectile.y;
  projectile.age += dt;

  projectile.x =
    projectile.originX + projectile.vx * projectile.age;

  projectile.y =
    projectile.originY +
    projectile.vy * projectile.age +
    0.5 * gravity * projectile.age * projectile.age;

  projectile.rotation += dt * 8.5;
}

export function drawProjectile(ctx, projectile) {
  const r = projectile.radius;

  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.rotate(projectile.rotation);

  const ball = ctx.createRadialGradient(
    -r * 0.35, -r * 0.42, r * 0.08,
    0, 0, r * 1.15
  );

  ball.addColorStop(0, "#fff3c1");
  ball.addColorStop(0.25, "#ffc25a");
  ball.addColorStop(0.68, "#e85c32");
  ball.addColorStop(1, "#7d2623");

  ctx.fillStyle = ball;
  ctx.strokeStyle = "#5e2822";
  ctx.lineWidth = Math.max(1.2, r * 0.15);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,.62)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.35, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
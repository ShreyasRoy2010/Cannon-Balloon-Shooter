import { CONFIG, worldScale } from "./config.js";

export class EffectsSystem {
  constructor() {
    this.particles = [];
    this.heartPops = [];
  }

  addBurst(x, y, kind, height, sourceColor = null) {
    const scale = worldScale(height);

    const balloonColors = [
      "#ff4f47",
      "#ffd44d",
      "#5ce65a",
      "#5caaff",
      "#c77af2",
      "#fff2d0"
    ];

    const palette = kind === "balloon" && sourceColor
      ? [sourceColor, ...balloonColors]
      : ["#ff5a32", "#ff9b35", "#ffd74d", "#fff1b0"];

    const count = kind === "balloon" ? 22 : 14;

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;

      const speed =
        (kind === "balloon" ? 85 : 115) *
        scale *
        (0.35 + Math.random() * 0.85);

      const life = 0.38 + Math.random() * 0.42;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: kind === "balloon" ? 90 * scale : 150 * scale,
        size: (kind === "balloon" ? 3.2 : 2.7) *
          scale *
          (0.55 + Math.random() * 0.75),
        color: palette[Math.floor(Math.random() * palette.length)],
        age: 0,
        life,
        alpha: 1,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 8
      });
    }

    if (kind !== "balloon") {
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: 8 * scale,
        color: "#fff3a2",
        age: 0,
        life: 0.16,
        alpha: 0.95,
        rotation: 0,
        spin: 0,
        flash: true
      });
    }

    this.trimParticles();
  }

  addTrail(x, y, height) {
    const scale = worldScale(height);

    this.particles.push({
      x: x + (Math.random() - 0.5) * 5 * scale,
      y: y + (Math.random() - 0.5) * 5 * scale,
      vx: (Math.random() - 0.5) * 25 * scale,
      vy: (Math.random() - 0.5) * 25 * scale + 20 * scale,
      gravity: 8 * scale,
      size: (3.5 + Math.random() * 3.5) * scale,
      color: Math.random() > 0.5 ? "#ff6a31" : "#ffc044",
      age: 0,
      life: 0.22 + Math.random() * 0.16,
      alpha: 0.82,
      rotation: 0,
      spin: 0
    });

    this.trimParticles();
  }

  addHeartPop(index, x, y, height) {
    this.heartPops.push({
      index,
      x,
      y,
      age: 0,
      life: 0.48,
      scale: worldScale(height)
    });
  }

  update(dt) {
    for (const particle of this.particles) {
      particle.age += dt;
      particle.vy += particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rotation += particle.spin * dt;
      particle.alpha = Math.max(
        0,
        1 - particle.age / particle.life
      );
    }

    this.particles = this.particles.filter(
      (particle) => particle.age < particle.life
    );

    for (const heart of this.heartPops) {
      heart.age += dt;
    }

    this.heartPops = this.heartPops.filter(
      (heart) => heart.age < heart.life
    );
  }

  draw(ctx) {
    for (const particle of this.particles) {
      const fade = particle.alpha;

      ctx.save();
      ctx.globalAlpha = fade;

      if (particle.flash) {
        ctx.fillStyle = particle.color;
        ctx.beginPath();

        ctx.arc(
          particle.x,
          particle.y,
          particle.size * (0.35 + particle.age / particle.life),
          0,
          Math.PI * 2
        );

        ctx.fill();
      } else {
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          particle.size,
          particle.size * 0.72,
          0,
          0,
          Math.PI * 2
        );

        ctx.fill();
      }

      ctx.restore();
    }
  }

  trimParticles() {
    const overflow =
      this.particles.length - CONFIG.maxParticles;

    if (overflow > 0) {
      this.particles.splice(0, overflow);
    }
  }

  clear() {
    this.particles.length = 0;
    this.heartPops.length = 0;
  }
}
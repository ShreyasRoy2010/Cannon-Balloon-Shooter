import { CONFIG, worldScale } from "./config.js";

import {
  terrainHeight,
  getSpikeGeometry,
  drawBackground
} from "./background.js";

import {
  getCannonPose,
  drawCannon
} from "./cannon.js";

import {
  createBalloon,
  updateBalloon,
  drawBalloon
} from "./balloons.js";

import {
  createProjectile,
  updateProjectile,
  drawProjectile
} from "./projectile.js";

import { EffectsSystem } from "./effects.js";

import {
  solveShot,
  predictTrajectory,
  sweptCircles,
  findGroundImpact,
  clamp
} from "./physics.js";

import { drawHUD } from "./ui.js";


export class Game {
  constructor(canvas, audio, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });

    this.audio = audio;
    this.ui = ui;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.elapsed = 0;

    this.state = "playing";

    this.score = 0;
    this.highScore = this.readHighScore();

    this.lives = CONFIG.initialLives;

    this.scoreFlash = 0;

    this.balloons = [];
    this.projectiles = [];

    this.effects = new EffectsSystem();

    this.spawnTimer = CONFIG.firstSpawnDelay;

    this.aim = { x: 0, y: 0 };

    this.lastShot = null;

    this.handleResize = this.resize.bind(this);

    window.addEventListener(
      "resize",
      this.handleResize,
      { passive: true }
    );

    this.resize();

    this.aim = {
      x: this.width * 0.70,
      y: this.height * 0.36
    };

    this.aim = this.clampAim(this.aim);
  }


  // ===================================
  // HIGH SCORE
  // ===================================

  readHighScore() {
    try {
      return Math.max(
        0,
        Number.parseInt(
          localStorage.getItem("cannonBalloonHighScore") ?? "0",
          10
        ) || 0
      );
    } catch (error) {
      return 0;
    }
  }


  saveHighScore() {
    try {
      localStorage.setItem(
        "cannonBalloonHighScore",
        String(this.highScore)
      );
    } catch (error) {
      // Gameplay still works when storage is unavailable.
    }
  }


  // ===================================
  // WORLD AND PHYSICS
  // ===================================

  gravity() {
    return CONFIG.gravity * (this.height / 900);
  }


  terrainAt(x) {
    return terrainHeight(
      x,
      this.width,
      this.height
    );
  }


  cannonPose(angle = -0.28) {
    return getCannonPose(
      this.width,
      this.height,
      this.terrainAt.bind(this),
      angle
    );
  }


  getScale() {
    return worldScale(this.height);
  }


  getAimBounds() {
    const pose = this.cannonPose();

    const margin = 25 * pose.scale;

    const minimumRise = Math.max(
      112 * pose.scale,
      this.height * 0.13
    );

    return {
      minX: Math.min(
        this.width - margin,
        pose.pivot.x +
          pose.barrelLength +
          25 * pose.scale
      ),

      maxX: this.width - margin,

      minY: this.height * 0.13,

      maxY: Math.max(
        this.height * 0.16,
        pose.pivot.y - minimumRise
      )
    };
  }


  clampAim(point) {
    const bounds = this.getAimBounds();

    return {
      x: clamp(
        point.x,
        bounds.minX,
        bounds.maxX
      ),

      y: clamp(
        point.y,
        bounds.minY,
        bounds.maxY
      )
    };
  }


  setAimPoint(point) {
    if (this.state !== "playing") return;

    this.aim = this.clampAim(point);
  }


  currentShot() {
    const pose = this.cannonPose();

    return solveShot(
      pose.pivot,
      this.aim,
      pose.barrelLength,
      this.gravity()
    );
  }


  // ===================================
  // PROJECTILE FIRING
  // ===================================

  fire() {
    if (
      this.state !== "playing" ||
      this.projectiles.length >= CONFIG.maxProjectiles
    ) {
      return;
    }

    const shot = this.currentShot();

    if (!shot) return;

    this.lastShot = shot;

    this.projectiles.push(
      createProjectile(shot, this.height)
    );

    this.audio.playShoot();
  }


  // ===================================
  // RESPONSIVE CANVAS
  // ===================================

  resize() {
    const rect = this.canvas.getBoundingClientRect();

    const nextWidth = Math.max(1, rect.width);
    const nextHeight = Math.max(1, rect.height);

    const oldWidth = this.width;
    const oldHeight = this.height;

    const sx = oldWidth > 0
      ? nextWidth / oldWidth
      : 1;

    const sy = oldHeight > 0
      ? nextHeight / oldHeight
      : 1;

    this.width = nextWidth;
    this.height = nextHeight;

    this.dpr = Math.min(
      2,
      Math.max(1, window.devicePixelRatio || 1)
    );

    this.canvas.width = Math.round(
      this.width * this.dpr
    );

    this.canvas.height = Math.round(
      this.height * this.dpr
    );

    this.ctx.setTransform(
      this.dpr,
      0,
      0,
      this.dpr,
      0,
      0
    );

    if (oldWidth > 0 && oldHeight > 0) {
      this.aim.x *= sx;
      this.aim.y *= sy;

      for (const balloon of this.balloons) {
        balloon.x *= sx;
        balloon.previousX *= sx;

        balloon.y *= sy;
        balloon.previousY *= sy;

        balloon.radius *= sy;
        balloon.speed *= sy;
      }

      for (const projectile of this.projectiles) {
        projectile.x *= sx;
        projectile.previousX *= sx;
        projectile.originX *= sx;
        projectile.vx *= sx;

        projectile.y *= sy;
        projectile.previousY *= sy;
        projectile.originY *= sy;
        projectile.vy *= sy;

        projectile.radius *= sy;
      }

      for (const particle of this.effects.particles) {
        particle.x *= sx;
        particle.vx *= sx;

        particle.y *= sy;
        particle.vy *= sy;

        particle.size *= sy;
      }

      for (const heart of this.effects.heartPops) {
        heart.x *= sx;
        heart.y *= sy;
        heart.scale *= sy;
      }

      this.aim = this.clampAim(this.aim);
    }
  }


  // ===================================
  // BALLOON SPAWNING
  // ===================================

  spawnBalloon() {
    if (
      this.balloons.filter(
        (balloon) => balloon.active
      ).length >= CONFIG.maxBalloons
    ) {
      return;
    }

    const scale = this.getScale();

    const radius =
      CONFIG.balloonRadius * scale;

    const candidates = [
      0.735,
      0.81,
      0.885,
      0.96
    ].map((ratio) =>
      clamp(
        this.width * ratio,
        this.width * CONFIG.spikeStartRatio +
          radius * 0.15,
        this.width - radius - 5 * scale
      )
    );

    for (
      let i = candidates.length - 1;
      i > 0;
      i -= 1
    ) {
      const j = Math.floor(
        Math.random() * (i + 1)
      );

      [
        candidates[i],
        candidates[j]
      ] = [
        candidates[j],
        candidates[i]
      ];
    }

    let spawnX = candidates.find((x) =>
      this.balloons.every((balloon) => {
        if (!balloon.active) return true;

        return (
          Math.abs(balloon.x - x) >
          (balloon.radius + radius) * 1.25
        );
      })
    );

    if (spawnX === undefined) {
      spawnX = candidates.reduce((best, x) => {
        const nearest = this.balloons.reduce(
          (distance, balloon) =>
            balloon.active
              ? Math.min(
                  distance,
                  Math.abs(balloon.x - x)
                )
              : distance,
          Infinity
        );

        return !best || nearest > best.distance
          ? { x, distance: nearest }
          : best;
      }, null)?.x ?? this.width * 0.86;
    }

    const y = Math.min(
      this.height * 0.70,
      this.terrainAt(spawnX) - radius * 1.65
    );

    const speed =
      CONFIG.balloonSpeed * scale +
      this.score *
        CONFIG.balloonSpeedPerPoint *
        scale;

    this.balloons.push(
      createBalloon(
        spawnX,
        y,
        speed,
        this.width,
        this.height
      )
    );
  }


  // ===================================
  // BALLOON DESTRUCTION
  // ===================================

  destroyBalloon(balloon, kind) {
    if (!balloon.active || balloon.resolved) {
      return false;
    }

    balloon.active = false;
    balloon.resolved = true;

    this.effects.addBurst(
      balloon.x,
      balloon.y,
      "balloon",
      this.height,
      balloon.color
    );

    if (kind === "hit") {
      this.score += 1;

      this.scoreFlash = 0.55;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.saveHighScore();
      }

      this.audio.playBalloonPop();

      this.spawnTimer = Math.min(
        this.spawnTimer,
        0.82
      );
    } else {
      this.loseLife();
    }

    return true;
  }


  // ===================================
  // LIFELINES
  // ===================================

  loseLife() {
    if (
      this.state !== "playing" ||
      this.lives <= 0
    ) {
      return;
    }

    const lostIndex = this.lives - 1;
    const scale = this.getScale();

    const heartCell = 5.1 * scale;
    const heartWidth = heartCell * 8;

    const totalWidth =
      heartWidth * 3 + 34 * scale;

    const startX =
      this.width * 0.5 - totalWidth * 0.5;

    const heartX =
      startX +
      lostIndex * (heartWidth + 17 * scale);

    this.effects.addHeartPop(
      lostIndex,
      heartX,
      29 * scale,
      this.height
    );

    this.lives -= 1;

    this.audio.playLifeLost();

    if (this.lives <= 0) {
      this.endGame();
    }
  }


  // ===================================
  // GAME OVER
  // ===================================

  endGame() {
    if (this.state !== "playing") return;

    this.state = "over";

    this.balloons.length = 0;
    this.projectiles.length = 0;

    this.audio.playGameOver();

    this.ui.showGameOver(
      this.score,
      this.highScore
    );
  }


  // ===================================
  // RESTART
  // ===================================

  restart() {
    this.score = 0;

    this.lives = CONFIG.initialLives;

    this.scoreFlash = 0;

    this.balloons.length = 0;
    this.projectiles.length = 0;

    this.effects.clear();

    this.spawnTimer = CONFIG.firstSpawnDelay;

    this.aim = this.clampAim({
      x: this.width * 0.70,
      y: this.height * 0.36
    });

    this.lastShot = null;
    this.elapsed = 0;

    this.state = "playing";

    this.ui.hideGameOver();
  }


  // ===================================
  // GAME UPDATE
  // ===================================

  update(dt) {
    this.effects.update(dt);

    this.scoreFlash = Math.max(
      0,
      this.scoreFlash - dt
    );

    if (this.state !== "playing") return;

    this.elapsed += dt;

    this.spawnTimer -= dt;

    const activeBalloonCount =
      this.balloons.reduce(
        (count, balloon) =>
          count + (balloon.active ? 1 : 0),
        0
      );

    if (
      activeBalloonCount < CONFIG.maxBalloons &&
      this.spawnTimer <= 0
    ) {
      this.spawnBalloon();

      this.spawnTimer = Math.max(
        1.45,
        CONFIG.spawnInterval -
          this.score * 0.035
      );
    }

    // Update balloons.
    for (const balloon of this.balloons) {
      if (balloon.active) {
        updateBalloon(balloon, dt);
      }
    }

    const gravity = this.gravity();

    // Update projectiles.
    for (const projectile of this.projectiles) {
      if (!projectile.active) continue;

      updateProjectile(
        projectile,
        dt,
        gravity
      );

      this.effects.addTrail(
        projectile.x - projectile.vx * 0.008,
        projectile.y - projectile.vy * 0.008,
        this.height
      );

      let didHitBalloon = false;

      for (const balloon of this.balloons) {
        if (
          !balloon.active ||
          balloon.resolved
        ) {
          continue;
        }

        const hit = sweptCircles(
          {
            x: projectile.previousX,
            y: projectile.previousY
          },
          {
            x: projectile.x,
            y: projectile.y
          },
          {
            x: balloon.previousX,
            y: balloon.previousY
          },
          {
            x: balloon.x,
            y: balloon.y
          },
          projectile.radius +
            balloon.radius * 0.82
        );

        if (hit) {
          projectile.active = false;
          projectile.resolved = true;

          this.destroyBalloon(
            balloon,
            "hit"
          );

          didHitBalloon = true;
          break;
        }
      }

      if (didHitBalloon) continue;

      const impact = findGroundImpact(
        {
          x: projectile.previousX,
          y: projectile.previousY
        },
        {
          x: projectile.x,
          y: projectile.y
        },
        projectile.radius,
        this.terrainAt.bind(this)
      );

      if (impact) {
        projectile.active = false;
        projectile.resolved = true;

        this.effects.addBurst(
          impact.x,
          impact.y,
          "ground",
          this.height
        );

        this.audio.playGroundHit();

      } else if (
        projectile.age >= CONFIG.projectileMaxAge ||
        projectile.x > this.width + 40 ||
        projectile.y < -this.height * 0.2
      ) {
        projectile.active = false;
      }
    }

    // Balloon versus spike collision.
    const spikeGeometry = getSpikeGeometry(
      this.width,
      this.height
    );

    for (const balloon of this.balloons) {
      if (
        !balloon.active ||
        balloon.resolved
      ) {
        continue;
      }

      const crossedSpikeLine =
        balloon.y -
          balloon.radius * 1.05 <=
        spikeGeometry.bottomY;

      const underSpikeBar =
        balloon.x + balloon.radius >=
        spikeGeometry.x;

      if (crossedSpikeLine && underSpikeBar) {
        this.destroyBalloon(
          balloon,
          "spike"
        );
      }

      if (this.state !== "playing") break;
    }

    // Remove inactive objects.
    this.balloons = this.balloons.filter(
      (balloon) => balloon.active
    );

    this.projectiles = this.projectiles.filter(
      (projectile) => projectile.active
    );
  }


  // ===================================
  // AIMING TRAJECTORY
  // ===================================

  drawAim(ctx, shot) {
    if (!shot) return;

    const points = predictTrajectory(
      shot,
      this.gravity(),
      this.terrainAt.bind(this),
      this.width,
      this.height,
      {
        step: CONFIG.trajectoryStep,
        maxTime: CONFIG.trajectoryMaxTime,
        radius:
          CONFIG.projectileRadius *
          this.getScale()
      }
    );

    const scale = this.getScale();

    // Draw trajectory dots.
    for (
      let index = 0;
      index < points.length;
      index += 1
    ) {
      const point = points[index];

      const fade =
        0.64 *
        (
          1 -
          index /
            Math.max(
              1,
              points.length * 1.12
            )
        );

      ctx.fillStyle =
        `rgba(255,255,255,${Math.max(0.12, fade)})`;

      ctx.beginPath();

      ctx.arc(
        point.x,
        point.y,
        (index % 3 === 0 ? 2.7 : 2.0) * scale,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    // Draw apex marker.
    ctx.save();

    ctx.translate(
      this.aim.x,
      this.aim.y
    );

    ctx.fillStyle = "rgba(17, 50, 45, .16)";

    ctx.beginPath();

    ctx.arc(
      1.5 * scale,
      3 * scale,
      16 * scale,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#ffdc63";
    ctx.strokeStyle = "#172c2a";
    ctx.lineWidth = 2.5 * scale;

    ctx.beginPath();

    ctx.arc(
      0,
      0,
      12 * scale,
      0,
      Math.PI * 2
    );

    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.lineWidth = 2 * scale;

    ctx.beginPath();

    ctx.arc(
      -2 * scale,
      -2 * scale,
      5.2 * scale,
      Math.PI * 1.08,
      Math.PI * 1.85
    );

    ctx.stroke();

    ctx.fillStyle = "#243b35";

    ctx.beginPath();

    ctx.arc(
      0,
      0,
      2.1 * scale,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
  }


  // ===================================
  // GAME RENDERING
  // ===================================

  render() {
    const ctx = this.ctx;

    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // PART 4:
    // Draw the environment using the current
    // local time of the device.
    //
    // background.js determines whether it is
    // morning, day, evening, or night.
    drawBackground(
      ctx,
      w,
      h,
      this.elapsed
    );

    // Draw balloons.
    for (const balloon of this.balloons) {
      drawBalloon(
        ctx,
        balloon,
        this.elapsed
      );
    }

    // Draw projectiles.
    for (const projectile of this.projectiles) {
      drawProjectile(
        ctx,
        projectile
      );
    }

    // Cannon and aiming.
    const shot =
      this.state === "playing"
        ? this.currentShot()
        : null;

    const pose = this.cannonPose(
      shot?.angle ?? -0.28
    );

    drawCannon(ctx, pose);

    if (this.state === "playing") {
      this.drawAim(ctx, shot);
    }

    // Effects and HUD.
    this.effects.draw(ctx);

    drawHUD(
      ctx,
      this,
      w,
      h,
      this.effects
    );
  }


  // ===================================
  // CLEANUP
  // ===================================

  destroy() {
    window.removeEventListener(
      "resize",
      this.handleResize
    );
  }
}
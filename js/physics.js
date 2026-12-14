export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** Return the initial velocity whose exact ballistic apex is `apex`. */
export function velocityForApex(origin, apex, gravity) {
  const rise = origin.y - apex.y;

  if (!(rise > 1) || !(gravity > 0)) return null;

  const apexTime = Math.sqrt((2 * rise) / gravity);

  if (!Number.isFinite(apexTime) || apexTime <= 0) {
    return null;
  }

  return {
    vx: (apex.x - origin.x) / apexTime,
    vy: -gravity * apexTime,
    apexTime
  };
}

/**
 * Solve the small dependency between the barrel direction and the muzzle
 * position. The final velocity and muzzle point are used by both preview
 * and live projectiles, so the displayed path is the real shot path.
 */
export function solveShot(pivot, apex, barrelLength, gravity) {
  let angle = -0.28;
  let origin = {
    x: pivot.x + barrelLength,
    y: pivot.y
  };
  let velocity = null;

  for (let i = 0; i < 9; i += 1) {
    origin = {
      x: pivot.x + Math.cos(angle) * barrelLength,
      y: pivot.y + Math.sin(angle) * barrelLength
    };

    velocity = velocityForApex(origin, apex, gravity);

    if (!velocity || velocity.vx <= 0) return null;

    angle = Math.atan2(velocity.vy, velocity.vx);
  }

  origin = {
    x: pivot.x + Math.cos(angle) * barrelLength,
    y: pivot.y + Math.sin(angle) * barrelLength
  };

  velocity = velocityForApex(origin, apex, gravity);

  if (!velocity || velocity.vx <= 0) return null;

  return {
    origin,
    vx: velocity.vx,
    vy: velocity.vy,
    angle: Math.atan2(velocity.vy, velocity.vx),
    apexTime: velocity.apexTime
  };
}

export function positionAtTime(origin, vx, vy, gravity, time) {
  return {
    x: origin.x + vx * time,
    y: origin.y + vy * time + 0.5 * gravity * time * time
  };
}

/**
 * Find the first terrain intersection along one frame's movement.
 * Sampling followed by binary refinement prevents fast projectiles
 * passing the ridge.
 */
export function findGroundImpact(previous, current, radius, terrainHeight) {
  const steps = 12;
  let previousT = 0;

  const previousGap =
    previous.y + radius - terrainHeight(previous.x);

  if (previousGap >= 0) {
    return { ...previous, t: 0 };
  }

  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;

    const x = previous.x + (current.x - previous.x) * t;
    const y = previous.y + (current.y - previous.y) * t;

    const gap = y + radius - terrainHeight(x);

    if (gap >= 0) {
      let low = previousT;
      let high = t;

      for (let j = 0; j < 12; j += 1) {
        const mid = (low + high) * 0.5;

        const mx = previous.x + (current.x - previous.x) * mid;
        const my = previous.y + (current.y - previous.y) * mid;

        if (my + radius - terrainHeight(mx) >= 0) {
          high = mid;
        } else {
          low = mid;
        }
      }

      const hitX =
        previous.x + (current.x - previous.x) * high;

      const hitY =
        previous.y + (current.y - previous.y) * high;

      return {
        x: hitX,
        y: hitY,
        t: high
      };
    }

    previousT = t;
  }

  return null;
}

/** Continuous collision test for two circles moving during the same frame. */
export function sweptCircles(a0, a1, b0, b1, radiusSum) {
  const startX = a0.x - b0.x;
  const startY = a0.y - b0.y;

  const endX = a1.x - b1.x;
  const endY = a1.y - b1.y;

  const dx = endX - startX;
  const dy = endY - startY;

  const lengthSquared = dx * dx + dy * dy;

  let t = 0;

  if (lengthSquared > 0) {
    t = clamp(
      -(startX * dx + startY * dy) / lengthSquared,
      0,
      1
    );
  }

  const closestX = startX + dx * t;
  const closestY = startY + dy * t;

  return (
    closestX * closestX + closestY * closestY <=
    radiusSum * radiusSum
  );
}

/** Build preview dots and stop at the first terrain impact or screen edge. */
export function predictTrajectory(
  shot,
  gravity,
  terrainHeight,
  width,
  height,
  options = {}
) {
  if (!shot) return [];

  const step = options.step ?? 0.055;
  const maxTime = options.maxTime ?? 4.5;
  const radius = options.radius ?? 0;

  const points = [];
  let previous = shot.origin;

  for (let time = 0; time <= maxTime; time += step) {
    const point = positionAtTime(
      shot.origin,
      shot.vx,
      shot.vy,
      gravity,
      time
    );

    if (
      point.x > width + 8 ||
      point.x < -8 ||
      point.y > height + 30 ||
      point.y < -height
    ) {
      break;
    }

    const impact = findGroundImpact(
      previous,
      point,
      radius,
      terrainHeight
    );

    if (impact) {
      points.push({
        x: impact.x,
        y: impact.y,
        impact: true
      });

      break;
    }

    if (points.length === 0 || time > 0) {
      points.push(point);
    }

    previous = point;
  }

  return points;
}

import { clamp, distanceSquared } from "./physics.js";

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.dragging = false;
    this.pointerId = null;
    this.hitRadius = 31;

    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerCancel = this.handlePointerCancel.bind(this);

    this.handleContextMenu = (event) => {
      event.preventDefault();
    };

    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("pointermove", this.handlePointerMove);
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointercancel", this.handlePointerCancel);
    canvas.addEventListener("contextmenu", this.handleContextMenu);
  }

  pointerPosition(event) {
    const rect = this.canvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  handlePointerDown(event) {
    if (event.button !== 0) return;

    this.callbacks.onInteraction?.();

    if (!this.callbacks.canAim()) return;

    const point = this.pointerPosition(event);
    const marker = this.callbacks.getAimPoint();
    const radius = this.hitRadius * this.callbacks.getScale();

    if (distanceSquared(point, marker) > radius * radius) return;

    event.preventDefault();

    this.dragging = true;
    this.pointerId = event.pointerId;

    this.canvas.setPointerCapture?.(event.pointerId);
    this.canvas.style.cursor = "grabbing";
  }

  handlePointerMove(event) {
    const point = this.pointerPosition(event);

    if (
      this.dragging &&
      (this.pointerId === null || event.pointerId === this.pointerId)
    ) {
      event.preventDefault();
      this.callbacks.setAimPoint(this.clampAim(point));
      return;
    }

    if (!this.callbacks.canAim()) {
      this.canvas.style.cursor = "default";
      return;
    }

    const marker = this.callbacks.getAimPoint();
    const radius = this.hitRadius * this.callbacks.getScale();

    this.canvas.style.cursor =
      distanceSquared(point, marker) <= radius * radius
        ? "grab"
        : "default";
  }

  clampAim(point) {
    const bounds = this.callbacks.getAimBounds();

    return {
      x: clamp(point.x, bounds.minX, bounds.maxX),
      y: clamp(point.y, bounds.minY, bounds.maxY)
    };
  }

  handlePointerUp(event) {
    if (
      !this.dragging ||
      (this.pointerId !== null && event.pointerId !== this.pointerId)
    ) {
      return;
    }

    event.preventDefault();

    this.dragging = false;
    this.pointerId = null;
    this.canvas.style.cursor = "grab";

    this.callbacks.onFire();
  }

  handlePointerCancel(event) {
    if (
      !this.dragging ||
      (this.pointerId !== null && event.pointerId !== this.pointerId)
    ) {
      return;
    }

    this.dragging = false;
    this.pointerId = null;
    this.canvas.style.cursor = "default";
  }

  reset() {
    this.dragging = false;
    this.pointerId = null;
    this.canvas.style.cursor = "default";
  }

  destroy() {
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    this.canvas.removeEventListener("contextmenu", this.handleContextMenu);
  }
}
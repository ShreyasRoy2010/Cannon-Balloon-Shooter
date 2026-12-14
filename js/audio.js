/** Small synthesised audio system: no external or missing audio files. */
export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.muted = false;
    this.started = false;

    this.notePattern = [
      523.25,
      659.25,
      783.99,
      659.25,
      587.33,
      698.46,
      880,
      698.46
    ];
  }

  ensureContext() {
    if (this.context) return true;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return false;

    try {
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.context.destination);

      return true;
    } catch (error) {
      console.warn("Web Audio is unavailable in this browser.", error);
      this.context = null;
      this.master = null;

      return false;
    }
  }

  async unlock() {
    if (!this.ensureContext()) return;

    try {
      if (this.context.state === "suspended") {
        await this.context.resume();
      }

      if (!this.started) {
        this.started = true;
        this.startMusic();
      }
    } catch (error) {
      console.warn("Audio could not be started.", error);
    }
  }

  setMuted(value) {
    this.muted = Boolean(value);

    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.22,
        this.context.currentTime,
        0.025
      );
    }

    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  startMusic() {
    if (!this.context || this.musicTimer) return;

    this.musicStep = 0;
    this.playMusicNote();

    this.musicTimer = window.setInterval(
      () => this.playMusicNote(),
      330
    );
  }

  playMusicNote() {
    if (
      !this.context ||
      !this.master ||
      this.context.state !== "running"
    ) {
      return;
    }

    const now = this.context.currentTime;
    const frequency =
      this.notePattern[this.musicStep % this.notePattern.length];

    this.musicStep += 1;

    this.tone(frequency, 0.23, "sine", 0.047, now, 0.20);

    if (this.musicStep % 2 === 1) {
      const bassNotes = [130.81, 146.83, 164.81, 146.83];

      this.tone(
        bassNotes[Math.floor(this.musicStep / 2) % bassNotes.length],
        0.38,
        "triangle",
        0.032,
        now,
        0.33
      );
    }
  }

  tone(
    frequency,
    duration,
    type = "sine",
    volume = 0.1,
    startAt = null,
    endFrequency = null
  ) {
    if (!this.context || !this.master || this.muted) return;

    const now = startAt ?? this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
      Math.max(1, frequency),
      now
    );

    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, volume),
      now + 0.018
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + duration
    );

    oscillator.connect(gain);
    gain.connect(this.master);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.025);
  }

  playShoot() {
    if (!this.context) return;

    const now = this.context.currentTime;

    this.tone(185, 0.16, "sawtooth", 0.13, now, 76);
    this.tone(480, 0.075, "triangle", 0.045, now, 170);
  }

  playBalloonPop() {
    if (!this.context) return;

    const now = this.context.currentTime;

    this.tone(720, 0.11, "sine", 0.10, now, 1120);
    this.tone(390, 0.16, "triangle", 0.075, now + 0.025, 220);
  }

  playGroundHit() {
    if (!this.context) return;

    const now = this.context.currentTime;

    this.tone(120, 0.22, "sawtooth", 0.11, now, 43);
    this.tone(280, 0.10, "triangle", 0.055, now, 90);
  }

  playLifeLost() {
    if (!this.context) return;

    const now = this.context.currentTime;

    this.tone(510, 0.22, "triangle", 0.09, now, 180);
    this.tone(280, 0.30, "sine", 0.07, now + 0.08, 100);
  }

  playGameOver() {
    if (!this.context) return;

    const now = this.context.currentTime;

    this.tone(392, 0.22, "triangle", 0.085, now, 310);
    this.tone(293.66, 0.3, "triangle", 0.08, now + 0.20, 220);
    this.tone(196, 0.48, "sine", 0.08, now + 0.43, 110);
  }

  playButton() {
    if (!this.context) return;

    this.tone(660, 0.075, "sine", 0.055);
  }

  destroy() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
    }

    this.musicTimer = null;

    if (this.context && this.context.state !== "closed") {
      this.context.close();
    }
  }
}
export const AMBIENCE_TRACKS = [
  { id: "wind", label: "Pine Ridge Wind", file: "assets/audio/ambience/De-woher-der-Wind-weht.ogg" },
  { id: "brook", label: "Silver Brook", file: "assets/audio/ambience/Brook-sound.ogg" },
  { id: "stream", label: "Hemlock Stream", file: "assets/audio/ambience/Hemlock-stream.ogg" },
  { id: "night", label: "Night Crickets", file: "assets/audio/ambience/Ringing-cricket-winding-down.ogg" },
  { id: "rain", label: "Forest Rain", file: "assets/audio/ambience/Rain-and-wind-in-London-2026-08-28.wav" },
];

export const HOWL_TRACKS = [
  "assets/audio/howl/Wolf-howls.ogg",
  "assets/audio/howl/Pack-of-coyotes-howling.ogg",
  "assets/audio/howl/Howling-wind.ogg",
];

export class AudioManager {
  constructor(mechanic) {
    this.mechanic = mechanic;
    this.enabled = true;
    this.volume = 0.7;
    this._ctx = null;
    this._ambienceAudio = null;
    this._currentTrackId = null;
    this._bindEvents();
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this._ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this._ctx = new AC();
    }
    if (this._ctx && this._ctx.state === "suspended") {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (!this.enabled && this._ambienceAudio) {
      this._ambienceAudio.pause();
    } else if (this.enabled && this._currentTrackId) {
      this.playAmbience(this._currentTrackId);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this._ambienceAudio) this._ambienceAudio.volume = this.volume * 0.45;
  }

  playAmbience(trackId = "wind") {
    const track = AMBIENCE_TRACKS.find((t) => t.id === trackId) || AMBIENCE_TRACKS[0];
    this._currentTrackId = track.id;
    if (!this.enabled) return;
    if (this._ambienceAudio) this._ambienceAudio.pause();
    const audio = new Audio(track.file);
    audio.loop = true;
    audio.volume = this.volume * 0.45;
    audio.play().catch(() => {});
    this._ambienceAudio = audio;
  }

  stopAmbience() {
    if (this._ambienceAudio) {
      this._ambienceAudio.pause();
      this._ambienceAudio = null;
    }
    this._currentTrackId = null;
  }

  _playTone({ freq = 220, endFreq = 110, dur = 0.14, type = "triangle", gainPeak = 0.18 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playHowl() {
    if (!this.enabled) return;
    const src = HOWL_TRACKS[Math.floor(Math.random() * HOWL_TRACKS.length)];
    const audio = new Audio(src);
    audio.volume = Math.min(1, this.volume * 0.72);
    audio.play().catch(() => {
      this._playTone({ freq: 290, endFreq: 420, dur: 0.7, type: "sine", gainPeak: 0.22 });
    });
  }

  _bindEvents() {
    this.mechanic.on("gameStarted", () => {
      if (!this._currentTrackId) this.playAmbience("wind");
    });
    this.mechanic.on("howlTriggered", () => this.playHowl());
    this.mechanic.on("biteSwung", () => this._playTone({ freq: 210, endFreq: 95, dur: 0.11, type: "sawtooth", gainPeak: 0.12 }));
    this.mechanic.on("frostCast", () => this._playTone({ freq: 620, endFreq: 260, dur: 0.24, type: "sine", gainPeak: 0.18 }));
    this.mechanic.on("thunderStruck", () => this._playTone({ freq: 180, endFreq: 42, dur: 0.36, type: "sawtooth", gainPeak: 0.26 }));
    this.mechanic.on("totemPlaced", () => this._playTone({ freq: 340, endFreq: 510, dur: 0.28, type: "triangle", gainPeak: 0.16 }));
    this.mechanic.on("hitConfirmed", (ev) =>
      this._playTone({ freq: ev.isPounce ? 310 : 250, endFreq: 85, dur: 0.16, type: "sawtooth", gainPeak: 0.22 })
    );
    this.mechanic.on("wolfDodged", () =>
      this._playTone({ freq: 180, endFreq: 340, dur: 0.14, type: "sine", gainPeak: 0.14 })
    );
    this.mechanic.on("wolfDamaged", () =>
      this._playTone({ freq: 140, endFreq: 55, dur: 0.22, type: "square", gainPeak: 0.2 })
    );
    this.mechanic.on("waterDrunk", () =>
      this._playTone({ freq: 380, endFreq: 540, dur: 0.18, type: "sine", gainPeak: 0.12 })
    );
    this.mechanic.on("levelUp", () => {
      this._playTone({ freq: 330, endFreq: 495, dur: 0.24, type: "triangle", gainPeak: 0.22 });
      setTimeout(() => this._playTone({ freq: 495, endFreq: 660, dur: 0.3, type: "triangle", gainPeak: 0.22 }), 130);
    });
  }
}

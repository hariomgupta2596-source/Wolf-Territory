import * as THREE from "three";

const DEFAULT_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function damp(current, target, response, dt) {
  if (dt <= 0) return current;
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-Math.max(0.01, response) * dt));
}

function getEffectiveReducedMotion(explicitReducedMotion) {
  if (typeof explicitReducedMotion === "boolean") return explicitReducedMotion;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia(DEFAULT_REDUCED_MOTION_QUERY).matches;
}

export class A3GameFeedback {
  constructor(options = {}) {
    this.reducedMotion = options.reducedMotion;
    this.maxShake = Math.max(0, Number(options.maxShake ?? 0.55));
    this.maxKick = Math.max(0, Number(options.maxKick ?? 1.2));
    this.maxFovKick = Math.max(0, Number(options.maxFovKick ?? 6));
    this.shakeDecay = Math.max(0.1, Number(options.shakeDecay ?? 6));
    this.kickDecay = Math.max(0.1, Number(options.kickDecay ?? 10));
    this.fovDecay = Math.max(0.1, Number(options.fovDecay ?? 8));
    this.hapticsEnabled = options.hapticsEnabled !== false;
    this._trauma = 0;
    this._kick = new THREE.Vector3();
    this._fovImpulse = 0;
    this._hitStopRemaining = 0;
    this._time = 0;
    this._scratchShake = new THREE.Vector3();
    this._scratchOffset = new THREE.Vector3();
  }

  setReducedMotion(flag) {
    this.reducedMotion = flag;
    if (this.isReducedMotion()) this.clear();
  }

  setHapticsEnabled(flag) {
    this.hapticsEnabled = !!flag;
  }

  isReducedMotion() {
    return getEffectiveReducedMotion(this.reducedMotion);
  }

  clear() {
    this._trauma = 0;
    this._kick.set(0, 0, 0);
    this._fovImpulse = 0;
    this._hitStopRemaining = 0;
  }

  pulse(pattern = 14) {
    if (!this.hapticsEnabled || this.isReducedMotion()) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  }

  addShake(amount = 0.25) {
    if (this.isReducedMotion()) return;
    const clamped = Math.max(0, Number(amount) || 0);
    this._trauma = Math.min(1, this._trauma + clamped);
  }

  addKick(vector = { x: 0, y: 0, z: 0 }) {
    if (this.isReducedMotion()) return;
    this._kick.x += Number(vector.x || 0);
    this._kick.y += Number(vector.y || 0);
    this._kick.z += Number(vector.z || 0);
    if (this._kick.length() > this.maxKick) {
      this._kick.setLength(this.maxKick);
    }
  }

  addFovKick(delta = 2) {
    if (this.isReducedMotion()) return;
    this._fovImpulse = THREE.MathUtils.clamp(
      this._fovImpulse + (Number(delta) || 0),
      -this.maxFovKick,
      this.maxFovKick
    );
  }

  triggerHitStop(seconds = 0.045) {
    if (this.isReducedMotion()) return;
    this._hitStopRemaining = Math.max(this._hitStopRemaining, Math.min(0.12, Number(seconds) || 0));
  }

  update(rawDt) {
    const dt = Math.min(0.1, Math.max(0, Number(rawDt) || 0));
    this._time += dt;
    let simDt = dt;

    if (this._hitStopRemaining > 0) {
      const consumed = Math.min(dt, this._hitStopRemaining);
      this._hitStopRemaining -= consumed;
      simDt = Math.max(0, dt - consumed);
    }

    if (this.isReducedMotion()) {
      this.clear();
      return { simDt: dt, shake: this._scratchShake.set(0, 0, 0), offset: this._scratchOffset.set(0, 0, 0), fov: 0 };
    }

    this._trauma = Math.max(0, this._trauma - this.shakeDecay * dt);
    const kickDecayFactor = Math.exp(-this.kickDecay * dt);
    this._kick.multiplyScalar(kickDecayFactor);
    this._fovImpulse *= Math.exp(-this.fovDecay * dt);

    const sq = this._trauma * this._trauma * this.maxShake;
    const t = this._time * 36;
    this._scratchShake.set(
      Math.sin(t * 1.13) * sq,
      Math.cos(t * 1.47) * sq * 0.72,
      Math.sin(t * 0.89 + 1.2) * sq * 0.45
    );
    this._scratchOffset.copy(this._scratchShake).add(this._kick);

    return {
      simDt,
      shake: this._scratchShake,
      offset: this._scratchOffset,
      fov: this._fovImpulse,
    };
  }
}

export class A3GameCameraRig {
  constructor(camera, options = {}) {
    if (!camera) throw new Error("A3GameCameraRig requires a Three.js camera");
    this.camera = camera;
    this.feedback = options.feedback || null;
    this.baseFov = Number(options.baseFov ?? camera.fov ?? 52);
    this.followDistance = Number(options.followDistance ?? 11.5);
    this.followHeight = Number(options.followHeight ?? 4.6);
    this.minClearance = Number(options.minClearance ?? 1.25);
    this.posResponse = Number(options.posResponse ?? 10);
    this.lookResponse = Number(options.lookResponse ?? 14);
    this.fovResponse = Number(options.fovResponse ?? 10);
    this.yaw = Number(options.initialYaw ?? 0.35);
    this.pitch = Number(options.initialPitch ?? 0.18);
    this.minPitch = -0.06;
    this.maxPitch = 0.88;
    this.zoomFactor = 1.0;

    this._position = new THREE.Vector3();
    this._lookAt = new THREE.Vector3();
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this._initialized = false;
  }

  rotate(deltaYaw, deltaPitch) {
    this.yaw -= deltaYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaPitch, this.minPitch, this.maxPitch);
  }

  adjustZoom(delta) {
    this.zoomFactor = THREE.MathUtils.clamp(this.zoomFactor + delta, 0.7, 1.55);
  }

  snapToTarget(targetPos, groundYFn) {
    this._computeDesired(targetPos, 0, groundYFn);
    this._position.copy(this._desiredPos);
    this._lookAt.copy(this._desiredLook);
    this._initialized = true;
    this.camera.position.copy(this._position);
    this.camera.lookAt(this._lookAt);
  }

  _computeDesired(targetPos, speedRatio, groundYFn) {
    const dist = this.followDistance * this.zoomFactor * (1 + speedRatio * 0.14);
    const horizDist = Math.cos(this.pitch) * dist;
    const vertDist = Math.sin(this.pitch) * dist + this.followHeight * 0.35;

    // Right-handed offset: when yaw=0, camera sits at -Z looking toward +Z (wolf forward = +Z)
    const camX = targetPos.x - Math.sin(this.yaw) * horizDist;
    const camZ = targetPos.z - Math.cos(this.yaw) * horizDist;
    let camY = targetPos.y + vertDist;

    if (typeof groundYFn === "function") {
      const terrainY = groundYFn(camX, camZ);
      camY = Math.max(camY, terrainY + this.minClearance);
    }

    this._desiredPos.set(camX, camY, camZ);
    this._desiredLook.set(
      targetPos.x + Math.sin(this.yaw) * 2.4,
      targetPos.y + 1.62,
      targetPos.z + Math.cos(this.yaw) * 2.4
    );
  }

  update(dt, { targetPos, speedRatio = 0, isSprinting = false, isPouncing = false, groundYFn = null }) {
    this._computeDesired(targetPos, speedRatio, groundYFn);

    if (!this._initialized) {
      this._position.copy(this._desiredPos);
      this._lookAt.copy(this._desiredLook);
      this._initialized = true;
    } else {
      this._position.set(
        damp(this._position.x, this._desiredPos.x, this.posResponse, dt),
        damp(this._position.y, this._desiredPos.y, this.posResponse, dt),
        damp(this._position.z, this._desiredPos.z, this.posResponse, dt)
      );
      this._lookAt.set(
        damp(this._lookAt.x, this._desiredLook.x, this.lookResponse, dt),
        damp(this._lookAt.y, this._desiredLook.y, this.lookResponse, dt),
        damp(this._lookAt.z, this._desiredLook.z, this.lookResponse, dt)
      );
    }

    const feedbackState = this.feedback ? this.feedback.update(dt) : { offset: new THREE.Vector3(), fov: 0 };
    this.camera.position.copy(this._position).add(feedbackState.offset);
    this.camera.lookAt(this._lookAt);

    const motionFov =
      this.feedback && this.feedback.isReducedMotion()
        ? 0
        : (isSprinting ? 4.5 : 0) + (isPouncing ? 6.5 : 0) + speedRatio * 2.0;
    const targetFov = THREE.MathUtils.clamp(
      this.baseFov + motionFov + feedbackState.fov,
      36,
      78
    );

    if (Math.abs(this.camera.fov - targetFov) > 0.02) {
      this.camera.fov = damp(this.camera.fov, targetFov, this.fovResponse, dt);
      this.camera.updateProjectionMatrix();
    }
    return feedbackState;
  }
}

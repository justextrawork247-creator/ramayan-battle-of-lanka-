export class CharacterPhysics {
  constructor() {
    this.position = { x: 0, y: 0, z: 6 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.yaw = Math.PI;
    this.stance = 'STAND'; // STAND | SIT | PRONE
    this.grounded = true;
    this.gravity = -28;
    this.arenaRadius = 26;
  }

  jump() {
    if (!this.grounded) return;
    if (this.stance !== 'STAND') {
      this.stance = 'STAND';
      return;
    }
    this.velocity.y = 11.5;
    this.grounded = false;
  }

  toggleStance(target) {
    this.stance = this.stance === target ? 'STAND' : target;
  }

  dash(forwardX, forwardZ) {
    this.velocity.x += forwardX * 18;
    this.velocity.z += forwardZ * 18;
  }

  update(dt, moveDirX, moveDirZ, baseSpeed, sprint) {
    const stanceMult = this.stance === 'PRONE' ? 0.35 : this.stance === 'SIT' ? 0.58 : 1.0;
    const targetSpeed = baseSpeed * stanceMult * (sprint && this.stance === 'STAND' ? 1.55 : 1.0);

    // Smooth acceleration & friction
    const accel = this.grounded ? 14 : 4;
    this.velocity.x += (moveDirX * targetSpeed - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (moveDirZ * targetSpeed - this.velocity.z) * Math.min(1, accel * dt);

    // Gravity
    this.velocity.y += this.gravity * dt;

    // Integrate
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // Ground collision
    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velocity.y = 0;
      this.grounded = true;
    }

    // Courtyard boundary collision
    const dist = Math.hypot(this.position.x, this.position.z);
    if (dist > this.arenaRadius) {
      const scale = this.arenaRadius / dist;
      this.position.x *= scale;
      this.position.z *= scale;
    }
  }
}

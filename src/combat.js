export class AnimeCombat {
  constructor(onComboChange) {
    this.comboStep = 0;
    this.comboTimer = 0;
    this.attackTimer = 0;
    this.hitStopTimer = 0;
    this.shake = 0;
    this.onComboChange = onComboChange;
  }

  trigger(type = 'attack') {
    if (this.attackTimer > 0.08) return false;
    this.comboStep = type === 'heavy' ? 3 : (this.comboStep % 3) + 1;
    this.comboTimer = 1.1;
    this.attackTimer = type === 'heavy' ? 0.52 : 0.28;
    this.hitStopTimer = type === 'heavy' ? 0.09 : 0.045;
    this.shake = type === 'heavy' ? 0.45 : 0.18;
    this.onComboChange?.(type === 'heavy' ? 'DIVINE HEAVY STRIKE' : `COMBO ×${this.comboStep}`);
    return true;
  }

  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return true; // Pause motion briefly for anime hit-impact feel
    }
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboStep = 0;
        this.onComboChange?.('');
      }
    }
    return false;
  }
}

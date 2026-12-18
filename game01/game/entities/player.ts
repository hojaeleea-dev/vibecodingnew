import { GAME_HEIGHT, GAME_WIDTH } from "../constants";
import type { Input } from "../input";

const SPEED = 220; // px/초
const MARGIN = 20; // 화면 가장자리 여백
const DODGE_TIME = 0.5; // 회피(롤) 지속 시간
const DODGE_COOLDOWN = 0.9; // 회피 후 재사용 대기 시간
const FIRE_INTERVAL = 0.1; // 초당 10발
const RESPAWN_INVULN = 2; // 부활 후 무적 시간

/**
 * 플레이어 기체 '아크윙'.
 * - ← → : 좌우 이동
 * - Space: 제자리 회피(배럴 롤). 롤 동안 이동 불가 + 무적.
 * - Z: 사격 (누르고 있으면 연사)
 * - X: 폭탄 (엔진이 처리)
 */
export class Player {
  x = GAME_WIDTH / 2;
  readonly y = GAME_HEIGHT - 90;
  /** 피격 판정 반지름 (그래픽보다 작게) */
  readonly hitRadius = 4;

  /** 격추되어 화면에 없는 상태면 false */
  alive = true;
  private invulnTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private fireCooldown = 0;
  private time = 0;

  get dodging() {
    return this.dodgeTimer > 0;
  }

  /** 사격·폭탄 투하가 가능한 상태 (살아 있고 회피 중이 아님) */
  get canAct() {
    return this.alive && !this.dodging;
  }

  /** 피격되지 않는 상태: 회피 중, 부활 직후, 격추된 상태 */
  get invincible() {
    return !this.alive || this.dodging || this.invulnTimer > 0;
  }

  /** 격추 */
  kill() {
    this.alive = false;
    this.dodgeTimer = 0;
  }

  /** 화면 중앙에서 부활, 잠시 무적 */
  respawn() {
    this.alive = true;
    this.x = GAME_WIDTH / 2;
    this.invulnTimer = RESPAWN_INVULN;
    this.dodgeCooldown = 0;
    this.fireCooldown = 0;
  }

  /** 상태를 갱신하고, 이번 스텝에 발사할 총구 위치들을 돌려준다. */
  update(dt: number, input: Input): { x: number; y: number }[] {
    this.time += dt;
    if (!this.alive) {
      input.consumePress("Space");
      return [];
    }
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    // 입력은 항상 소비해서, 롤 중에 누른 키가 나중에 뒤늦게 발동하지 않게 한다.
    const dodgePressed = input.consumePress("Space");
    if (this.dodging) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    } else if (dodgePressed && this.dodgeCooldown === 0) {
      this.dodgeTimer = DODGE_TIME;
      this.dodgeCooldown = DODGE_TIME + DODGE_COOLDOWN;
    }

    // 회피 중에는 제자리
    if (!this.dodging) {
      let dir = 0;
      if (input.isDown("ArrowLeft")) dir -= 1;
      if (input.isDown("ArrowRight")) dir += 1;
      this.x += dir * SPEED * dt;
      this.x = Math.min(GAME_WIDTH - MARGIN, Math.max(MARGIN, this.x));
    }

    const shots: { x: number; y: number }[] = [];
    if (!this.dodging && input.isDown("KeyZ") && this.fireCooldown === 0) {
      this.fireCooldown = FIRE_INTERVAL;
      shots.push({ x: this.x - 6, y: this.y - 10 }, { x: this.x + 6, y: this.y - 10 });
    }
    return shots;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.alive) return;
    // 부활 무적 중에는 깜빡임
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0) return;
    const x = this.x;
    const y = this.y + Math.sin(this.time * 4) * 1.5;

    // 롤 진행률에 따라 기체를 좌우로 뒤집는다 (cos 곡선으로 가로 폭 변화)
    const roll = this.dodging ? 1 - this.dodgeTimer / DODGE_TIME : 0;
    const scaleX = this.dodging ? Math.cos(roll * Math.PI * 2) : 1;
    const underside = scaleX < 0;
    // 롤 중에는 살짝 떠오르는 느낌으로 그림자를 멀리
    const lift = this.dodging ? Math.sin(roll * Math.PI) * 10 : 0;

    // 그림자
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(
      x + 14 + lift,
      y + 26 + lift,
      14 * Math.max(Math.abs(scaleX), 0.15),
      6,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.max(Math.abs(scaleX), 0.08) * Math.sign(scaleX || 1), 1);

    // 엔진 불꽃
    const flame = 6 + Math.sin(this.time * 40) * 2;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(4, 12);
    ctx.fill();

    // 주날개
    ctx.fillStyle = underside ? "#6b7f93" : "#9fb4c8";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(18, 8);
    ctx.lineTo(18, 12);
    ctx.lineTo(0, 8);
    ctx.lineTo(-18, 12);
    ctx.lineTo(-18, 8);
    ctx.closePath();
    ctx.fill();

    // 동체
    ctx.fillStyle = underside ? "#aab5c0" : "#e6edf3";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(5, -4);
    ctx.lineTo(4, 12);
    ctx.lineTo(-4, 12);
    ctx.lineTo(-5, -4);
    ctx.closePath();
    ctx.fill();

    // 조종석 (윗면일 때만)
    if (!underside) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-2, -8, 4, 6);
    }
    ctx.restore();

    // 회피 중 무적 표시 (옅은 링)
    if (this.dodging) {
      ctx.strokeStyle = `rgba(125,211,252,${0.6 * (1 - roll)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

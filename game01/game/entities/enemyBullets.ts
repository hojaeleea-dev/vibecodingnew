import { GAME_HEIGHT, GAME_WIDTH } from "../constants";

const POOL_SIZE = 256;
export const ENEMY_BULLET_RADIUS = 3.5;

interface EnemyBullet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** 적 탄환 오브젝트 풀 */
export class EnemyBullets {
  readonly items: EnemyBullet[] = Array.from({ length: POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  }));
  private time = 0;

  spawn(x: number, y: number, angle: number, speed: number) {
    const b = this.items.find((it) => !it.active);
    if (!b) return;
    b.active = true;
    b.x = x;
    b.y = y;
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
  }

  clear() {
    for (const b of this.items) b.active = false;
  }

  update(dt: number) {
    this.time += dt;
    for (const b of this.items) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -10 || b.x > GAME_WIDTH + 10 || b.y < -10 || b.y > GAME_HEIGHT + 10) {
        b.active = false;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    // 깜빡이는 외곽으로 배경 위에서도 잘 보이게
    const pulse = 0.55 + Math.sin(this.time * 20) * 0.25;
    for (const b of this.items) {
      if (!b.active) continue;
      ctx.fillStyle = `rgba(244,63,94,${pulse})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, ENEMY_BULLET_RADIUS + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff1f2";
      ctx.beginPath();
      ctx.arc(b.x, b.y, ENEMY_BULLET_RADIUS - 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

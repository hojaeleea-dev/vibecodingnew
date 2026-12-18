const POOL_SIZE = 64;
const SPEED = 600; // px/초 (위쪽)

interface Bullet {
  active: boolean;
  x: number;
  y: number;
}

/** 플레이어 탄환. 오브젝트 풀로 재사용해 매 발사마다 객체를 만들지 않는다. */
export class PlayerBullets {
  readonly items: Bullet[] = Array.from({ length: POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
  }));

  spawn(x: number, y: number) {
    const b = this.items.find((it) => !it.active);
    if (!b) return; // 풀이 가득 차면 발사 생략
    b.active = true;
    b.x = x;
    b.y = y;
  }

  update(dt: number) {
    for (const b of this.items) {
      if (!b.active) continue;
      b.y -= SPEED * dt;
      if (b.y < -16) b.active = false;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const b of this.items) {
      if (!b.active) continue;
      ctx.fillStyle = "rgba(253,224,71,0.35)";
      ctx.fillRect(b.x - 2.5, b.y - 2, 5, 14);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(b.x - 1, b.y, 2, 10);
    }
  }
}

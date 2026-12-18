interface Explosion {
  x: number;
  y: number;
  size: number;
  t: number;
  life: number;
  /** 지상 폭발은 배경과 함께 아래로 흐른다 */
  vy: number;
  seed: number;
}

/** 폭발 이펙트 (확장되는 불덩이 + 충격파 링 + 파편) */
export class Effects {
  private explosions: Explosion[] = [];

  explode(x: number, y: number, size = 1, vy = 0) {
    this.explosions.push({
      x,
      y,
      size,
      t: 0,
      life: 0.45 + size * 0.2,
      vy,
      seed: Math.random() * Math.PI * 2,
    });
  }

  update(dt: number) {
    for (const ex of this.explosions) {
      ex.t += dt;
      ex.y += ex.vy * dt;
    }
    this.explosions = this.explosions.filter((ex) => ex.t < ex.life);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const ex of this.explosions) {
      const p = ex.t / ex.life; // 0 → 1
      const r = (8 + 18 * Math.sqrt(p)) * ex.size;

      ctx.fillStyle = `rgba(255,${Math.round(200 - 120 * p)},64,${1 - p})`;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255,255,220,${Math.max(0, 1 - p * 2.5)})`;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r * 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r * 1.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255,220,150,${1 - p})`;
      for (let i = 0; i < 8; i++) {
        const a = ex.seed + (i / 8) * Math.PI * 2;
        const d = r * 1.8 * p + 4;
        ctx.fillRect(ex.x + Math.cos(a) * d - 1.5, ex.y + Math.sin(a) * d - 1.5, 3, 3);
      }
    }
  }
}

/** 조준 마커: 기체 앞쪽 고정 거리 */
export const MARKER_OFFSET = 150;
/** 폭탄 폭발 반경 */
export const BOMB_RADIUS = 22;
/** 폭탄 한 발의 피해량 — 포탑·탱크는 한 발, 레이더 기지는 두 발 */
export const BOMB_DAMAGE = 4;
/** 투하 후 착탄까지 걸리는 시간 */
const FLIGHT_TIME = 0.45;

/**
 * 지상 공격용 폭탄. 화면에 동시에 한 발만 존재한다.
 * 투하 시점에 조준 마커가 가리킨 땅 지점(지면과 함께 흐름)을 향해 포물선처럼 작아지며 날아가 착탄한다.
 */
export class Bomb {
  active = false;
  private sx = 0;
  private sy = 0;
  private tx = 0;
  private ty = 0;
  private t = 0;

  drop(fromX: number, fromY: number, toX: number, toY: number) {
    if (this.active) return false;
    this.active = true;
    this.sx = fromX;
    this.sy = fromY;
    this.tx = toX;
    this.ty = toY;
    this.t = 0;
    return true;
  }

  /**
   * 착탄하면 착탄 지점을 돌려준다.
   * groundDy: 이번 스텝에 지면이 흘러간 거리 — 조준한 땅 지점을 따라가도록 목표도 함께 내려간다.
   */
  update(dt: number, groundDy: number): { x: number; y: number } | null {
    if (!this.active) return null;
    this.t += dt;
    this.ty += groundDy;
    if (this.t >= FLIGHT_TIME) {
      this.active = false;
      return { x: this.tx, y: this.ty };
    }
    return null;
  }

  clear() {
    this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.active) return;
    const p = this.t / FLIGHT_TIME;
    const x = this.sx + (this.tx - this.sx) * p;
    const y = this.sy + (this.ty - this.sy) * p;
    // 땅에 가까워질수록 작아진다 (높은 곳에서 떨어지는 느낌)
    const r = 5 - 2.5 * p;

    // 그림자는 착탄점 쪽으로 점점 모인다
    ctx.fillStyle = `rgba(0,0,0,${0.15 + 0.2 * p})`;
    ctx.beginPath();
    ctx.ellipse(x + 10 * (1 - p), y + 14 * (1 - p), r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(x, y - r * 0.3, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 조준 마커. 아래에 지상 적이 있으면 빨갛게 바뀌어 조준 상태를 알린다. */
export function drawMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  locked: boolean,
  time: number,
) {
  const color = locked ? "rgba(248,113,113,0.95)" : "rgba(226,232,240,0.65)";
  // 조준되면 적을 감쌀 만큼 커지며 맥동한다
  const r = locked ? 17 + Math.sin(time * 18) * 1.5 : 12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  // 네 귀퉁이 꺾쇠
  const g = 4;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * r, y + sy * (r - g));
    ctx.lineTo(x + sx * r, y + sy * r);
    ctx.lineTo(x + sx * (r - g), y + sy * r);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, y - 1, 2, 2);
}

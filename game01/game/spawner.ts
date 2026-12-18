import { GAME_WIDTH } from "./constants";
import type { EnemyKind } from "./entities/enemies";

type SpawnFn = (kind: EnemyKind, x: number, y: number) => void;
type WaterFn = (x: number, y: number) => boolean;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * 임시 적 출현기: 시간이 지날수록 출현 간격이 짧아지는 무작위 웨이브.
 * M4에서 스테이지 데이터(정해진 타이밍·위치) 기반 출현으로 교체한다.
 */
export class Spawner {
  private timer = 1.5;
  private elapsed = 0;
  private radarTimer = 12;

  constructor(
    private spawn: SpawnFn,
    private isWater: WaterFn,
  ) {}

  update(dt: number) {
    this.elapsed += dt;
    this.timer -= dt;
    this.radarTimer -= dt;

    if (this.timer <= 0) {
      this.spawnWave();
      // 1.8초에서 시작해 2분에 걸쳐 0.8초까지 줄어든다
      const interval = Math.max(0.8, 1.8 - this.elapsed / 120);
      this.timer = interval * rand(0.8, 1.2);
    }
    if (this.radarTimer <= 0) {
      this.spawnGround("radar");
      this.radarTimer = rand(14, 20);
    }
  }

  private spawnWave() {
    const r = Math.random();
    if (r < 0.3) this.droneLine();
    else if (r < 0.5) this.sweepers();
    else if (r < 0.65) this.hunters();
    else if (r < 0.88) this.spawnGround("turret");
    else this.spawnGround("tank");
  }

  /** 드론 5기가 사선으로 줄지어 내려온다 */
  private droneLine() {
    const x0 = rand(60, GAME_WIDTH - 60);
    const dx = Math.random() < 0.5 ? -18 : 18;
    for (let i = 0; i < 5; i++) {
      const x = Math.min(GAME_WIDTH - 16, Math.max(16, x0 + dx * i));
      this.spawn("drone", x, -20 - i * 30);
    }
  }

  private sweepers() {
    const x = rand(90, GAME_WIDTH - 90);
    for (let i = 0; i < 3; i++) this.spawn("sweeper", x, -20 - i * 40);
  }

  private hunters() {
    const n = this.elapsed > 40 ? 2 : 1;
    for (let i = 0; i < n; i++) this.spawn("hunter", rand(40, GAME_WIDTH - 40), -20 - i * 50);
  }

  /** 지상 적은 강 위에 놓이지 않도록 육지 자리를 찾아 배치한다 */
  private spawnGround(kind: EnemyKind) {
    const y = -24;
    for (let tries = 0; tries < 8; tries++) {
      const x = rand(30, GAME_WIDTH - 30);
      if (!this.isWater(x, y) && !this.isWater(x - 14, y) && !this.isWater(x + 14, y)) {
        this.spawn(kind, x, y);
        return;
      }
    }
  }
}

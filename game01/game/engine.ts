import { Background } from "./background";
import {
  EXTEND_SCORES,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_FRAME_TIME,
  SCROLL_SPEED,
  SHOTS_HIT_GROUND,
  START_LIVES,
  STEP,
} from "./constants";
import { Effects } from "./effects";
import { Bomb, BOMB_DAMAGE, BOMB_RADIUS, drawMarker, MARKER_OFFSET } from "./entities/bomb";
import { PlayerBullets } from "./entities/bullets";
import { ENEMY_BULLET_RADIUS, EnemyBullets } from "./entities/enemyBullets";
import {
  createEnemy,
  drawEnemy,
  ENEMY_DEFS,
  updateEnemy,
  type Enemy,
  type EnemyKind,
  type EnemyWorld,
} from "./entities/enemies";
import { Player } from "./entities/player";
import { Input } from "./input";
import { Spawner } from "./spawner";

export interface EngineCallbacks {
  onPauseChange?: (paused: boolean) => void;
  onFps?: (fps: number) => void;
  onScore?: (score: number) => void;
  onLives?: (lives: number) => void;
  onGameOver?: (score: number) => void;
}

/** 격추 후 부활(또는 게임오버)까지 대기 시간 */
const RESPAWN_DELAY = 1.5;

const hitCircle = (ax: number, ay: number, ar: number, bx: number, by: number, br: number) => {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
};

/**
 * 게임 엔진. React와 분리된 순수 TypeScript 클래스로,
 * requestAnimationFrame + 고정 타임스텝(60Hz) 업데이트 / 가변 렌더링 구조다.
 */
export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private input = new Input();
  private background = new Background(Math.floor(Math.random() * 1e6));
  private player = new Player();
  private bullets = new PlayerBullets();
  private bomb = new Bomb();
  private enemyBullets = new EnemyBullets();
  private enemies: Enemy[] = [];
  private effects = new Effects();
  private spawner: Spawner;
  private world: EnemyWorld;

  private raf = 0;
  private running = false;
  private lastTime = 0;
  private accumulator = 0;

  private paused = false;
  private gameOver = false;
  /** 지금까지 전진한 거리(px) */
  private scroll = 0;
  private time = 0;

  private score = 0;
  private lives = START_LIVES;
  private nextExtend = 0;
  private respawnTimer = 0;

  private fpsFrames = 0;
  private fpsTime = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private callbacks: EngineCallbacks = {},
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context를 만들 수 없습니다.");
    this.ctx = ctx;
    this.resize();

    const isWater = (x: number, y: number) => this.background.isWater(x, y, this.scroll);
    this.world = {
      playerX: this.player.x,
      playerY: this.player.y,
      playerActive: true,
      fire: (x, y, angle, speed) => this.enemyBullets.spawn(x, y, angle, speed),
      isWater,
    };
    this.spawner = new Spawner((kind, x, y) => this.spawnEnemy(kind, x, y), isWater);
  }

  /** 캔버스 내부 해상도를 devicePixelRatio에 맞춘다 (최대 2배). */
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = GAME_WIDTH * dpr;
    this.canvas.height = GAME_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.input.attach();
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    window.addEventListener("resize", this.onResize);
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.callbacks.onScore?.(this.score);
    this.callbacks.onLives?.(this.lives);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.detach();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    window.removeEventListener("resize", this.onResize);
  }

  setPaused(paused: boolean) {
    if (this.paused === paused || (paused && this.gameOver)) return;
    this.paused = paused;
    this.accumulator = 0;
    this.input.reset();
    this.callbacks.onPauseChange?.(paused);
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  private onVisibilityChange = () => {
    if (document.hidden) this.setPaused(true);
  };

  private onResize = () => this.resize();

  private frame = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);

    const dt = Math.min((now - this.lastTime) / 1000, MAX_FRAME_TIME);
    this.lastTime = now;

    if (this.input.consumePress("Escape", "KeyP")) this.togglePause();

    if (!this.paused) {
      this.accumulator += dt;
      while (this.accumulator >= STEP) {
        this.update(STEP);
        this.accumulator -= STEP;
      }
    }

    this.render();
    this.trackFps(dt);
  };

  private spawnEnemy(kind: EnemyKind, x: number, y: number) {
    this.enemies.push(createEnemy(kind, x, y));
  }

  private update(dt: number) {
    this.time += dt;
    const dy = SCROLL_SPEED * dt;
    this.scroll += dy;
    this.background.update(this.scroll, dy);

    if (!this.gameOver) this.spawner.update(dt);

    for (const shot of this.player.update(dt, this.input)) {
      this.bullets.spawn(shot.x, shot.y);
    }
    this.bullets.update(dt);

    // 폭탄: 입력은 항상 소비해 회피·격추 중에 누른 키가 나중에 발동하지 않게 한다.
    const bombPressed = this.input.consumePress("KeyX");
    if (bombPressed && this.player.canAct) {
      const m = this.markerPos();
      this.bomb.drop(this.player.x, this.player.y - 12, m.x, m.y);
    }
    const landed = this.bomb.update(dt, dy);
    if (landed) this.bombImpact(landed.x, landed.y);

    this.world.playerX = this.player.x;
    this.world.playerY = this.player.y;
    this.world.playerActive = this.player.alive;
    for (const e of this.enemies) updateEnemy(e, dt, this.world);
    this.enemyBullets.update(dt);
    this.effects.update(dt);

    this.checkCollisions();
    this.enemies = this.enemies.filter((e) => e.alive);

    this.updateRespawn(dt);
  }

  private checkCollisions() {
    // 1) 플레이어 탄 → 적
    for (const b of this.bullets.items) {
      if (!b.active) continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.layer === "ground" && !SHOTS_HIT_GROUND) continue;
        if (hitCircle(b.x, b.y + 4, 3, e.x, e.y, e.radius)) {
          b.active = false;
          this.damageEnemy(e);
          break;
        }
      }
    }

    const p = this.player;
    if (p.invincible) return;

    // 2) 적 탄 → 플레이어
    for (const b of this.enemyBullets.items) {
      if (b.active && hitCircle(b.x, b.y, ENEMY_BULLET_RADIUS, p.x, p.y, p.hitRadius)) {
        b.active = false;
        this.killPlayer();
        return;
      }
    }

    // 3) 공중 적 몸체 → 플레이어 (지상 적은 아래에 있으므로 부딪히지 않는다)
    for (const e of this.enemies) {
      if (e.alive && e.layer === "air" && hitCircle(e.x, e.y, e.radius * 0.7, p.x, p.y, p.hitRadius)) {
        this.destroyEnemy(e, false);
        this.killPlayer();
        return;
      }
    }
  }

  private markerPos() {
    return { x: this.player.x, y: this.player.y - MARKER_OFFSET };
  }

  /** 조준 마커 아래에 지상 적이 있는지 */
  private markerLocked() {
    const m = this.markerPos();
    return this.enemies.some(
      (e) => e.alive && e.layer === "ground" && hitCircle(m.x, m.y, BOMB_RADIUS * 0.6, e.x, e.y, e.radius),
    );
  }

  /** 폭탄 착탄: 반경 안의 지상 적에게만 피해 */
  private bombImpact(x: number, y: number) {
    this.effects.explode(x, y, 0.9, SCROLL_SPEED);
    for (const e of this.enemies) {
      if (e.alive && e.layer === "ground" && hitCircle(x, y, BOMB_RADIUS, e.x, e.y, e.radius)) {
        this.damageEnemy(e, BOMB_DAMAGE);
      }
    }
  }

  private damageEnemy(e: Enemy, amount = 1) {
    e.hp -= amount;
    e.flash = 0.06;
    if (e.hp <= 0) this.destroyEnemy(e, true);
  }

  private destroyEnemy(e: Enemy, scored: boolean) {
    e.alive = false;
    const ground = e.layer === "ground";
    this.effects.explode(e.x, e.y, ground ? 1.2 : 0.8, ground ? SCROLL_SPEED : 0);
    if (scored) this.addScore(ENEMY_DEFS[e.kind].score);
  }

  private addScore(points: number) {
    this.score += points;
    this.callbacks.onScore?.(this.score);
    while (this.nextExtend < EXTEND_SCORES.length && this.score >= EXTEND_SCORES[this.nextExtend]) {
      this.nextExtend++;
      this.lives++;
      this.callbacks.onLives?.(this.lives);
    }
  }

  private killPlayer() {
    const p = this.player;
    this.effects.explode(p.x, p.y, 1.8);
    p.kill();
    this.lives--;
    this.callbacks.onLives?.(this.lives);
    this.respawnTimer = RESPAWN_DELAY;
  }

  private updateRespawn(dt: number) {
    if (this.player.alive || this.gameOver) return;
    this.respawnTimer -= dt;
    if (this.respawnTimer > 0) return;

    if (this.lives > 0) {
      // 부활 시 화면의 적 탄을 지워 바로 다시 맞는 일을 막는다.
      this.enemyBullets.clear();
      this.bomb.clear();
      this.player.respawn();
    } else {
      this.gameOver = true;
      this.callbacks.onGameOver?.(this.score);
    }
  }

  private render() {
    const ctx = this.ctx;
    // 지상 레이어
    this.background.drawGround(ctx, this.scroll);
    for (const e of this.enemies) if (e.layer === "ground") drawEnemy(ctx, e);
    if (this.player.alive) {
      const m = this.markerPos();
      drawMarker(ctx, m.x, m.y, this.markerLocked(), this.time);
    }
    this.bomb.draw(ctx);
    // 공중 레이어
    this.bullets.draw(ctx);
    for (const e of this.enemies) if (e.layer === "air") drawEnemy(ctx, e);
    this.player.draw(ctx);
    this.background.drawClouds(ctx);
    this.effects.draw(ctx);
    // 적 탄은 구름보다 위에 그려 항상 잘 보이게
    this.enemyBullets.draw(ctx);
  }

  private trackFps(dt: number) {
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      this.callbacks.onFps?.(Math.round(this.fpsFrames / this.fpsTime));
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }
  }
}

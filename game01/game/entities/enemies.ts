import { GAME_HEIGHT, GAME_WIDTH, SCROLL_SPEED } from "../constants";
import { drawFighter, drawFighterShadow, type FighterStyle } from "./fighter";

export type EnemyKind = "drone" | "sweeper" | "hunter" | "turret" | "tank" | "radar";
export type Layer = "air" | "ground";

interface EnemyDef {
  layer: Layer;
  hp: number;
  radius: number;
  score: number;
}

export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  drone: { layer: "air", hp: 1, radius: 10, score: 100 },
  sweeper: { layer: "air", hp: 1, radius: 11, score: 150 },
  hunter: { layer: "air", hp: 2, radius: 11, score: 300 },
  turret: { layer: "ground", hp: 3, radius: 12, score: 200 },
  tank: { layer: "ground", hp: 4, radius: 13, score: 400 },
  radar: { layer: "ground", hp: 6, radius: 15, score: 1_000 },
};

export interface Enemy {
  kind: EnemyKind;
  layer: Layer;
  x: number;
  y: number;
  /** 사인파 이동 등의 기준 x */
  baseX: number;
  vx: number;
  hp: number;
  radius: number;
  /** 생성 후 경과 시간 */
  age: number;
  /** 바라보는 방향(라디안) — 포신·기수 */
  angle: number;
  fireTimer: number;
  /** 피격 시 하얗게 번쩍이는 시간 */
  flash: number;
  /** 헌터: 돌진을 시작했는지 */
  dashing: boolean;
  alive: boolean;
}

/** 적이 바깥 세계에 요청하는 것들 */
export interface EnemyWorld {
  playerX: number;
  playerY: number;
  /** 플레이어가 피격 가능한 상태인지 (죽었으면 조준 사격을 쉰다) */
  playerActive: boolean;
  fire(x: number, y: number, angle: number, speed: number): void;
  isWater(x: number, y: number): boolean;
}

export function createEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const def = ENEMY_DEFS[kind];
  return {
    kind,
    layer: def.layer,
    x,
    y,
    baseX: x,
    vx: kind === "tank" ? (Math.random() < 0.5 ? -36 : 36) : 0,
    hp: def.hp,
    radius: def.radius,
    age: 0,
    angle: Math.PI / 2,
    fireTimer: 0.8 + Math.random() * 1.2,
    flash: 0,
    dashing: false,
    alive: true,
  };
}

const aim = (e: Enemy, w: EnemyWorld) => Math.atan2(w.playerY - e.y, w.playerX - e.x);

/** 각도를 목표 쪽으로 최대 maxStep만큼 회전 */
function turnToward(from: number, to: number, maxStep: number) {
  let diff = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  diff = Math.max(-maxStep, Math.min(maxStep, diff));
  return from + diff;
}

/** 화면에 충분히 들어와 있을 때만 쏜다 (화면 밖 저격 방지, 플레이어 바로 앞 저격 방지) */
const canShoot = (e: Enemy, w: EnemyWorld) =>
  w.playerActive && e.y > 16 && e.y < w.playerY - 80;

export function updateEnemy(e: Enemy, dt: number, w: EnemyWorld) {
  e.age += dt;
  e.flash = Math.max(0, e.flash - dt);
  e.fireTimer -= dt;

  switch (e.kind) {
    case "drone": {
      e.y += 140 * dt;
      if (e.fireTimer <= 0) {
        // 드론은 가끔 한 발만 쏜다
        if (canShoot(e, w) && Math.random() < 0.35) w.fire(e.x, e.y, aim(e, w), 150);
        e.fireTimer = 99;
      }
      break;
    }
    case "sweeper": {
      e.y += 95 * dt;
      e.x = e.baseX + Math.sin(e.age * 2.6) * 70;
      break;
    }
    case "hunter": {
      if (!e.dashing) {
        e.y += 110 * dt;
        e.angle = turnToward(e.angle, aim(e, w), 4 * dt);
        if (e.age > 0.9) {
          e.dashing = true;
          if (canShoot(e, w)) w.fire(e.x, e.y, aim(e, w), 170);
        }
      } else {
        e.x += Math.cos(e.angle) * 300 * dt;
        e.y += Math.sin(e.angle) * 300 * dt;
      }
      break;
    }
    case "turret": {
      e.y += SCROLL_SPEED * dt;
      e.angle = turnToward(e.angle, aim(e, w), 3 * dt);
      if (e.fireTimer <= 0) {
        if (canShoot(e, w)) w.fire(e.x, e.y, e.angle, 165);
        e.fireTimer = 1.6 + Math.random() * 0.8;
      }
      break;
    }
    case "tank": {
      e.y += SCROLL_SPEED * dt;
      const nx = e.x + e.vx * dt;
      const ahead = nx + Math.sign(e.vx) * e.radius;
      if (ahead < 12 || ahead > GAME_WIDTH - 12 || w.isWater(ahead, e.y)) {
        e.vx = -e.vx; // 물이나 화면 끝을 만나면 돌아선다
      } else {
        e.x = nx;
      }
      e.angle = turnToward(e.angle, aim(e, w), 2 * dt);
      if (e.fireTimer <= 0) {
        if (canShoot(e, w)) w.fire(e.x, e.y, e.angle, 150);
        e.fireTimer = 2.2 + Math.random() * 0.8;
      }
      break;
    }
    case "radar": {
      e.y += SCROLL_SPEED * dt;
      e.angle += dt * 3;
      break;
    }
  }

  const m = 60;
  if (e.y > GAME_HEIGHT + m || e.x < -m || e.x > GAME_WIDTH + m || e.y < -400) {
    e.alive = false;
  }
}

/* ---------------- 그리기 ---------------- */

function body(ctx: CanvasRenderingContext2D, e: Enemy, color: string) {
  ctx.fillStyle = e.flash > 0 ? "#ffffff" : color;
}

/** 공중 적 기체 스타일 — 모두 기수가 플레이어 쪽(아래)을 향한다 */
const DRONE: FighterStyle = {
  len: 22,
  span: 22,
  sweep: 6,
  tailSpan: 10,
  body: "#f97316",
  wing: "#c2410c",
  canopy: "#fde68a",
};
const SWEEPER: FighterStyle = {
  len: 24,
  span: 30,
  sweep: -7, // 전진익
  tailSpan: 12,
  canards: true,
  body: "#a855f7",
  wing: "#7e22ce",
  canopy: "#f0abfc",
  accent: "#f0abfc",
};
const HUNTER: FighterStyle = {
  len: 28,
  span: 24,
  sweep: 12,
  tailSpan: 12,
  engines: 2,
  body: "#0f766e",
  wing: "#115e59",
  canopy: "#5eead4",
  accent: "#5eead4",
};
const HUNTER_DASH: FighterStyle = { ...HUNTER, canopy: "#fca5a5", accent: "#f87171" };

/**
 * 전투기 그리기. heading: 기수가 향하는 방향(라디안), bank: 좌우로 기울어진 정도(-1~1)
 */
function fighterAt(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  st: FighterStyle,
  heading: number,
  bank = 0,
) {
  // 기본 그림은 기수가 위(-π/2)를 향하므로 그만큼 보정해서 회전
  const rot = heading + Math.PI / 2;
  // 선회할 때 날개가 기울어 보이도록 가로 폭을 줄인다
  const sx = 1 - Math.abs(bank) * 0.35;

  ctx.save();
  ctx.translate(e.x + 12, e.y + 18);
  ctx.rotate(rot);
  ctx.scale(sx * 0.85, 0.85);
  drawFighterShadow(ctx, st);
  ctx.restore();

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(rot);
  ctx.scale(sx, 1);
  drawFighter(ctx, st, { flash: e.flash > 0, time: e.age });
  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
  const { x, y } = e;
  switch (e.kind) {
    case "drone":
      fighterAt(ctx, e, DRONE, Math.PI / 2);
      break;
    case "sweeper": {
      // 사인파로 좌우 이동하는 방향을 따라 기수를 살짝 틀고 기울인다
      const turn = Math.cos(e.age * 2.6);
      fighterAt(ctx, e, SWEEPER, Math.PI / 2 - turn * 0.35, turn);
      break;
    }
    case "hunter":
      fighterAt(ctx, e, e.dashing ? HUNTER_DASH : HUNTER, e.angle);
      break;
    case "turret": {
      body(ctx, e, "#6b7280");
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(e.angle);
      ctx.fillStyle = e.flash > 0 ? "#ffffff" : "#374151";
      ctx.fillRect(0, -2.5, 14, 5);
      ctx.restore();
      ctx.fillStyle = "#9ca3af";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "tank": {
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(x - 13, y - 11, 26, 5);
      ctx.fillRect(x - 13, y + 6, 26, 5);
      body(ctx, e, "#65a30d");
      ctx.fillRect(x - 11, y - 8, 22, 16);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(e.angle);
      ctx.fillStyle = e.flash > 0 ? "#ffffff" : "#3f6212";
      ctx.fillRect(0, -2, 15, 4);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "radar": {
      body(ctx, e, "#78716c");
      ctx.fillRect(x - 15, y - 15, 30, 30);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 15, y - 15, 30, 30);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(e.angle);
      ctx.fillStyle = e.flash > 0 ? "#ffffff" : "#e7e5e4";
      ctx.fillRect(-12, -3, 24, 6);
      ctx.restore();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

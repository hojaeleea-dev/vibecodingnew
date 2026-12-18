import { GAME_HEIGHT, GAME_WIDTH, TILE } from "./constants";
import { fbm, hash2 } from "./noise";

const COLS = GAME_WIDTH / TILE; // 30
const CHUNK_ROWS = 20;
const CHUNK_H = CHUNK_ROWS * TILE; // 320px

type Terrain =
  | "deep"
  | "shallow"
  | "sand"
  | "grass"
  | "field"
  | "forest"
  | "road"
  | "bridge";

const PALETTE: Record<Terrain, [number, number, number]> = {
  deep: [28, 74, 120],
  shallow: [44, 110, 150],
  sand: [196, 178, 128],
  grass: [70, 128, 64],
  field: [118, 140, 72],
  forest: [38, 88, 48],
  road: [92, 92, 96],
  bridge: [128, 96, 64],
};

/** 강 중심의 x(타일 단위). 행마다 부드럽게 굽이친다. */
function riverCenter(row: number) {
  return COLS / 2 + 7 * Math.sin(row * 0.035) + 3 * Math.sin(row * 0.013 + 1);
}

function isRoadRow(row: number) {
  const m = ((row % 96) + 96) % 96;
  return m === 0 || m === 1;
}

/** 월드 타일 좌표(c, row)의 지형. row가 클수록 북쪽(앞쪽)이다. */
export function terrainAt(c: number, row: number, seed: number): Terrain {
  const d = Math.abs(c + 0.5 - riverCenter(row));
  const w = 2.2 + 1.2 * Math.sin(row * 0.02);
  const water = d < w;

  if (isRoadRow(row)) return water ? "bridge" : "road";
  if (d < w - 0.9) return "deep";
  if (water) return "shallow";
  if (d < w + 1) return "sand";

  const n = fbm(c * 0.12, row * 0.12, seed);
  if (n > 0.58) return "forest";
  if (n < 0.34) return "field";
  return "grass";
}

function shade([r, g, b]: [number, number, number], k: number) {
  return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
}

/** 한 청크(가로 전체 × CHUNK_ROWS행)를 오프스크린 캔버스에 미리 그린다. */
function renderChunk(index: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = GAME_WIDTH;
  canvas.height = CHUNK_H;
  const ctx = canvas.getContext("2d")!;

  for (let j = 0; j < CHUNK_ROWS; j++) {
    const row = index * CHUNK_ROWS + j;
    // 캔버스 위쪽이 북쪽(row가 큰 쪽)
    const y = (CHUNK_ROWS - 1 - j) * TILE;

    for (let c = 0; c < COLS; c++) {
      const x = c * TILE;
      const t = terrainAt(c, row, seed);
      const jitter = 0.92 + hash2(c, row, seed) * 0.12;
      ctx.fillStyle = shade(PALETTE[t], jitter);
      ctx.fillRect(x, y, TILE, TILE);

      const h = hash2(c, row, seed + 99);
      switch (t) {
        case "forest": {
          // 나무 두 그루 (그림자 + 수관)
          for (let k = 0; k < 2; k++) {
            const tx = x + 4 + hash2(c, row, seed + 7 + k) * 8;
            const ty = y + 4 + hash2(row, c, seed + 11 + k) * 8;
            ctx.fillStyle = "rgba(0,0,0,0.25)";
            ctx.beginPath();
            ctx.arc(tx + 1.5, ty + 1.5, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = shade(PALETTE.forest, 1.25 + k * 0.1);
            ctx.beginPath();
            ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case "grass":
        case "field":
          if (h > 0.85) {
            ctx.fillStyle = "rgba(0,0,0,0.15)";
            ctx.fillRect(x + h * 10, y + (1 - h) * 40, 2, 2);
          }
          break;
        case "deep":
        case "shallow":
          if (h > 0.8) {
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            ctx.fillRect(x + 3, y + h * 12, 8, 1);
          }
          break;
        case "road":
          // 차선
          if (c % 2 === 0 && ((row % 96) + 96) % 96 === 0) {
            ctx.fillStyle = "rgba(240,220,120,0.7)";
            ctx.fillRect(x + 2, y, 10, 2);
          }
          break;
        case "bridge":
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.fillRect(x, y + TILE - 2, TILE, 2);
          ctx.fillRect(x + TILE - 1, y, 1, TILE);
          break;
      }
    }
  }
  return canvas;
}

interface Cloud {
  x: number;
  y: number;
  r: number;
  speed: number;
}

/**
 * 절차적으로 생성되는 종스크롤 배경.
 * - 지상: 청크 단위 오프스크린 캔버스 캐시 (필요한 청크만 생성, 지나간 청크는 폐기)
 * - 공중: 지상보다 빠르게 흐르는 반투명 구름 (시차 효과)
 */
export class Background {
  private chunks = new Map<number, HTMLCanvasElement>();
  private clouds: Cloud[] = [];

  constructor(private seed = 1) {
    for (let i = 0; i < 6; i++) {
      this.clouds.push(this.makeCloud(Math.random() * GAME_HEIGHT));
    }
  }

  private makeCloud(y: number): Cloud {
    return {
      x: Math.random() * GAME_WIDTH,
      y,
      r: 30 + Math.random() * 40,
      speed: 1.6 + Math.random() * 0.8,
    };
  }

  private getChunk(index: number) {
    let chunk = this.chunks.get(index);
    if (!chunk) {
      chunk = renderChunk(index, this.seed);
      this.chunks.set(index, chunk);
    }
    return chunk;
  }

  /** 화면 좌표(x, y)가 물(강) 위인지. 지상 적의 배치·이동 판정에 쓴다. */
  isWater(x: number, y: number, scroll: number) {
    const worldY = scroll + GAME_HEIGHT - y;
    const t = terrainAt(Math.floor(x / TILE), Math.floor(worldY / TILE), this.seed);
    return t === "deep" || t === "shallow";
  }

  /** scroll: 지금까지 전진한 거리(px), dy: 이번 스텝에 전진한 거리(px) */
  update(scroll: number, dy: number) {
    for (const cloud of this.clouds) {
      cloud.y += dy * cloud.speed;
      if (cloud.y - cloud.r * 1.5 > GAME_HEIGHT) {
        Object.assign(cloud, this.makeCloud(-cloud.r * 1.5));
      }
    }
    // 화면 아래로 완전히 지나간 청크는 버린다.
    const minIndex = Math.floor(scroll / CHUNK_H) - 1;
    for (const key of this.chunks.keys()) {
      if (key < minIndex) this.chunks.delete(key);
    }
  }

  drawGround(ctx: CanvasRenderingContext2D, scroll: number) {
    const first = Math.floor(scroll / CHUNK_H);
    const last = Math.floor((scroll + GAME_HEIGHT) / CHUNK_H);
    for (let k = first; k <= last; k++) {
      // 월드 y → 화면 y: screenY = H - (worldY - scroll)
      const top = GAME_HEIGHT - ((k + 1) * CHUNK_H - scroll);
      ctx.drawImage(this.getChunk(k), 0, Math.round(top));
    }
  }

  drawClouds(ctx: CanvasRenderingContext2D) {
    for (const { x, y, r } of this.clouds) {
      // 지면에 드리운 그림자
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.beginPath();
      ctx.ellipse(x + 24, y + 30, r * 1.3, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      // 구름
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.3, r * 0.7, 0, 0, Math.PI * 2);
      ctx.ellipse(x - r * 0.6, y + r * 0.2, r * 0.7, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

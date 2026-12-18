/**
 * 위에서 내려다본 전투기 실루엣. 원점 기준, 기수가 위(-y)를 향하게 그린다.
 * 회전·뒤집기·위치는 호출하는 쪽에서 ctx 변환으로 처리한다.
 */
export interface FighterStyle {
  /** 기체 길이 (기수~꼬리) */
  len: number;
  /** 주날개 폭 (끝~끝) */
  span: number;
  /** 날개 끝이 뒤로 밀린 정도. 음수면 전진익 */
  sweep: number;
  /** 수평 꼬리날개 폭 */
  tailSpan: number;
  /** 기수 옆 작은 앞날개(카나드) */
  canards?: boolean;
  /** 엔진 수 (1 또는 2) */
  engines?: 1 | 2;
  body: string;
  wing: string;
  canopy: string;
  /** 날개 끝·동체 줄무늬 색 */
  accent?: string;
}

type Pt = [number, number];

function poly(ctx: CanvasRenderingContext2D, pts: Pt[], mirror = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  if (mirror) {
    ctx.moveTo(-pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(-x, y);
    ctx.closePath();
  }
  ctx.fill();
}

function geometry(st: FighterStyle) {
  const L = st.len;
  const bw = L * 0.1; // 동체 반폭
  const half = st.span / 2;
  const rootLead = -L * 0.08;
  const rootTrail = L * 0.24;
  const tipChord = L * 0.1;
  return {
    L,
    bw,
    wing: [
      [bw, rootLead],
      [half, rootLead + st.sweep + L * 0.12],
      [half, rootLead + st.sweep + L * 0.12 + tipChord],
      [bw, rootTrail],
    ] as Pt[],
    tail: [
      [bw * 0.8, L * 0.3],
      [st.tailSpan / 2, L * 0.4],
      [st.tailSpan / 2, L * 0.47],
      [bw * 0.8, L * 0.46],
    ] as Pt[],
    canard: [
      [bw, -L * 0.24],
      [bw + L * 0.13, -L * 0.15],
      [bw, -L * 0.13],
    ] as Pt[],
    // 한쪽 절반 동체 외곽 (기수 → 꼬리)
    fuselage: [
      [0, -L / 2],
      [bw * 0.55, -L * 0.36],
      [bw, -L * 0.16],
      [bw * 1.05, L * 0.38],
      [bw * 0.8, L * 0.5],
      [0, L * 0.5],
    ] as Pt[],
  };
}

function fuselagePath(ctx: CanvasRenderingContext2D, half: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(half[0][0], half[0][1]);
  for (const [x, y] of half.slice(1)) ctx.lineTo(x, y);
  for (const [x, y] of half.slice(0, -1).reverse()) ctx.lineTo(-x, y);
  ctx.closePath();
  ctx.fill();
}

/** 같은 실루엣의 그림자 (지면에 비친) */
export function drawFighterShadow(ctx: CanvasRenderingContext2D, st: FighterStyle) {
  const g = geometry(st);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  poly(ctx, g.wing);
  poly(ctx, g.tail);
  fuselagePath(ctx, g.fuselage);
}

export interface FighterDrawOptions {
  /** 피격 번쩍임: 전체를 흰색으로 */
  flash?: boolean;
  /** 배면(뒤집힌 상태): 조종석 숨김. 어두운 색은 배면용 스타일로 넘긴다 */
  underside?: boolean;
  /** 엔진 불꽃 애니메이션용 시간. 없으면 불꽃 생략 */
  time?: number;
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  st: FighterStyle,
  { flash = false, underside = false, time }: FighterDrawOptions = {},
) {
  const g = geometry(st);
  const L = g.L;
  const color = (c: string) => (flash ? "#ffffff" : c);

  // 엔진 불꽃
  if (time !== undefined && !flash) {
    const engines = st.engines ?? 1;
    const flame = L * 0.16 + Math.sin(time * 40) * L * 0.05;
    const offsets = engines === 2 ? [-g.bw * 0.45, g.bw * 0.45] : [0];
    for (const ox of offsets) {
      ctx.fillStyle = "rgba(255,179,71,0.9)";
      ctx.beginPath();
      ctx.moveTo(ox - g.bw * 0.4, L * 0.5);
      ctx.lineTo(ox, L * 0.5 + flame);
      ctx.lineTo(ox + g.bw * 0.4, L * 0.5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,220,0.9)";
      ctx.beginPath();
      ctx.moveTo(ox - g.bw * 0.2, L * 0.5);
      ctx.lineTo(ox, L * 0.5 + flame * 0.5);
      ctx.lineTo(ox + g.bw * 0.2, L * 0.5);
      ctx.fill();
    }
  }

  // 주날개 · 꼬리날개 · 카나드
  ctx.fillStyle = color(st.wing);
  poly(ctx, g.wing);
  poly(ctx, g.tail);
  if (st.canards) poly(ctx, g.canard);

  // 날개 끝 포인트 색
  if (st.accent && !flash) {
    const [, tipLead] = g.wing[1];
    const half = st.span / 2;
    ctx.fillStyle = st.accent;
    ctx.fillRect(half - 2, tipLead, 2, L * 0.1);
    ctx.fillRect(-half, tipLead, 2, L * 0.1);
  }

  // 동체
  ctx.fillStyle = color(st.body);
  fuselagePath(ctx, g.fuselage);

  // 동체 가운데 하이라이트 줄
  if (!flash) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(-0.75, -L * 0.3, 1.5, L * 0.7);
    // 엔진 노즐
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(-g.bw * 0.8, L * 0.46, g.bw * 1.6, L * 0.04);
  }

  // 조종석 캐노피
  if (!underside) {
    ctx.fillStyle = color(st.canopy);
    ctx.beginPath();
    ctx.ellipse(0, -L * 0.24, g.bw * 0.5, L * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(-g.bw * 0.15, -L * 0.27, g.bw * 0.18, L * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

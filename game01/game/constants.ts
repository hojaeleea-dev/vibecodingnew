/** 논리 해상도 (3:4 세로형). 모든 게임 좌표는 이 단위를 쓴다. */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 640;

/** 고정 타임스텝: 60Hz */
export const STEP = 1 / 60;
/** 프레임이 크게 밀렸을 때 한 번에 따라잡을 최대 시간 (초) */
export const MAX_FRAME_TIME = 0.25;

/** 지형 타일 크기 (px) */
export const TILE = 16;
/** 기본 스크롤 속도 (px/초) */
export const SCROLL_SPEED = 48;

/**
 * 샷이 지상 적에게도 명중하는지. 기본은 false (지상 적은 폭탄으로만 공격).
 * 테스트용으로 true로 바꾸면 샷으로도 지상 적을 잡을 수 있다.
 */
export const SHOTS_HIT_GROUND = false;

/** 시작 잔기 */
export const START_LIVES = 3;
/** 잔기가 추가되는 점수 */
export const EXTEND_SCORES = [10_000, 50_000];

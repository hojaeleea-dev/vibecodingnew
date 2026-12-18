/** 브라우저 기본 동작(페이지 스크롤 등)을 막을 키 */
const BLOCKED = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

/**
 * 키보드 입력 상태. 엔진은 매 업데이트마다 isDown()으로 누르고 있는지,
 * consumePress()로 이번에 새로 눌렸는지(한 번만 처리할 동작)를 확인한다.
 */
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();

  attach(target: Window = window) {
    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
  }

  detach(target: Window = window) {
    target.removeEventListener("keydown", this.onKeyDown);
    target.removeEventListener("keyup", this.onKeyUp);
    target.removeEventListener("blur", this.onBlur);
    this.reset();
  }

  isDown(...codes: string[]) {
    return codes.some((c) => this.down.has(c));
  }

  /** 새로 눌린 키면 true를 돌려주고 소비한다. */
  consumePress(...codes: string[]) {
    let hit = false;
    for (const c of codes) {
      if (this.pressed.delete(c)) hit = true;
    }
    return hit;
  }

  reset() {
    this.down.clear();
    this.pressed.clear();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    // 입력창 등에 타이핑 중일 때는 게임 입력으로 보지 않는다.
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;

    if (BLOCKED.has(e.code)) e.preventDefault();
    if (!e.repeat) this.pressed.add(e.code);
    this.down.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    // 포커스된 버튼(예: 일시정지)이 Space로 눌리지 않게 keyup도 막는다.
    if (BLOCKED.has(e.code)) e.preventDefault();
    this.down.delete(e.code);
  };

  private onBlur = () => this.reset();
}

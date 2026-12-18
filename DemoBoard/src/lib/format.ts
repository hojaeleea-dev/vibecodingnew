/** DB 타임스탬프(TIMESTAMPTZ)를 한국 시간 문자열로 변환 */
export function formatDate(value: Date | string, withTime = true) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  });
}

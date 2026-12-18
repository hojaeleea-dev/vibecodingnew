/** SQLite datetime('now') 값(UTC, "YYYY-MM-DD HH:MM:SS")을 한국 시간 문자열로 변환 */
export function formatDate(value: string, withTime = true) {
  const date = new Date(value.replace(" ", "T") + "Z");
  return date.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  });
}

import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { findSessionUser, insertSession, removeSession } from "./db";

const COOKIE_NAME = "demoboard_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7일

export type SessionUser = { id: number; username: string };

// 쿠키에는 무작위 토큰만 저장하고, DB에는 그 해시를 저장한다.
function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** 로그인 성공 시 세션 생성 + 쿠키 설정 (Server Action 안에서만 호출) */
export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await insertSession(hashToken(token), userId, expiresAt);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** 현재 요청의 로그인 사용자 (없으면 null) */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  return (await findSessionUser(hashToken(token))) ?? null;
}

/** 로그아웃 (Server Action 안에서만 호출) */
export async function deleteSession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await removeSession(hashToken(token));
  store.delete(COOKIE_NAME);
}

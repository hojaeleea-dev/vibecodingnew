"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { findUserByUsername, insertUser } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";

export type AuthState = { error?: string; username?: string } | undefined;

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

  if (!USERNAME_RE.test(username)) {
    return { error: "아이디는 영문, 숫자, _ 조합 3~20자로 입력해 주세요.", username };
  }
  if (password.length < 6 || password.length > 72) {
    return { error: "비밀번호는 6~72자로 입력해 주세요.", username };
  }
  if (password !== passwordConfirm) {
    return { error: "비밀번호가 일치하지 않습니다.", username };
  }
  if (await findUserByUsername(username)) {
    return { error: "이미 사용 중인 아이디입니다.", username };
  }

  const userId = await insertUser(username, await bcrypt.hash(password, 10));
  // 동시에 같은 아이디로 가입한 경우
  if (userId === null) return { error: "이미 사용 중인 아이디입니다.", username };
  await createSession(userId);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "아이디와 비밀번호를 입력해 주세요.", username };
  }

  const user = await findUserByUsername(username);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다.", username };
  }

  await createSession(user.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function logout() {
  await deleteSession();
  revalidatePath("/", "layout");
  redirect("/login");
}

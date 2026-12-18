import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";

/** 이미 로그인한 사용자가 로그인/회원가입 페이지에 오면 게시판으로 보낸다. */
export async function RedirectIfLoggedIn() {
  if (await getSessionUser()) redirect("/");
  return null;
}

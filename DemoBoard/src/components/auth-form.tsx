"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CircleAlert } from "lucide-react";
import { login, signup, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [state, formAction] = useActionState<AuthState, FormData>(
    isSignup ? signup : login,
    undefined,
  );

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{isSignup ? "회원가입" : "로그인"}</CardTitle>
        <CardDescription>
          {isSignup
            ? "아이디와 비밀번호만 입력하면 바로 가입됩니다."
            : "아이디와 비밀번호로 로그인하세요."}
        </CardDescription>
      </CardHeader>

      <form action={formAction}>
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="username">아이디</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              placeholder={isSignup ? "영문, 숫자, _ 3~20자" : "아이디"}
              defaultValue={state?.username}
              required
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "6자 이상" : "비밀번호"}
              required
            />
          </div>

          {isSignup && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="passwordConfirm">비밀번호 확인</Label>
              <Input
                id="passwordConfirm"
                name="passwordConfirm"
                type="password"
                autoComplete="new-password"
                placeholder="비밀번호를 한 번 더 입력"
                required
              />
            </div>
          )}
        </CardContent>

        <CardFooter className="mt-6 flex flex-col gap-3">
          <SubmitButton className="w-full" pendingText={isSignup ? "가입 중..." : "로그인 중..."}>
            {isSignup ? "가입하기" : "로그인"}
          </SubmitButton>
          <p className="text-sm text-muted-foreground">
            {isSignup ? "이미 계정이 있으신가요? " : "아직 계정이 없으신가요? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {isSignup ? "로그인" : "회원가입"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

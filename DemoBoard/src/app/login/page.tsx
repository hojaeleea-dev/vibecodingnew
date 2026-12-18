import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { RedirectIfLoggedIn } from "@/components/redirect-if-logged-in";

export const metadata = { title: "로그인 · DemoBoard" };

export default function LoginPage() {
  return (
    <div className="py-10">
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>
      <AuthForm mode="login" />
    </div>
  );
}

import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { RedirectIfLoggedIn } from "@/components/redirect-if-logged-in";

export const metadata = { title: "회원가입 · DemoBoard" };

export default function SignupPage() {
  return (
    <div className="py-10">
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>
      <AuthForm mode="signup" />
    </div>
  );
}

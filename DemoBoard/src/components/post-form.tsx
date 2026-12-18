"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CircleAlert } from "lucide-react";
import type { PostFormState } from "@/app/actions/posts";
import { SubmitButton } from "@/components/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function PostForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>;
  initial?: { title: string; content: string };
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          name="title"
          maxLength={100}
          placeholder="제목을 입력하세요"
          defaultValue={state?.title ?? initial?.title}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="content">내용</Label>
        <Textarea
          id="content"
          name="content"
          rows={14}
          maxLength={10000}
          placeholder="내용을 입력하세요"
          defaultValue={state?.content ?? initial?.content}
          className="min-h-72"
          required
        />
      </div>

      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
          취소
        </Link>
        <SubmitButton pendingText="저장 중...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

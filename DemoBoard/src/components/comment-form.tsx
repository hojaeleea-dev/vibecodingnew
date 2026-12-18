"use client";

import { useActionState } from "react";
import { addComment, type CommentFormState } from "@/app/actions/posts";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";

export function CommentForm({ postId }: { postId: number }) {
  const [state, formAction] = useActionState<CommentFormState, FormData>(
    addComment.bind(null, postId),
    undefined,
  );

  return (
    // 액션이 끝나면 React가 폼을 자동으로 초기화합니다.
    <form action={formAction} className="flex flex-col gap-2">
      <Textarea name="content" rows={3} maxLength={1000} placeholder="댓글을 입력하세요" required />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-destructive">{state?.error}</p>
        <SubmitButton size="sm" pendingText="등록 중...">
          댓글 등록
        </SubmitButton>
      </div>
    </form>
  );
}

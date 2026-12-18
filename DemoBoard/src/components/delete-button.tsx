"use client";

import { Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";

/** 삭제 전 확인창을 띄우는 폼 버튼. action 에는 인자가 bind 된 Server Action 을 넘긴다. */
export function DeleteButton({
  action,
  confirmMessage,
  label = "삭제",
  size = "sm",
  variant = "destructive",
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  label?: string;
  size?: "sm" | "default";
  variant?: "destructive" | "ghost";
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <SubmitButton variant={variant} size={size} pendingText="삭제 중...">
        <Trash2 />
        {label}
      </SubmitButton>
    </form>
  );
}

"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** 폼 제출 버튼. 처리 중에는 눌리지 않고 문구가 바뀐다 */
export function SubmitButton({ children, pendingText }: { children: ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 w-full rounded-card bg-brand text-body font-strong text-white hover:bg-brand-strong active:bg-brand-strong disabled:opacity-60"
    >
      {pending ? pendingText : children}
    </button>
  );
}

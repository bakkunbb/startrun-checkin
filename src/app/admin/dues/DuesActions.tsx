"use client";

import { useState, useTransition } from "react";
import { Sheet } from "@/components/Sheet";
import { reviewDues } from "./actions";

/** 대기 중인 요청: 승인 / 반려(사유 입력) */
export function PendingActions({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState("");

  const run = (status: "approved" | "rejected") => {
    setError(undefined);
    setRejectOpen(false);
    startTransition(async () => {
      const res = await reviewDues(id, status, note);
      if (res.error) setError(res.error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run("approved")}
          className="h-12 flex-1 rounded-card bg-brand px-5 text-body font-strong text-white disabled:opacity-60 lg:flex-none"
        >
          {pending ? "처리 중…" : "승인"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setRejectOpen(true)}
          className="h-12 flex-1 rounded-card border border-line bg-card px-5 text-body font-strong text-danger-ink disabled:opacity-60 lg:flex-none"
        >
          반려
        </button>
      </div>
      {error && <p role="alert" className="text-caption text-danger-ink">{error}</p>}

      <Sheet open={rejectOpen} onClose={() => setRejectOpen(false)} title={`${name} 요청 반려`}>
        <label htmlFor={`note-${id}`} className="text-body font-strong text-sub">
          반려 사유 <span className="font-normal text-muted">· 멤버에게 보여요 (선택)</span>
        </label>
        <input
          id={`note-${id}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="예: 입금 내역이 확인되지 않아요"
          className="mt-2 h-12 w-full rounded-card border border-line bg-card px-4 text-body focus:border-brand"
        />
        <button type="button" onClick={() => run("rejected")} className="mt-4 h-12 w-full rounded-card bg-danger-ink text-body font-strong text-white">
          반려하기
        </button>
      </Sheet>
    </div>
  );
}

/** 처리된 요청: 실수했을 때 대기로 되돌리기 */
export function UndoReview({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("승인·반려를 취소하고 대기 상태로 되돌릴까요? 승인을 되돌리면 그 멤버는 바로 준회원이 돼요.")) return;
          startTransition(async () => {
            const res = await reviewDues(id, "pending");
            if (res.error) setError(res.error);
          });
        }}
        className="h-11 px-2 text-caption font-strong text-muted underline underline-offset-4 disabled:opacity-60"
      >
        되돌리기
      </button>
      {error && <span role="alert" className="text-caption text-danger-ink">{error}</span>}
    </span>
  );
}

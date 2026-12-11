"use client";

import { useActionState, useState, useTransition } from "react";
import { Notice } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { RecordInput } from "@/components/TimeInput";
import { cancelDuesRequest, requestDues, saveRecords, type RecordsState } from "./actions";

type DuesStatus = "approved" | "pending" | "rejected" | null;

/** 분기 하나의 회비 상태 + 버튼 */
export function DuesRow({ quarter, label, status, note, canRequest }: {
  quarter: string;
  label: string;
  status: DuesStatus;
  note: string | null;
  canRequest: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const run = (fn: (q: string) => Promise<{ error?: string }>) => {
    setError(undefined);
    startTransition(async () => {
      const res = await fn(quarter);
      if (res.error) setError(res.error);
    });
  };

  return (
    <div className="flex flex-col gap-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[16px] font-bold">{label}</span>
        <StatusBadge status={status} canRequest={canRequest} />
      </div>

      {status === "rejected" && note && <p className="text-[14px] text-muted">반려 사유: {note}</p>}

      {(status === null || status === "rejected") && canRequest && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(requestDues)}
          className="h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white disabled:opacity-60"
        >
          {pending ? "보내는 중…" : status === "rejected" ? "다시 승인 요청" : "입금했어요 · 승인 요청"}
        </button>
      )}
      {status === "pending" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(cancelDuesRequest)}
          className="self-start text-[14px] font-bold text-muted underline underline-offset-4 disabled:opacity-60"
        >
          요청 취소
        </button>
      )}
      {error && <p role="alert" className="text-[14px] text-danger-ink">{error}</p>}
    </div>
  );
}

function StatusBadge({ status, canRequest }: { status: DuesStatus; canRequest: boolean }) {
  const [text, style] =
    status === "approved" ? ["승인됨 ✓", "bg-brand-soft text-brand"]
    : status === "pending" ? ["승인 대기 중", "bg-warn-bg text-warn-ink"]
    : status === "rejected" ? ["반려됨", "bg-danger-bg text-danger-ink"]
    : canRequest ? ["미등록", "bg-neutral text-muted"]
    : ["미등록", "bg-neutral text-faint"];
  return <span className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-bold ${style}`}>{text}</span>;
}

type Parts = { h?: string; m?: string; s?: string };

/** 최고 기록 수정 폼 */
export function RecordsForm({ initial }: { initial: { k10: Parts; half: Parts; full: Parts } }) {
  const [state, action] = useActionState<RecordsState, FormData>(saveRecords, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="success">저장했어요.</Notice>}
      <RecordInput prefix="k10" title="10km" values={initial.k10} />
      <RecordInput prefix="half" title="하프" values={initial.half} />
      <RecordInput prefix="full" title="풀코스" values={initial.full} />
      <p className="text-[14px] text-muted">기록을 바꿔도 그룹은 그대로예요. 그룹은 운영진이 정해요.</p>
      <SubmitButton pendingText="저장하는 중…">기록 저장</SubmitButton>
    </form>
  );
}

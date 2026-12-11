"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Sheet } from "@/components/Sheet";
import { setGoing } from "./actions";

export type RosterGroup = { name: string; members: string[] };

/** 참석 명단 버튼 + 그룹별 명단 팝업 (페이스는 보이지 않음) */
export function RosterButton({ count, groups }: { count: number; groups: RosterGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center justify-between rounded-xl bg-canvas px-4 text-[15px] font-bold text-brand"
      >
        참석 ({count})
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`참석 명단 (${count}명)`}>
        <ul className="flex flex-col">
          {groups.map((g) => (
            <li key={g.name} className="flex gap-4 border-b border-line-soft py-3 last:border-0">
              <span className="w-14 shrink-0 text-[15px] font-black text-brand">{g.name}</span>
              <span className={`text-[16px] ${g.members.length ? "text-ink" : "text-faint"}`}>
                {g.members.length ? g.members.join(", ") : "—"}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

/** 참석 버튼: 누르면 바로 바뀌고(낙관적), 실패하면 되돌린다 */
export function GoingToggle({ sessionId, going }: { sessionId: string; going: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(going);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError(undefined);
    startTransition(async () => {
      setOptimistic(!optimistic);
      const res = await setGoing(sessionId, !optimistic);
      if (res.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        className={`h-14 w-full rounded-2xl text-[17px] font-bold ${
          optimistic ? "border-[1.5px] border-brand bg-brand-soft text-brand" : "bg-brand text-white"
        }`}
      >
        {optimistic ? "참석 중 ✓ (누르면 취소)" : "참석"}
      </button>
      {error && <p role="alert" className="text-[14px] text-danger-ink">{error}</p>}
    </div>
  );
}

/** QR 체크인 안내: 훈련장 QR을 휴대폰 카메라로 비추면 체크인 주소가 열린다 */
export function CheckinGuide() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-brand bg-card text-[17px] font-bold text-brand"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8" />
        </svg>
        QR 체크인하기
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="QR 체크인">
        <ol className="flex flex-col gap-4 text-[17px] leading-relaxed">
          <li><b className="text-brand">1.</b> 휴대폰 <b>카메라 앱</b>을 켜요.</li>
          <li><b className="text-brand">2.</b> 훈련장에 있는 <b>QR 코드</b>를 비춰요.</li>
          <li><b className="text-brand">3.</b> 화면에 뜨는 <b>링크</b>를 누르면 출석이 기록되고, 오늘 훈련 내용이 보여요.</li>
        </ol>
        <p className="mt-5 rounded-2xl bg-canvas px-4 py-3 text-[15px] text-muted">
          체크인은 훈련 시작 1시간 전부터 1시간 후까지 할 수 있어요.
        </p>
        <button type="button" onClick={() => setOpen(false)} className="mt-5 h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white">
          확인
        </button>
      </Sheet>
    </>
  );
}

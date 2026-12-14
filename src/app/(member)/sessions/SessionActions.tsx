"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Sheet } from "@/components/Sheet";
import type { RosterGroup } from "@/features/sessions/domain/roster";
import { setGoing } from "./actions";

const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

/**
 * 참석 명단 링크 + 그룹별 명단 팝업 (페이스는 보이지 않음)
 * row: 큰 카드 안의 한 줄 / link: 목록 행 안의 작은 글씨
 */
export function RosterButton({
  count,
  groups,
  going,
  title,
  variant,
}: {
  count: number;
  groups: RosterGroup[];
  going?: boolean;
  title: string;
  variant: "row" | "link";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "row" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 flex h-11 w-full items-center justify-between border-t border-brand-line text-body text-brand"
        >
          함께 가는 사람 {count}명
          <Chevron />
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-0.5 py-1.5 text-caption text-brand">
          참석 {count}명{going && " · 나 포함"}
          <Chevron />
        </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={`${title} 참석 ${count}명`}>
        <ul className="flex flex-col">
          {groups.map((g) => (
            <li key={g.name} className="flex gap-4 border-b border-line-soft py-3 last:border-0">
              <span className="w-14 shrink-0 text-body font-strong text-brand">{g.name}</span>
              <span className={`text-body ${g.members.length ? "text-ink" : "text-muted"}`}>
                {g.members.length ? g.members.join(", ") : "—"}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

/** 참석 버튼: 누르면 바로 바뀌고(낙관적), 실패하면 되돌린다. full: 큰 카드용 / mini: 목록 행용 */
export function GoingToggle({ sessionId, going, variant }: { sessionId: string; going: boolean; variant: "full" | "mini" }) {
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

  const size = variant === "full" ? "mt-4 h-12 w-full text-body" : "h-11 w-16 text-caption";
  const tone = optimistic
    ? "border-brand-soft bg-brand-soft text-brand"
    : variant === "full"
      ? "border-brand bg-brand text-white"
      : "border-brand bg-card text-brand";

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        className={`rounded-card border font-strong ${size} ${tone}`}
      >
        {variant === "full" ? (optimistic ? "참석 중 ✓ (누르면 취소)" : "참석하기") : optimistic ? "참석 ✓" : "참석"}
      </button>
      {error && (
        <p role="alert" className="text-caption text-danger-ink">
          {error}
        </p>
      )}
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
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-card bg-brand text-body font-strong text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8" />
        </svg>
        QR 체크인하기
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="QR 체크인">
        <ol className="flex flex-col gap-3 text-body leading-relaxed">
          <li><span className="font-strong text-brand">1.</span> 휴대폰 <b className="font-strong">카메라 앱</b>을 켜요.</li>
          <li><span className="font-strong text-brand">2.</span> 훈련장에 있는 <b className="font-strong">QR 코드</b>를 비춰요.</li>
          <li><span className="font-strong text-brand">3.</span> 화면에 뜨는 <b className="font-strong">링크</b>를 누르면 출석이 기록되고, 오늘 훈련 내용이 보여요.</li>
        </ol>
        <p className="mt-4 rounded-card bg-canvas px-4 py-3 text-caption text-muted">
          체크인은 훈련 시작 1시간 전부터 1시간 후까지 할 수 있어요.
        </p>
        <button type="button" onClick={() => setOpen(false)} className="mt-4 h-12 w-full rounded-card bg-brand text-body font-strong text-white">
          확인
        </button>
      </Sheet>
    </>
  );
}

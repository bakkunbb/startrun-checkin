"use client";

import { useState, useTransition } from "react";
import { setRsvp } from "./actions";

export function RsvpButton({
  sessionId,
  initialStatus,
  canRsvp,
}: {
  sessionId: string;
  initialStatus: "going" | "not_going" | null;
  canRsvp: boolean;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!canRsvp) {
    return (
      <p className="text-sm text-zinc-500">정회원만 참여를 선택할 수 있어요</p>
    );
  }

  function choose(next: "going" | "not_going") {
    setError(null);
    startTransition(async () => {
      try {
        await setRsvp(sessionId, next);
        setStatus(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "오류가 발생했습니다");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => choose("going")}
        className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${
          status === "going"
            ? "bg-emerald-600 text-white"
            : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
        }`}
      >
        참석
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => choose("not_going")}
        className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${
          status === "not_going"
            ? "bg-zinc-700 text-white"
            : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
        }`}
      >
        불참
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

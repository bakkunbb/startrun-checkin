"use client";

import { useState, useTransition } from "react";
import { Sheet } from "@/components/Sheet";
import { setMemberGroup } from "./actions";

/** 그룹 배지. 누르면 그룹 목록이 뜨고, 고르면 바로 바뀐다 */
export function GroupPicker({ memberId, memberName, groupId, groups }: {
  memberId: string;
  memberName: string;
  groupId: string | null;
  groups: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(groupId);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const name = groups.find((g) => g.id === current)?.name;

  const choose = (id: string | null) => {
    const prev = current;
    setCurrent(id);
    setOpen(false);
    setError(undefined);
    startTransition(async () => {
      const res = await setMemberGroup(memberId, id);
      if (res.error) {
        setCurrent(prev);
        setError(res.error);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${memberName} 그룹 변경 (지금 ${name ?? "미정"})`}
        className={`flex h-11 min-w-16 items-center justify-center gap-1 rounded-xl border-[1.5px] px-3 text-[16px] font-black ${
          name ? "border-brand-line bg-brand-soft text-brand" : "border-dashed border-line bg-card text-faint"
        } ${pending ? "opacity-60" : ""}`}
      >
        {name ?? "미정"}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {error && <span role="alert" className="text-[13px] text-danger-ink">{error}</span>}
      <Sheet open={open} onClose={() => setOpen(false)} title={`${memberName} 그룹 변경`}>
        <div className="grid grid-cols-4 gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => choose(g.id)}
              className={`h-14 rounded-2xl border-[1.5px] text-[17px] font-black ${
                g.id === current ? "border-brand bg-brand text-white" : "border-line bg-card text-ink"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => choose(null)} className="mt-3 h-12 w-full rounded-2xl text-[15px] font-bold text-muted">
          그룹 없음(미정)으로
        </button>
      </Sheet>
    </>
  );
}

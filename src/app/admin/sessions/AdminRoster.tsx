"use client";

import { useState } from "react";
import { Sheet } from "@/components/Sheet";
import { RecordPhotosLink } from "../RecordPhotosLink";

export type AdminRosterGroup = {
  name: string;
  value?: string;
  people: { memberId: string; recordId?: string; name: string; checkedIn: boolean; going: boolean }[];
};

/** 운영진 참석 명단: 그룹별 값 + 이름, 체크인한 사람은 ✓, 기록을 올린 사람은 `기록 있음 ›` */
export function AdminRoster({ going, checkedIn, groups }: { going: number; checkedIn: number; groups: AdminRosterGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full basis-full items-center justify-between rounded-card bg-canvas px-4 text-body font-strong text-brand"
      >
        <span>
          참석 ({going}) <span className="font-normal text-muted">· 체크인 {checkedIn}</span>
        </span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="참석 명단">
        <p className="mb-2 text-caption text-muted">
          신청 {going}명 · 체크인 {checkedIn}명 (✓ 표시)
        </p>
        <ul className="flex flex-col">
          {groups.map((g) => (
            <li key={g.name} className="flex gap-4 border-b border-line-soft py-3 last:border-0">
              <span className="w-24 shrink-0">
                <span className="block text-body font-strong text-brand">{g.name}</span>
                {g.value && <span className="block text-caption text-sub">{g.value}</span>}
              </span>
              <ul className="flex min-w-0 flex-1 flex-col gap-1.5 text-body">
                {g.people.length === 0 && <li className="text-muted">—</li>}
                {g.people.map((p) => (
                  <li key={p.memberId} className="flex flex-wrap items-center gap-x-2">
                    <span className={p.checkedIn ? "font-strong text-ink" : "text-sub"}>
                      {p.name}
                      {p.checkedIn && <span className="text-brand"> ✓</span>}
                    </span>
                    {!p.going && <span className="text-caption text-muted">신청 없이 체크인</span>}
                    {p.recordId && <RecordPhotosLink recordId={p.recordId} />}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

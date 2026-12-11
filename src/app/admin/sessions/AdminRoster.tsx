"use client";

import { useState } from "react";
import { Sheet } from "@/components/Sheet";

export type AdminRosterGroup = {
  name: string;
  value?: string;
  people: { name: string; checkedIn: boolean; going: boolean }[];
};

/** 운영진 참석 명단: 그룹별 값 + 이름, 체크인한 사람은 ✓ */
export function AdminRoster({ going, checkedIn, groups }: { going: number; checkedIn: number; groups: AdminRosterGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full basis-full items-center justify-between rounded-xl bg-canvas px-4 text-[15px] font-bold text-brand"
      >
        <span>
          참석 ({going}) <span className="font-normal text-muted">· 체크인 {checkedIn}</span>
        </span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`참석 명단 (${going}명)`}>
        <p className="mb-2 text-[14px] text-muted">✓ 표시는 QR 체크인한 사람이에요.</p>
        <ul className="flex flex-col">
          {groups.map((g) => (
            <li key={g.name} className="flex gap-4 border-b border-line-soft py-3 last:border-0">
              <span className="w-24 shrink-0">
                <span className="block text-[15px] font-black text-brand">{g.name}</span>
                {g.value && <span className="block text-[14px] font-bold text-sub">{g.value}</span>}
              </span>
              <span className="flex flex-wrap gap-x-3 gap-y-1 text-[16px]">
                {g.people.length === 0 && <span className="text-faint">—</span>}
                {g.people.map((p) => (
                  <span key={p.name} className={p.checkedIn ? "font-bold text-ink" : "text-sub"}>
                    {p.name}
                    {p.checkedIn && <span className="text-brand"> ✓</span>}
                    {!p.going && <span className="text-[13px] text-faint"> (신청 없이 체크인)</span>}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

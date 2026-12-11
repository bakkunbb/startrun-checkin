"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white">
      인쇄하기
    </button>
  );
}

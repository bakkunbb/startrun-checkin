"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="h-12 w-full rounded-card bg-brand text-body font-strong text-white">
      인쇄하기
    </button>
  );
}

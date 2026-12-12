"use client";

import { useEffect, useRef } from "react";

export type PhotoItem = { src: string; label: string };

// 전체 화면 보기. 확대·축소는 브라우저 기본 핀치 줌에 맡기고, 긴 캡처는 세로로 스크롤한다.
export function PhotoViewer({ items, index, onChange, onClose }: { items: PhotoItem[]; index: number; onChange: (n: number) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const item = items[index];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault(); // 뒤에 열린 팝업(dialog)까지 같이 닫히지 않게
        onClose();
      }
      if (e.key === "ArrowLeft" && index > 0) onChange(index - 1);
      if (e.key === "ArrowRight" && index < items.length - 1) onChange(index + 1);
      if (e.key === "Tab" && root.current) {
        // 포커스가 뒤 화면으로 빠져나가지 않게 안에서만 돈다
        const nodes = [...root.current.querySelectorAll<HTMLElement>("button:not([disabled])")];
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onChange, onClose]);

  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [index]);

  // 열릴 때 닫기 버튼으로 포커스를 옮기고, 닫히면 원래 버튼으로 돌려준다. 뒤 화면 스크롤은 잠근다
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root.current?.querySelector<HTMLElement>('button[aria-label="닫기"]')?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  const round = "flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-ink disabled:hidden";
  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={item.label} className="fixed inset-0 z-50 bg-ink">
      <div ref={box} className="h-full overflow-y-auto overscroll-contain">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.src} alt={item.label} className="mx-auto block h-auto w-full max-w-xl" />
      </div>
      <span className="absolute left-4 top-[calc(0.75rem+env(safe-area-inset-top))] rounded-full bg-ink/70 px-3 py-1 text-caption text-white">
        {index + 1}/{items.length}
      </span>
      <button type="button" onClick={onClose} aria-label="닫기" className={`${round} absolute right-3 top-[calc(0.5rem+env(safe-area-inset-top))]`}>
        <Icon d="M6 6l12 12M18 6L6 18" />
      </button>
      {items.length > 1 && (
        <>
          <button type="button" onClick={() => onChange(index - 1)} disabled={index === 0} aria-label="이전 사진" className={`${round} absolute left-3 top-1/2 -translate-y-1/2`}>
            <Icon d="M14.5 5.5L8 12l6.5 6.5" />
          </button>
          <button type="button" onClick={() => onChange(index + 1)} disabled={index === items.length - 1} aria-label="다음 사진" className={`${round} absolute right-3 top-1/2 -translate-y-1/2`}>
            <Icon d="M9.5 5.5L16 12l-6.5 6.5" />
          </button>
        </>
      )}
    </div>
  );
}

// 글자(‹ › ✕)는 폰트마다 중심이 어긋나서, 24×24 칸 한가운데에 그린 선으로 쓴다.
function Icon({ d }: { d: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

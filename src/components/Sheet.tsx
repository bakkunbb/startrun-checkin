"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** 아래에서 올라오는 팝업. open이 바뀌면 열고 닫는다 */
export function Sheet({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-black/40 open:flex sm:mx-auto sm:max-w-[480px]"
    >
      <div className="mx-auto flex max-h-[80vh] w-full max-w-[480px] flex-col rounded-t-2xl bg-card px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-title font-strong">{title}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-muted">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
}

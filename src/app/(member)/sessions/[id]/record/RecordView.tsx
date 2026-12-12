"use client";

import { useState } from "react";
import { PhotoViewer, type PhotoItem } from "@/components/PhotoViewer";

/** 보기만 되는 기록 (정회원이 아닐 때). 사진을 누르면 크게 본다 */
export function RecordView({ photos }: { photos: PhotoItem[] }) {
  const [viewing, setViewing] = useState<number | null>(null);
  return (
    <>
      <p className="text-caption text-muted">정회원일 때 올린 기록이에요. 지금은 보기만 할 수 있어요.</p>
      <ul className="grid grid-cols-3 gap-2">
        {photos.map((p, i) => (
          <li key={p.src} className="aspect-[3/4] overflow-hidden rounded-card bg-neutral">
            <button type="button" onClick={() => setViewing(i)} aria-label={`${p.label} 크게 보기`} className="block h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {viewing !== null && photos[viewing] && <PhotoViewer items={photos} index={viewing} onChange={setViewing} onClose={() => setViewing(null)} />}
    </>
  );
}

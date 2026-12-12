"use client";

import { useState, useTransition } from "react";
import { PhotoViewer, type PhotoItem } from "@/components/PhotoViewer";
import { getRecordPhotos } from "./recordPhotos";

/** `기록 있음 ›` 링크. 눌렀을 때 사진 주소를 가져와 전체 화면으로 연다 */
export function RecordPhotosLink({ recordId, className }: { recordId: string; className?: string }) {
  const [photos, setPhotos] = useState<PhotoItem[]>();
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function open() {
    setError(undefined);
    start(async () => {
      const r = await getRecordPhotos(recordId);
      if ("error" in r) setError(r.error);
      else {
        setPhotos(r.photos);
        setIndex(0);
      }
    });
  }

  return (
    <>
      <button type="button" onClick={open} disabled={pending} className={className ?? "text-caption font-strong text-brand disabled:opacity-60"}>
        {pending ? "여는 중…" : "기록 있음 ›"}
      </button>
      {error && (
        <span role="alert" className="text-caption text-danger-ink">
          {error}
        </span>
      )}
      {photos && <PhotoViewer items={photos} index={index} onChange={setIndex} onClose={() => setPhotos(undefined)} />}
    </>
  );
}

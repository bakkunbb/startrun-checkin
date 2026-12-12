"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ACCEPT, newId, prepareImage, type PreparedImage } from "@/lib/image";
import { commitScreenshots, deleteRecord } from "./actions";

const BUCKET = "activity-screenshots";
const MAX_FILES = 5;

export type ExistingFile = { idx: number; url: string };
type Added = { key: string; image: PreparedImage; preview: string };

export function RecordForm({ sessionId, userId, recordId, existing }: { sessionId: string; userId: string; recordId: string | null; existing: ExistingFile[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kept, setKept] = useState(existing);
  const [added, setAdded] = useState<Added[]>([]);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);

  const total = kept.length + added.length;
  const changed = added.length > 0 || kept.length !== existing.length;
  const working = !!busy;
  const gallery = [...kept.map((f) => ({ src: f.url, label: `사진 ${f.idx}` })), ...added.map((a, i) => ({ src: a.preview, label: `새 사진 ${i + 1}` }))];

  async function pick(files: FileList | null) {
    if (!files || working) return;
    setError(undefined);
    const room = MAX_FILES - total;
    const picked = Array.from(files).slice(0, room);
    const problems: string[] = [];
    if (files.length > room) problems.push(`사진은 최대 ${MAX_FILES}장이라 ${room}장만 담았어요.`);
    setBusy("사진을 준비하는 중…");
    const next: Added[] = [];
    for (const f of picked) {
      try {
        const image = await prepareImage(f);
        next.push({ key: newId(), image, preview: URL.createObjectURL(image.blob) });
      } catch (e) {
        problems.push(e instanceof Error ? e.message : "사진을 읽지 못했어요.");
      }
    }
    setAdded((a) => [...a, ...next]);
    setBusy(undefined);
    if (problems.length) setError(problems.join(" "));
    if (input.current) input.current.value = "";
  }

  function removeAdded(key: string) {
    setAdded((a) => {
      const hit = a.find((x) => x.key === key);
      if (hit) URL.revokeObjectURL(hit.preview);
      return a.filter((x) => x.key !== key);
    });
  }

  async function save() {
    if (working || total === 0 || !changed) return;
    setError(undefined);
    const supabase = createClient();
    const id = recordId ?? newId();

    // 남아 있는 순번을 피해 새 사진에 1~5번을 붙인다
    const used = new Set(kept.map((k) => k.idx));
    const free = [1, 2, 3, 4, 5].filter((n) => !used.has(n));
    const uploaded: { idx: number; path: string }[] = [];

    try {
      for (let i = 0; i < added.length; i++) {
        setBusy(`올리는 중… (${i + 1}/${added.length})`);
        const { image } = added[i];
        const idx = free[i];
        const path = `${userId}/${id}/${idx}-${Date.now()}.${image.ext}`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, image.blob, { contentType: image.type });
        if (upErr) throw new Error("사진을 올리지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.");
        uploaded.push({ idx, path });
      }

      setBusy("저장하는 중…");
      const removeIdx = existing.filter((e) => !kept.some((k) => k.idx === e.idx)).map((e) => e.idx);
      const res = await commitScreenshots({ sessionId, recordId: id, add: uploaded, removeIdx });
      if (res.error) throw new Error(res.error);

      router.push("/sessions");
      router.refresh();
    } catch (e) {
      // 올려 둔 파일이 기록에 연결되지 않았으니 치운다
      if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded.map((u) => u.path));
      setError(e instanceof Error ? e.message : "저장하지 못했어요.");
      setBusy(undefined);
    }
  }

  async function remove() {
    setBusy("지우는 중…");
    setError(undefined);
    const res = await deleteRecord(sessionId);
    if (res.error) {
      setError(res.error);
      setBusy(undefined);
      setConfirmDelete(false);
      return;
    }
    router.push("/sessions");
    router.refresh();
  }

  return (
    <>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => pick(e.target.files)} />

      {total === 0 ? (
        <>
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={working}
            className="flex h-32 flex-col items-center justify-center gap-1 rounded-card border border-dashed border-brand-line bg-card text-brand disabled:opacity-60"
          >
            <span className="text-display leading-none" aria-hidden>
              ＋
            </span>
            <span className="font-strong">사진 고르기</span>
            <span className="text-caption text-muted">워치·앱 화면 캡처, 최대 {MAX_FILES}장</span>
          </button>
          <p className="text-caption text-muted">운동 앱이나 워치에서 캡처한 화면을 올려 주세요. 운영진과 나만 볼 수 있어요.</p>
        </>
      ) : (
        <>
          <p className="-mb-2 text-caption text-muted">
            사진 {total}/{MAX_FILES}장
          </p>
          <ul className="grid grid-cols-3 gap-2">
            {kept.map((f, n) => (
              <Thumb key={`k${f.idx}`} src={f.url} label={`사진 ${f.idx}`} onOpen={() => setViewing(n)} onRemove={() => setKept((k) => k.filter((x) => x.idx !== f.idx))} disabled={working} />
            ))}
            {added.map((a, i) => (
              <Thumb key={a.key} src={a.preview} label={`새 사진 ${i + 1}`} onOpen={() => setViewing(kept.length + i)} onRemove={() => removeAdded(a.key)} disabled={working} />
            ))}
            {total < MAX_FILES && (
              <li>
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  disabled={working}
                  aria-label="사진 더 고르기"
                  className="flex aspect-[3/4] w-full items-center justify-center rounded-card border border-dashed border-brand-line bg-card text-display text-brand disabled:opacity-60"
                >
                  ＋
                </button>
              </li>
            )}
          </ul>
        </>
      )}

      {viewing !== null && gallery[viewing] && <Viewer items={gallery} index={viewing} onChange={setViewing} onClose={() => setViewing(null)} />}

      {error && (
        <p role="alert" className="rounded-card bg-danger-bg px-4 py-3 text-body text-danger-ink">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="text-caption text-muted">
          {busy}
        </p>
      )}

      {recordId && (
        <div className="mt-2 text-center">
          {confirmDelete ? (
            <div className="flex flex-col gap-2">
              <p className="text-body">이 기록과 사진을 모두 지울까요?</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} disabled={working} className="h-12 flex-1 rounded-card border border-line bg-card text-body font-strong text-sub">
                  취소
                </button>
                <button type="button" onClick={remove} disabled={working} className="h-12 flex-1 rounded-card bg-danger-bg text-body font-strong text-danger-ink disabled:opacity-60">
                  지우기
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} disabled={working} className="h-11 px-4 text-body text-danger-ink">
              기록 삭제
            </button>
          )}
        </div>
      )}

      {/* 저장 버튼: 하단 탭 위에 붙여 둔다 */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-canvas px-5 py-3">
        <div className="mx-auto max-w-[480px]">
          <button
            type="button"
            onClick={save}
            disabled={working || total === 0 || !changed}
            className="h-12 w-full rounded-card bg-brand text-body font-strong text-white disabled:bg-neutral disabled:text-muted"
          >
            {recordId ? "변경 저장" : "저장"}
          </button>
        </div>
      </div>
    </>
  );
}

function Thumb({ src, label, onOpen, onRemove, disabled }: { src: string; label: string; onOpen: () => void; onRemove: () => void; disabled: boolean }) {
  return (
    <li className="relative aspect-[3/4] overflow-hidden rounded-card bg-neutral">
      <button type="button" onClick={onOpen} aria-label={`${label} 크게 보기`} className="block h-full w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-cover" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`${label} 빼기`}
        className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full text-white"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink/75" aria-hidden>
          ✕
        </span>
      </button>
    </li>
  );
}

// 전체 화면 보기. 확대·축소는 브라우저 기본 핀치 줌에 맡기고, 긴 캡처는 세로로 스크롤한다.
function Viewer({ items, index, onChange, onClose }: { items: { src: string; label: string }[]; index: number; onChange: (n: number) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const item = items[index];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onChange(index - 1);
      if (e.key === "ArrowRight" && index < items.length - 1) onChange(index + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onChange, onClose]);

  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [index]);

  const round = "flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-ink disabled:hidden";
  return (
    <div role="dialog" aria-modal="true" aria-label={item.label} className="fixed inset-0 z-50 bg-ink">
      <div ref={box} className="h-full overflow-y-auto">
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

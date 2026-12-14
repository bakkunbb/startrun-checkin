"use client";

import { useActionState, useState } from "react";
import { Notice } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { saveCategories, saveGroups, type SettingsState } from "./actions";

const INPUT = "h-12 min-w-0 rounded-card border border-line bg-card px-3 text-title focus:border-brand";

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex h-12 w-11 shrink-0 items-center justify-center rounded-card text-muted hover:bg-canvas hover:text-danger-ink">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
  );
}

function AddButton({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-12 w-full rounded-card border border-dashed border-brand-line text-body font-strong text-brand">
      + {children}
    </button>
  );
}

type GroupRow = { key: string; id?: string; name: string; min: string; sec: string; members: number };

/** 저장해서 서버의 항목이 달라지면 화면의 줄도 새 값(id)으로 바꾼다. 안 그러면 다시 저장할 때 새 줄로 본다 */
function useRows<T extends { id?: string }>(initial: T[]) {
  const [rows, setRows] = useState(initial);
  const ids = initial.map((r) => r.id).join();
  const [seen, setSeen] = useState(ids);
  if (ids !== seen) {
    setSeen(ids);
    setRows(initial);
  }
  return [rows, setRows] as const;
}

export function GroupsForm({ initial }: { initial: GroupRow[] }) {
  const [state, action] = useActionState<SettingsState, FormData>(saveGroups, {});
  const [rows, setRows] = useRows(initial);
  const [seq, setSeq] = useState(0);
  const set = (key: string, patch: Partial<GroupRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removedMembers = initial.filter((g) => !rows.some((r) => r.key === g.key)).reduce((n, g) => n + g.members, 0);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="rows" value={JSON.stringify(rows.map(({ id, name, min, sec }) => ({ id, name, min, sec })))} />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="success">저장했어요. 기준 기록이 빠른 순서로 정렬돼요.</Notice>}

      <div className="flex gap-2 px-1 text-caption font-strong text-muted">
        <span className="w-24 shrink-0">이름</span>
        <span>10km 기록 기준 (이보다 빠르면)</span>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-2">
          <input aria-label="그룹 이름" value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} className={`${INPUT} w-24 shrink-0 font-strong text-brand`} />
          <input aria-label={`${r.name} 기준 분`} inputMode="numeric" maxLength={3} placeholder="—" value={r.min} onChange={(e) => set(r.key, { min: e.target.value })} className={`${INPUT} w-16 text-center`} />
          <span className="text-body text-muted">분</span>
          <input aria-label={`${r.name} 기준 초`} inputMode="numeric" maxLength={2} placeholder="—" value={r.sec} onChange={(e) => set(r.key, { sec: e.target.value })} className={`${INPUT} w-14 text-center`} />
          <span className="text-body text-muted">초</span>
          <span className="flex-1" />
          <RemoveButton label={`${r.name} 그룹 삭제`} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} />
        </div>
      ))}
      <AddButton onClick={() => { setRows((rs) => [...rs, { key: `new-${seq}`, name: "", min: "", sec: "", members: 0 }]); setSeq(seq + 1); }}>그룹 추가</AddButton>

      <p className="text-caption text-muted">
        기준을 비운 그룹은 &quot;상한 없음&quot;(가장 느린 그룹)이에요. 기준을 바꿔도 이미 배정된 멤버의 그룹은 그대로이고, 새로 가입하는 멤버부터 적용돼요.
      </p>
      {removedMembers > 0 && <Notice tone="warn">지운 그룹의 멤버 {removedMembers}명은 저장하면 &quot;미정&quot;이 돼요. 멤버 관리에서 다시 배정해 주세요.</Notice>}
      <SubmitButton pendingText="저장하는 중…">그룹 저장</SubmitButton>
    </form>
  );
}

type CategoryRow = { key: string; id?: string; name: string; used: number };

export function CategoriesForm({ initial }: { initial: CategoryRow[] }) {
  const [state, action] = useActionState<SettingsState, FormData>(saveCategories, {});
  const [rows, setRows] = useRows(initial);
  const [seq, setSeq] = useState(0);
  const hiding = initial.filter((c) => c.used > 0 && !rows.some((r) => r.key === c.key)).map((c) => c.name);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="rows" value={JSON.stringify(rows.map(({ id, name }) => ({ id, name })))} />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="success">저장했어요.</Notice>}
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-2">
          <input
            aria-label="분류 이름"
            value={r.name}
            onChange={(e) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))}
            className={`${INPUT} flex-1`}
          />
          {r.used > 0 && <span className="shrink-0 text-caption text-muted">훈련 {r.used}개</span>}
          <RemoveButton label={`${r.name} 분류 삭제`} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} />
        </div>
      ))}
      <AddButton onClick={() => { setRows((rs) => [...rs, { key: `new-${seq}`, name: "", used: 0 }]); setSeq(seq + 1); }}>분류 추가</AddButton>
      {hiding.length > 0 && (
        <Notice tone="warn">{hiding.join(", ")}은(는) 이미 훈련에 쓰여서 지우지 않고 선택 목록에서만 숨겨요. 지난 통계는 그대로 남아요.</Notice>
      )}
      <SubmitButton pendingText="저장하는 중…">분류 저장</SubmitButton>
    </form>
  );
}

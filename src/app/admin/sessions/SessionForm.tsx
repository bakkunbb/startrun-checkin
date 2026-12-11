"use client";

import { useActionState, useState } from "react";
import { Field, Notice, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { saveSession, type SessionFormState } from "./actions";

export type SessionFormValues = {
  id?: string;
  title: string;
  categoryId: string;
  details: string;
  groupValues: Record<string, string>;
  location: string;
  date: string;
  time: string;
  cancelled: boolean;
};

type Option = { id: string; name: string };

/** 훈련 일정 등록·수정 공용 폼 */
export function SessionForm({ initial, categories, groups }: {
  initial: SessionFormValues;
  categories: Option[];
  groups: Option[];
}) {
  const [state, action] = useActionState<SessionFormState, FormData>(saveSession, {});
  const [category, setCategory] = useState(initial.categoryId);
  const [useGroupValues, setUseGroupValues] = useState(Object.keys(initial.groupValues).length > 0);
  const [cancelled, setCancelled] = useState(initial.cancelled);
  const isEdit = !!initial.id;

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <Field label="기본 타이틀" hint="정회원 모두에게 보여요" htmlFor="title">
        <TextInput id="title" name="title" placeholder="예: 400m 인터벌" defaultValue={initial.title} required />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-bold text-sub">
          훈련 분류 <span className="text-danger-ink">*</span>
          <span className="font-normal text-faint"> · 내 기록의 분류별 횟수에 쓰여요</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input
                type="radio"
                name="category_id"
                value={c.id}
                checked={category === c.id}
                onChange={() => setCategory(c.id)}
                className="peer sr-only"
              />
              <span className="flex h-12 items-center rounded-full border-[1.5px] border-line bg-card px-5 text-[16px] font-bold text-sub peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
                {c.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="추가 내용" hint="체크인한 멤버에게만 보여요" htmlFor="details">
        <TextInput id="details" name="details" placeholder="예: 10set / 회복 200m" defaultValue={initial.details} />
      </Field>

      <section className="flex flex-col gap-4 rounded-[18px] border-[1.5px] border-line bg-card p-5">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-[16px] font-bold">그룹별 값</span>
            <span className="block text-[14px] text-muted">페이스·기록처럼 그룹마다 다른 값. 체크인한 멤버는 자기 그룹 값만 봐요</span>
          </span>
          <Toggle name="use_group_values" checked={useGroupValues} onChange={setUseGroupValues} label="그룹별 값 사용" />
        </label>
        {useGroupValues && (
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <div key={g.id} className="flex items-center gap-3 border-b border-line-soft pb-3 last:border-0 last:pb-0">
                <label htmlFor={`gv_${g.id}`} className="w-12 shrink-0 text-[16px] font-black text-brand">{g.name}</label>
                <TextInput id={`gv_${g.id}`} name={`gv_${g.id}`} placeholder="예: 95초" defaultValue={initial.groupValues[g.id] ?? ""} />
              </div>
            ))}
          </div>
        )}
      </section>

      <Field label="장소" htmlFor="location">
        <TextInput id="location" name="location" placeholder="예: 반포 한강공원" defaultValue={initial.location} required />
      </Field>

      {/* 휴대폰은 날짜·시간을 위아래로 (기본 날짜 칸이 넓어서 나란히 두면 겹침) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-3">
        <Field label="날짜" htmlFor="date">
          <TextInput id="date" name="date" type="date" defaultValue={initial.date} required className="min-w-0 appearance-none" />
        </Field>
        <Field label="시간" htmlFor="time">
          <TextInput id="time" name="time" type="time" step={300} defaultValue={initial.time} required className="min-w-0 appearance-none" />
        </Field>
      </div>

      {isEdit && (
        <label
          className={`flex cursor-pointer items-center justify-between gap-4 rounded-[18px] border-[1.5px] p-5 ${
            cancelled ? "border-warn-line bg-warn-bg" : "border-line bg-card"
          }`}
        >
          <span>
            <span className={`block text-[16px] font-bold ${cancelled ? "text-warn-ink" : ""}`}>
              {cancelled ? "이 훈련 취소됨" : "이 훈련 취소"}
            </span>
            <span className="block text-[14px] text-muted">
              취소해도 목록에 남아요. 다시 끄면 복구돼요.
            </span>
          </span>
          <Toggle name="cancelled" checked={cancelled} onChange={setCancelled} label="훈련 취소" tone="warn" />
        </label>
      )}

      {category ? (
        <SubmitButton pendingText="저장하는 중…">{isEdit ? "저장" : "등록하고 QR 만들기"}</SubmitButton>
      ) : (
        <div className="flex flex-col gap-2">
          <button type="submit" className="h-14 w-full rounded-2xl bg-neutral text-[17px] font-bold text-faint">
            {isEdit ? "저장" : "등록하고 QR 만들기"}
          </button>
          <p className="text-center text-[14px] text-muted">훈련 분류를 골라주세요</p>
        </div>
      )}
    </form>
  );
}

function Toggle({ name, checked, onChange, label, tone = "brand" }: {
  name: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  tone?: "brand" | "warn";
}) {
  const on = tone === "warn" ? "bg-warn-ink" : "bg-brand";
  return (
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        name={name}
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span className={`h-8 w-14 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${checked ? on : "bg-line"}`} />
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-7" : "translate-x-1"}`} />
    </span>
  );
}

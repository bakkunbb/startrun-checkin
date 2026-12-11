"use client";

import { useActionState, useState } from "react";
import { signup, type SignupState } from "./actions";
import { Field, Notice, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { groupFor10k, partsToSeconds, type GroupThreshold } from "@/lib/time";

function TimeBox({ name, unit, defaultValue, onChange, label }: {
  name: string;
  unit: string;
  label: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <input
        name={name}
        aria-label={label}
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={2}
        defaultValue={defaultValue}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-14 w-16 rounded-2xl border-[1.5px] border-line bg-card text-center text-[17px] outline-none focus:border-brand"
      />
      <span className="text-[15px] text-muted">{unit}</span>
    </span>
  );
}

export function SignupForm({ groups }: { groups: GroupThreshold[] }) {
  const [state, action] = useActionState<SignupState, FormData>(signup, {});
  const f = state.fields;
  const [k10h, setK10h] = useState(f?.k10_h ?? "");
  const [k10m, setK10m] = useState(f?.k10_m ?? "");
  const [k10s, setK10s] = useState(f?.k10_s ?? "");
  const preview = groupFor10k(groups, partsToSeconds(k10h, k10m, k10s));

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <Field label="실명" htmlFor="name">
        <TextInput id="name" name="name" autoComplete="name" required defaultValue={f?.name} />
      </Field>
      <Field label="이메일" hint="비밀번호를 잊었을 때 여기로 메일이 가요" htmlFor="email">
        <TextInput id="email" name="email" type="email" autoComplete="email" required defaultValue={f?.email} />
      </Field>
      <Field label="비밀번호" hint="6자 이상" htmlFor="password">
        <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={6} required />
      </Field>

      <section className="mt-2 flex flex-col gap-4 rounded-[18px] border-[1.5px] border-line bg-card p-5">
        <div>
          <h2 className="text-[17px] font-bold">달리기 기록 <span className="font-normal text-faint">(선택)</span></h2>
          <p className="mt-1 text-[14px] text-muted">
            10km 기록으로 훈련 그룹이 정해져요.
            <br />
            없으면 비워두세요.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-sub">10km</span>
          <div className="flex items-center gap-3">
            <TimeBox name="k10_h" unit="시간" label="10km 시간" defaultValue={f?.k10_h} onChange={setK10h} />
            <TimeBox name="k10_m" unit="분" label="10km 분" defaultValue={f?.k10_m} onChange={setK10m} />
            <TimeBox name="k10_s" unit="초" label="10km 초" defaultValue={f?.k10_s} onChange={setK10s} />
          </div>
          {preview && (
            <p className="text-[15px] font-bold text-brand" aria-live="polite">
              예상 배정 그룹: {preview}
            </p>
          )}
        </div>

        {(["half", "full"] as const).map((key) => (
          <div key={key} className="flex flex-col gap-2">
            <span className="text-[15px] font-bold text-sub">{key === "half" ? "하프" : "풀코스"}</span>
            <div className="flex items-center gap-3">
              <TimeBox name={`${key}_h`} unit="시간" label={`${key === "half" ? "하프" : "풀코스"} 시간`} defaultValue={f?.[`${key}_h`]} />
              <TimeBox name={`${key}_m`} unit="분" label={`${key === "half" ? "하프" : "풀코스"} 분`} defaultValue={f?.[`${key}_m`]} />
              <TimeBox name={`${key}_s`} unit="초" label={`${key === "half" ? "하프" : "풀코스"} 초`} defaultValue={f?.[`${key}_s`]} />
            </div>
          </div>
        ))}

        <p className="text-[14px] text-muted">그룹은 가입 후 운영진이 조정할 수 있어요.</p>
      </section>

      <div className="mt-2">
        <SubmitButton pendingText="가입하는 중…">가입하기</SubmitButton>
      </div>
    </form>
  );
}

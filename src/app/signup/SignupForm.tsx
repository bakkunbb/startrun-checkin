"use client";

import { useActionState, useState } from "react";
import { signup, type SignupState } from "./actions";
import { Field, Notice, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { RecordInput } from "@/components/TimeInput";
import { groupFor10k, partsToSeconds, type GroupThreshold } from "@/lib/time";

export function SignupForm({ groups }: { groups: GroupThreshold[] }) {
  const [state, action] = useActionState<SignupState, FormData>(signup, {});
  const f = state.fields ?? {};
  const [k10, setK10] = useState({ h: f.k10_h ?? "", m: f.k10_m ?? "", s: f.k10_s ?? "" });
  const preview = groupFor10k(groups, partsToSeconds(k10.h, k10.m, k10.s));
  const valuesOf = (k: string) => ({ h: f[`${k}_h`], m: f[`${k}_m`], s: f[`${k}_s`] });

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <Field label="실명" htmlFor="name">
        <TextInput id="name" name="name" autoComplete="name" required defaultValue={f.name} />
      </Field>
      <Field label="이메일" hint="비밀번호를 잊었을 때 여기로 메일이 가요" htmlFor="email">
        <TextInput id="email" name="email" type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required defaultValue={f.email} />
      </Field>
      <Field label="비밀번호" hint="6자 이상" htmlFor="password">
        <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={6} required />
      </Field>

      <section className="mt-2 flex flex-col gap-4 rounded-card border border-line bg-card p-4">
        <div>
          <h2 className="font-strong">달리기 기록 <span className="font-normal text-muted">(선택)</span></h2>
          <p className="mt-1 text-caption text-muted">
            10km 기록으로 훈련 그룹이 정해져요.
            <br />
            없으면 비워두세요.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <RecordInput prefix="k10" title="10km" values={valuesOf("k10")} onChange={(part, v) => setK10((p) => ({ ...p, [part]: v }))} />
          {preview && (
            <p className="text-body font-strong text-brand" aria-live="polite">
              예상 배정 그룹: {preview}
            </p>
          )}
        </div>
        <RecordInput prefix="half" title="하프" values={valuesOf("half")} />
        <RecordInput prefix="full" title="풀코스" values={valuesOf("full")} />

        <p className="text-caption text-muted">그룹은 가입 후 운영진이 조정할 수 있어요.</p>
      </section>

      <div className="mt-2">
        <SubmitButton pendingText="가입하는 중…">가입하기</SubmitButton>
      </div>
    </form>
  );
}

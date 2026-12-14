"use client";

import { useActionState, useEffect } from "react";
import { changePassword, type PasswordState } from "./actions";
import { Field, Notice, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { STAFF_PASSWORD_MIN, type PasswordField } from "@/lib/password";

const FIELDS: { name: PasswordField; label: string; hint?: string; autoComplete: string; minLength?: number }[] = [
  { name: "current", label: "지금 비밀번호", autoComplete: "current-password" },
  { name: "next", label: "새 비밀번호", hint: `${STAFF_PASSWORD_MIN}자 이상`, autoComplete: "new-password", minLength: STAFF_PASSWORD_MIN },
  { name: "confirm", label: "새 비밀번호 확인", autoComplete: "new-password", minLength: STAFF_PASSWORD_MIN },
];

export function PasswordForm({ username }: { username: string }) {
  const [state, action] = useActionState<PasswordState, FormData>(changePassword, {});

  // 실패하면 칸이 비워지므로 고쳐야 할 칸으로 커서를 옮긴다
  useEffect(() => {
    if (state.field) document.getElementById(state.field)?.focus();
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && !state.field && <Notice tone="error">{state.error}</Notice>}
      {state.done && <Notice tone="success">비밀번호를 바꿨어요.</Notice>}
      {/* 비밀번호 관리 앱이 어느 계정인지 알 수 있게 */}
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
      {FIELDS.map(({ name, label, hint, ...input }) => {
        const invalid = state.field === name;
        return (
          <Field key={name} label={label} hint={hint} htmlFor={name}>
            <TextInput
              id={name}
              name={name}
              type="password"
              required
              {...input}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${name}-error` : undefined}
              className={invalid ? "border-danger-ink" : undefined}
            />
            {invalid && (
              <p id={`${name}-error`} role="alert" className="text-caption text-danger-ink">
                {state.error}
              </p>
            )}
          </Field>
        );
      })}
      <div className="mt-2">
        <SubmitButton pendingText="바꾸는 중…">비밀번호 바꾸기</SubmitButton>
      </div>
    </form>
  );
}

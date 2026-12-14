"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { Field, Notice, TextInput } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="이메일 또는 아이디" htmlFor="email">
        <TextInput
          id="email"
          name="email"
          type="text"
          inputMode="email"
          autoComplete="username"
          spellCheck={false}
          autoCapitalize="none"
          required
          defaultValue={state.email}
        />
      </Field>
      <Field label="비밀번호" htmlFor="password">
        <TextInput id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="mt-2">
        <SubmitButton pendingText="로그인 중…">로그인</SubmitButton>
      </div>
    </form>
  );
}

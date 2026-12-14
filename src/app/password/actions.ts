"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { requireMember } from "@/lib/member";
import { passwordChangeError, type PasswordField } from "@/lib/password";

export type PasswordState = { error?: string; field?: PasswordField; done?: boolean };

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const member = await requireMember();
  if (!member.isStaff) return { error: "운영진만 할 수 있어요." };

  const read = (name: string) => String(formData.get(name) ?? "");
  const input = { current: read("current"), next: read("next"), confirm: read("confirm") };
  const invalid = passwordChangeError(input);
  if (invalid) return invalid;

  // 로그인된 화면을 잠깐 빌린 사람이 바꾸지 못하게 지금 비밀번호를 다시 확인한다
  const { auth } = member.supabase;
  const { error: wrong } = await auth.signInWithPassword({ email: member.email, password: input.current });
  if (wrong) {
    if (wrong.code === "invalid_credentials") return { field: "current", error: "지금 비밀번호가 맞지 않아요." };
    return { error: authErrorMessage(wrong) };
  }

  const { error } = await auth.updateUser({ password: input.next });
  if (error) return { error: authErrorMessage(error) };

  // 다른 기기의 로그인은 끊는다(이미 발급된 토큰은 만료까지 최대 1시간 남는다)
  await auth.signOut({ scope: "others" });
  revalidatePath("/", "layout");
  if (member.mustChangePassword) redirect("/admin/sessions");
  return { done: true };
}

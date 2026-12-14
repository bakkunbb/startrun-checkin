"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { makeMemberRepository } from "@/features/members/data/supabaseMemberRepository";
import { signUp } from "@/features/members/domain/usecases/signUp";

// 입력값을 그대로 돌려줘서, 오류가 나도 다시 입력하지 않게 한다 (비밀번호 제외)
export type SignupState = { error?: string; fields?: Record<string, string> };

const RECORD_KEYS = ["k10", "half", "full"].flatMap((k) => [`${k}_h`, `${k}_m`, `${k}_s`]);

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const fields = Object.fromEntries(["name", "email", ...RECORD_KEYS].map((k) => [k, get(k)]));
  const password = String(formData.get("password") ?? "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";

  const result = await signUp(makeMemberRepository(await createClient()), {
    name: fields.name,
    email: fields.email,
    password,
    record: get,
    redirectTo: `${proto}://${host}/auth/callback`,
  });

  if (!result.ok) return { error: result.error, fields };
  if (result.signedIn) redirect("/");

  redirect(
    "/login?message=" +
      encodeURIComponent("가입 신청이 완료됐어요. 메일함에서 인증 링크를 누른 뒤 로그인해 주세요.")
  );
}

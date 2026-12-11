"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "@/lib/auth-errors";
import { readRecords } from "@/lib/time";

// 입력값을 그대로 돌려줘서, 오류가 나도 다시 입력하지 않게 한다 (비밀번호 제외)
export type SignupState = { error?: string; fields?: Record<string, string> };

const RECORD_KEYS = ["k10", "half", "full"].flatMap((k) => [`${k}_h`, `${k}_m`, `${k}_s`]);

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const fields = Object.fromEntries(["name", "email", ...RECORD_KEYS].map((k) => [k, get(k)]));
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): SignupState => ({ error, fields });

  if (!fields.name) return fail("실명을 입력해 주세요.");
  if (!fields.email) return fail("이메일을 입력해 주세요.");
  if (password.length < 6) return fail("비밀번호는 6자 이상으로 정해주세요.");

  const parsed = readRecords(get);
  if (!parsed.records) return fail(parsed.error);
  const { records } = parsed;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: fields.email,
    password,
    options: {
      emailRedirectTo: `${proto}://${host}/auth/callback`,
      // DB의 handle_new_user()가 이 값으로 프로필을 만들고 그룹을 자동 배정한다
      data: {
        name: fields.name,
        pb_10k_s: records.k10,
        pb_half_s: records.half,
        pb_full_s: records.full,
      },
    },
  });

  if (error) return fail(authErrorMessage(error));

  // 이메일 인증을 켜둔 상태에서 이미 있는 이메일로 가입하면 오류 없이 빈 계정이 온다
  if (data.user && data.user.identities?.length === 0) {
    return fail("이미 가입된 이메일이에요. 로그인해 주세요.");
  }

  if (data.session) redirect("/");

  redirect(
    "/login?message=" +
      encodeURIComponent("가입 신청이 완료됐어요. 메일함에서 인증 링크를 누른 뒤 로그인해 주세요.")
  );
}

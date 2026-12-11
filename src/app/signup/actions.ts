"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "@/lib/auth-errors";
import { partsToSeconds } from "@/lib/time";

// 입력값을 그대로 돌려줘서, 오류가 나도 다시 입력하지 않게 한다 (비밀번호 제외)
export type SignupFields = Record<
  "name" | "email" | "k10_h" | "k10_m" | "k10_s" | "half_h" | "half_m" | "half_s" | "full_h" | "full_m" | "full_s",
  string
>;
export type SignupState = { error?: string; fields?: SignupFields };

// 사람이 낼 수 있는 기록 범위 (초). 오타 방지용
const RANGES = {
  k10: { label: "10km", min: 20 * 60, max: 3 * 3600 },
  half: { label: "하프", min: 50 * 60, max: 6 * 3600 },
  full: { label: "풀코스", min: 110 * 60, max: 8 * 3600 },
} as const;

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const fields: SignupFields = {
    name: get("name"),
    email: get("email"),
    k10_h: get("k10_h"),
    k10_m: get("k10_m"),
    k10_s: get("k10_s"),
    half_h: get("half_h"),
    half_m: get("half_m"),
    half_s: get("half_s"),
    full_h: get("full_h"),
    full_m: get("full_m"),
    full_s: get("full_s"),
  };
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): SignupState => ({ error, fields });

  if (!fields.name) return fail("실명을 입력해 주세요.");
  if (!fields.email) return fail("이메일을 입력해 주세요.");
  if (password.length < 6) return fail("비밀번호는 6자 이상으로 정해주세요.");

  const records = {
    k10: partsToSeconds(fields.k10_h, fields.k10_m, fields.k10_s),
    half: partsToSeconds(fields.half_h, fields.half_m, fields.half_s),
    full: partsToSeconds(fields.full_h, fields.full_m, fields.full_s),
  };
  for (const key of ["k10", "half", "full"] as const) {
    const v = records[key];
    const r = RANGES[key];
    if (v == null) continue;
    if (Number.isNaN(v)) return fail(`${r.label} 기록의 숫자를 다시 확인해 주세요. (분·초는 0~59)`);
    if (v < r.min || v > r.max) return fail(`${r.label} 기록이 너무 빠르거나 느려요. 다시 확인해 주세요.`);
  }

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
